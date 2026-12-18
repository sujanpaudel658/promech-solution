import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LOW_STOCK_EXPR = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };

// Revenue counts orders that are paid, or COD orders that have not been cancelled.
const REVENUE_MATCH = {
  orderStatus: { $ne: 'Cancelled' },
  $or: [{ paymentStatus: 'Paid' }, { paymentMethod: 'COD' }],
};

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const now = new Date();
  const yearAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const twoWeeksAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13);

  const [
    totalProducts,
    totalOrders,
    totalCustomers,
    pendingOrders,
    lowStockProducts,
    outOfStockProducts,
    revenueAgg,
    monthly,
    daily,
    statusBreakdown,
    recentOrders,
    recentCustomers,
    topProducts,
  ] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({ orderStatus: 'Pending' }),
    Product.countDocuments({ $expr: LOW_STOCK_EXPR }),
    Product.countDocuments({ stock: 0 }),
    Order.aggregate([{ $match: REVENUE_MATCH }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    Order.aggregate([
      { $match: { ...REVENUE_MATCH, createdAt: { $gte: yearAgo } } },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: twoWeeksAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          sales: { $sum: { $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$totalAmount', 0] } },
        },
      },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
    User.find({ role: 'customer' }).sort({ createdAt: -1 }).limit(5),
    Product.find().sort({ sold: -1 }).limit(5).select('name images sold finalPrice stock'),
  ]);

  const monthlyMap = new Map(monthly.map((m) => [`${m._id.y}-${m._id.m}`, m]));
  const monthlyRevenue = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(yearAgo.getFullYear(), yearAgo.getMonth() + i, 1);
    const hit = monthlyMap.get(`${d.getFullYear()}-${d.getMonth() + 1}`);
    return { month: `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, revenue: hit?.revenue || 0, orders: hit?.orders || 0 };
  });

  const dailyMap = new Map(daily.map((d) => [d._id, d]));
  const salesAnalytics = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(twoWeeksAgo.getFullYear(), twoWeeksAgo.getMonth(), twoWeeksAgo.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hit = dailyMap.get(key);
    return { date: `${MONTHS[d.getMonth()]} ${d.getDate()}`, sales: hit?.sales || 0, orders: hit?.orders || 0 };
  });

  res.json({
    success: true,
    stats: {
      totalProducts,
      totalOrders,
      totalCustomers,
      totalRevenue: revenueAgg[0]?.total || 0,
      pendingOrders,
      lowStockProducts,
      outOfStockProducts,
    },
    monthlyRevenue,
    salesAnalytics,
    statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
    recentOrders,
    recentCustomers,
    topProducts,
  });
});

export const getInventory = asyncHandler(async (_req, res) => {
  const [summary] = await Product.aggregate([
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        totalUnits: { $sum: '$stock' },
        stockValue: { $sum: { $multiply: ['$stock', '$finalPrice'] } },
        outOfStock: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
        lowStock: { $sum: { $cond: [LOW_STOCK_EXPR, 1, 0] } },
      },
    },
  ]);
  res.json({
    success: true,
    summary: summary || { totalProducts: 0, totalUnits: 0, stockValue: 0, outOfStock: 0, lowStock: 0 },
  });
});
