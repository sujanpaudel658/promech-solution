import Subscriber from '../models/Subscriber.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { storeImages } from '../services/image.service.js';

export const subscribe = asyncHandler(async (req, res) => {
  const email = String(req.body.email).toLowerCase();
  await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
  res.status(201).json({ success: true, message: 'Thank you for subscribing!' });
});

export const uploadImages = asyncHandler(async (req, res) => {
  if (!req.files?.length) throw ApiError.badRequest('Please choose at least one image');
  const folder = req.query.folder === 'categories' ? 'categories' : 'products';
  const images = await storeImages(req.files, folder);
  res.status(201).json({ success: true, images });
});
