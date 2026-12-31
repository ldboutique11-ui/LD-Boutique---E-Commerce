export const STORE = {
  name: 'LD Boutique',
  tagline: 'Readymade ethnic & fusion wear for every woman',
  phone: '9978442998',
  phone2: '9974399432',
  whatsapp: '919978442998',
  email: 'ldboutique11@gmail.com',
  instagram: 'ld_boutique_official',
  instagramUrl: 'https://www.instagram.com/ld_boutique_official/',
  addressLines: [
    'GF-02, Sky Heights',
    'Opp. Sanjivani Hospital, Near Bansal Mall',
    'Tarsali – Danteshwar Ring Road',
    'Vadodara, Gujarat 390009',
  ],
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Sky+Heights+Opp+Sanjivani+Hospital+Tarsali+Danteshwar+Ring+Road+Vadodara',
};

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];

export const ORDER_STATUSES = [
  { key: 'pending', label: 'Order Received', short: 'Received' },
  { key: 'confirmed', label: 'Order Confirmed', short: 'Confirmed' },
  { key: 'shipped', label: 'Couriered – In Transit', short: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for Delivery', short: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered', short: 'Delivered' },
];
export const statusLabel = (s) => (s === 'cancelled' ? 'Cancelled' : ORDER_STATUSES.find((x) => x.key === s)?.label || s);
