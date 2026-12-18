import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import env from '../config/env.js';
import Cart from '../models/Cart.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { generateOrderId } from './helpers.js';
import { calculateTotals } from './pricing.js';

const PHOTOS = {
  cctvPole: '1589935447067-5531094415d1',
  cctvWall: '1557597774-9d273605dfa9',
  smartCamApp: '1558002038-1055907df827',
  cameraLens: '1520697830682-bbb6e85e2b0b',
  lensCloseup: '1626379953822-baec19c3accd',
  canonDslr: '1502920917128-1aa500764cbd',
  dslrDark: '1516035069371-29a1b244cc32',
  instantCam: '1526170375885-4d8ecf77b99f',
  webcamLogi: '1623949556303-b0d17d198863',
  webcamBlack: '1636569826709-8e07f6104992',
  sonyXm: '1618366712010-f4ae9c647dcb',
  headphonesGrey: '1546435770-a3e426bf472b',
  headphonesYellow: '1505740420928-5e560c06d30e',
  headphonesWhite: '1583394838336-acd977736f90',
  headsetDesk: '1550009158-9ebf69173e03',
  airpodsMaxOrange: '1609081219090-a6d81d3085bf',
  airpodsPro: '1572569511254-d8f925fe2cbb',
  airpodsProCase: '1606741965326-cb990ae01bb2',
  airpodsOpen: '1600294037681-c80b4cb5b434',
  earbudsCases: '1590658268037-6bf12165a8df',
  earbudsRed: '1606220588913-b3aacb4d2f46',
  earphonesWired: '1608156639585-b3a032ef9689',
  jblSpeaker: '1608043152269-423dbba4e7e1',
  rgbSpeaker: '1589003077984-894e133dabab',
  keyboardCompact: '1618384887929-16ec33fab9ef',
  keyboardRetro: '1595225476474-87563907a212',
  keyboardBeige: '1625948515291-69613efd103f',
  keyboardSlim: '1541140532154-b024d705b90a',
  keyboardDesk: '1511467687858-23d96c32e4ae',
  keyboardWhite: '1587829741301-dc798b83add3',
  mouseGaming: '1563297007-0686b7003af7',
  mouseBlack: '1615663245857-ac93bb7c39e7',
  mouseWhite: '1527814050087-3793815479db',
  mouseCordless: '1527864550417-7fd91fc51a46',
  charger: '1583863788434-e58a36330cf0',
  usbCables: '1572721546624-05bf65ad7679',
  powerBank: '1585995603413-eb35b5f4a50b',
  wirelessCharger: '1615526675159-e248c3021d3f',
  phoneBlue: '1512499617640-c74ae3a79d37',
  phoneBacks: '1556656793-08538906a9f8',
  iphonePair: '1546054454-aa26e2b734c7',
  watchColor: '1579586337278-3befd40fd17a',
  appleWatch: '1546868871-7041f2a55e12',
  watchWhite: '1523275335684-37898b6baf30',
  router: '1606904825846-647eb07f5be2',
  networkSwitch: '1544197150-b99a580bb7a8',
  hdd: '1531492746076-161ca9bcad58',
  podcastMic: '1590602847861-f357a9332bbc',
  controllerPs5: '1606144042614-b2417e99c4e3',
  controllerPs4: '1592840496694-26d035b52b48',
  monitorDesk: '1527443224154-c4a3942d3acf',
  laptopDesk: '1496181133206-80ce9b88a853',
  laptopNeon: '1517336714731-489689fd1ca8',
  laptopKeys: '1525547719571-a2d4ac8945e2',
  laptopSilver: '1588872657578-7efd1f1555ed',
  gamingSetup: '1629429407759-01cd3d7cfb38',
};

const photoUrl = (key) => `https://images.unsplash.com/photo-${PHOTOS[key]}?w=800&h=800&fit=crop&auto=format&q=80`;
const gallery = (...keys) => keys.map((k) => ({ url: photoUrl(k) }));

