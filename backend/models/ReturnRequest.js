import mongoose from 'mongoose';

export const RETURN_STATUSES = ['Requested', 'Approved', 'Rejected', 'Refunded'];

const returnSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reason: { type: String, required: true, trim: true, minlength: 8, maxlength: 500 },
    status: { type: String, enum: RETURN_STATUSES, default: 'Requested', index: true },
    adminNote: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { timestamps: true },
);

returnSchema.index({ order: 1, user: 1 }, { unique: true });

export default mongoose.model('ReturnRequest', returnSchema);
