import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS } from '@/constants/theme';
import { SERVICES } from '@/constants/services';
import { getUpcomingBooking, supabase } from '@/lib/supabase';
import { Booking } from '@/types';

const { width } = Dimensions.get('window');

const STATS = [
  { value: '500+', label: 'Patients' },
  { value: '15+', label: 'Years Exp.' },
  { value: '4.9★', label: 'Rating' },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatBookingDate(dateStr: string) {
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (date.getTime() === today.getTime()) return 'Today';
  if (date.getTime() === tomorrow.getTime()) return 'Tomorrow';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function HomeScreen() {
  const [userName, setUserName] = useState('');
  const [upcomingBooking, setUpcomingBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const nameMeta = user.user_metadata?.full_name as string | undefined;
      const firstName = nameMeta?.split(' ')[0] ?? user.email?.split('@')[0] ?? '';
      setUserName(firstName);
      const booking = await getUpcomingBooking(user.id);
      setUpcomingBooking(booking);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accent}
          />
        }
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {getGreeting()}{userName ? `, ${userName}` : ''}
            </Text>
            <Text style={styles.subGreeting}>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          </View>
          <TouchableOpacity style={styles.notifButton} activeOpacity={0.7}>
            <Ionicons name="notifications-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* ── Hero Card ── */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>Bentonville, AR</Text>
          </View>
          <Text style={styles.heroTitle}>Dr. Matthew{'\n'}Tonymon, DC</Text>
          <Text style={styles.heroSubtitle}>
            Chiropractic care & wellness coaching for a pain-free, active life.
          </Text>
          <TouchableOpacity
            style={styles.heroButton}
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/book')}
          >
            <Text style={styles.heroButtonText}>Book a Visit</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
          </TouchableOpacity>
          {/* Decorative circle */}
          <View style={styles.heroCircle} />
        </View>

        {/* ── Services ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Our Services</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/book')}>
            <Text style={styles.sectionLink}>View all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.servicesScroll}
        >
          {SERVICES.map((service) => (
            <TouchableOpacity
              key={service.id}
              style={styles.serviceCard}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/book')}
            >
              <Text style={styles.serviceIcon}>{service.icon}</Text>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceDuration}>{service.duration} min</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Next Appointment ── */}
        <Text style={styles.sectionTitle}>Next Appointment</Text>

        {loading ? (
          <ActivityIndicator color={COLORS.accent} style={{ marginTop: 12 }} />
        ) : upcomingBooking ? (
          <View style={styles.appointmentCard}>
            <View style={styles.appointmentLeft}>
              <View style={styles.appointmentDot} />
              <View>
                <Text style={styles.appointmentService}>{upcomingBooking.serviceName}</Text>
                <Text style={styles.appointmentDate}>
                  {formatBookingDate(upcomingBooking.date)} · {upcomingBooking.time}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        upcomingBooking.status === 'confirmed'
                          ? COLORS.successMuted
                          : COLORS.accentMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          upcomingBooking.status === 'confirmed'
                            ? COLORS.success
                            : COLORS.accent,
                      },
                    ]}
                  >
                    {upcomingBooking.status.charAt(0).toUpperCase() +
                      upcomingBooking.status.slice(1)}
                  </Text>
                </View>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </View>
        ) : (
          <View style={styles.emptyAppointment}>
            <Ionicons name="calendar-outline" size={32} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No upcoming appointments</Text>
            <TouchableOpacity
              style={styles.bookNowButton}
              onPress={() => router.push('/(tabs)/book')}
            >
              <Text style={styles.bookNowText}>Book Now</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Stats ── */}
        <View style={styles.statsRow}>
          {STATS.map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* ── AI Coach Promo ── */}
        <TouchableOpacity
          style={styles.coachPromo}
          activeOpacity={0.85}
          onPress={() => router.push('/(tabs)/coach')}
        >
          <View style={styles.coachPromoLeft}>
            <Text style={styles.coachPromoEmoji}>🤖</Text>
            <View>
              <Text style={styles.coachPromoTitle}>AI Health Coach</Text>
              <Text style={styles.coachPromoSub}>
                Ask me anything about your spine & wellness
              </Text>
            </View>
          </View>
          <Ionicons name="arrow-forward-circle" size={28} color={COLORS.accent} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { paddingBottom: 32 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  greeting: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 22,
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subGreeting: {
    fontFamily: FONTS.figtree,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  notifButton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Hero
  heroCard: {
    marginHorizontal: SPACING.md,
    marginVertical: SPACING.md,
    backgroundColor: COLORS.elevated,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accentMuted,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  heroBadgeText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 11,
    color: COLORS.accent,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 30,
    color: COLORS.textPrimary,
    lineHeight: 36,
    letterSpacing: -0.5,
    marginBottom: SPACING.sm,
  },
  heroSubtitle: {
    fontFamily: FONTS.figtree,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.lg,
    maxWidth: '75%',
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    gap: 6,
  },
  heroButtonText: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 14,
    color: COLORS.white,
  },
  heroCircle: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 30,
    borderColor: 'rgba(212, 98, 42, 0.08)',
  },

  // Section headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 18,
    color: COLORS.textPrimary,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    letterSpacing: -0.2,
  },
  sectionLink: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 13,
    color: COLORS.accent,
  },

  // Services
  servicesScroll: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    paddingBottom: SPACING.lg,
  },
  serviceCard: {
    width: 110,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  serviceIcon: { fontSize: 28 },
  serviceName: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 12,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  serviceDuration: {
    fontFamily: FONTS.figtree,
    fontSize: 11,
    color: COLORS.textMuted,
  },

  // Appointment
  appointmentCard: {
    marginHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  appointmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  appointmentDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.accent,
  },
  appointmentService: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  appointmentDate: {
    fontFamily: FONTS.figtree,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 6,
  },
  statusText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 11,
  },
  emptyAppointment: {
    marginHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  emptyText: {
    fontFamily: FONTS.figtree,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  bookNowButton: {
    backgroundColor: COLORS.accentMuted,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  bookNowText: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 13,
    color: COLORS.accent,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 20,
    color: COLORS.accent,
    letterSpacing: -0.3,
  },
  statLabel: {
    fontFamily: FONTS.figtree,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // Coach promo
  coachPromo: {
    marginHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  coachPromoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  coachPromoEmoji: { fontSize: 28 },
  coachPromoTitle: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  coachPromoSub: {
    fontFamily: FONTS.figtree,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    maxWidth: 200,
  },
});
