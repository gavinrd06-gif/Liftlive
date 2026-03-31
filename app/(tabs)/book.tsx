import { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '@/constants/theme';
import { SERVICES, TIME_SLOTS } from '@/constants/services';
import { createBooking, supabase } from '@/lib/supabase';
import { BookingFormState, BookingStep, Service } from '@/types';

// ── Step Indicator ─────────────────────────────────────────────────────────

function StepIndicator({ step, total }: { step: BookingStep; total: number }) {
  return (
    <View style={styles.stepRow}>
      {Array.from({ length: total }, (_, i) => i + 1).map((s) => (
        <View key={s} style={styles.stepItem}>
          <View
            style={[
              styles.stepDot,
              s < step && styles.stepDotDone,
              s === step && styles.stepDotActive,
            ]}
          >
            {s < step ? (
              <Ionicons name="checkmark" size={12} color={COLORS.white} />
            ) : (
              <Text style={[styles.stepNum, s === step && styles.stepNumActive]}>{s}</Text>
            )}
          </View>
          {s < total && (
            <View style={[styles.stepLine, s < step && styles.stepLineDone]} />
          )}
        </View>
      ))}
    </View>
  );
}

// ── Mini Calendar ──────────────────────────────────────────────────────────

function MiniCalendar({
  selectedDate,
  onSelect,
}: {
  selectedDate: string | null;
  onSelect: (date: string) => void;
}) {
  const [viewDate, setViewDate] = useState(new Date());
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <View style={styles.calendar}>
      <View style={styles.calHeader}>
        <TouchableOpacity onPress={prevMonth} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.calMonth}>{monthName}</Text>
        <TouchableOpacity onPress={nextMonth} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.calDayNames}>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <Text key={d} style={styles.calDayName}>{d}</Text>
        ))}
      </View>

      <View style={styles.calGrid}>
        {cells.map((day, i) => {
          if (!day) return <View key={`empty-${i}`} style={styles.calCell} />;

          const cellDate = new Date(year, month, day);
          cellDate.setHours(0, 0, 0, 0);
          const isPast = cellDate < today;
          const isWeekend = cellDate.getDay() === 0 || cellDate.getDay() === 6;
          const disabled = isPast || isWeekend;

          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isSelected = selectedDate === dateStr;

          return (
            <TouchableOpacity
              key={dateStr}
              style={[
                styles.calCell,
                isSelected && styles.calCellSelected,
                disabled && styles.calCellDisabled,
              ]}
              onPress={() => !disabled && onSelect(dateStr)}
              disabled={disabled}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.calDay,
                  isSelected && styles.calDaySelected,
                  disabled && styles.calDayDisabled,
                ]}
              >
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────

const INITIAL_STATE: BookingFormState = {
  service: null,
  date: null,
  time: null,
  patientName: '',
  patientPhone: '',
  notes: '',
};

export default function BookScreen() {
  const [step, setStep] = useState<BookingStep>(1);
  const [form, setForm] = useState<BookingFormState>(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const canAdvance = useCallback(() => {
    if (step === 1) return !!form.service;
    if (step === 2) return !!form.date && !!form.time;
    if (step === 3) return form.patientName.trim().length > 1 && form.patientPhone.trim().length >= 10;
    return true;
  }, [step, form]);

  const handleNext = () => {
    if (step < 4) setStep((s) => (s + 1) as BookingStep);
  };

  const handleBack = () => {
    if (step > 1) setStep((s) => (s - 1) as BookingStep);
  };

  const handleConfirm = async () => {
    if (!form.service || !form.date || !form.time) return;
    setSubmitting(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to book an appointment.');
      setSubmitting(false);
      return;
    }

    const { error } = await createBooking({
      userId: user.id,
      serviceId: form.service.id,
      serviceName: form.service.name,
      date: form.date,
      time: form.time,
      patientName: form.patientName,
      patientPhone: form.patientPhone,
      notes: form.notes || undefined,
      status: 'pending',
    });

    setSubmitting(false);

    if (error) {
      Alert.alert('Booking failed', error);
    } else {
      setConfirmed(true);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_STATE);
    setStep(1);
    setConfirmed(false);
  };

  if (confirmed) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.confirmScreen}>
          <View style={styles.confirmIcon}>
            <Ionicons name="checkmark-circle" size={64} color={COLORS.success} />
          </View>
          <Text style={styles.confirmTitle}>Booking Confirmed!</Text>
          <Text style={styles.confirmSub}>
            Your appointment for{' '}
            <Text style={{ color: COLORS.accent }}>{form.service?.name}</Text>
            {'\n'}on {form.date} at {form.time} has been submitted.
          </Text>
          <Text style={styles.confirmNote}>
            Dr. Tonymon's office will confirm within 24 hours.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={handleReset}>
            <Text style={styles.primaryButtonText}>Book Another</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.screenHeader}>
          <Text style={styles.screenTitle}>Book Appointment</Text>
          <Text style={styles.screenSub}>Step {step} of 4</Text>
        </View>

        <StepIndicator step={step} total={4} />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Step 1: Service Picker ── */}
          {step === 1 && (
            <View>
              <Text style={styles.stepHeading}>Choose a Service</Text>
              <View style={styles.serviceGrid}>
                {SERVICES.map((service: Service) => {
                  const selected = form.service?.id === service.id;
                  return (
                    <TouchableOpacity
                      key={service.id}
                      style={[styles.serviceItem, selected && styles.serviceItemSelected]}
                      onPress={() => setForm((f) => ({ ...f, service }))}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.serviceItemIcon}>{service.icon}</Text>
                      <Text style={[styles.serviceItemName, selected && styles.serviceItemNameSel]}>
                        {service.name}
                      </Text>
                      <Text style={styles.serviceItemDuration}>{service.duration} min</Text>
                      {selected && (
                        <View style={styles.checkBadge}>
                          <Ionicons name="checkmark-circle" size={18} color={COLORS.accent} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── Step 2: Date & Time ── */}
          {step === 2 && (
            <View>
              <Text style={styles.stepHeading}>Pick a Date & Time</Text>
              <MiniCalendar
                selectedDate={form.date}
                onSelect={(date) => setForm((f) => ({ ...f, date, time: null }))}
              />

              {form.date && (
                <>
                  <Text style={styles.timeSectionTitle}>Available Times</Text>
                  <View style={styles.timeGrid}>
                    {TIME_SLOTS.map((slot) => {
                      const selected = form.time === slot;
                      return (
                        <TouchableOpacity
                          key={slot}
                          style={[styles.timeChip, selected && styles.timeChipSelected]}
                          onPress={() => setForm((f) => ({ ...f, time: slot }))}
                          activeOpacity={0.7}
                        >
                          <Text style={[styles.timeChipText, selected && styles.timeChipTextSel]}>
                            {slot}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              )}
            </View>
          )}

          {/* ── Step 3: Patient Info ── */}
          {step === 3 && (
            <View>
              <Text style={styles.stepHeading}>Your Information</Text>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Full Name *</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={form.patientName}
                  onChangeText={(v) => setForm((f) => ({ ...f, patientName: v }))}
                  placeholder="e.g. Alex Johnson"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Phone Number *</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={form.patientPhone}
                  onChangeText={(v) => setForm((f) => ({ ...f, patientPhone: v }))}
                  placeholder="(479) 555-0100"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.fieldLabel}>Notes / Reason for Visit</Text>
                <TextInput
                  style={[styles.fieldInput, styles.fieldTextarea]}
                  value={form.notes}
                  onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
                  placeholder="Describe your main concern (optional)"
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>
            </View>
          )}

          {/* ── Step 4: Review & Confirm ── */}
          {step === 4 && (
            <View>
              <Text style={styles.stepHeading}>Review & Confirm</Text>
              <View style={styles.reviewCard}>
                <ReviewRow icon="fitness" label="Service" value={form.service?.name ?? ''} />
                <Divider />
                <ReviewRow
                  icon="calendar"
                  label="Date"
                  value={
                    form.date
                      ? new Date(form.date + 'T00:00:00').toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                        })
                      : ''
                  }
                />
                <Divider />
                <ReviewRow icon="time" label="Time" value={form.time ?? ''} />
                <Divider />
                <ReviewRow icon="person" label="Name" value={form.patientName} />
                <Divider />
                <ReviewRow icon="call" label="Phone" value={form.patientPhone} />
                {form.notes ? (
                  <>
                    <Divider />
                    <ReviewRow icon="document-text" label="Notes" value={form.notes} />
                  </>
                ) : null}
              </View>

              <View style={styles.secureNote}>
                <Ionicons name="lock-closed" size={14} color={COLORS.textSecondary} />
                <Text style={styles.secureNoteText}>
                  Your information is encrypted and secure
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Navigation Buttons */}
        <View style={styles.navRow}>
          {step > 1 && (
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}
          <View style={{ flex: 1 }} />
          {step < 4 ? (
            <TouchableOpacity
              style={[styles.primaryButton, !canAdvance() && styles.primaryButtonDisabled]}
              onPress={handleNext}
              disabled={!canAdvance()}
            >
              <Text style={styles.primaryButtonText}>Next</Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.primaryButton, submitting && styles.primaryButtonDisabled]}
              onPress={handleConfirm}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>Confirm Booking</Text>
                  <Ionicons name="calendar-outline" size={18} color={COLORS.white} />
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ReviewRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.reviewRow}>
      <Ionicons name={icon} size={16} color={COLORS.accent} style={{ marginTop: 1 }} />
      <View style={styles.reviewRowContent}>
        <Text style={styles.reviewLabel}>{label}</Text>
        <Text style={styles.reviewValue}>{value}</Text>
      </View>
    </View>
  );
}

function Divider() {
  return <View style={styles.reviewDivider} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scrollContent: { padding: SPACING.md, paddingBottom: SPACING.xl },

  // Header
  screenHeader: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  screenTitle: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 24,
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  screenSub: {
    fontFamily: FONTS.figtree,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // Step indicator
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  stepItem: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.elevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  stepDotDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  stepNum: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  stepNumActive: { color: COLORS.white },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: 4,
  },
  stepLineDone: { backgroundColor: COLORS.success },

  // Step content
  stepHeading: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 20,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
    marginBottom: SPACING.md,
  },

  // Step 1: Service grid
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  serviceItem: {
    width: '47%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
    position: 'relative',
  },
  serviceItemSelected: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentMuted,
  },
  serviceItemIcon: { fontSize: 28, marginBottom: 4 },
  serviceItemName: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  serviceItemNameSel: { color: COLORS.accent },
  serviceItemDuration: {
    fontFamily: FONTS.figtree,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  checkBadge: { position: 'absolute', top: 8, right: 8 },

  // Step 2: Calendar
  calendar: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  calMonth: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  calDayNames: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  calDayName: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    width: 36,
    textAlign: 'center',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 4,
  },
  calCell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calCellSelected: { backgroundColor: COLORS.accent },
  calCellDisabled: { opacity: 0.3 },
  calDay: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  calDaySelected: { color: COLORS.white, fontFamily: FONTS.figtreeBold },
  calDayDisabled: { color: COLORS.textMuted },
  timeSectionTitle: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  timeChip: {
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timeChipSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  timeChipText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  timeChipTextSel: { color: COLORS.white },

  // Step 3: Form
  formGroup: { marginBottom: SPACING.md },
  fieldLabel: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  fieldInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    fontFamily: FONTS.figtree,
    fontSize: 15,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fieldTextarea: { minHeight: 90, paddingTop: SPACING.sm + 4 },

  // Step 4: Review
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  reviewRowContent: { flex: 1 },
  reviewLabel: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  reviewValue: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  reviewDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secureNoteText: {
    fontFamily: FONTS.figtree,
    fontSize: 12,
    color: COLORS.textSecondary,
  },

  // Navigation
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  backButtonText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 4,
    gap: 6,
    minWidth: 140,
    justifyContent: 'center',
  },
  primaryButtonDisabled: { opacity: 0.5 },
  primaryButtonText: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 15,
    color: COLORS.white,
  },

  // Confirmation
  confirmScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  confirmIcon: { marginBottom: SPACING.sm },
  confirmTitle: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 26,
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  confirmSub: {
    fontFamily: FONTS.figtree,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  confirmNote: {
    fontFamily: FONTS.figtree,
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
});
