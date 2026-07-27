export type OrderStatus = 'Received' | 'Evaluating' | 'Proposed' | 'Accepted';

export interface Order {
  id: string;
  clientName: string;
  clientPhone: string;
  carMake: string;
  carModel: string;
  cylinderCount: string;
  serviceType: string;
  specialNotes: string;
  latitude: number;
  longitude: number;
  address: string;
  status: OrderStatus;
  proposedPrice?: number;
  createdAt: string;
}

export interface ServiceOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  basePriceEstimate: string;
}

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  gradient: string;
}
