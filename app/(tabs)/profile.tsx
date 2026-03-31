import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS } from '@/constants/theme';
import { getProfile, signOut, supabase } from '@/lib/supabase';
import { openCustomerPortal } from '@/lib/stripe';
import { UserProfile } from '@/types';

type SettingsItemProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  showArrow?: boolean;
};

function SettingsItem({
  icon,
  label,
  value,
  onPress,
  destructive = false,
  showArrow = true,
}: SettingsItemProps) {
  return (
    <TouchableOpacity
      style={styles.settingsItem}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View
        style={[
          styles.settingsIcon,
          destructive && styles.settingsIconDestructive,
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={destructive ? COLORS.error : COLORS.textSecondary}
        />
      </View>
      <View style={styles.settingsLabelRow}>
        <Text style={[styles.settingsLabel, destructive && styles.settingsLabelDestructive]}>
          {label}
        </Text>
        {value && <Text style={styles.settingsValue}>{value}</Text>}
      </View>
      {showArrow && onPress && (
        <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
      )}
    </TouchableOpacity>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function Divider() {
  return <View style={styles.divider} />;
}

export default function ProfileScreen() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  const loadProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const p = await getProfile(user.id);
      setProfile(p);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSignOut = async () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          setSigningOut(true);
          await signOut();
          setSigningOut(false);
          // In a full auth flow, navigate to sign-in screen here
          router.replace('/(tabs)');
        },
      },
    ]);
  };

  const handleManagePlan = async () => {
    if (!profile?.id) return;
    const { success, error } = await openCustomerPortal(profile.id);
    if (!success && error) {
      Alert.alert('Unavailable', error);
    }
  };

  const initials = profile?.fullName
    ? profile.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?';

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.screenHeader}>
          <Text style={styles.screenTitle}>Profile</Text>
        </View>

        {/* Avatar + Name */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{profile?.fullName ?? 'Guest User'}</Text>
          <Text style={styles.userEmail}>{profile?.email ?? ''}</Text>
          {profile?.planName && (
            <View style={styles.planBadge}>
              <Ionicons name="star" size={11} color={COLORS.accent} />
              <Text style={styles.planBadgeText}>{profile.planName} Member</Text>
            </View>
          )}
        </View>

        {/* Account */}
        <SectionHeader title="Account" />
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="person-outline"
            label="Edit Profile"
            onPress={() => Alert.alert('Coming soon', 'Edit profile is coming in a future update.')}
          />
          <Divider />
          <SettingsItem
            icon="calendar-outline"
            label="My Bookings"
            onPress={() => router.push('/(tabs)/book')}
          />
          <Divider />
          <SettingsItem
            icon="card-outline"
            label="Manage Subscription"
            value={profile?.planName ?? 'No plan'}
            onPress={handleManagePlan}
          />
        </View>

        {/* Preferences */}
        <SectionHeader title="Preferences" />
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="notifications-outline"
            label="Notifications"
            onPress={() =>
              Alert.alert('Coming soon', 'Notification settings coming in a future update.')
            }
          />
          <Divider />
          <SettingsItem
            icon="moon-outline"
            label="Appearance"
            value="Dark"
            showArrow={false}
          />
        </View>

        {/* Support */}
        <SectionHeader title="Support" />
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="help-circle-outline"
            label="Help & FAQ"
            onPress={() => Alert.alert('Help', 'Contact us at support@liftlive.app')}
          />
          <Divider />
          <SettingsItem
            icon="document-text-outline"
            label="Privacy Policy"
            onPress={() => Alert.alert('Privacy Policy', 'Visit liftlive.app/privacy')}
          />
          <Divider />
          <SettingsItem
            icon="receipt-outline"
            label="Terms of Service"
            onPress={() => Alert.alert('Terms', 'Visit liftlive.app/terms')}
          />
        </View>

        {/* Dr. Tonymon Info */}
        <SectionHeader title="Your Practitioner" />
        <View style={styles.drCard}>
          <View style={styles.drAvatarCircle}>
            <Text style={styles.drAvatarText}>MT</Text>
          </View>
          <View style={styles.drInfo}>
            <Text style={styles.drName}>Dr. Matthew Tonymon, DC</Text>
            <Text style={styles.drLocation}>
              <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
              {'  '}Bentonville, AR
            </Text>
            <View style={styles.drTagsRow}>
              {['Chiropractic', 'Sports', 'Wellness'].map((tag) => (
                <View key={tag} style={styles.drTag}>
                  <Text style={styles.drTagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Sign out */}
        <SectionHeader title="" />
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="log-out-outline"
            label={signingOut ? 'Signing out…' : 'Sign Out'}
            destructive
            onPress={handleSignOut}
          />
        </View>

        {/* App version */}
        <Text style={styles.versionText}>LiftLive v1.0.0 · Built for Dr. Tonymon</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { paddingBottom: SPACING.xxl },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },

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

  // Avatar
  avatarSection: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    gap: SPACING.xs,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.accentMuted,
    borderWidth: 2,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  avatarInitials: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 28,
    color: COLORS.accent,
  },
  userName: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 20,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  userEmail: {
    fontFamily: FONTS.figtree,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accentMuted,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    marginTop: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  planBadgeText: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 12,
    color: COLORS.accent,
  },

  // Section header
  sectionHeader: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
  },

  // Settings group
  settingsGroup: {
    marginHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    gap: SPACING.sm,
  },
  settingsIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIconDestructive: {
    backgroundColor: COLORS.errorMuted,
  },
  settingsLabelRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingsLabel: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  settingsLabelDestructive: { color: COLORS.error },
  settingsValue: {
    fontFamily: FONTS.figtree,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: SPACING.md + 34 + SPACING.sm,
  },

  // Dr. card
  drCard: {
    marginHorizontal: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  drAvatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.elevated,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  drAvatarText: {
    fontFamily: FONTS.frauncesBold,
    fontSize: 18,
    color: COLORS.textSecondary,
  },
  drInfo: { flex: 1, gap: 4 },
  drName: {
    fontFamily: FONTS.figtreeSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  drLocation: {
    fontFamily: FONTS.figtree,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  drTagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  drTag: {
    backgroundColor: COLORS.elevated,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  drTagText: {
    fontFamily: FONTS.figtreeMedium,
    fontSize: 11,
    color: COLORS.textSecondary,
  },

  // Version
  versionText: {
    fontFamily: FONTS.figtree,
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
  },
});
