export const BUSINESS = {
  name: 'ProMech Solutions',
  address: 'Dhalchen, Lalitpur, Nepal',
  phone: '+977 9813959085',
  phoneHref: 'tel:+9779813959085',
  email: 'promechsolutionhq@gmail.com',
  hours: 'Sunday - Saturday, 9:00 AM - 8:00 PM',
  hoursDays: 'Sunday - Saturday',
  hoursTime: '9:00 AM - 8:00 PM',
};

export const NEPAL_PROVINCES = [
  'Koshi',
  'Madhesh',
  'Bagmati',
  'Gandaki',
  'Lumbini',
  'Karnali',
  'Sudurpashchim',
];

export const isNepalMobile = (value = '') => {
  const digits = String(value).replace(/\D/g, '');
  const local = digits.startsWith('977') ? digits.slice(3) : digits;
  return /^(97|98)\d{8}$/.test(local);
};
