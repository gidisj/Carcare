import { ServiceOption, PromoBanner, Order } from './types';

export const OMAN_PHONE_PREFIX = '+968';
export const OFFICIAL_WHATSAPP_NUMBER = '+96879942007';

export const CAR_MAKES = [
  'Toyota',
  'Nissan',
  'Hyundai',
  'Chevrolet',
  'Ford',
  'BMW',
  'Mercedes-Benz',
  'Lexus',
  'Honda',
  'Kia',
  'GMC',
  'Jeep',
  'Audi',
  'Porsche',
  'Mazda',
  'Mitsubishi',
  'Land Rover',
  'Tesla'
];

export const CAR_MODELS_MAP: Record<string, string[]> = {
  'Toyota': ['Camry', 'Corolla', 'Land Cruiser', 'Hilux', 'Avalon', 'RAV4', 'Prado', 'Yaris', 'Fortuner'],
  'Nissan': ['Patrol', 'Altima', 'Sunny', 'Pathfinder', 'X-Trail', 'Maxima', 'Navara'],
  'Hyundai': ['Elantra', 'Sonata', 'Tucson', 'Santa Fe', 'Accent', 'Creta', 'Palisade'],
  'Chevrolet': ['Tahoe', 'Silverado', 'Malibu', 'Captiva', 'Cruze', 'Trailblazer'],
  'Ford': ['F-150', 'Mustang', 'Explorer', 'Edge', 'Ranger', 'Expedition'],
  'BMW': ['3 Series', '5 Series', '7 Series', 'X5', 'X6', 'X3', 'i8'],
  'Mercedes-Benz': ['C-Class', 'E-Class', 'S-Class', 'G-Class', 'GLE', 'GLC', 'A-Class'],
  'Lexus': ['LX570', 'LS460', 'RX350', 'ES350', 'IS300', 'GX460'],
  'Honda': ['Accord', 'Civic', 'CR-V', 'Pilot', 'City', 'HR-V'],
  'Kia': ['Sportage', 'Optima', 'Sorento', 'Cerato', 'Pegas', 'Telluride'],
  'GMC': ['Sierra', 'Yukon', 'Acadia', 'Terrain'],
  'Jeep': ['Grand Cherokee', 'Wrangler', 'Cherokee', 'Compass', 'Gladiator'],
  'Audi': ['A4', 'A6', 'Q7', 'Q5', 'e-tron', 'R8'],
  'Porsche': ['Cayenne', 'Macan', 'Panamera', '911 Carrera', 'Taycan'],
  'Mazda': ['Mazda 6', 'CX-5', 'CX-9', 'Mazda 3', 'CX-30'],
  'Mitsubishi': ['Pajero', 'Lancer', 'Outlander', 'ASX', 'L200', 'Montero Sport'],
  'Land Rover': ['Range Rover', 'Defender', 'Discovery', 'Range Rover Sport', 'Evoque'],
  'Tesla': ['Model S', 'Model 3', 'Model X', 'Model Y']
};

export const CYLINDER_OPTIONS = [
  '4 Cylinders',
  '6 Cylinders',
  '8 Cylinders',
  '12 Cylinders',
  'Electric/EV'
];

export const SERVICES: ServiceOption[] = [
  {
    id: 'oil_change',
    title: 'Premium Oil & Filter Change',
    description: 'Fully synthetic oil replacement, premium filter, and 15-point health check at your doorstep.',
    icon: 'fa-oil-can',
    basePriceEstimate: 'OMR 15 - 45'
  },
  {
    id: 'battery_service',
    title: 'Battery Diagnostics & Replacement',
    description: 'On-site battery health testing, jump-start, or replacement with 1-year warranty.',
    icon: 'fa-car-battery',
    basePriceEstimate: 'OMR 25 - 60'
  },
  {
    id: 'tire_replacement',
    title: 'Mobile Tire Fitting & Balancing',
    description: 'Tire replacement, puncture repair, and digital pressure balancing at your location.',
    icon: 'fa-circle-notch',
    basePriceEstimate: 'OMR 30 - 120'
  },
  {
    id: 'brake_service',
    title: 'Brake Pads & Disc Replacement',
    description: 'Squeak elimination, premium brake pad replacement, and fluid top-up.',
    icon: 'fa-ring',
    basePriceEstimate: 'OMR 20 - 55'
  }
];

