import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '@/constants/theme';
import { PLANS } from '@/constants/plans';
import { openStripeCheckout } from '@/lib/stripe';
import { supabase } from '@/lib/supabase';
import { Plan } from '@/types';

type BillingCycle = 'monthly' | 'annual';

function BillingToggle({
  cycle,
  onChange,
}: {
  cycle: BillingCycle;
  onChange: (c: BillingCycle) => void;
}) {
  return (
    <View style={styles.toggleWrapper}>
      <TouchableOpacity
        style={[styles.toggleOption, cycle === 'monthly' && styles.toggleOptionActive]}
        onPress={() => onChange('monthly')}
        activeOpacity={0.8}
      >
        <Text style={[styles.toggleText, cycle === 'monthly' && styles.toggleTextActive]}>
          Monthly
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.toggleOption, cycle === 'annual' && styles.toggleOptionActive]}
        onPress={() => onChange('annual')}
        activeOpacity={0.8}
      >
        <Text style={[styles.toggleText, cycle === 'annual' && styles.toggleTextActive]}>
          Annual
        </Text>
        <View style={styles.saveBadge}>
          <Text style={styles.saveBadgeText}>Save 20%</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

function PlanCard({
  plan,
  cycle,
  onSubscribe,
  loading,
}: {
  plan: Plan;
  cycle: BillingCycle;
  onSubscribe: (plan: Plan) => void;
  loading: boolean;
}) {
  const price = cycle === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
  const appts =
    plan.appointmentsPerMonth === 'unlimited'
      ? 'Unlimited'
      : `${plan.appointmentsPerMonth} per month`;

  return (
    <View style={[styles.planCard, plan.highlighted && styles.planCardHighlighted]}>
      {plan.highlighted && (
        <View style={styles.popularBadge}>
          <Ionicons name="star" size={10} color={COLORS.background} />
          <Text style={styles.popularText}>Most Popular</Text>
        </View>
      )}

      <View style={styles.planHeader}>
        <Text style={[styles.planName, plan.highlighted && styles.planNameHighlighted]}>
          {plan.name}
        </Text>
        <View style={styles.priceRow}>
          <Text style={[styles.planPrice, plan.highlighted && styles.planPriceHighlighted]}>
            ${price}
          </Text>
          <Text style={styles.pricePer}>/mo</Text>
        </View>
        {cycle === 'annual' && (
          <Text style={styles.annualNote}>
            Billed ${price * 12}/year · Save ${(plan.monthlyPrice - price) * 12}/yr
          </Text>
        )}
      </View>

      <View style={styles.apptChip}>
        <Ionicons name="calendar-outline" size={13} color={COLORS.accent} />
        <Text style={styles.apptChipText}>{appts} appointments</Text>
        {plan.includesCoaching && (
          <>
            <View style={styles.apptDivider} />
            <Ionicons name="chatbubble-ellipses-outline" size={13} color={COLORS.accent} />
            <Text style={styles.apptChipText}>AI Coaching</Text>
          </>
        )}
      </View>

      <View style={styles.featuresList}>
        {plan.features.map((feature) => (
          <View key={feature} style={styles.featureRow}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
            <Text style={styles.featureText}>{feature}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.subscribeButton, plan.highlighted && styles.subscribeButtonHighlighted]}
        onPress={() => onSubscribe(plan)}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator size="small" color={COLORS.white} />
        ) : (
          <>
            <Text
              style={[
                styles.subscribeText,
                plan.highlighted && styles.subscribeTextHighlighted,
              ]}
            >
              Get Started
            </Text>
            <Ionicons
              name="arrow-forward"
              size={16}
              color={plan.highlighted ? COLORS.white : COLORS.accent}
            />
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

export default function PlansScreen() {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);

  const handleSubscribe = async (plan: Plan) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert(
        'Sign in required',
        'Please sign in to subscribe to a plan.',
        [{ text: 'OK' }]
      );
      return;
    }

    const priceId =
      cycle === 'monthly' ? plan.stripeMonthlyPriceId : plan.stripeAnnualPriceId;

    setLoadingPlanId(plan.id);
    const { success, error } = await openStripeCheckout(priceId, user.id);
    setLoadingPlanId(null);

    if (!success && error) {
      Alert.alert('Checkout unavailable', error);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Membership Plans</Text>
          <Text style={styles.headerSub}>
            Choose the plan that fits your wellness journey
          </Text>
        </View>

        {/* Billing Toggle */}
        <BillingToggle cycle={cycle} onChange={setCycle} />

        {/* Plan Cards */}
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            cycle={cycle}
            onSubscribe={handleSubscribe}
            loading={loadingPlanId === plan.id}
          />
        ))}

        {/* Guarantee note */}
        <View style={styles.guaranteeRow}>
          <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.textMuted} />
          <Text style={styles.guaranteeText}>
            Cancel anytime · Secure billing via Stripe · No hidden fees
          </Text>
        </View>

        {/* Dr. note */}
        <View style={styles.drNote}>
          <Text style={styles.drNoteEmoji}>👨‍⚕️</Text>
          <Text style={styles.drNoteText}>
            "I'm committed to making quality chiropractic care accessible. Each plan is designed
            around what my patients actually need."
          </Text>
          <Text style={styles.drNoteName}>— Dr. Matthew Tonymon, DC</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },

  // Header
  header: {
    marginBottom: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  headerTitle: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 26,
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  headerSub: {
    fontFamily: FONTS.figtree,
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  // Billing Toggle
  toggleWrapper: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    padding: 4,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleOption: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  toggleOptionActive: { backgroundColor: COLORS.elevated },
  toggleText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  toggleTextActive: {
    color: COLORS.textPrimary,
    fontFamily: FONTS.figtreeSemiBold,
  },
  saveBadge: {
    backgroundColor: COLORS.accentMuted,
    borderRadius: RADIUS.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  saveBadgeText: {
    fontFamily: FONTS.figtreeBold,
    fontSize: 10,
    color: COLORS.accent,
  },

  // Plan Card
  planCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  planCardHighlighted: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.elevated,
  },
  popularBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    marginBottom: SPACING.sm,
  },
  popularText: {
    fontFamily: FONTS.figtreeBold,
    fontSize: 11,
    color: COLORS.background,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  planHeader: { marginBottom: SPACING.md },
  planName: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 20,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  planNameHighlighted: { color: COLORS.accentLight },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  planPrice: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 40,
    color: COLORS.textPrimary,
    lineHeight: 44,
    letterSpacing: -1,
  },
  planPriceHighlighted: { color: COLORS.accent },
  pricePer: {
    fontFamily: FONTS.figtree,
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  annualNote: {
    fontFamily: FONTS.figtree,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },

  // Appointment chip
  apptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accentMuted,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    flexWrap: 'wrap',
  },
  apptChipText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 12,
    color: COLORS.accent,
  },
  apptDivider: {
    width: 1,
    height: 12,
    backgroundColor: COLORS.accentBorder,
  },

  // Features
  featuresList: { gap: SPACING.sm, marginBottom: SPACING.lg },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  featureText: {
    fontFamily: FONTS.figtree,
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },

  // Subscribe button
  subscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm + 4,
    borderWidth: 1.5,
    borderColor: COLORS.accent,
    backgroundColor: 'transparent',
  },
  subscribeButtonHighlighted: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  subscribeText: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 15,
    color: COLORS.accent,
  },
  subscribeTextHighlighted: { color: COLORS.white },

  // Footer
  guaranteeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  guaranteeText: {
    fontFamily: FONTS.figtree,
    fontSize: 12,
    color: COLORS.textMuted,
    flex: 1,
    flexWrap: 'wrap',
  },

  // Dr. note
  drNote: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  drNoteEmoji: { fontSize: 32 },
  drNoteText: {
    fontFamily: FONTS.frauncesItalic,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  drNoteName: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
});
