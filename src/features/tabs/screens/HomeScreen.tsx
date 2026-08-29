import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  ActivityIndicator,
  Dimensions,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  getAssetIconUri,
  useGetLivePricesQuery,
  useGetTrendingAssetsQuery,
} from "../../auth/auth_services/market_services";
import { useGetMeQuery } from "../../auth/auth_services/user_services";
import { useGetWalletQuery } from "../../auth/auth_services/wallet_services";

const { width } = Dimensions.get("window");

const ActionIcon = ({ label, iconType, onPress }: any) => (
  <TouchableOpacity style={styles.actionItem} onPress={onPress}>
    <View style={styles.iconContainer}>
      <Image
        source={iconType}
        style={{ width: 50, height: 50 }}
        contentFit="contain"
      />
    </View>
    <Text style={styles.actionLabel}>{label}</Text>
  </TouchableOpacity>
);

export default function HomeScreen() {
  const router = useRouter();

  const { data: meData } = useGetMeQuery();
  const { data: livePricesData } = useGetLivePricesQuery(undefined, {
    pollingInterval: 10000,
  });
  const { data: trendingData, isLoading: isLoadingTrending } =
    useGetTrendingAssetsQuery();
  const { data: walletData } = useGetWalletQuery();

  const trendingCoins = trendingData?.data?.slice(0, 5) ?? [];

  const user = meData?.data;
  const verification = user?.verification;
  const canTrade = verification?.canTrade ?? true;
  const kycStatus = user?.kycStatus ?? "none";
  const firstName = user?.fullName?.split(" ")[0] ?? "there";
  const avatarUri = user?.avatarUrl ?? `https://i.pravatar.cc/100`;
  const portfolioValue = walletData?.data?.portfolioValueUsd ?? 0;

  const kycBannerMessage = () => {
    if (kycStatus === "pending")
      return "Your identity is under review. Trading and withdrawals unlock after approval.";
    if (kycStatus === "rejected")
      return "Your KYC was rejected. Resubmit documents to unlock trading.";
    return "Trading and withdrawals are locked until your identity is approved.";
  };

  const quickActions = [
    {
      label: "Deposit",
      iconType: require("@/assets/icons/home/deposit.svg"),
    },
    {
      label: "Referral",
      iconType: require("@/assets/icons/home/referal.svg"),
      onPress: () => router.push("/referral" as any),
    },
    {
      label: "Grid Trading",
      iconType: require("@/assets/icons/home/gridTrading.svg"),
    },
    {
      label: "Margin",
      iconType: require("@/assets/icons/home/margin.svg"),
    },
    {
      label: "Launchpad",
      iconType: require("@/assets/icons/home/launchPad.svg"),
    },
    {
      label: "Savings",
      iconType: require("@/assets/icons/home/savings.svg"),
    },
    {
      label: "Liquid Swap",
      iconType: require("@/assets/icons/home/liguidSwap.svg"),
    },
    {
      label: "More",
      iconType: require("@/assets/icons/home/more.svg"),
      onPress: () => router.push("/menu" as any),
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => router.push("/profile" as any)}
        >
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIcon}>
            <Image
              source={require("@/assets/icons/main/search.svg")}
              style={{ width: 26, height: 26 }}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => router.push("/scan-qr" as any)}
          >
            <Image
              source={require("@/assets/icons/main/scanner.svg")}
              style={{ width: 44, height: 44 }}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIcon}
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
        {/* ── Quick Actions ── */}
        <View style={styles.actionGrid}>
          {quickActions.map((action, index) => (
            <ActionIcon
              key={index}
              label={action.label}
              iconType={action.iconType}
              onPress={action.onPress}
            />
          ))}
        </View>

        {/* ── Promo Cards ── */}
        <View style={styles.promoSection}>
          {/* ── Hero ── */}
          <View style={styles.heroSection}>
            {/* <Text style={styles.heroGreeting}>Hello, {firstName}</Text> */}

            {/* <View style={styles.heroBalanceRow}>
              <View>
                <Text style={styles.heroBalanceLabel}>Portfolio balance</Text>
                <Text style={styles.heroBalance}>
                  $
                  {portfolioValue.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </Text>
              </View>
              {!canTrade && (
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>
                    {kycStatus === "pending" ? "Under review" : "Starter level"}
                  </Text>
                </View>
              )}
            </View> */}

            {/* ── KYC Banner ── */}
            {!canTrade && (
              <TouchableOpacity
                style={styles.kycBanner}
                onPress={() => router.push("/kyc" as any)}
                activeOpacity={0.8}
              >
                <View style={styles.kycBannerIconWrap}>
                  <Ionicons name="alert-outline" size={20} color="#f0a500" />
                </View>
                <View style={styles.kycBannerBody}>
                  <Text style={styles.kycBannerTitle}>Verify to trade</Text>
                  <Text style={styles.kycBannerDesc}>{kycBannerMessage()}</Text>
                </View>
                <Text style={styles.kycBannerCta}>Start</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.promoContainer}>
            <TouchableOpacity style={styles.promoCard}>
              <View style={styles.promoLeft}>
                <Image
                  source={require("@/assets/images/rocket.png")}
                  style={{ width: 50, height: 50 }}
                  contentFit="contain"
                />
                <View style={styles.promoTextContainer}>
                  <Text style={styles.promoTitle}>P2P Trading</Text>
                  <Text style={styles.promoSubtitle}>
                    Bank Transfer, PayPal, Revolut...
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#848E9C" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.promoCard}>
              <View style={styles.promoLeft}>
                <Image
                  source={require("@/assets/images/credit.png")}
                  style={{ width: 50, height: 50 }}
                  contentFit="contain"
                />
                <View style={styles.promoTextContainer}>
                  <Text style={styles.promoTitle}>Credit/Debit Card</Text>
                  <Text style={styles.promoSubtitle}>Visa, Mastercard</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#848E9C" />
            </TouchableOpacity>
          </View>

          {/* ── Trending Assets ── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Trending assets</Text>
          </View>

          {isLoadingTrending ? (
            <ActivityIndicator color="#60D3A5" style={{ marginVertical: 20 }} />
          ) : (
            <View style={styles.trendingList}>
              {trendingCoins.map((coin, index) => {
                const isPositive = coin.change24h >= 0;
                return (
                  <View
                    key={index}
                    style={[
                      styles.trendingRow,
                      index < trendingCoins.length - 1 &&
                        styles.trendingRowBorder,
                    ]}
                  >
                    <View style={styles.trendingLeft}>
                      <View style={styles.trendingIconCircle}>
                        <Image
                          source={{ uri: getAssetIconUri(coin.iconUrl) }}
                          style={{ width: 22, height: 22 }}
                          contentFit="contain"
                        />
                      </View>
                      <View>
                        <Text style={styles.trendingSymbol}>{coin.symbol}</Text>
                        <Text style={styles.trendingName}>{coin.name}</Text>
                      </View>
                    </View>
                    <View style={styles.trendingRight}>
                      <Text
                        style={[
                          styles.trendingChange,
                          { color: isPositive ? "#00C087" : "#F6465D" },
                        ]}
                      >
                        {isPositive ? "+" : ""}
                        {coin.change24h.toFixed(1)}%
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0E11",
    paddingTop: 50,
  },

  /* Header */
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  profileButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#1E2329",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerIcon: {
    marginLeft: 10,
  },

  /* Scroll */
  scrollContent: {
    paddingBottom: 110,
  },

  /* Hero */
  heroSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  heroGreeting: {
    color: "#848E9C",
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 6,
  },
  heroBalanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  heroBalanceLabel: {
    color: "#848E9C",
    fontSize: 11,
    fontWeight: "500",
    marginBottom: 3,
  },
  heroBalance: {
    color: "#EAECEF",
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  tierBadge: {
    backgroundColor: "rgba(240,165,0,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(240,165,0,0.3)",
    marginTop: 6,
  },
  tierBadgeText: {
    color: "#f0a500",
    fontSize: 11,
    fontWeight: "600",
  },

  /* KYC Banner */
  kycBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E3E8ED",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 8,
    gap: 12,
  },
  kycBannerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#252b33",
    justifyContent: "center",
    alignItems: "center",
  },
  kycBannerBody: {
    flex: 1,
  },
  kycBannerTitle: {
    // color: "#EAECEF",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 3,
  },
  kycBannerDesc: {
    color: "#848E9C",
    fontSize: 11,
    lineHeight: 16,
  },
  kycBannerCta: {
    // color: "#60D3A5",
    fontSize: 13,
    fontWeight: "700",
  },

  /* Quick actions */
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 8,
    marginVertical: 16,
  },
  actionItem: {
    width: "25%",
    alignItems: "center",
    marginVertical: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#1E2329",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  actionLabel: {
    color: "#848E9C",
    fontSize: 12,
    textAlign: "center",
  },

  /* Promo section */
  promoSection: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 16,
    gap: 12,
    marginBottom: 24,
  },
  promoContainer: {
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 8,
  },
  promoCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#E3E8ED",
    padding: 16,
    borderRadius: 12,
  },
  promoLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  promoTextContainer: {
    marginLeft: 16,
  },
  promoTitle: {
    color: "#1B232A",
    fontSize: 16,
    fontWeight: "bold",
  },
  promoSubtitle: {
    color: "#848E9C",
    fontSize: 12,
    marginTop: 2,
  },

  /* Trending assets */
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1E2329",
  },
  trendingList: {
    paddingHorizontal: 16,
  },
  trendingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  trendingRowBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: "#E3E8ED",
  },
  trendingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  trendingIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
  },
  trendingSymbol: {
    color: "#1E2329",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  trendingName: {
    color: "#848E9C",
    fontSize: 12,
  },
  trendingRight: {
    alignItems: "flex-end",
  },
  trendingChange: {
    fontSize: 14,
    fontWeight: "700",
  },
});
