// Amounts are in Nepalese Rupees (NPR).
export const FREE_DELIVERY_THRESHOLD = 5000;
export const DELIVERY_CHARGE = 150;

export const roundMoney = (value) => Math.round(value * 100) / 100;

export const calculateTotals = (subtotal) => {
  const sub = roundMoney(subtotal);
  const deliveryCharge = sub === 0 || sub >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
  return { subtotal: sub, deliveryCharge, totalAmount: roundMoney(sub + deliveryCharge) };
};