const CATEGORIES = [
  {
    name: 'Security Cameras',
    description: 'CCTV, IP and Wi-Fi smart cameras and complete DVR kits for homes, shops and offices.',
    image: photoUrl('cctvPole'),
    blurb: 'keeps your home, shop or office protected around the clock with clear day and night footage',
  },
  {
    name: 'Cameras & Webcams',
    description: 'DSLR, instant cameras and HD webcams for streaming, video calls and photography.',
    image: photoUrl('canonDslr'),
    blurb: 'captures sharp, true-to-life images and video for work calls, streaming and photography',
  },
  {
    name: 'Headphones & Audio',
    description: 'Wireless headphones, earbuds, earphones and Bluetooth speakers.',
    image: photoUrl('airpodsMaxOrange'),
    blurb: 'delivers rich, detailed sound and all-day comfort for music, calls and gaming',
  },
  {
    name: 'Keyboards & Mice',
    description: 'Mechanical and wireless keyboards, gaming and productivity mice.',
    image: photoUrl('keyboardCompact'),
    blurb: 'gives you a precise, comfortable and responsive setup for work and gaming',
  },
  {
    name: 'Mobile Accessories',
    description: 'Chargers, cables, power banks, wireless chargers, cases and smartwatches.',
    image: photoUrl('usbCables'),
    blurb: 'keeps your phone charged, protected and connected wherever you go',
  },
  {
    name: 'Computer & Laptop Accessories',
    description: 'Routers, storage, monitors, microphones, controllers and laptop stands.',
    image: photoUrl('gamingSetup'),
    blurb: 'upgrades your computer or laptop setup with reliable, everyday performance',
  },
];

const spec = (obj) => Object.entries(obj).map(([key, value]) => ({ key, value }));

