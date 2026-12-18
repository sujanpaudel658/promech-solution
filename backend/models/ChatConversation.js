import mongoose from 'mongoose';

const chatConversationSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    lastSenderRole: { type: String, enum: ['customer', 'admin', ''], default: '' },
    unreadByAdmin: { type: Number, default: 0, min: 0 },
    unreadByCustomer: { type: Number, default: 0, min: 0 },
    isOpen: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model('ChatConversation', chatConversationSchema);
