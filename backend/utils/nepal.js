export const NEPAL_PROVINCES = [
  'Koshi',
  'Madhesh',
  'Bagmati',
  'Gandaki',
  'Lumbini',
  'Karnali',
  'Sudurpashchim',
];

export const normalizeNepalPhone = (value = '') => {
  const digits = String(value).replace(/\D/g, '');
  const local = digits.startsWith('977') ? digits.slice(3) : digits;
  return local;
};

export const isNepalMobile = (value = '') => /^(97|98)\d{8}$/.test(normalizeNepalPhone(value));