const PRODUCTS = [
  ['Security Cameras', 'Hikvision 4MP ColorVu Bullet Camera', 'Hikvision', 6500, 5900, 30, true, ['cctvPole', 'cameraLens', 'cctvWall'], { Resolution: '4 MP', 'Night Vision': 'Full colour up to 40 m', Lens: '2.8 mm', 'Weather Rating': 'IP67' }],
  ['Security Cameras', 'Dahua 4-Camera CCTV Kit with 8-Channel DVR', 'Dahua', 42000, 37500, 8, true, ['cctvWall', 'cctvPole', 'hdd'], { Cameras: '4 x 2 MP', Channels: '8', Storage: '1 TB HDD included', 'Remote View': 'DMSS mobile app' }],
  ['Security Cameras', 'Imou Ranger 2 Wi-Fi Smart Camera 360°', 'Imou', 4200, 3799, 45, true, ['smartCamApp', 'cameraLens', 'lensCloseup'], { Resolution: '1080p Full HD', Coverage: '360° pan & tilt', Audio: 'Two-way talk', Storage: 'microSD up to 256 GB' }],
  ['Security Cameras', 'EZVIZ C3TN Outdoor Wi-Fi Camera', 'EZVIZ', 5500, 0, 3, false, ['cameraLens', 'cctvPole', 'smartCamApp'], { Resolution: '1080p', 'Night Vision': 'Up to 30 m', Detection: 'AI human detection', 'Weather Rating': 'IP67' }],
  ['Cameras & Webcams', 'Logitech C920 HD Pro Webcam', 'Logitech', 9500, 8499, 20, true, ['webcamLogi', 'webcamBlack', 'monitorDesk'], { Resolution: '1080p @ 30 fps', Microphone: 'Dual stereo', Focus: 'Autofocus', Connection: 'USB-A' }],
  ['Cameras & Webcams', 'Razer Kiyo Streaming Webcam', 'Razer', 12500, 0, 6, false, ['webcamBlack', 'webcamLogi', 'gamingSetup'], { Resolution: '1080p @ 30 fps / 720p @ 60 fps', Lighting: 'Built-in ring light', Connection: 'USB-A' }],
  ['Cameras & Webcams', 'Canon EOS 1500D DSLR with 18-55mm Lens', 'Canon', 78000, 72500, 5, true, ['canonDslr', 'dslrDark'], { Sensor: '24.1 MP APS-C', Video: '1080p Full HD', Connectivity: 'Wi-Fi & NFC', Lens: 'EF-S 18-55mm' }],
  ['Cameras & Webcams', 'Polaroid Now Instant Camera', 'Polaroid', 16500, 14900, 0, false, ['instantCam'], { Film: 'i-Type & 600', Focus: 'Autofocus 2-lens', Battery: 'Rechargeable' }],
  ['Headphones & Audio', 'Sony WH-1000XM5 Noise Cancelling Headphones', 'Sony', 52000, 47900, 12, true, ['sonyXm', 'headphonesGrey', 'headsetDesk'], { Type: 'Over-ear, wireless', ANC: 'Industry-leading noise cancelling', Battery: 'Up to 30 hours', Charging: 'USB-C fast charge' }],
  ['Headphones & Audio', 'Apple AirPods Pro (2nd Generation)', 'Apple', 38000, 35500, 15, true, ['airpodsPro', 'airpodsProCase', 'airpodsOpen'], { Type: 'In-ear, wireless', ANC: 'Active noise cancellation', Battery: 'Up to 30 hours with case', Case: 'MagSafe USB-C' }],
  ['Headphones & Audio', 'boAt Rockerz 450 Bluetooth Headphones', 'boAt', 3999, 2799, 60, false, ['headphonesYellow', 'headphonesWhite'], { Type: 'On-ear, wireless', Battery: 'Up to 15 hours', Driver: '40 mm', Bluetooth: '5.0' }],
  ['Headphones & Audio', 'JBL Flip 6 Portable Bluetooth Speaker', 'JBL', 16500, 14900, 18, true, ['jblSpeaker', 'rgbSpeaker'], { Output: '30 W', Battery: 'Up to 12 hours', 'Water Rating': 'IP67', Bluetooth: '5.1' }],
  ['Headphones & Audio', 'Samsung Galaxy Buds2 Pro', 'Samsung', 24000, 0, 4, false, ['earbudsCases', 'earbudsRed'], { Type: 'In-ear, wireless', ANC: 'Intelligent ANC', Audio: '24-bit Hi-Fi', 'Water Rating': 'IPX7' }],
  ['Headphones & Audio', 'Wired Earphones with Mic (3.5 mm)', 'Ultima', 899, 0, 150, false, ['earphonesWired'], { Connector: '3.5 mm jack', Microphone: 'In-line with remote', Cable: '1.2 m tangle-free' }],
  ['Keyboards & Mice', 'Keychron K2 Wireless Mechanical Keyboard', 'Keychron', 14500, 12999, 10, true, ['keyboardCompact', 'keyboardRetro', 'keyboardBeige'], { Layout: '75% (84 keys)', Switches: 'Gateron Brown', Connection: 'Bluetooth 5.1 & USB-C', Backlight: 'RGB' }],
  ['Keyboards & Mice', 'Logitech MX Keys S Wireless Keyboard', 'Logitech', 16000, 0, 9, false, ['keyboardSlim', 'keyboardDesk', 'keyboardWhite'], { Layout: 'Full size', Connection: 'Bluetooth & Logi Bolt', Backlight: 'Smart illumination', Battery: 'Up to 10 days' }],
  ['Keyboards & Mice', 'Logitech G502 HERO Gaming Mouse', 'Logitech', 7500, 6499, 25, false, ['mouseGaming', 'mouseBlack'], { Sensor: 'HERO 25K', DPI: '100 - 25,600', Buttons: '11 programmable', Connection: 'Wired USB' }],
  ['Keyboards & Mice', 'Logitech MX Master 3S Wireless Mouse', 'Logitech', 15500, 14200, 2, false, ['mouseWhite', 'mouseCordless'], { Sensor: '8K DPI optical', Clicks: 'Quiet clicks', Connection: 'Bluetooth & Logi Bolt', Battery: 'Up to 70 days' }],
  ['Mobile Accessories', 'Anker 20W USB-C Fast Charger', 'Anker', 2500, 1999, 80, false, ['charger', 'usbCables'], { Output: '20 W PD', Port: '1 x USB-C', Compatibility: 'iPhone, Android, iPad' }],
  ['Mobile Accessories', 'Braided USB-C to USB-C Cable (1.5 m)', 'Ugreen', 1200, 899, 200, false, ['usbCables', 'charger'], { Length: '1.5 m', Power: 'Up to 60 W', 'Data Speed': '480 Mbps', Material: 'Nylon braided' }],
  ['Mobile Accessories', 'Xiaomi 20000mAh Fast Charging Power Bank', 'Xiaomi', 4500, 3999, 35, true, ['powerBank', 'usbCables'], { Capacity: '20,000 mAh', Output: '22.5 W', Ports: '2 x USB-A, 1 x USB-C' }],
  ['Mobile Accessories', 'Baseus 15W MagSafe Wireless Charger', 'Baseus', 3800, 0, 22, false, ['wirelessCharger', 'phoneBlue'], { Output: '15 W', Type: 'Magnetic wireless', Input: 'USB-C' }],
  ['Mobile Accessories', 'Amazfit Bip 5 Smartwatch', 'Amazfit', 14000, 12500, 14, true, ['watchColor', 'appleWatch', 'watchWhite'], { Display: '1.91" HD', Battery: 'Up to 10 days', Features: 'GPS, SpO2, Bluetooth calls' }],
  ['Mobile Accessories', 'Spigen Shockproof Clear Phone Case', 'Spigen', 1500, 1199, 90, false, ['phoneBacks', 'iphonePair'], { Material: 'TPU + polycarbonate', Protection: 'Military-grade drop tested', Compatibility: 'iPhone & Samsung models' }],
  ['Computer & Laptop Accessories', 'TP-Link Archer AX23 Wi-Fi 6 Router', 'TP-Link', 9500, 8700, 16, true, ['router', 'networkSwitch'], { Standard: 'Wi-Fi 6 (AX1800)', Bands: 'Dual band', Ports: '4 x Gigabit LAN' }],
  ['Computer & Laptop Accessories', 'WD Blue 1TB Internal Hard Drive', 'Western Digital', 7500, 0, 11, false, ['hdd', 'laptopSilver'], { Capacity: '1 TB', Interface: 'SATA 6 Gb/s', Speed: '7200 RPM', 'Form Factor': '3.5"' }],
  ['Computer & Laptop Accessories', 'Fantech MH90 USB Podcast Microphone', 'Fantech', 8500, 7200, 7, false, ['podcastMic', 'gamingSetup'], { Type: 'Cardioid condenser', Connection: 'USB', Includes: 'Boom arm & pop filter' }],
  ['Computer & Laptop Accessories', 'Sony DualSense Wireless Controller', 'Sony', 11000, 9999, 13, false, ['controllerPs5', 'controllerPs4'], { Compatibility: 'PS5 & PC', Connection: 'Bluetooth & USB-C', Feedback: 'Haptic + adaptive triggers' }],
  ['Computer & Laptop Accessories', 'Dell 24" Full HD IPS Monitor', 'Dell', 26500, 24900, 5, true, ['monitorDesk', 'laptopDesk'], { Size: '23.8"', Resolution: '1920 x 1080', Panel: 'IPS, 75 Hz', Ports: 'HDMI, VGA' }],
  ['Computer & Laptop Accessories', 'Adjustable Aluminium Laptop Stand', 'Ugreen', 3500, 2999, 40, false, ['laptopNeon', 'laptopKeys'], { Material: 'Aluminium alloy', Fits: '10" - 17" laptops', Adjustment: '6 height levels' }],
];

