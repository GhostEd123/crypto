import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { Transaction } from "../../auth/auth_services/wallet_services";
import { useGetTransactionsQuery } from "../../auth/auth_services/wallet_services";

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_COLOR: Record<string, string> = {
  buy: "#2EBD85",
  deposit: "#2EBD85",
  sell: "#F6465D",
  withdrawal: "#F6465D",
  swap: "#F0B90B",
};

const TYPE_LABEL: Record<string, string> = {
  buy: "B",
  sell: "S",
  swap: "SW",
  deposit: "D",
  withdrawal: "W",
};

const STATUS_COLOR: Record<string, string> = {
  completed: "#2EBD85",
  pending: "#F0B90B",
  failed: "#F6465D",
  cancelled: "#848E9C",
};

const STATUS_LABEL: Record<string, string> = {
  completed: "Filled",
  pending: "Pending",
  failed: "Failed",
  cancelled: "Cancelled",
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  const date = d.toISOString().slice(0, 10);
  const time = d.toTimeString().slice(0, 8);
  return { date, time };
};

// ─── Transaction row ──────────────────────────────────────────────────────────

const TxRow = ({ tx }: { tx: Transaction }) => {
  const typeColor = TYPE_COLOR[tx.type] ?? "#848E9C";
  const statusColor = STATUS_COLOR[tx.status] ?? "#848E9C";
  const badge = TYPE_LABEL[tx.type] ?? tx.type[0].toUpperCase();
  const { date, time } = formatDate(tx.createdAt);
  const pair = `${tx.fromAsset}/${tx.toAsset}`;

  return (
    <TouchableOpacity style={styles.txCard} activeOpacity={0.7}>
      {/* Badge */}
      <View style={[styles.typeBadge, { backgroundColor: `${typeColor}22` }]}>
        <Text style={[styles.typeBadgeText, { color: typeColor }]}>
          {badge}
        </Text>
      </View>

      {/* Details */}
      <View style={styles.txBody}>
        {/* Row 1: pair + date */}
        <View style={styles.txRow}>
          <Text style={styles.txPair}>{pair}</Text>
          <Text style={styles.txDate}>
            {date} {time}
          </Text>
        </View>

        {/* Row 2: Amount */}
        <View style={styles.txRow}>
          <Text style={styles.txDetailLabel}>Amount</Text>
          <Text style={styles.txDetailValue}>
            {tx.fromAmount} / {tx.toAmount}
          </Text>
        </View>

        {/* Row 3: Price (rate) — only when meaningful */}
        {tx.rate > 0 && (
          <View style={styles.txRow}>
            <Text style={styles.txDetailLabel}>Price</Text>
            <Text style={styles.txDetailValue}>
              {tx.rate.toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </Text>
          </View>
        )}

        {/* Row 4: Status */}
        <View style={styles.txRow}>
          <Text style={styles.txDetailLabel}>Status</Text>
          <Text style={[styles.txStatus, { color: statusColor }]}>
            {STATUS_LABEL[tx.status] ?? tx.status}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ActivityScreen() {
  const { data, isLoading, isFetching } = useGetTransactionsQuery(
    { limit: 50 },
    { pollingInterval: 20000 },
  );
  console.log("Get Transactions: ${data}", data);

  const transactions = data?.data ?? [];
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.avatarWrap}>
          <Image
            source={{ uri: "https://i.pravatar.cc/100" }}
            style={styles.avatar}
          />
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIconBtn}>
            <Image
              source={require("@/assets/icons/main/search.svg")}
              style={{ width: 26, height: 26 }}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => router.push("/scan-qr" as any)}
          >
            <Image
              source={require("@/assets/icons/main/scanner.svg")}
              style={{ width: 44, height: 44 }}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => router.push("/notifications" as any)}
          >
            <Image
              source={require("@/assets/icons/main/notification.svg")}
              style={{ width: 44, height: 44 }}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Quick action shortcuts ── */}
        <View style={styles.shortcutCard}>
          <TouchableOpacity style={styles.shortcutRow}>
            <View style={styles.shortcutLeft}>
              <View style={styles.shortcutIconWrap}>
                <Image
                  source={require("@/assets/icons/activity/deposit.svg")}
                  style={styles.shortcutIcon}
                  contentFit="contain"
                />
              </View>
              <Text style={styles.shortcutLabel}>Deposit</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#848E9C" />
          </TouchableOpacity>

          <View style={styles.shortcutDivider} />

          <TouchableOpacity style={styles.shortcutRow}>
            <View style={styles.shortcutLeft}>
              <View style={styles.shortcutIconWrap}>
                <Image
                  source={require("@/assets/icons/activity/withdrawal.svg")}
                  style={styles.shortcutIcon}
                  contentFit="contain"
                />
              </View>
              <Text style={styles.shortcutLabel}>Withdrawals</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#848E9C" />
          </TouchableOpacity>

          <View style={styles.shortcutDivider} />

          <TouchableOpacity style={styles.shortcutRow}>
            <View style={styles.shortcutLeft}>
              <View style={styles.shortcutIconWrap}>
                <Image
                  source={require("@/assets/icons/activity/buyOrder.svg")}
                  style={styles.shortcutIcon}
                  contentFit="contain"
                />
              </View>
              <Text style={styles.shortcutLabel}>Buy Order</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#848E9C" />
          </TouchableOpacity>
        </View>

        {/* ── Recent Activity heading ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {isFetching && !isLoading && (
            <ActivityIndicator size="small" color="#2EBD85" />
          )}
        </View>

        {/* ── Transaction list ── */}
        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#2EBD85" />
          </View>
        ) : transactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={44} color="#848E9C" />
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptySub}>
              Make a deposit or trade to get started
            </Text>
          </View>
        ) : (
          <View style={styles.txList}>
            {transactions.map((tx) => (
              <TxRow key={tx.id} tx={tx} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0E11",
  },
  scrollContent: {
    paddingBottom: 110,
  },

  /* Header */
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  avatarWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#1E2329",
  },
  avatar: { width: "100%", height: "100%" },
  headerRight: { flexDirection: "row", alignItems: "center" },
  headerIconBtn: { marginLeft: 20 },

  /* Shortcut card */
  shortcutCard: {
    marginHorizontal: 16,
    marginBottom: 24,
    backgroundColor: "#131923",
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: "#1E2329",
    overflow: "hidden",
  },
  shortcutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  shortcutLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  shortcutIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1E2329",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  shortcutIcon: {
    width: 20,
    height: 20,
  },
  shortcutLabel: {
    color: "#EAECEF",
    fontSize: 14,
    fontWeight: "600",
  },
  shortcutDivider: {
    height: 0.5,
    backgroundColor: "#1E2329",
    marginHorizontal: 16,
  },

  /* Section heading */
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#EAECEF",
    fontSize: 17,
    fontWeight: "700",
  },

  /* Transaction list */
  txList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  txCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#131923",
    borderRadius: 14,
    padding: 14,
    borderWidth: 0.5,
    borderColor: "#1E2329",
  },
  typeBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    marginTop: 1,
    flexShrink: 0,
  },
  typeBadgeText: {
    fontSize: 13,
    fontWeight: "800",
  },
  txBody: {
    flex: 1,
    gap: 5,
  },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  txPair: {
    color: "#EAECEF",
    fontSize: 14,
    fontWeight: "700",
  },
  txDate: {
    color: "#848E9C",
    fontSize: 11,
    fontWeight: "400",
  },
  txDetailLabel: {
    color: "#848E9C",
    fontSize: 12,
    fontWeight: "400",
  },
  txDetailValue: {
    color: "#EAECEF",
    fontSize: 12,
    fontWeight: "500",
  },
  txStatus: {
    fontSize: 12,
    fontWeight: "700",
  },

  /* States */
  centered: {
    paddingVertical: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
  },
  emptyTitle: {
    color: "#EAECEF",
    fontSize: 17,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 6,
  },
  emptySub: {
    color: "#848E9C",
    fontSize: 13,
  },
});
