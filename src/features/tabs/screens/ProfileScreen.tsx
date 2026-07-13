import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useGetMeQuery } from '../../auth/auth_services/user_services';

const BG = '#121619';
const CARD = '#1a2228';
const BORDER = '#2d3748';
const GREEN = '#60d3a5';
const AMBER = '#f0a500';
const TEXT = '#ffffff';
const SUBTEXT = '#8b95a1';

// ─── Initials Avatar ───────────────────────────────────────────────────────────

const InitialsAvatar = ({ name }: { name: string }) => {
  const initials = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return (
    <View style={styles.avatarCircle}>
      <Text style={styles.avatarInitials}>{initials}</Text>
    </View>
  );
};

// ─── Settings Row ──────────────────────────────────────────────────────────────

const SettingsRow = ({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
}) => (
  <TouchableOpacity style={styles.settingsRow} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.settingsRowLeft}>
      <View style={styles.settingsIcon}>
        <Ionicons name={icon} size={18} color={SUBTEXT} />
      </View>
      <Text style={styles.settingsLabel}>{label}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color={SUBTEXT} />
  </TouchableOpacity>
);

// ─── Verification Badge ────────────────────────────────────────────────────────

const VerificationBadge = ({ label, status }: { label: string; status: string }) => {
  const isVerified = status === 'approved';
  const isPending = status === 'pending';
  const color = isVerified ? GREEN : isPending ? AMBER : '#f6465d';
  const bg = isVerified
    ? 'rgba(96,211,165,0.12)'
    : isPending
    ? 'rgba(240,165,0,0.12)'
    : 'rgba(246,70,93,0.12)';
  const displayLabel = isVerified ? label : isPending ? 'Under review' : 'Unverified';

  return (
    <View style={[styles.verifiedBadge, { backgroundColor: bg }]}>
      <Ionicons
        name={isVerified ? 'checkmark-circle' : isPending ? 'time' : 'close-circle'}
        size={14}
        color={color}
      />
      <Text style={[styles.verifiedBadgeText, { color }]}>{displayLabel}</Text>
    </View>
  );
};

// ─── Screen ────────────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const router = useRouter();
  const { data: meData, isLoading } = useGetMeQuery();

  const user = meData?.data;
  const verification = user?.verification;
  const limits = verification?.limits;

  const fmtLimit = (n: number) =>
    n >= 1000 ? `$${(n / 1000).toFixed(0)}k` : `$${n}`;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={TEXT} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 38 }} />
      </View>

      {isLoading || !user ? (
        <View style={styles.centered}>
          <ActivityIndicator color={GREEN} size="large" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* User card */}
          <View style={styles.userCard}>
            <InitialsAvatar name={user.fullName} />
            <Text style={styles.userName}>{user.fullName}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>

            {/* Verification status */}
            <View style={styles.verificationRow}>
              <VerificationBadge
                label={verification?.label ?? 'Unverified'}
                status={verification?.status ?? 'none'}
              />
            </View>

            {verification?.status === 'approved' && verification.level > 0 && (
              <>
                <Text style={styles.levelLabel}>
                  Level {verification.level} limits active
                </Text>
                {limits && (
                  <View style={styles.limitsRow}>
                    <View style={styles.limitItem}>
                      <Text style={styles.limitValue}>{fmtLimit(limits.tradePerTransactionUsd)}</Text>
                      <Text style={styles.limitItemLabel}>Trade</Text>
                    </View>
                    <View style={styles.limitDivider} />
                    <View style={styles.limitItem}>
                      <Text style={styles.limitValue}>{fmtLimit(limits.withdrawalPerTransactionUsd)}</Text>
                      <Text style={styles.limitItemLabel}>Withdrawal</Text>
                    </View>
                    <View style={styles.limitDivider} />
                    <View style={styles.limitItem}>
                      <Text style={styles.limitValue}>{fmtLimit(limits.dailyWithdrawalUsd)}</Text>
                      <Text style={styles.limitItemLabel}>Daily</Text>
                    </View>
                  </View>
                )}
              </>
            )}

            {verification?.status !== 'approved' && (
              <TouchableOpacity
                style={styles.verifyBtn}
                activeOpacity={0.8}
                onPress={() => router.push('/kyc' as any)}
              >
                <Ionicons name="shield-checkmark-outline" size={16} color="#000" style={{ marginRight: 6 }} />
                <Text style={styles.verifyBtnText}>
                  {verification?.status === 'pending' ? 'View KYC status' : 'Start verification'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Settings */}
          <View style={styles.settingsCard}>
            <SettingsRow icon="shield-outline" label="Security & 2FA" onPress={() => router.push('/setup-2fa' as any)} />
            <View style={styles.rowDivider} />
            <SettingsRow icon="key-outline" label="Recovery codes" onPress={() => router.push('/recovery-codes' as any)} />
            <View style={styles.rowDivider} />
            <SettingsRow icon="hardware-chip-outline" label="Devices" onPress={() => router.push('/devices' as any)} />
            <View style={styles.rowDivider} />
            <SettingsRow icon="trending-up-outline" label="Price alerts" onPress={() => router.push('/price-alerts' as any)} />
            <View style={styles.rowDivider} />
            <SettingsRow icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications' as any)} />
            <View style={styles.rowDivider} />
            <SettingsRow icon="keypad-outline" label="Transaction PIN" />
          </View>

          {/* Account info */}
          <View style={styles.settingsCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone</Text>
              <Text style={styles.infoValue}>{user.phone}</Text>
            </View>
            <View style={styles.rowDivider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Member since</Text>
              <Text style={styles.infoValue}>
                {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </Text>
            </View>
            <View style={styles.rowDivider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>2FA</Text>
              <View style={[
                styles.twoFaBadge,
                { backgroundColor: user.twoFactorEnabled ? 'rgba(96,211,165,0.12)' : 'rgba(246,70,93,0.12)' }
              ]}>
                <Text style={[
                  styles.twoFaText,
                  { color: user.twoFactorEnabled ? GREEN : '#f6465d' }
                ]}>
                  {user.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 16,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARD,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: TEXT,
    fontSize: 17,
    fontWeight: '700',
  },

  /* User card */
  userCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#2d3748',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarInitials: {
    color: TEXT,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: 1,
  },
  userName: {
    color: TEXT,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  userEmail: {
    color: SUBTEXT,
    fontSize: 13,
    marginBottom: 14,
  },
  verificationRow: {
    marginBottom: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    gap: 5,
  },
  verifiedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  levelLabel: {
    color: SUBTEXT,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  limitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f1418',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    width: '100%',
  },
  limitItem: {
    flex: 1,
    alignItems: 'center',
  },
  limitValue: {
    color: TEXT,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  limitItemLabel: {
    color: SUBTEXT,
    fontSize: 11,
  },
  limitDivider: {
    width: 1,
    height: 30,
    backgroundColor: BORDER,
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GREEN,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 16,
  },
  verifyBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '700',
  },

  /* Settings card */
  settingsCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  settingsRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#0f1418',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingsLabel: {
    color: TEXT,
    fontSize: 14,
    fontWeight: '500',
  },
  rowDivider: {
    height: 1,
    backgroundColor: BORDER,
    marginHorizontal: 16,
  },

  /* Account info rows */
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  infoValue: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '500',
  },
  twoFaBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  twoFaText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
