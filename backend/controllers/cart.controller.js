import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { calculateTotals, roundMoney } from '../utils/pricing.js';

const PRODUCT_PROJECTION = 'name slug images price discountPrice finalPrice stock isActive sku';

const getOrCreateCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });
  return cart || Cart.create({ user: userId, items: [] });
};

/** Populates the cart, drops unavailable products and clamps quantities to current stock. */
const serializeCart = async (cart) => {
  await cart.populate('items.product', PRODUCT_PROJECTION);

  let changed = false;
  const kept = [];
  for (const item of cart.items) {
    const p = item.product;
    if (!p || !p.isActive || p.stock === 0) {
      changed = true;
      continue;
    }
    if (item.quantity > p.stock) {
      item.quantity = p.stock;
      changed = true;
    }
    kept.push(item);
  }
  if (changed) {
    cart.items = kept;
    await cart.save();
    await cart.populate('items.product', PRODUCT_PROJECTION);
  }

  const items = cart.items.map((i) => ({
    product: i.product,
    quantity: i.quantity,
    lineTotal: roundMoney(i.product.finalPrice * i.quantity),
  }));
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);

  return { items, itemCount: items.reduce((n, i) => n + i.quantity, 0), ...calculateTotals(subtotal), adjusted: changed };
};

const loadProduct = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) throw ApiError.badRequest('Invalid product');
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw ApiError.notFound('Product not found');
  return product;
};

const assertStock = (product, quantity) => {
  if (product.stock === 0) throw ApiError.badRequest(`"${product.name}" is out of stock`);
  if (quantity > product.stock) {
    throw ApiError.badRequest(`Only ${product.stock} unit(s) of "${product.name}" are available`);
  }
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  res.json({ success: true, cart: await serializeCart(cart) });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const product = await loadProduct(productId);
  const cart = await getOrCreateCart(req.user._id);

  const existing = cart.items.find((i) => i.product.toString() === product._id.toString());
  const newQty = (existing?.quantity || 0) + Number(quantity);
  assertStock(product, newQty);

  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, quantity: newQty });
  await cart.save();

  res.json({ success: true, cart: await serializeCart(cart), message: 'Added to cart' });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;
  const product = await loadProduct(productId);
  const cart = await getOrCreateCart(req.user._id);

  const item = cart.items.find((i) => i.product.toString() === product._id.toString());
  if (!item) throw ApiError.notFound('Item is not in your cart');
  assertStock(product, Number(quantity));
  item.quantity = Number(quantity);
  await cart.save();

  res.json({ success: true, cart: await serializeCart(cart) });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((i) => i.product.toString() !== String(req.params.productId));
  await cart.save();
  res.json({ success: true, cart: await serializeCart(cart), message: 'Removed from cart' });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();
  res.json({ success: true, cart: await serializeCart(cart) });
});

/** Merges a guest (localStorage) cart into the user's server cart after login. */
export const mergeCart = asyncHandler(async (req, res) => {
  const incoming = Array.isArray(req.body.items) ? req.body.items.slice(0, 100) : [];
  const cart = await getOrCreateCart(req.user._id);

  const ids = incoming.map((i) => String(i?.productId ?? '')).filter((id) => mongoose.isValidObjectId(id));
  const products = await Product.find({ _id: { $in: ids }, isActive: true, stock: { $gt: 0 } });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  for (const raw of incoming) {
    const product = byId.get(String(raw?.productId));
    const qty = Number.parseInt(raw?.quantity, 10);
    if (!product || !Number.isFinite(qty) || qty < 1) continue;
    const existing = cart.items.find((i) => i.product.toString() === product._id.toString());
    const merged = Math.min((existing?.quantity || 0) + qty, product.stock);
    if (existing) existing.quantity = merged;
    else cart.items.push({ product: product._id, quantity: merged });
  }
  await cart.save();

  res.json({ success: true, cart: await serializeCart(cart) });
});
