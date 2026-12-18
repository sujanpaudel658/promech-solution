import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export const isKhaltiConfigured = () => Boolean(env.khalti.secretKey);

const request = async (path, body) => {
  if (!isKhaltiConfigured()) {
    throw new ApiError(503, 'Khalti payments are not configured on this server');
  }
  let res;
  try {
    res = await fetch(`${env.khalti.baseUrl}${path}`, {
      method: 'POST',
      headers: { Authorization: `Key ${env.khalti.secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    throw new ApiError(502, `Could not reach Khalti: ${err.message}`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.detail || data.error_key || Object.values(data).flat().join(', ');
    throw new ApiError(502, `Khalti error: ${detail || res.statusText}`);
  }
  return data;
};

/** Starts a Khalti ePayment session. Amount is sent in paisa. */
export const initiatePayment = (order) =>
  request('/epayment/initiate/', {
    return_url: `${env.clientUrl}/payment/khalti/callback`,
    website_url: env.clientUrl,
    amount: Math.round(order.totalAmount * 100),
    purchase_order_id: order.orderId,
    purchase_order_name: `ProMech Solutions order ${order.orderId}`,
    customer_info: {
      name: order.shippingAddress.fullName,
      email: order.shippingAddress.email,
      phone: order.shippingAddress.phone,
    },
  });

/** Server-side lookup; the only trusted source of a payment's status. */
export const lookupPayment = (pidx) => request('/epayment/lookup/', { pidx });