export const PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'promo1',
    title: '20% OFF First Full Service',
    subtitle: 'Use code AUTOCARE20 on your first booking in Muscat or Sohar.',
    badge: 'NEW CLIENTS',
    gradient: 'from-teal-900 to-slate-900'
  },
  {
    id: 'promo2',
    title: 'Workplace Service Special',
    subtitle: 'We service your car while you work. No hassle, no time wasted.',
    badge: 'CONVENIENCE',
    gradient: 'from-amber-950 to-slate-900'
  },
  {
    id: 'promo3',
    title: 'Oman National Day Offer',
    subtitle: 'Free 25-point computer diagnostics with any premium oil change.',
    badge: 'LIMITED TIME',
    gradient: 'from-cyan-950 to-slate-900'
  }
];

// Initial mock orders to populate the admin dashboard and demonstrate functionality
export const INITIAL_ORDERS: Order[] = [
  {
    id: 'AC-9821',
    clientName: 'Ahmed Al-Balushi',
    clientPhone: '91234567',
    carMake: 'Toyota',
    carModel: 'Land Cruiser',
    cylinderCount: '8 Cylinders',
    serviceType: 'Premium Oil & Filter Change',
    specialNotes: 'Please bring 5W-30 fully synthetic oil. Parked in the basement of Muscat Grand Mall.',
    latitude: 23.5859,
    longitude: 58.3829,
    address: 'Muscat Grand Mall, Al Khuwair, Muscat, Oman',
    status: 'Received',
    createdAt: new Date(Date.now() - 15 * 60000).toISOString() // 15 mins ago
  },
  {
    id: 'AC-7742',
    clientName: 'Fatma Al-Sadi',
    clientPhone: '98765432',
    carMake: 'Lexus',
    carModel: 'RX350',
    cylinderCount: '6 Cylinders',
    serviceType: 'Battery Diagnostics & Replacement',
    specialNotes: 'Car won\'t start. Battery seems completely dead. Need urgent replacement.',
    latitude: 23.6100,
    longitude: 58.5400,
    address: 'Muttrah Corniche, near Fish Market, Muscat',
    status: 'Evaluating',
    createdAt: new Date(Date.now() - 45 * 60000).toISOString() // 45 mins ago
  },
  {
    id: 'AC-3310',
    clientName: 'Salim Al-Harthy',
    clientPhone: '95551234',
    carMake: 'Tesla',
    carModel: 'Model Y',
    cylinderCount: 'Electric/EV',
    serviceType: 'Mobile Tire Fitting & Balancing',
    specialNotes: 'Rear right tire has a slow puncture. Please inspect and patch or replace.',
    latitude: 23.5900,
    longitude: 58.4100,
    address: 'Shatti Al Qurum, Street 22, Villa 14B',
    status: 'Proposed',
    proposedPrice: 45,
    createdAt: new Date(Date.now() - 120 * 60000).toISOString() // 2 hours ago
  }
];

// Mock locations in Oman for random generation
export const OMAN_LOCATIONS = [
  { address: 'Al Mouj Muscat, Sector 4, Street 12, Villa 9', lat: 23.6242, lng: 58.2612 },
  { address: 'Al Khuwair South, Block 33, near Jasmine Complex', lat: 23.5882, lng: 58.4215 },
  { address: 'Azaiba North, Way 1822, Building 450', lat: 23.6011, lng: 58.3421 },
  { address: 'Qurum Heights, Street 4, near Rose Garden', lat: 23.6194, lng: 58.4821 },
  { address: 'Mawaleh South, near City Centre Muscat', lat: 23.5922, lng: 58.2491 },
  { address: 'Sohar Port Road, near Safeer Mall, Sohar', lat: 24.3461, lng: 56.7122 }
];
