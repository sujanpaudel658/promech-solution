import api from './api';

const data = (promise) => promise.then((res) => res.data);

export const authService = {
  register: (payload) => data(api.post('/auth/register', payload)),
  login: (payload) => data(api.post('/auth/login', payload)),
  googleConfig: () => data(api.get('/auth/google/config')),
  googleLogin: (credential) => data(api.post('/auth/google', { credential })),
  logout: () => data(api.post('/auth/logout')),
  me: () => data(api.get('/auth/me')),
  updateProfile: (payload) => data(api.put('/auth/profile', payload)),
  changePassword: (payload) => data(api.put('/auth/password', payload)),
  forgotPassword: (email) => data(api.post('/auth/forgot-password', { email })),
  resetPassword: (token, password) => data(api.post(`/auth/reset-password/${token}`, { password })),
};

export const productService = {
  list: (params) => data(api.get('/products', { params })),
  adminList: (params) => data(api.get('/products/admin/all', { params })),
  get: (id) => data(api.get(`/products/${id}`)),
  priceRange: () => data(api.get('/products/price-range')),
  create: (payload) => data(api.post('/products', payload)),
  update: (id, payload) => data(api.put(`/products/${id}`, payload)),
  updateStock: (id, payload) => data(api.patch(`/products/${id}/stock`, payload)),
  remove: (id) => data(api.delete(`/products/${id}`)),
};

export const categoryService = {
  list: () => data(api.get('/categories')),
  create: (payload) => data(api.post('/categories', payload)),
  update: (id, payload) => data(api.put(`/categories/${id}`, payload)),
  remove: (id) => data(api.delete(`/categories/${id}`)),
};

export const cartService = {
  get: () => data(api.get('/cart')),
  add: (productId, quantity) => data(api.post('/cart', { productId, quantity })),
  update: (productId, quantity) => data(api.put('/cart', { productId, quantity })),
  remove: (productId) => data(api.delete(`/cart/${productId}`)),
  clear: () => data(api.delete('/cart')),
  merge: (items) => data(api.post('/cart/merge', { items })),
};

export const orderService = {
  create: (payload) => data(api.post('/orders', payload)),
  mine: (params) => data(api.get('/orders/my-orders', { params })),
  get: (id) => data(api.get(`/orders/${id}`)),
  cancel: (id, reason) => data(api.put(`/orders/${id}/cancel`, { reason })),
  list: (params) => data(api.get('/orders', { params })),
  updateStatus: (id, status, note) => data(api.put(`/orders/${id}/status`, { status, note })),
};

export const paymentService = {
  config: () => data(api.get('/payments/config')),
  initiateKhalti: (orderId) => data(api.post('/payments/khalti/initiate', { orderId })),
  verifyKhalti: (pidx) => data(api.post('/payments/khalti/verify', { pidx })),
};

export const userService = {
  list: (params) => data(api.get('/users', { params })),
  get: (id) => data(api.get(`/users/${id}`)),
  setBlocked: (id, isBlocked) => data(api.put(`/users/${id}/block`, { isBlocked })),
};

export const adminService = {
  stats: () => data(api.get('/admin/stats')),
  inventory: () => data(api.get('/admin/inventory')),
};

export const uploadService = {
  images: (files, folder = 'products') => {
    const form = new FormData();
    [...files].forEach((f) => form.append('images', f));
    return data(api.post(`/upload?folder=${folder}`, form, { timeout: 60000 }));
  },
};

export const newsletterService = {
  subscribe: (email) => data(api.post('/newsletter', { email })),
};

export const chatService = {
  unread: () => data(api.get('/chat/unread')),
  mine: () => data(api.get('/chat/mine')),
  markMineRead: () => data(api.put('/chat/mine/read')),
  send: (payload) => data(api.post('/chat/messages', payload)),
  listConversations: () => data(api.get('/chat/conversations')),
  getConversation: (id) => data(api.get(`/chat/conversations/${id}`)),
  markConversationRead: (id) => data(api.put(`/chat/conversations/${id}/read`)),
};
