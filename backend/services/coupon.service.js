import Coupon from '../models/Coupon.js';
import ApiError from '../utils/ApiError.js';
import { roundMoney } from '../utils/pricing.js';

export const quoteCoupon = async (code, subtotal) => {
  if (!code) return { coupon: null, discount: 0 };
  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
  if (!coupon || !coupon.isActive) throw ApiError.badRequest('This coupon code is not valid');
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    throw ApiError.badRequest('This coupon has expired');
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    throw ApiError.badRequest('This coupon has reached its usage limit');
  }
  if (subtotal < coupon.minOrder) {
    throw ApiError.badRequest(`This coupon needs a minimum order of Rs. ${coupon.minOrder}`);
  }

  let discount = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount);
  discount = roundMoney(Math.min(discount, subtotal));
  return { coupon, discount };
};

export const consumeCoupon = async (coupon) => {
  if (!coupon) return;
  const filter = { _id: coupon._id, isActive: true };
  if (coupon.usageLimit > 0) filter.usedCount = { $lt: coupon.usageLimit };
  const updated = await Coupon.findOneAndUpdate(filter, { $inc: { usedCount: 1 } });
  if (!updated) throw ApiError.badRequest('This coupon is no longer available');
};
