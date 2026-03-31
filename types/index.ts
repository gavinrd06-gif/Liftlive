export type Service = {
  id: string;
  name: string;
  duration: number; // minutes
  description: string;
  icon: string;
};

export type TimeSlot = {
  time: string;
  available: boolean;
};

export type Booking = {
  id: string;
  userId: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  patientName: string;
  patientPhone: string;
  notes?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  createdAt: string;
};

export type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  planId?: string;
  planName?: string;
  planExpiry?: string;
};

export type Plan = {
  id: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number; // per month when billed annually
  appointmentsPerMonth: number | 'unlimited';
  includesCoaching: boolean;
  features: string[];
  stripeMonthlyPriceId: string;
  stripeAnnualPriceId: string;
  highlighted?: boolean;
};

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

export type BookingStep = 1 | 2 | 3 | 4;

export type BookingFormState = {
  service: Service | null;
  date: string | null;
  time: string | null;
  patientName: string;
  patientPhone: string;
  notes: string;
};