const CUSTOMERS = [
  ['Aarav Shrestha', 'customer@promech.com', '9801234567', 'Kathmandu'],
  ['Sita Gurung', 'sita@example.com', '9812345678', 'Pokhara'],
  ['Ramesh Karki', 'ramesh@example.com', '9823456789', 'Lalitpur'],
  ['Anjali Thapa', 'anjali@example.com', '9845678901', 'Biratnagar'],
];

const meta = () => mongoose.connection.collection('app_meta');
const STARTER_FLAG = 'starter-categories';

/**
 * Prepares an empty store: the admin account from the environment and, on the
 * very first run only, a set of empty starter categories. No products, orders
 * or customers are created - the catalogue is whatever the admin adds.
 */
export const bootstrapDatabase = async ({ quiet = false } = {}) => {
  const log = (...args) => !quiet && console.log(...args);

  if (!(await User.exists({ email: env.admin.email.toLowerCase() }))) {
    await User.create({ name: env.admin.name, email: env.admin.email, password: env.admin.password, role: 'admin' });
    console.log(`[seed] Admin account created: ${env.admin.email}`);
  }

  if (!(await meta().findOne({ _id: STARTER_FLAG }))) {
    if ((await Category.countDocuments()) === 0) {
      await Category.insertMany(CATEGORIES.map(({ blurb, ...c }) => c));
      log(`[seed] Added ${CATEGORIES.length} starter categories`);
    }
    await meta().updateOne({ _id: STARTER_FLAG }, { $set: { createdAt: new Date() } }, { upsert: true });
  }
};

