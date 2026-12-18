import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import { calculateTotals, roundMoney } from '../utils/pricing.js';
import { emitCatalogChanged } from './socket.service.js';

/**
 * Validates requested items against the database and prices them server-side.
 * Client-supplied prices are never trusted.
 */
export const buildOrderItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw ApiError.badRequest('Your cart is empty');

  const merged = new Map();
  for (const item of rawItems) {
    const id = String(item?.product ?? '');
    const qty = Number(item?.quantity);
    if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid product in order');
    if (!Number.isInteger(qty) || qty < 1) throw ApiError.badRequest('Quantities must be positive whole numbers');
    merged.set(id, (merged.get(id) || 0) + qty);
  }

  const products = await Product.find({ _id: { $in: [...merged.keys()] }, isActive: true });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const items = [];
  let subtotal = 0;
  for (const [id, quantity] of merged) {
    const product = byId.get(id);
    if (!product) throw ApiError.badRequest('One or more products are no longer available');
    if (product.stock < quantity) {
      throw ApiError.badRequest(
        product.stock === 0
          ? `"${product.name}" is out of stock`
          : `Only ${product.stock} unit(s) of "${product.name}" are available`,
      );
    }
    const price = product.finalPrice;
    subtotal += price * quantity;
    items.push({
      product: product._id,
      name: product.name,
      image: product.images[0]?.url || '',
      sku: product.sku,
      price,
      quantity,
    });
  }

  return { items, ...calculateTotals(roundMoney(subtotal)) };
};

/**
 * Atomically decrements stock per item; if any item cannot be reserved,
 * the already-reserved items are released before failing.
 */
export const reserveStock = async (items) => {
  const reserved = [];
  for (const item of items) {
    const res = await Product.updateOne(
      { _id: item.product, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity, sold: item.quantity } },
    );
    if (res.modifiedCount !== 1) {
      await releaseStock(reserved);
      throw ApiError.conflict(`"${item.name}" just went out of stock. Please review your cart.`);
    }
    reserved.push(item);
  }
  emitCatalogChanged('stock');
};

export const releaseStock = async (items) => {
  if (!items.length) return;
  await Promise.all(
    items.map((item) =>
      Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity, sold: -item.quantity } }),
    ),
  );
  emitCatalogChanged('stock');
};

/** Restores inventory for a cancelled/failed order exactly once, even under concurrent requests. */
export const restoreOrderStock = async (order) => {
  if (order.stockRestored) return;
  const claim = await Order.updateOne({ _id: order._id, stockRestored: false }, { $set: { stockRestored: true } });
  order.stockRestored = true;
  if (claim.modifiedCount === 1) await releaseStock(order.products);
};
