import ChatConversation from '../models/ChatConversation.js';
import ChatMessage from '../models/ChatMessage.js';
import { emitToAdmins, emitToUser } from '../services/socket.service.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const serializeMessage = (m) => ({
  _id: m._id,
  conversation: m.conversation,
  sender: m.sender?._id || m.sender,
  senderName: m.sender?.name || '',
  senderRole: m.senderRole,
  body: m.body,
  createdAt: m.createdAt,
});

const getOrCreateCustomerConversation = async (customerId) => {
  let conversation = await ChatConversation.findOne({ customer: customerId });
  if (!conversation) {
    conversation = await ChatConversation.create({ customer: customerId });
  }
  return conversation;
};

/** Customer: open (or create) their thread and load recent messages. */
export const getMyConversation = asyncHandler(async (req, res) => {
  if (req.user.role !== 'customer') throw ApiError.forbidden('Only customers can open a support chat');
  const conversation = await getOrCreateCustomerConversation(req.user._id);
  const messages = await ChatMessage.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate('sender', 'name role');

  res.json({
    success: true,
    conversation,
    messages: messages.map(serializeMessage),
  });
});

/** Admin: list conversations, newest activity first. */
export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await ChatConversation.find()
    .sort({ lastMessageAt: -1 })
    .limit(100)
    .populate('customer', 'name email');

  res.json({ success: true, conversations });
});

/** Admin: load one conversation + messages. */
export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await ChatConversation.findById(req.params.id).populate('customer', 'name email phone');
  if (!conversation) throw ApiError.notFound('Conversation not found');

  const messages = await ChatMessage.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })
    .limit(300)
    .populate('sender', 'name role');

  res.json({
    success: true,
    conversation,
    messages: messages.map(serializeMessage),
  });
});

/** Customer or admin sends a message. */
export const sendMessage = asyncHandler(async (req, res) => {
  const body = String(req.body.body || '').trim();
  if (!body) throw ApiError.badRequest('Message cannot be empty');
  if (body.length > 2000) throw ApiError.badRequest('Message is too long');

  let conversation;
  if (req.user.role === 'customer') {
    conversation = await getOrCreateCustomerConversation(req.user._id);
  } else if (req.user.role === 'admin') {
    if (!req.body.conversationId) throw ApiError.badRequest('Conversation is required');
    conversation = await ChatConversation.findById(req.body.conversationId);
    if (!conversation) throw ApiError.notFound('Conversation not found');
  } else {
    throw ApiError.forbidden();
  }

  const message = await ChatMessage.create({
    conversation: conversation._id,
    sender: req.user._id,
    senderRole: req.user.role === 'admin' ? 'admin' : 'customer',
    body,
  });
  await message.populate('sender', 'name role');

  conversation.lastMessage = body.slice(0, 180);
  conversation.lastMessageAt = message.createdAt;
  conversation.lastSenderRole = message.senderRole;
  conversation.isOpen = true;
  if (message.senderRole === 'customer') {
    conversation.unreadByAdmin += 1;
  } else {
    conversation.unreadByCustomer += 1;
  }
  await conversation.save();

  const payload = {
    conversationId: String(conversation._id),
    customerId: String(conversation.customer),
    message: serializeMessage(message),
    preview: conversation.lastMessage,
    lastMessageAt: conversation.lastMessageAt,
    unreadByAdmin: conversation.unreadByAdmin,
    unreadByCustomer: conversation.unreadByCustomer,
  };

  emitToAdmins('chat:message', payload);
  emitToUser(conversation.customer, 'chat:message', payload);

  res.status(201).json({ success: true, message: serializeMessage(message), conversation });
});

/** Mark the open conversation as read for the current role. */
export const markRead = asyncHandler(async (req, res) => {
  let conversation;
  if (req.user.role === 'customer') {
    conversation = await ChatConversation.findOne({ customer: req.user._id });
  } else {
    conversation = await ChatConversation.findById(req.params.id || req.body.conversationId);
  }
  if (!conversation) throw ApiError.notFound('Conversation not found');

  if (req.user.role === 'admin') conversation.unreadByAdmin = 0;
  else conversation.unreadByCustomer = 0;
  await conversation.save();

  const payload = {
    conversationId: String(conversation._id),
    customerId: String(conversation.customer),
    unreadByAdmin: conversation.unreadByAdmin,
    unreadByCustomer: conversation.unreadByCustomer,
  };
  emitToAdmins('chat:read', payload);
  emitToUser(conversation.customer, 'chat:read', payload);

  res.json({ success: true, conversation });
});

/** Admin: unread badge count. */
export const getUnreadCount = asyncHandler(async (req, res) => {
  if (req.user.role === 'admin') {
    const rows = await ChatConversation.aggregate([{ $group: { _id: null, total: { $sum: '$unreadByAdmin' } } }]);
    return res.json({ success: true, unread: rows[0]?.total || 0 });
  }
  const conversation = await ChatConversation.findOne({ customer: req.user._id }).select('unreadByCustomer');
  res.json({ success: true, unread: conversation?.unreadByCustomer || 0 });
});
