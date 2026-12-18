import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, toPositiveInt } from '../utils/helpers.js';
import { deleteImage } from '../services/image.service.js';
import { emitCatalogChanged } from '../services/socket.service.js';

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { finalPrice: 1, createdAt: -1 },
  price_desc: { finalPrice: -1, createdAt: -1 },
  popular: { sold: -1, createdAt: -1 },
  name: { name: 1 },
};

const resolveCategoryId = async (value) => {
  if (!value) return null;
  const v = String(value);
  if (mongoose.isValidObjectId(v)) return v;
  const cat = await Category.findOne({ slug: v }).select('_id').lean();
  return cat ? cat._id : new mongoose.Types.ObjectId();
};

const buildFilter = async (query, { admin = false } = {}) => {
  const filter = {};
  if (!admin) filter.isActive = true;

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { sku: rx }];
  }

  const categoryId = await resolveCategoryId(query.category);
  if (categoryId) filter.category = categoryId;

  const min = Number(query.minPrice);
  const max = Number(query.maxPrice);
  if (Number.isFinite(min) && min > 0) filter.finalPrice = { ...filter.finalPrice, $gte: min };
  if (Number.isFinite(max) && max > 0) filter.finalPrice = { ...filter.finalPrice, $lte: max };

  if (query.featured === 'true') filter.isFeatured = true;
  if (query.onSale === 'true') filter.discountPrice = { $gt: 0 };
  if (query.inStock === 'true') filter.stock = { $gt: 0 };
  if (typeof query.brand === 'string' && query.brand) filter.brand = query.brand;

  if (admin) {
    if (query.status === 'active') filter.isActive = true;
    if (query.status === 'inactive') filter.isActive = false;
    if (query.stockStatus === 'out') filter.stock = 0;
    if (query.stockStatus === 'low') filter.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };
    if (query.stockStatus === 'in') filter.$expr = { $gt: ['$stock', '$lowStockThreshold'] };
  }
  return filter;
};

const listProducts = async (req, res, admin) => {
  const page = toPositiveInt(req.query.page, 1);
  const limit = toPositiveInt(req.query.limit, 12, 100);
  const sort = SORTS[req.query.sort] || SORTS.newest;
  const filter = await buildFilter(req.query, { admin });

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ success: true, products, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
};

export const getProducts = asyncHandler((req, res) => listProducts(req, res, false));
export const getAdminProducts = asyncHandler((req, res) => listProducts(req, res, true));

export const getPriceRange = asyncHandler(async (_req, res) => {
  const [range] = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, min: { $min: '$finalPrice' }, max: { $max: '$finalPrice' } } },
  ]);
  res.json({ success: true, min: range?.min || 0, max: range?.max || 0 });
});

export const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isAdmin = req.user?.role === 'admin';
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { slug: String(id) };
  const product = await Product.findOne(query).populate('category', 'name slug');

  if (!product || (!product.isActive && !isAdmin)) throw ApiError.notFound('Product not found');

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category?._id,
    isActive: true,
  })
    .sort({ sold: -1 })
    .limit(4)
    .populate('category', 'name slug');

  res.json({ success: true, product, related });
});

const PRODUCT_FIELDS = [
  'name',
  'description',
  'shortDescription',
  'images',
  'category',
  'brand',
  'price',
  'discountPrice',
  'stock',
  'lowStockThreshold',
  'sku',
  'specifications',
  'isActive',
  'isFeatured',
];

const pickProductFields = (body) => {
  const data = {};
  for (const f of PRODUCT_FIELDS) if (body[f] !== undefined) data[f] = body[f];
  if (Array.isArray(data.images)) {
    data.images = data.images
      .filter((img) => img && typeof img.url === 'string' && img.url.trim())
      .map((img) => ({ url: img.url.trim(), publicId: typeof img.publicId === 'string' ? img.publicId : '' }));
  }
  if (Array.isArray(data.specifications)) {
    data.specifications = data.specifications
      .filter((s) => s && String(s.key ?? '').trim() && String(s.value ?? '').trim())
      .map((s) => ({ key: String(s.key).trim(), value: String(s.value).trim() }));
  }
  if (data.sku === '') delete data.sku;
  return data;
};

const assertCategory = async (categoryId) => {
  if (categoryId === undefined) return;
  if (!mongoose.isValidObjectId(categoryId) || !(await Category.exists({ _id: categoryId }))) {
    throw ApiError.badRequest('Selected category does not exist');
  }
};

export const createProduct = asyncHandler(async (req, res) => {
  const data = pickProductFields(req.body);
  await assertCategory(data.category);
  const product = await Product.create(data);
  await product.populate('category', 'name slug');
  emitCatalogChanged('product:created');
  res.status(201).json({ success: true, product, message: 'Product created' });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  const data = pickProductFields(req.body);
  await assertCategory(data.category);

  const removedImages = data.images
    ? product.images.filter((old) => !data.images.some((n) => n.url === old.url))
    : [];

  product.set(data);
  await product.save();
  await Promise.all(removedImages.map((img) => deleteImage(img.publicId)));
  await product.populate('category', 'name slug');
  emitCatalogChanged('product:updated');

  res.json({ success: true, product, message: 'Product updated' });
});

export const updateStock = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  const { stock, adjustment } = req.body;
  if (stock !== undefined) product.stock = stock;
  else product.stock = Math.max(0, product.stock + Number(adjustment));
  if (req.body.lowStockThreshold !== undefined) product.lowStockThreshold = req.body.lowStockThreshold;

  await product.save();
  emitCatalogChanged('stock');
  res.json({ success: true, product, message: 'Stock updated' });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');

  await product.deleteOne();
  await Cart.updateMany({}, { $pull: { items: { product: product._id } } });
  await Promise.all(product.images.map((img) => deleteImage(img.publicId)));
  emitCatalogChanged('product:deleted');

  res.json({ success: true, message: 'Product deleted' });
});