/** Optional sample catalogue, customers and orders for demonstrations (`npm run seed:demo`). */
const seedDemoData = async ({ quiet = false } = {}) => {
  const log = (...args) => !quiet && console.log(...args);

  if ((await Product.countDocuments()) > 0) {
    log('[seed] Products already exist - skipping demo data');
    return;
  }

  for (const { blurb, ...c } of CATEGORIES) {
    if (!(await Category.exists({ name: c.name }))) await Category.create(c);
  }
  const categories = await Category.find();
  const catByName = new Map(categories.map((c) => [c.name, c._id]));
  const blurbByName = new Map(CATEGORIES.map((c) => [c.name, c.blurb]));

  const products = [];
  for (const [cat, name, brand, price, discountPrice, stock, featured, photos, specs] of PRODUCTS) {
    products.push(
      await Product.create({
        name,
        brand,
        price,
        discountPrice,
        stock,
        isFeatured: featured,
        category: catByName.get(cat),
        shortDescription: `${blurbByName.get(cat).replace(/^./, (ch) => ch.toUpperCase())}. Genuine ${brand} with official warranty.`,
        description: `The ${name} by ${brand} ${blurbByName.get(cat)}. Every item we sell is 100% genuine, covered by the official manufacturer warranty and backed by ProMech Solutions after-sales support across Nepal.`,
        images: gallery(...photos),
        specifications: spec(specs),
        sold: Math.floor(Math.random() * 60),
      }),
    );
  }

  const customers = [];
  for (const [name, email, phone, city] of CUSTOMERS) {
    customers.push(
      (await User.findOne({ email })) ||
        (await User.create({ name, email, phone, password: 'Customer@123', address: { street: 'Main Road', city } })),
    );
  }

  const statuses = ['Delivered', 'Delivered', 'Delivered', 'Shipped', 'Processing', 'Confirmed', 'Pending', 'Cancelled'];
  const orders = [];
  for (let i = 0; i < 36; i += 1) {
    const customer = customers[i % customers.length];
    const picks = [products[(i * 3) % products.length], products[(i * 5 + 1) % products.length]];
    const items = picks.map((p, k) => ({
      product: p._id,
      name: p.name,
      image: p.images[0]?.url || '',
      sku: p.sku,
      price: p.finalPrice,
      quantity: 1 + ((i + k) % 2),
    }));
    const totals = calculateTotals(items.reduce((s, it) => s + it.price * it.quantity, 0));
    const createdAt = new Date(Date.now() - (i * 9 + Math.floor(Math.random() * 5)) * 24 * 60 * 60 * 1000);
    const orderStatus = statuses[i % statuses.length];
    const paymentMethod = i % 3 === 0 ? 'KHALTI' : 'COD';
    const paid = orderStatus === 'Delivered' || (paymentMethod === 'KHALTI' && orderStatus !== 'Cancelled');
    orders.push({
      orderId: generateOrderId(),
      user: customer._id,
      products: items,
      shippingAddress: {
        fullName: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: 'Main Road, Ward 4',
        city: customer.address.city,
      },
      ...totals,
      paymentMethod,
      paymentStatus: paid ? 'Paid' : orderStatus === 'Cancelled' ? 'Failed' : 'Pending',
      orderStatus,
      statusHistory: [{ status: 'Pending', note: 'Order placed', changedAt: createdAt }, ...(orderStatus !== 'Pending' ? [{ status: orderStatus, changedAt: createdAt }] : [])],
      stockRestored: orderStatus === 'Cancelled',
      createdAt,
      updatedAt: createdAt,
    });
  }
  await Order.insertMany(orders, { timestamps: false });

  console.log(`[seed] Demo data: ${products.length} products, ${customers.length} customers, ${orders.length} orders`);
  console.log('[seed] Demo customer: customer@promech.com / Customer@123');
};

export const seedDatabase = async ({ reset = false, demo = false, quiet = false } = {}) => {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Cart.deleteMany({}),
      meta().deleteMany({}),
    ]);
    if (!quiet) console.log('[seed] Cleared existing data');
  }
  await bootstrapDatabase({ quiet });
  if (demo) await seedDemoData({ quiet });
};

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  const { connectDB, disconnectDB } = await import('../config/db.js');
  try {
    await connectDB();
    await seedDatabase({ reset: process.argv.includes('--reset'), demo: process.argv.includes('--demo') });
  } catch (err) {
    console.error('[seed] Failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}
