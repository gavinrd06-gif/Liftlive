import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Booking, UserProfile } from '@/types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ── Auth helpers ─────────────────────────────────────────────────────────────

export async function signUp(email: string, password: string, fullName: string) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

// ── Profile helpers ──────────────────────────────────────────────────────────

export async function getProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    phone: data.phone ?? undefined,
    avatarUrl: data.avatar_url ?? undefined,
    planId: data.plan_id ?? undefined,
    planName: data.plan_name ?? undefined,
    planExpiry: data.plan_expiry ?? undefined,
  };
}

export async function updateProfile(
  userId: string,
  updates: Partial<{ fullName: string; phone: string; avatarUrl: string }>
) {
  return supabase
    .from('profiles')
    .update({
      full_name: updates.fullName,
      phone: updates.phone,
      avatar_url: updates.avatarUrl,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
}

// ── Booking helpers ──────────────────────────────────────────────────────────

export async function createBooking(
  booking: Omit<Booking, 'id' | 'createdAt'>
): Promise<{ data: Booking | null; error: string | null }> {
  const { data, error } = await supabase
    .from('bookings')
    .insert({
      user_id: booking.userId,
      service_id: booking.serviceId,
      service_name: booking.serviceName,
      appointment_date: booking.date,
      appointment_time: booking.time,
      patient_name: booking.patientName,
      patient_phone: booking.patientPhone,
      notes: booking.notes ?? null,
      status: booking.status,
    })
    .select()
    .single();

  if (error) return { data: null, error: error.message };

  return {
    data: {
      id: data.id,
      userId: data.user_id,
      serviceId: data.service_id,
      serviceName: data.service_name,
      date: data.appointment_date,
      time: data.appointment_time,
      patientName: data.patient_name,
      patientPhone: data.patient_phone,
      notes: data.notes ?? undefined,
      status: data.status,
      createdAt: data.created_at,
    },
    error: null,
  };
}

export async function getUserBookings(userId: string): Promise<Booking[]> {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .order('appointment_date', { ascending: true });

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    userId: row.user_id,
    serviceId: row.service_id,
    serviceName: row.service_name,
    date: row.appointment_date,
    time: row.appointment_time,
    patientName: row.patient_name,
    patientPhone: row.patient_phone,
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function getUpcomingBooking(userId: string): Promise<Booking | null> {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .gte('appointment_date', today)
    .in('status', ['pending', 'confirmed'])
    .order('appointment_date', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    userId: data.user_id,
    serviceId: data.service_id,
    serviceName: data.service_name,
    date: data.appointment_date,
    time: data.appointment_time,
    patientName: data.patient_name,
    patientPhone: data.patient_phone,
    notes: data.notes ?? undefined,
    status: data.status,
    createdAt: data.created_at,
  };
}

export async function cancelBooking(bookingId: string) {
  return supabase
    .from('bookings')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', bookingId);
}
