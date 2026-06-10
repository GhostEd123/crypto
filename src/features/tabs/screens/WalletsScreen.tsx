import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useGetLivePricesQuery } from "../../auth/auth_services/market_services";
import type { Balance } from "../../auth/auth_services/wallet_services";
import { useGetWalletQuery } from "../../auth/auth_services/wallet_services";
import { useGetMeQuery } from "../../auth/auth_services/user_services";
import { useRouter } from "expo-router";

export default function WalletsScreen() {
  const router = useRouter();
  const [showBalance, setShowBalance] = useState(true);

  const { data: walletData, isLoading: isLoadingWallet } = useGetWalletQuery();
  const { data: pricesData } = useGetLivePricesQuery(undefined, {
    pollingInterval: 15000,
  });
  const { data: meData } = useGetMeQuery();

  const verification = meData?.data?.verification;
  const canWithdraw = verification?.canWithdraw ?? true;
  const kycStatus = meData?.data?.kycStatus ?? 'none';
  const withdrawalLimit = verification?.limits?.withdrawalPerTransactionUsd ?? 0;

  const portfolio = walletData?.data;
  const balances: Balance[] = portfolio?.wallet?.balances ?? [];
  const portfolioValue = portfolio?.portfolioValueUsd ?? 0;

  const priceMap = React.useMemo(() => {
    const map: Record<string, number> = { USD: 1, USDC: 1, USDT: 1 };
    pricesData?.data?.forEach((p) => {
      map[p.symbol] = p.priceUsd;
    });
    return map;
  }, [pricesData]);

  const getUsdValue = (balance: Balance) =>
    (priceMap[balance.assetSymbol] ?? 0) * balance.available;

  const formatBalance = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Balance hero ── */}
        <View style={styles.balanceSection}>
          <Text style={styles.balanceLabel}>Current Balance</Text>

          <View style={styles.balanceRow}>
            {isLoadingWallet ? (
              <ActivityIndicator
                color="#2EBD85"
                style={{ marginVertical: 12 }}
              />
            ) : (
              <>
                <Text style={styles.balanceAmount}>
                  {showBalance ? formatBalance(portfolioValue) : "••••••••"}
                </Text>
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowBalance(!showBalance)}
                >
                  <Ionicons
                    name={showBalance ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    color="#848E9C"
                  />
                </TouchableOpacity>
              </>
            )}
          </View>

          {!isLoadingWallet && (
            <Text style={styles.balanceSub}>
              {showBalance ? `$${formatBalance(portfolioValue)}` : ""}
            </Text>
          )}

          {/* ── Action buttons ── */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.actionBtn, styles.depositBtn]}>
              <Text style={styles.depositBtnText}>Deposit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>Withdraw</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>Transfer</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Withdrawal unavailable banner ── */}
        {!canWithdraw && (
          <View style={styles.withdrawBanner}>
            <View style={styles.withdrawBannerTop}>
              <View style={styles.withdrawBadge}>
                <Ionicons name="warning-outline" size={13} color="#f0a500" />
                <Text style={styles.withdrawBadgeText}>Withdrawal unavailable</Text>
              </View>
            </View>
            <Text style={styles.withdrawBannerMsg}>
              {kycStatus === 'pending'
                ? 'Your KYC is under review. Withdrawals unlock after approval.'
                : 'Complete identity verification to enable withdrawals.'}
            </Text>
            <View style={styles.withdrawLimitRow}>
              <Text style={styles.withdrawLimitLabel}>Current withdrawal limit</Text>
              <Text style={styles.withdrawLimitValue}>$0</Text>
            </View>
            <TouchableOpacity
              style={styles.withdrawStatusBtn}
              onPress={() => router.push(kycStatus === 'pending' ? '/profile' : '/kyc' as any)}
              activeOpacity={0.8}
            >
              <Text style={styles.withdrawStatusBtnText}>View verification status</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Divider ── */}
        <View style={styles.divider} />

        {/* ── Asset list ── */}
        {isLoadingWallet ? (
          <ActivityIndicator color="#2EBD85" style={{ marginTop: 40 }} />
        ) : balances.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={44} color="#848E9C" />
            <Text style={styles.emptyTitle}>No assets yet</Text>
            <Text style={styles.emptySub}>Deposit funds to get started</Text>
          </View>
        ) : (
          <View style={styles.assetList}>
            {balances.map((balance) => {
              const usdValue = getUsdValue(balance);
              const iconUrl = `https://crypto-api-guwm.onrender.com/assets/${balance.assetSymbol.toLowerCase()}.svg`;

              return (
                <TouchableOpacity
                  key={balance.assetSymbol}
                  style={styles.assetRow}
                  activeOpacity={0.7}
                >
                  {/* Left: icon + name */}
                  <View style={styles.assetLeft}>
                    <View style={styles.assetIconCircle}>
                      <Image
                        source={{ uri: iconUrl }}
                        style={{ width: 28, height: 28 }}
                        contentFit="contain"
                      />
                    </View>
                    <View>
                      <Text style={styles.assetSymbol}>
                        {balance.assetSymbol}
                      </Text>
                      <Text style={styles.assetSubLabel}>
                        {balance.locked > 0
                          ? `${balance.locked} locked`
                          : balance.assetSymbol}
                      </Text>
                    </View>
                  </View>

                  {/* Right: amount + USD */}
                  <View style={styles.assetRight}>
                    <Text style={styles.assetAmount}>
                      {showBalance
                        ? balance.available.toLocaleString("en-US", {
                            maximumFractionDigits: 6,
                          })
                        : "••••"}
                    </Text>
                    <Text style={styles.assetUsd}>
                      {showBalance && usdValue > 0
                        ? `$${formatBalance(usdValue)}`
                        : ""}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── Bottom promo bar ── */}
        {!isLoadingWallet && balances.length > 0 && (
          <View style={styles.promoBar}>
            <Text style={styles.promoText}>$1k × $80</Text>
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

  /* Balance section */
  balanceSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  balanceLabel: {
    color: "#848E9C",
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 10,
  },
  balanceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  balanceAmount: {
    color: "#EAECEF",
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: -0.5,
    flex: 1,
  },
  eyeBtn: {
    padding: 4,
  },
  balanceSub: {
    color: "#848E9C",
    fontSize: 14,
    fontWeight: "400",
    marginBottom: 24,
  },

  /* Action row */
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#1E2329",
    justifyContent: "center",
    alignItems: "center",
  },
  depositBtn: {
    backgroundColor: "#2EBD85",
  },
  depositBtnText: {
    color: "#0B0E11",
    fontSize: 15,
    fontWeight: "700",
  },
  actionBtnText: {
    color: "#848E9C",
    fontSize: 15,
    fontWeight: "600",
  },

  /* Withdrawal unavailable banner */
  withdrawBanner: {
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: '#1a1e24',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(240,165,0,0.25)',
    padding: 16,
    gap: 10,
  },
  withdrawBannerTop: {
    flexDirection: 'row',
  },
  withdrawBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(240,165,0,0.12)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 5,
  },
  withdrawBadgeText: {
    color: '#f0a500',
    fontSize: 11,
    fontWeight: '600',
  },
  withdrawBannerMsg: {
    color: '#848E9C',
    fontSize: 12,
    lineHeight: 17,
  },
  withdrawLimitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  withdrawLimitLabel: {
    color: '#848E9C',
    fontSize: 12,
  },
  withdrawLimitValue: {
    color: '#EAECEF',
    fontSize: 12,
    fontWeight: '600',
  },
  withdrawStatusBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#2EBD85',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  withdrawStatusBtnText: {
    color: '#2EBD85',
    fontSize: 12,
    fontWeight: '600',
  },

  /* Divider */
  divider: {
    height: 1,
    backgroundColor: "#1E2329",
    marginHorizontal: 20,
    marginBottom: 4,
  },

  /* Asset list */
  assetList: {
    paddingHorizontal: 20,
  },
  assetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#1E2329",
  },
  assetLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  assetIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1E2329",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    overflow: "hidden",
  },
  assetSymbol: {
    color: "#EAECEF",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 3,
  },
  assetSubLabel: {
    color: "#848E9C",
    fontSize: 12,
  },
  assetRight: {
    alignItems: "flex-end",
  },
  assetAmount: {
    color: "#EAECEF",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 3,
  },
  assetUsd: {
    color: "#848E9C",
    fontSize: 12,
  },

  /* Empty */
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 20,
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

  /* Promo bar */
  promoBar: {
    marginHorizontal: 20,
    marginTop: 20,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#2EBD85",
    justifyContent: "center",
    alignItems: "center",
  },
  promoText: {
    color: "#0B0E11",
    fontSize: 15,
    fontWeight: "700",
  },
});
