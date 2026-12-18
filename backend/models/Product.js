import mongoose from 'mongoose';
import crypto from 'crypto';
import { slugify } from '../utils/helpers.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
  },
  { _id: false },
);

const specSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 80 },
    value: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, minlength: 2, maxlength: 150 },
    slug: { type: String, unique: true, index: true },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 5000 },
    shortDescription: { type: String, trim: true, maxlength: 300, default: '' },
    images: {
      type: [imageSchema],
      validate: [(arr) => arr.length <= 8, 'A product can have at most 8 images'],
      default: [],
    },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'] },
    brand: { type: String, trim: true, maxlength: 80, default: '' },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    discountPrice: { type: Number, min: [0, 'Discount price cannot be negative'], default: 0 },
    // Effective selling price; derived from price/discountPrice for filtering and sorting.
    finalPrice: { type: Number, min: 0 },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Stock must be a whole number' },
      default: 0,
    },
    lowStockThreshold: { type: Number, min: 0, default: 5 },
    sku: { type: String, unique: true, uppercase: true, trim: true, maxlength: 40 },
    specifications: { type: [specSchema], default: [] },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    sold: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

productSchema.index({ name: 'text', brand: 'text', description: 'text' });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ finalPrice: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ sold: -1 });
productSchema.index({ stock: 1 });

productSchema.virtual('inStock').get(function inStock() {
  return this.stock > 0;
});

productSchema.virtual('discountPercent').get(function discountPercent() {
  if (!this.discountPrice || this.discountPrice >= this.price) return 0;
  // Keep the badge honest: a product that still costs money is never shown as 100% off,
  // and a genuine reduction is never rounded down to 0%.
  const percent = Math.round(((this.price - this.discountPrice) / this.price) * 100);
  return Math.min(99, Math.max(1, percent));
});

productSchema.pre('validate', function derive(next) {
  if (this.discountPrice && this.discountPrice >= this.price) {
    this.invalidate('discountPrice', 'Discount price must be lower than the regular price');
  }
  this.finalPrice = this.discountPrice > 0 ? this.discountPrice : this.price;
  if (this.isModified('name') || !this.slug) {
    this.slug = `${slugify(this.name)}-${crypto.randomBytes(3).toString('hex')}`;
  }
  if (!this.sku) {
    this.sku = `PMS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }
  next();
});

export default mongoose.model('Product', productSchema);
