import nodemailer from 'nodemailer';
import env from '../config/env.js';

const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : null;

const escapeHtml = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const layout = (title, body) => `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
    <div style="background:#0b1f3a;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold">
      Promech <span style="color:#f97316">Solution</span>
    </div>
    <div style="padding:24px;color:#1e293b">
      <h2 style="margin-top:0">${escapeHtml(title)}</h2>
      ${body}
    </div>
    <div style="background:#f8fafc;padding:16px 24px;font-size:12px;color:#64748b">
      &copy; ${new Date().getFullYear()} ProMech Solutions. All rights reserved.
    </div>
  </div>`;

export const sendMail = async ({ to, subject, html, text }) => {
  if (!transporter) {
    console.log(`[mail] (SMTP not configured) To: ${to} | Subject: ${subject}\n${text || ''}`);
    return;
  }
  try {
    await transporter.sendMail({ from: env.smtp.from, to, subject, html, text });
  } catch (err) {
    console.error('[mail] Failed to send email:', err.message);
  }
};

const money = (n) => `Rs. ${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const sendOrderConfirmation = (order) => {
  const rows = order.products
    .map(
      (p) =>
        `<tr><td style="padding:6px 0">${escapeHtml(p.name)} &times; ${p.quantity}</td><td style="text-align:right">${money(p.price * p.quantity)}</td></tr>`,
    )
    .join('');
  const html = layout(
    `Thank you for your order, ${order.shippingAddress.fullName}!`,
    `<p>Your order <strong>${order.orderId}</strong> has been received.</p>
     <table style="width:100%;border-collapse:collapse">${rows}
       <tr><td style="padding-top:12px">Subtotal</td><td style="text-align:right;padding-top:12px">${money(order.subtotal)}</td></tr>
       <tr><td>Delivery</td><td style="text-align:right">${money(order.deliveryCharge)}</td></tr>
       <tr><td><strong>Total</strong></td><td style="text-align:right"><strong>${money(order.totalAmount)}</strong></td></tr>
     </table>
     <p>Payment method: ${order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Khalti'} (${order.paymentStatus})</p>
     <p><a href="${env.clientUrl}/account/orders/${order._id}" style="color:#f97316">Track your order</a></p>`,
  );
  return sendMail({
    to: order.shippingAddress.email,
    subject: `Order ${order.orderId} received - ProMech Solutions`,
    html,
    text: `Your order ${order.orderId} totalling ${money(order.totalAmount)} has been received.`,
  });
};

export const sendOrderStatusUpdate = (order) =>
  sendMail({
    to: order.shippingAddress.email,
    subject: `Order ${order.orderId} is now ${order.orderStatus}`,
    html: layout(
      'Order status updated',
      `<p>Your order <strong>${order.orderId}</strong> is now <strong>${order.orderStatus}</strong>.</p>
       <p><a href="${env.clientUrl}/account/orders/${order._id}" style="color:#f97316">View order</a></p>`,
    ),
    text: `Your order ${order.orderId} is now ${order.orderStatus}.`,
  });

export const sendPasswordReset = (user, resetUrl) =>
  sendMail({
    to: user.email,
    subject: 'Reset your ProMech Solutions password',
    html: layout(
      'Password reset request',
      `<p>Hi ${escapeHtml(user.name)},</p>
       <p>Click the button below to reset your password. This link expires in 30 minutes.</p>
       <p><a href="${resetUrl}" style="display:inline-block;background:#f97316;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Reset password</a></p>
       <p>If you did not request this, you can safely ignore this email.</p>`,
    ),
    text: `Reset your password: ${resetUrl}`,
  });
