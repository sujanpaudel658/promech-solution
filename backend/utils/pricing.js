// Amounts are in Nepalese Rupees (NPR).
export const FREE_DELIVERY_THRESHOLD = 5000;
export const DELIVERY_CHARGE = 150;

export const roundMoney = (value) => Math.round(value * 100) / 100;

export const calculateTotals = (subtotal, discount = 0) => {
  const sub = roundMoney(subtotal);
  const disc = roundMoney(Math.min(Math.max(discount, 0), sub));
  const payable = roundMoney(sub - disc);
  const deliveryCharge = payable === 0 || payable >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
  return { subtotal: sub, discount: disc, deliveryCharge, totalAmount: roundMoney(payable + deliveryCharge) };
};
