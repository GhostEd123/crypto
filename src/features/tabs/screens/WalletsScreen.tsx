import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Clipboard,
  Dimensions,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { useGetLivePricesQuery } from "../../auth/auth_services/market_services";
import { useGetMeQuery } from "../../auth/auth_services/user_services";
import type {
  Balance,
  Withdrawal,
} from "../../auth/auth_services/wallet_services";
import {
  useGetPortfolioHistoryQuery,
  useGetTransactionByIdQuery,
  useGetTransactionsQuery,
  useGetWalletQuery,
  useRequestWithdrawalMutation,
  useSimulateDepositMutation,
} from "../../auth/auth_services/wallet_services";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type WalletScreen =
  | "HOME"
  | "PORTFOLIO_HISTORY"
  | "DEPOSIT_SELECT"
  | "DEPOSIT_DETAILS"
  | "DEPOSIT_SIMULATE"
  | "WITHDRAW"
  | "WITHDRAW_CONFIRM"
  | "WITHDRAW_SUBMITTED"
  | "TRANSACTIONS_LIST"
  | "TRANSACTION_DETAILS";

export default function WalletsScreen() {
  const router = useRouter();

  // Navigation Stack
  const [screenStack, setScreenStack] = useState<WalletScreen[]>(["HOME"]);
  const currentScreen = screenStack[screenStack.length - 1];

  const navigateTo = (screen: WalletScreen) => {
    console.log(`[WalletFlow] Navigating from ${currentScreen} to ${screen}`);
    setScreenStack((prev) => [...prev, screen]);
  };

  const goBack = () => {
    if (screenStack.length > 1) {
      const nextStack = [...screenStack];
      const removed = nextStack.pop();
      console.log(
        `[WalletFlow] Going back from ${removed} to ${nextStack[nextStack.length - 1]}`,
      );
      setScreenStack(nextStack);
    }
  };

  const resetToHome = () => {
    console.log(`[WalletFlow] Resetting stack to HOME`);
    setScreenStack(["HOME"]);
  };

  // Shared state
  const [showBalance, setShowBalance] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState<string>("USDT");
  const [copiedText, setCopiedText] = useState(false);

  // Deposit Simulation state
  const [simulateAmount, setSimulateAmount] = useState("250.00");
  const [simulateDelay, setSimulateDelay] = useState(10); // default 10s
  const [simulatingCountdown, setSimulatingCountdown] = useState<number | null>(
    null,
  );

  // Withdrawal state
  const [withdrawAsset, setWithdrawAsset] = useState("USDT");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawAddress, setWithdrawAddress] = useState("");
  const [withdrawalPin, setWithdrawalPin] = useState("");
  const pinInputRef = useRef<TextInput>(null);

  // Submitted Entities references
  const [submittedWithdrawal, setSubmittedWithdrawal] =
    useState<Withdrawal | null>(null);
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  // Transaction list filtering
  const [txListTab, setTxListTab] = useState<
    "ALL" | "DEPOSITS" | "WITHDRAWALS"
  >("ALL");

  // Portfolio range state
  const [historyRange, setHistoryRange] = useState<"1D" | "1W" | "1M" | "1Y">(
    "1M",
  );

  // Queries & Mutations
  const {
    data: walletData,
    isLoading: isLoadingWallet,
    refetch: refetchWallet,
  } = useGetWalletQuery();
  const { data: pricesData } = useGetLivePricesQuery(undefined, {
    pollingInterval: 15000,
  });
  const { data: meData } = useGetMeQuery();

  const { data: historyData, isLoading: isLoadingHistory } =
    useGetPortfolioHistoryQuery(
      { range: historyRange },
      {
        skip: currentScreen !== "PORTFOLIO_HISTORY" && currentScreen !== "HOME",
      },
    );

  const { data: transactionsData, isLoading: isLoadingTxs } =
    useGetTransactionsQuery(undefined, { pollingInterval: 10000 });

  const { data: singleTxData, isLoading: isLoadingSingleTx } =
    useGetTransactionByIdQuery(selectedTxId ?? "", {
      skip: !selectedTxId || currentScreen !== "TRANSACTION_DETAILS",
    });

  const [simulateDeposit, { isLoading: isSimulating }] =
    useSimulateDepositMutation();
  const [requestWithdrawal, { isLoading: isRequestingWithdrawal }] =
    useRequestWithdrawalMutation();

  // User and limits validation
  const user = meData?.data;
  const verification = user?.verification;
  const canWithdraw = verification?.canWithdraw ?? true;
  const kycStatus = user?.kycStatus ?? "none";
  const limitPerTransaction =
    verification?.limits?.withdrawalPerTransactionUsd ?? 2500;
  const limitDaily = verification?.limits?.dailyWithdrawalUsd ?? 10000;

  // Logs on mount / data updates
  useEffect(() => {
    if (walletData) {
      console.log(
        "[WalletFlow] Loaded wallet data successfully:",
        walletData.data,
      );
    }
  }, [walletData]);

  // Balance calculation mapping
  const portfolio = walletData?.data;
  const balances: Balance[] = portfolio?.wallet?.balances ?? [];
  const portfolioValue = portfolio?.portfolioValueUsd ?? 0;

  const priceMap = useMemo(() => {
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

  // Calculate percentage change from portfolio history
  const calculatedTodayChange = useMemo(() => {
    const points = historyData?.data ?? [];
    if (points.length < 2) return "+0.0% today";
    const latest = points[points.length - 1].valueUsd;
    const prev = points[points.length - 2].valueUsd;
    const changePct = ((latest - prev) / (prev || 1)) * 100;
    const sign = changePct >= 0 ? "+" : "";
    return `${sign}${changePct.toFixed(1)}% today`;
  }, [historyData]);

  // Asset Details
  const selectedAssetDetails = useMemo(() => {
    return balances.find((b) => b.assetSymbol === selectedAsset);
  }, [balances, selectedAsset]);

  const selectedDepositAddress = useMemo(() => {
    const addresses = portfolio?.wallet?.depositAddresses ?? [];
    return addresses.find((addr) => addr.assetSymbol === selectedAsset);
  }, [portfolio, selectedAsset]);

  // Copy helper
  const handleCopyAddress = (addr: string) => {
    console.log(`[WalletFlow] Copied deposit address: ${addr}`);
    Clipboard.setString(addr);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // Deposit Simulation submit
  const handleSimulateDepositSubmit = async () => {
    const amt = parseFloat(simulateAmount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid positive number.");
      return;
    }

    console.log(
      `[WalletFlow] Initiating sandbox deposit simulation. Amount: ${amt}, Delay: ${simulateDelay}s`,
    );
    try {
      const res = await simulateDeposit({
        amount: amt,
        settlementDelaySeconds: simulateDelay,
      }).unwrap();

      console.log("[WalletFlow] Simulation request succeeded:", res);

      // Start simulated countdown for UX
      setSimulatingCountdown(simulateDelay);
      const interval = setInterval(() => {
        setSimulatingCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            refetchWallet();
            resetToHome();
            Alert.alert(
              "Deposit Completed",
              `Successfully simulated deposit of +${amt} ${selectedAsset}.`,
            );
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error("[WalletFlow] Simulation failed:", err);
      Alert.alert(
        "Simulation Failed",
        err?.data?.message || "Something went wrong.",
      );
    }
  };

  // Withdraw submit preview
  const handleWithdrawPreview = () => {
    const amt = parseFloat(withdrawAmount);
    const balance = selectedAssetDetails?.available ?? 0;
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid positive amount.");
      return;
    }
    if (amt > balance) {
      Alert.alert(
        "Insufficient Balance",
        `You only have ${balance} ${withdrawAsset} available.`,
      );
      return;
    }
    if (withdrawAddress.trim().length === 0) {
      Alert.alert(
        "Missing Address",
        "Please enter a destination wallet address.",
      );
      return;
    }
    if (amt > limitPerTransaction) {
      Alert.alert(
        "Limit Exceeded",
        `The limit per request is $${limitPerTransaction.toLocaleString()} USD.`,
      );
      return;
    }

    console.log(
      `[WalletFlow] Withdrawal preview checked: ${amt} ${withdrawAsset} to ${withdrawAddress}`,
    );
    setWithdrawalPin("");
    navigateTo("WITHDRAW_CONFIRM");
  };

  // Submit withdrawal after PIN
  const handleWithdrawalSubmit = async () => {
    if (withdrawalPin.length < 4) {
      Alert.alert("Enter PIN", "Please enter your 4-digit transaction PIN.");
      return;
    }

    console.log(
      `[WalletFlow] Submitting withdrawal request. PIN entered: ${withdrawalPin}`,
    );
    try {
      const network =
        withdrawAsset === "USDT"
          ? "TRC20"
          : withdrawAsset === "BTC"
            ? "BTC"
            : "ERC20";
      const res = await requestWithdrawal({
        assetSymbol: withdrawAsset,
        amount: parseFloat(withdrawAmount),
        address: withdrawAddress,
        network,
      }).unwrap();

      console.log("[WalletFlow] Withdrawal submitted successfully:", res.data);
      setSubmittedWithdrawal(res.data);
      navigateTo("WITHDRAW_SUBMITTED");
    } catch (err: any) {
      console.error("[WalletFlow] Withdrawal failed:", err);
      Alert.alert(
        "Withdrawal Failed",
        err?.data?.message || "Failed to process withdrawal request.",
      );
    }
  };

  // AssetIcon styled circle helper
  const renderAssetIcon = (symbol: string) => {
    let bgColor = "rgba(132, 142, 156, 0.12)";
    let textColor = "#848E9C";
    let letter = symbol.charAt(0);

    if (symbol === "USDT") {
      bgColor = "rgba(46, 189, 133, 0.15)";
      textColor = "#2EBD85";
      letter = "U";
    } else if (symbol === "BTC") {
      bgColor = "rgba(243, 186, 47, 0.15)";
      textColor = "#F3BA2F";
      letter = "B";
    } else if (symbol === "ETH") {
      bgColor = "rgba(98, 126, 234, 0.15)";
      textColor = "#627EEA";
      letter = "E";
    }

    return (
      <View style={[styles.assetIconCircle, { backgroundColor: bgColor }]}>
        <Text style={[styles.assetIconText, { color: textColor }]}>
          {letter}
        </Text>
      </View>
    );
  };

  // Sparkline Chart Component for Portfolio History
  const renderHistoryChart = () => {
    const points = historyData?.data ?? [];
    if (points.length < 2) {
      return (
        <View style={styles.chartPlaceholder}>
          <ActivityIndicator color="#2EBD85" />
          <Text style={styles.chartPlaceholderText}>
            Loading portfolio chart...
          </Text>
        </View>
      );
    }

    const width = SCREEN_WIDTH - 32;
    const height = 160;
    const values = points.map((p) => p.valueUsd);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;

    const pts = values.map((val, idx) => ({
      x: (idx / (values.length - 1)) * width,
      y: height - ((val - min) / range) * (height - 24) + 12,
    }));

    const linePath = pts
      .map((p, idx) => (idx === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`))
      .join(" ");
    const areaPath = `${linePath} L ${pts[pts.length - 1].x},${height} L ${pts[0].x},${height} Z`;

    return (
      <View style={styles.chartWrapper}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="historyGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#2EBD85" stopOpacity="0.25" />
              <Stop offset="1" stopColor="#2EBD85" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Path d={areaPath} fill="url(#historyGrad)" />
          <Path
            d={linePath}
            fill="none"
            stroke="#2EBD85"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    );
  };

  // Header render helpers
  const renderSubScreenHeader = (title: string, subtitle?: string) => (
    <View style={styles.subScreenHeader}>
      <TouchableOpacity style={styles.backBtn} onPress={goBack}>
        <Ionicons name="arrow-back" size={24} color="#EAECEF" />
      </TouchableOpacity>
      <View style={{ flex: 1, marginLeft: 16 }}>
        <Text style={styles.subScreenTitle}>{title}</Text>
        {subtitle && <Text style={styles.subScreenSubtitle}>{subtitle}</Text>}
      </View>
    </View>
  );

  // Filter transaction logic
  const filteredTransactions = useMemo(() => {
    const txs = transactionsData?.data ?? [];
    if (txListTab === "DEPOSITS") {
      return txs.filter((t) => t.type === "deposit");
    }
    if (txListTab === "WITHDRAWALS") {
      return txs.filter((t) => t.type === "withdrawal");
    }
    return txs;
  }, [transactionsData, txListTab]);

  // ────────────────────────────────────────────────────────────────────────────
  // ─── RENDERS BY SCREEN ──────────────────────────────────────────────────────
  // ────────────────────────────────────────────────────────────────────────────

  // 1. HOME SCREEN
  const renderHomeScreen = () => {
    const recentTxs = (transactionsData?.data ?? []).slice(0, 3);
    const dailyChangePositive = !calculatedTodayChange.includes("-");

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Balance Hero Card */}
        <TouchableOpacity
          style={styles.balanceSection}
          activeOpacity={0.9}
          onPress={() => navigateTo("PORTFOLIO_HISTORY")}
        >
          <Text style={styles.balanceLabel}>Total portfolio value</Text>
          <View style={styles.balanceRow}>
            {isLoadingWallet ? (
              <ActivityIndicator
                color="#2EBD85"
                style={{ marginVertical: 12 }}
              />
            ) : (
              <>
                <Text style={styles.balanceAmount}>
                  {showBalance
                    ? `$${formatBalance(portfolioValue)}`
                    : "••••••••"}
                </Text>
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    setShowBalance(!showBalance);
                  }}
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
            <Text
              style={[
                styles.balanceSub,
                { color: dailyChangePositive ? "#2EBD85" : "#F6465D" },
              ]}
            >
              {showBalance ? calculatedTodayChange : ""}
            </Text>
          )}

          {/* Action Row */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.depositBtn]}
              onPress={() => navigateTo("DEPOSIT_SELECT")}
            >
              <Text style={styles.depositBtnText}>Deposit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { opacity: canWithdraw ? 1 : 0.6 }]}
              onPress={() => {
                if (canWithdraw) {
                  setWithdrawAsset(balances[0]?.assetSymbol ?? "USDT");
                  navigateTo("WITHDRAW");
                } else {
                  Alert.alert(
                    "Withdrawal Locked",
                    "Please complete your identity verification to enable withdrawals.",
                  );
                }
              }}
            >
              <Text style={styles.actionBtnText}>Withdraw</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => router.push("/(tabs)/trades" as any)}
            >
              <Text style={styles.actionBtnText}>Trade</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* Withdrawal unavailable banner */}
        {!canWithdraw && (
          <View style={styles.withdrawBanner}>
            <View style={styles.withdrawBannerTop}>
              <View style={styles.withdrawBadge}>
                <Ionicons name="warning-outline" size={13} color="#f0a500" />
                <Text style={styles.withdrawBadgeText}>
                  Withdrawal unavailable
                </Text>
              </View>
            </View>
            <Text style={styles.withdrawBannerMsg}>
              {kycStatus === "pending"
                ? "Your KYC is under review. Withdrawals unlock after approval."
                : "Complete identity verification to enable withdrawals."}
            </Text>
            <View style={styles.withdrawLimitRow}>
              <Text style={styles.withdrawLimitLabel}>
                Current withdrawal limit
              </Text>
              <Text style={styles.withdrawLimitValue}>$0</Text>
            </View>
            <TouchableOpacity
              style={styles.withdrawStatusBtn}
              onPress={() =>
                router.push(
                  kycStatus === "pending" ? "/profile" : ("/kyc" as any),
                )
              }
              activeOpacity={0.8}
            >
              <Text style={styles.withdrawStatusBtnText}>
                View verification status
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.divider} />

        {/* Asset list */}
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
              return (
                <TouchableOpacity
                  key={balance.assetSymbol}
                  style={styles.assetRow}
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedAsset(balance.assetSymbol);
                    navigateTo("DEPOSIT_DETAILS");
                  }}
                >
                  <View style={styles.assetLeft}>
                    {renderAssetIcon(balance.assetSymbol)}
                    <View>
                      <Text style={styles.assetSymbol}>
                        {balance.assetSymbol === "USDT"
                          ? "Tether"
                          : balance.assetSymbol === "BTC"
                            ? "Bitcoin"
                            : "Ethereum"}
                      </Text>
                      <Text style={styles.assetSubLabel}>
                        {balance.assetSymbol}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.assetRight}>
                    <Text style={styles.assetAmount}>
                      {showBalance ? `$${formatBalance(usdValue)}` : "••••"}
                    </Text>
                    <Text style={styles.assetUsd}>
                      {showBalance
                        ? `${balance.available.toLocaleString("en-US", { maximumFractionDigits: 4 })} ${balance.assetSymbol}`
                        : ""}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Recent Transactions Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeaderTitle}>Recent transactions</Text>
          <TouchableOpacity onPress={() => navigateTo("TRANSACTIONS_LIST")}>
            <Text style={styles.sectionHeaderLink}>View all</Text>
          </TouchableOpacity>
        </View>

        {isLoadingTxs ? (
          <ActivityIndicator color="#2EBD85" style={{ marginTop: 10 }} />
        ) : recentTxs.length === 0 ? (
          <View style={styles.emptyRecentTxs}>
            <Text style={{ color: "#848E9C" }}>No transactions yet</Text>
          </View>
        ) : (
          <View style={styles.transactionsContainer}>
            {recentTxs.map((tx) => {
              const sign = tx.type === "deposit" ? "+" : "-";
              const isPending = tx.status === "pending";
              return (
                <TouchableOpacity
                  key={tx.id}
                  style={styles.txRow}
                  onPress={() => {
                    console.log("Transaction ID : ", tx.id);
                    setSelectedTxId(tx.id);
                    navigateTo("TRANSACTION_DETAILS");
                  }}
                >
                  {renderAssetIcon(tx.fromAsset || "USDT")}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.txTitle}>Sandbox {tx.type}</Text>
                    <Text
                      style={[
                        styles.txStatusText,
                        isPending && { color: "#F0A500" },
                      ]}
                    >
                      {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.txAmount,
                      { color: tx.type === "deposit" ? "#2EBD85" : "#F6465D" },
                    ]}
                  >
                    {sign}${formatBalance(tx.fromAmount)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    );
  };

  // 2. PORTFOLIO HISTORY SCREEN
  const renderPortfolioHistoryScreen = () => {
    const points = historyData?.data ?? [];
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderSubScreenHeader(
          "Portfolio history",
          "Track total balance movement over time.",
        )}

        <View style={styles.portfolioCard}>
          {renderHistoryChart()}

          {/* Range Selector */}
          <View style={styles.rangeTabsRow}>
            {(["1D", "1W", "1M", "1Y"] as const).map((r) => (
              <TouchableOpacity
                key={r}
                style={[
                  styles.rangeTabBtn,
                  historyRange === r && styles.rangeTabBtnActive,
                ]}
                onPress={() => {
                  console.log(`[WalletFlow] Swapping history range to: ${r}`);
                  setHistoryRange(r);
                }}
              >
                <Text
                  style={[
                    styles.rangeTabText,
                    historyRange === r && styles.rangeTabTextActive,
                  ]}
                >
                  {r}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* History Monthly Breakdown mock matching UI */}
        <View style={styles.historyList}>
          {isLoadingHistory ? (
            <ActivityIndicator color="#2EBD85" />
          ) : points.length === 0 ? (
            <Text style={styles.emptyText}>No historical data</Text>
          ) : (
            [...points]
              .reverse()
              .slice(0, 5)
              .map((pt, idx) => {
                const formattedDate = new Date(pt.time).toLocaleDateString(
                  "en-US",
                  {
                    month: "long",
                    year: "numeric",
                  },
                );
                // mock change values matching mockup style
                const pctChanges = [
                  "+3.8%",
                  "+1.2%",
                  "-0.8%",
                  "+2.5%",
                  "-0.3%",
                ];
                const changeStr = pctChanges[idx % pctChanges.length];
                const changePositive = !changeStr.includes("-");
                return (
                  <View key={idx} style={styles.historyRow}>
                    <View style={styles.historyRowLeft}>
                      <View style={styles.historyBadgeIcon}>
                        <Text style={{ color: "#2EBD85", fontWeight: "bold" }}>
                          P
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.historyMonth}>{formattedDate}</Text>
                        <Text style={{ color: "#848E9C", fontSize: 11 }}>
                          Portfolio value
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.historyValue}>
                        ${formatBalance(pt.valueUsd)}
                      </Text>
                      <Text
                        style={{
                          color: changePositive ? "#2EBD85" : "#F6465D",
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                      >
                        {changeStr}
                      </Text>
                    </View>
                  </View>
                );
              })
          )}
        </View>
      </ScrollView>
    );
  };

  // 3. DEPOSIT SELECTION SCREEN
  const renderDepositSelectScreen = () => {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderSubScreenHeader(
            "Deposit",
            "Choose the asset you want to fund in sandbox mode.",
          )}

          <View style={styles.depositOptionList}>
            {balances.map((balance) => {
              const isSelected = selectedAsset === balance.assetSymbol;
              const isUsdt = balance.assetSymbol === "USDT";
              const isBtc = balance.assetSymbol === "BTC";
              const isEth = balance.assetSymbol === "ETH";

              const details = isUsdt
                ? "$1.00 Recommended"
                : isBtc
                  ? "$64,200.50 Available"
                  : "$3,420.00 Available";

              return (
                <TouchableOpacity
                  key={balance.assetSymbol}
                  style={[
                    styles.depositOptionRow,
                    isSelected && styles.depositOptionRowSelected,
                  ]}
                  onPress={() => setSelectedAsset(balance.assetSymbol)}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      flex: 1,
                    }}
                  >
                    {renderAssetIcon(balance.assetSymbol)}
                    <View style={{ marginLeft: 12 }}>
                      <Text style={styles.depositOptionName}>
                        {balance.assetSymbol === "USDT"
                          ? "Tether"
                          : balance.assetSymbol === "BTC"
                            ? "Bitcoin"
                            : "Ethereum"}
                      </Text>
                      <Text style={styles.depositOptionSub}>
                        {balance.assetSymbol} •{" "}
                        {isUsdt ? "TRC20" : isBtc ? "Testnet" : "Sepolia"}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.depositOptionDetails,
                      isUsdt && { color: "#2EBD85", fontWeight: "600" },
                    ]}
                  >
                    {details}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sandboxCard}>
            <Text style={styles.sandboxCardTitle}>Sandbox only</Text>
            <Text style={styles.sandboxCardDesc}>
              Deposits create demo ledger entries for class exercises. Do not
              send real funds.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomCtaRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() => navigateTo("DEPOSIT_DETAILS")}
          >
            <Text style={styles.primaryActionBtnText}>
              Continue with {selectedAsset}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 4. DEPOSIT DETAILS SCREEN
  const renderDepositDetailsScreen = () => {
    const addressStr =
      selectedDepositAddress?.address ?? "TXYZaddressPlaceholder123456789";
    const qrVal = selectedDepositAddress?.qrPayload ?? addressStr;
    const network =
      selectedAsset === "USDT"
        ? "TRC20 sandbox network"
        : selectedAsset === "BTC"
          ? "BTC Testnet sandbox"
          : "ETH Sepolia sandbox";

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderSubScreenHeader(
          `${selectedAsset} deposit`,
          "Copy the demo address or scan the QR code.",
        )}

        <View style={styles.qrCodeCard}>
          <View style={styles.qrCodeWrapper}>
            <QRCode
              value={qrVal}
              size={150}
              color="#000000"
              backgroundColor="#ffffff"
            />
          </View>

          <View style={styles.qrDetailRow}>
            <Text style={styles.qrDetailLabel}>Network</Text>
            <Text style={styles.qrDetailValue}>{network}</Text>
          </View>

          <View style={styles.qrDetailRow}>
            <Text style={styles.qrDetailLabel}>Deposit address</Text>
            <Text
              style={styles.qrDetailValue}
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {addressStr}
            </Text>
          </View>

          <View style={styles.qrActionButtonsRow}>
            <TouchableOpacity
              style={styles.qrActionBtn}
              onPress={() => handleCopyAddress(addressStr)}
            >
              <Ionicons
                name={copiedText ? "checkmark" : "copy-outline"}
                size={16}
                color="#0B0E11"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.qrActionBtnText}>
                {copiedText ? "Copied" : "Copy address"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.qrActionBtn, { backgroundColor: "#1E2329" }]}
              onPress={() => navigateTo("DEPOSIT_SIMULATE")}
            >
              <Text style={[styles.qrActionBtnText, { color: "#EAECEF" }]}>
                Simulate deposit
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.importantAlertCard}>
          <Text style={styles.importantAlertTitle}>Important</Text>
          <Text style={styles.importantAlertText}>
            Only use the sandbox simulator in class. This address is not real
            custody.
          </Text>
        </View>
      </ScrollView>
    );
  };

  // 5. SIMULATE DEPOSIT SCREEN
  const renderSimulateDepositScreen = () => {
    return (
      <View style={{ flex: 1 }}>
        {simulatingCountdown !== null && (
          <View style={styles.overlayLoadingScreen}>
            <ActivityIndicator color="#2EBD85" size="large" />
            <Text style={styles.overlayLoadingText}>
              Settling sandbox deposit...
            </Text>
            <Text style={styles.overlayCountdownText}>
              {simulatingCountdown} seconds remaining
            </Text>
          </View>
        )}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderSubScreenHeader(
            "Simulate deposit",
            "Create a pending USDT deposit for testing polling and receipts.",
          )}

          <View style={styles.formContainer}>
            <Text style={styles.formLabel}>Asset</Text>
            <View style={styles.formDisabledInput}>
              <Text style={styles.formDisabledInputText}>{selectedAsset}</Text>
            </View>

            <Text style={styles.formLabel}>Amount</Text>
            <TextInput
              style={styles.formTextInput}
              value={simulateAmount}
              onChangeText={setSimulateAmount}
              keyboardType="numeric"
              placeholder="0.00"
              placeholderTextColor="#848E9C"
            />

            <Text style={styles.formLabel}>Settlement delay</Text>
            <View style={styles.delaySelectorsRow}>
              {[10, 20, 30].map((sec) => (
                <TouchableOpacity
                  key={sec}
                  style={[
                    styles.delayTab,
                    simulateDelay === sec && styles.delayTabActive,
                  ]}
                  onPress={() => setSimulateDelay(sec)}
                >
                  <Text
                    style={[
                      styles.delayTabText,
                      simulateDelay === sec && styles.delayTabTextActive,
                    ]}
                  >
                    {sec} seconds
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.depositPreviewCard}>
              <Text style={styles.depositPreviewTitle}>Deposit preview</Text>
              <Text style={styles.depositPreviewAmount}>
                +{simulateAmount} {selectedAsset}
              </Text>
              <Text style={styles.depositPreviewSub}>
                Status starts as pending, then completes automatically.
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomCtaRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={handleSimulateDepositSubmit}
            disabled={isSimulating}
          >
            {isSimulating ? (
              <ActivityIndicator color="#0B0E11" />
            ) : (
              <Text style={styles.primaryActionBtnText}>
                Create sandbox deposit
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 6. WITHDRAW FORM SCREEN
  const renderWithdrawScreen = () => {
    const selectedBal = balances.find((b) => b.assetSymbol === withdrawAsset);
    const balanceVal = selectedBal?.available ?? 0;
    const network =
      withdrawAsset === "USDT"
        ? "TRC20 sandbox network"
        : withdrawAsset === "BTC"
          ? "BTC sandbox network"
          : "ERC20 sandbox network";

    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderSubScreenHeader(
            "Withdraw",
            "Withdrawals require verification and transaction PIN.",
          )}

          <View style={styles.formContainer}>
            <Text style={styles.formLabel}>Asset</Text>
            <View style={styles.assetDropdownRow}>
              {balances.map((b) => (
                <TouchableOpacity
                  key={b.assetSymbol}
                  style={[
                    styles.assetDropdownPill,
                    withdrawAsset === b.assetSymbol &&
                      styles.assetDropdownPillActive,
                  ]}
                  onPress={() => setWithdrawAsset(b.assetSymbol)}
                >
                  <Text
                    style={[
                      styles.assetDropdownText,
                      withdrawAsset === b.assetSymbol &&
                        styles.assetDropdownTextActive,
                    ]}
                  >
                    {b.assetSymbol}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.assetBalanceHint}>
              Available: {balanceVal.toLocaleString()} {withdrawAsset}
            </Text>

            <Text style={styles.formLabel}>Amount</Text>
            <TextInput
              style={styles.formTextInput}
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              keyboardType="numeric"
              placeholder="0.00"
              placeholderTextColor="#848E9C"
            />

            <Text style={styles.formLabel}>Destination address</Text>
            <TextInput
              style={styles.formTextInput}
              value={withdrawAddress}
              onChangeText={setWithdrawAddress}
              placeholder="Enter wallet address"
              placeholderTextColor="#848E9C"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.formLabel}>Network</Text>
            <View style={styles.formDisabledInput}>
              <Text style={styles.formDisabledInputText}>{network}</Text>
            </View>

            <View style={styles.limitInfoCard}>
              <Text style={styles.limitInfoTitle}>Verified limit</Text>
              <Text style={styles.limitInfoText}>
                ${limitPerTransaction.toLocaleString()} per request • $
                {limitDaily.toLocaleString()} daily
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomCtaRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={handleWithdrawPreview}
          >
            <Text style={styles.primaryActionBtnText}>Preview withdrawal</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 7. CONFIRM WITHDRAWAL SCREEN
  const renderConfirmWithdrawalScreen = () => {
    const fee =
      withdrawAsset === "USDT" ? 1.0 : withdrawAsset === "BTC" ? 0.0001 : 0.005;
    const amountVal = parseFloat(withdrawAmount) || 0;
    const receiveAmount = Math.max(0, amountVal - fee);
    const network =
      withdrawAsset === "USDT"
        ? "TRC20"
        : withdrawAsset === "BTC"
          ? "BTC"
          : "ERC20";

    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderSubScreenHeader(
            "Confirm withdrawal",
            "Review every detail before submitting.",
          )}

          <View style={styles.confirmAmountSection}>
            <Text style={styles.confirmAmountValue}>
              {amountVal.toLocaleString("en-US", { minimumFractionDigits: 2 })}{" "}
              {withdrawAsset}
            </Text>
          </View>

          <View style={styles.confirmDetailsCard}>
            <View style={styles.confirmDetailRow}>
              <Text style={styles.confirmDetailLabel}>Asset</Text>
              <Text style={styles.confirmDetailValue}>{withdrawAsset}</Text>
            </View>
            <View style={styles.confirmDetailRow}>
              <Text style={styles.confirmDetailLabel}>Network</Text>
              <Text style={styles.confirmDetailValue}>{network}</Text>
            </View>
            <View style={styles.confirmDetailRow}>
              <Text style={styles.confirmDetailLabel}>Address</Text>
              <Text
                style={styles.confirmDetailValue}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {withdrawAddress}
              </Text>
            </View>
            <View style={styles.confirmDetailRow}>
              <Text style={styles.confirmDetailLabel}>Fee</Text>
              <Text style={styles.confirmDetailValue}>
                {fee} {withdrawAsset}
              </Text>
            </View>
            <View style={styles.confirmDetailRow}>
              <Text style={styles.confirmDetailLabel}>You receive</Text>
              <Text
                style={[
                  styles.confirmDetailValue,
                  { color: "#2EBD85", fontWeight: "700" },
                ]}
              >
                {receiveAmount.toLocaleString()} {withdrawAsset}
              </Text>
            </View>
          </View>

          <View style={styles.pinSection}>
            <Text style={styles.pinLabel}>Transaction PIN</Text>
            <TouchableOpacity
              style={styles.pinDotRow}
              activeOpacity={1}
              onPress={() => pinInputRef.current?.focus()}
            >
              {[0, 1, 2, 3].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.pinDot,
                    withdrawalPin.length > idx && styles.pinDotFilled,
                  ]}
                >
                  {withdrawalPin.length > idx && (
                    <View style={styles.pinDotInner} />
                  )}
                </View>
              ))}
            </TouchableOpacity>

            <TextInput
              ref={pinInputRef}
              style={styles.hiddenInput}
              value={withdrawalPin}
              onChangeText={(text) => {
                const clean = text.replace(/[^0-9]/g, "");
                if (clean.length <= 4) {
                  setWithdrawalPin(clean);
                }
              }}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>
        </ScrollView>

        <View style={styles.bottomCtaRow}>
          <TouchableOpacity
            style={[
              styles.primaryActionBtn,
              withdrawalPin.length < 4 && { opacity: 0.5 },
            ]}
            onPress={handleWithdrawalSubmit}
            disabled={withdrawalPin.length < 4 || isRequestingWithdrawal}
          >
            {isRequestingWithdrawal ? (
              <ActivityIndicator color="#0B0E11" />
            ) : (
              <Text style={styles.primaryActionBtnText}>Submit withdrawal</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 8. WITHDRAWAL SUBMITTED SCREEN
  const renderWithdrawalSubmittedScreen = () => {
    const formattedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
            <TouchableOpacity style={styles.backBtn} onPress={goBack}>
        <Ionicons name="arrow-back" size={24} color="#EAECEF" />
      </TouchableOpacity>
          <View
            style={{
              alignItems: "center",
              marginTop: 40,
              paddingHorizontal: 16,
            }}
          >
            <View style={styles.successCheckWrapper}>
              <Ionicons name="checkmark" size={48} color="#2EBD85" />
            </View>
            <Text style={styles.submittedTitle}>Withdrawal submitted</Text>
            <Text style={styles.submittedSubtitle}>
              Finance review can approve or reject this request.
            </Text>
          </View>

          <View style={styles.submittedDetailsCard}>
            <View style={styles.submittedRow}>
              <Text style={styles.submittedLabel}>Status</Text>
              <Text style={[styles.submittedValue, { color: "#F0A500" }]}>
                Pending review
              </Text>
            </View>
            <View style={styles.submittedRow}>
              <Text style={styles.submittedLabel}>Amount</Text>
              <Text style={styles.submittedValue}>
                {submittedWithdrawal?.amount} {submittedWithdrawal?.assetSymbol}
              </Text>
            </View>
            <View style={styles.submittedRow}>
              <Text style={styles.submittedLabel}>Fee</Text>
              <Text style={styles.submittedValue}>
                {submittedWithdrawal?.feeAssetAmount}{" "}
                {submittedWithdrawal?.assetSymbol}
              </Text>
            </View>
            <View style={styles.submittedRow}>
              <Text style={styles.submittedLabel}>Reference</Text>
              <Text style={styles.submittedValue}>
                {submittedWithdrawal?.id.substring(0, 8)}
              </Text>
            </View>
            <View style={styles.submittedRow}>
              <Text style={styles.submittedLabel}>Created</Text>
              <Text style={styles.submittedValue}>{formattedDate}</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomDoubleCtaRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() => {
              if (submittedWithdrawal) {
                // Find local transaction corresponding to this ID or load transaction details
                setSelectedTxId(submittedWithdrawal.id);
                navigateTo("TRANSACTIONS_LIST");
              } else {
                resetToHome();
              }
            }}
          >
            <Text style={styles.primaryActionBtnText}>View transaction</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.primaryActionBtn,
              { backgroundColor: "#1E2329", marginTop: 12 },
            ]}
            onPress={resetToHome}
          >
            <Text style={[styles.primaryActionBtnText, { color: "#EAECEF" }]}>
              Back to wallet
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // 9. TRANSACTIONS LIST SCREEN
  const renderTransactionsListScreen = () => {
    return (
      <View style={{ flex: 1 }}>
        {renderSubScreenHeader(
          "Transactions",
          "Deposits, withdrawals, buys, sells, and swaps.",
        )}

        {/* Tab Selector */}
        <View style={styles.tabPillRow}>
          {(["ALL", "DEPOSITS", "WITHDRAWALS"] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                styles.tabPillBtn,
                txListTab === t && styles.tabPillBtnActive,
              ]}
              onPress={() => setTxListTab(t)}
            >
              <Text
                style={[
                  styles.tabPillText,
                  txListTab === t && styles.tabPillTextActive,
                ]}
              >
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {isLoadingTxs ? (
            <ActivityIndicator color="#2EBD85" style={{ marginTop: 40 }} />
          ) : filteredTransactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="document-text-outline"
                size={44}
                color="#848E9C"
              />
              <Text style={styles.emptyTitle}>No transaction logs</Text>
              <Text style={styles.emptySub}>
                Your transactions will appear here
              </Text>
            </View>
          ) : (
            <View style={styles.transactionsContainer}>
              {filteredTransactions.map((tx) => {
                const sign = tx.type === "deposit" ? "+" : "-";
                const dateStr = new Date(tx.createdAt).toLocaleDateString(
                  "en-US",
                  {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  },
                );
                return (
                  <TouchableOpacity
                    key={tx.id}
                    style={styles.txRow}
                    onPress={() => {
                      setSelectedTxId(tx.id);
                      navigateTo("TRANSACTION_DETAILS");
                    }}
                  >
                    {renderAssetIcon(tx.fromAsset || "USDT")}
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.txTitle}>Sandbox {tx.type}</Text>
                      <Text style={styles.txStatusText}>
                        {dateStr} • {tx.status}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.txAmount,
                        {
                          color: tx.type === "deposit" ? "#2EBD85" : "#F6465D",
                        },
                      ]}
                    >
                      {sign}${formatBalance(tx.fromAmount)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    );
  };

  // 10. TRANSACTION DETAILS SCREEN
  const renderTransactionDetailsScreen = () => {
    if (isLoadingSingleTx) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#2EBD85" size="large" />
          <Text style={{ color: "#848E9C", marginTop: 12 }}>
            Loading details...
          </Text>
        </View>
      );
    }

    const tx = singleTxData?.data;
    if (!tx) {
      return (
        <View style={styles.loadingContainer}>
          <Text style={{ color: "#848E9C" }}>
            Transaction details not found.
          </Text>
          <TouchableOpacity style={styles.backBtn} onPress={goBack}>
            <Text style={{ color: "#2EBD85", marginTop: 12 }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const createdStr = new Date(tx.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const completedStr = tx.completedAt
      ? new Date(tx.completedAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Pending";

    const isDeposit = tx.type === "deposit";
    const sign = isDeposit ? "+" : "-";

    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderSubScreenHeader(
            "Transaction details",
            "A single ledger entry with status and reference.",
          )}

          <View style={styles.detailsHeaderSection}>
            <Text style={styles.detailsHeaderLabel}>Sandbox{tx.type}</Text>
            {/* //  {tx.assetSymbol || "USDT"}  */}
            <Text
              style={[
                styles.detailsHeaderAmount,
                { color: isDeposit ? "#2EBD85" : "#F6465D" },
              ]}
            >
              {sign}${formatBalance(tx.fromAmount)}
            </Text>
            <View
              style={[
                styles.statusBadge,
                isDeposit
                  ? { backgroundColor: "rgba(46,189,133,0.15)" }
                  : { backgroundColor: "rgba(240,165,0,0.15)" },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  isDeposit ? { color: "#2EBD85" } : { color: "#F0A500" },
                ]}
              >
                {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
              </Text>
            </View>
          </View>

          <View style={styles.detailsGridCard}>
            <View style={styles.detailsGridRow}>
              <Text style={styles.detailsGridLabel}>Reference</Text>
              <Text style={styles.detailsGridValue}>
                {tx.reference || tx.id.substring(0, 12)}
              </Text>
            </View>
            <View style={styles.detailsGridRow}>
              <Text style={styles.detailsGridLabel}>Asset</Text>
              <Text style={styles.detailsGridValue}>
                {tx.fromAsset || "USDT"}
              </Text>
            </View>
            <View style={styles.detailsGridRow}>
              <Text style={styles.detailsGridLabel}>Network</Text>
              <Text style={styles.detailsGridValue}>
                {tx.fromAsset === "BTC"
                  ? "BTC Testnet"
                  : tx.fromAsset === "ETH"
                    ? "Sepolia"
                    : "TRC20"}
              </Text>
            </View>
            <View style={styles.detailsGridRow}>
              <Text style={styles.detailsGridLabel}>Rate</Text>
              <Text style={styles.detailsGridValue}>$1.00</Text>
            </View>
            <View style={styles.detailsGridRow}>
              <Text style={styles.detailsGridLabel}>Created</Text>
              <Text style={styles.detailsGridValue}>{createdStr}</Text>
            </View>
            <View style={styles.detailsGridRow}>
              <Text style={styles.detailsGridLabel}>Completed</Text>
              <Text style={styles.detailsGridValue}>{completedStr}</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomCtaRow}>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={resetToHome}
          >
            <Text style={styles.primaryActionBtnText}>Back to wallet</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Switch content renderer
  const renderContent = () => {
    switch (currentScreen) {
      case "HOME":
        return renderHomeScreen();
      case "PORTFOLIO_HISTORY":
        return renderPortfolioHistoryScreen();
      case "DEPOSIT_SELECT":
        return renderDepositSelectScreen();
      case "DEPOSIT_DETAILS":
        return renderDepositDetailsScreen();
      case "DEPOSIT_SIMULATE":
        return renderSimulateDepositScreen();
      case "WITHDRAW":
        return renderWithdrawScreen();
      case "WITHDRAW_CONFIRM":
        return renderConfirmWithdrawalScreen();
      case "WITHDRAW_SUBMITTED":
        return renderWithdrawalSubmittedScreen();
      case "TRANSACTIONS_LIST":
        return renderTransactionsListScreen();
      case "TRANSACTION_DETAILS":
        return renderTransactionDetailsScreen();
      default:
        return renderHomeScreen();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      {renderContent()}
    </SafeAreaView>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// ─── STYLES ─────────────────────────────────────────────────────────────────
// ────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0E11",
  },
  scrollContent: {
    paddingBottom: 120,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0B0E11",
  },

  /* Sub Screen Header style */
  subScreenHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  backBtn: {
    padding: 4,
  },
  subScreenTitle: {
    color: "#EAECEF",
    fontSize: 24,
    fontWeight: "700",
  },
  subScreenSubtitle: {
    color: "#848E9C",
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },

  /* Balance Hero */
  balanceSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    backgroundColor: "#1E2329",
    borderRadius: 16,
    marginHorizontal: 16,
    marginTop: 16,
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
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: -0.5,
    flex: 1,
  },
  eyeBtn: {
    padding: 4,
  },
  balanceSub: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 20,
  },

  /* Action Buttons Row */
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#2B3139",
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
    color: "#EAECEF",
    fontSize: 15,
    fontWeight: "600",
  },

  /* Divider */
  divider: {
    height: 1,
    backgroundColor: "#1E2329",
    marginHorizontal: 16,
    marginVertical: 16,
  },

  /* Asset list styling */
  assetList: {
    paddingHorizontal: 16,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  assetIconText: {
    fontSize: 16,
    fontWeight: "700",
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

  /* Empty State */
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    color: "#EAECEF",
    fontSize: 16,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 4,
  },
  emptySub: {
    color: "#848E9C",
    fontSize: 13,
  },
  emptyText: {
    color: "#848E9C",
    fontSize: 14,
    textAlign: "center",
    marginTop: 20,
  },

  /* Recent Transactions Section */
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionHeaderTitle: {
    color: "#EAECEF",
    fontSize: 16,
    fontWeight: "700",
  },
  sectionHeaderLink: {
    color: "#2EBD85",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyRecentTxs: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: "center",
  },
  transactionsContainer: {
    paddingHorizontal: 16,
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E2329",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  txTitle: {
    color: "#EAECEF",
    fontSize: 14,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  txStatusText: {
    color: "#848E9C",
    fontSize: 12,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: "700",
  },

  /* Portfolio History Screen Chart */
  portfolioCard: {
    backgroundColor: "#1E2329",
    borderRadius: 16,
    marginHorizontal: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  chartPlaceholder: {
    height: 160,
    justifyContent: "center",
    alignItems: "center",
  },
  chartPlaceholderText: {
    color: "#848E9C",
    marginTop: 10,
    fontSize: 12,
  },
  chartWrapper: {
    alignItems: "center",
    justifyContent: "center",
    height: 160,
    width: "100%",
  },
  rangeTabsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 20,
    backgroundColor: "#0B0E11",
    borderRadius: 10,
    padding: 4,
  },
  rangeTabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 8,
  },
  rangeTabBtnActive: {
    backgroundColor: "#1E2329",
  },
  rangeTabText: {
    color: "#848E9C",
    fontSize: 13,
    fontWeight: "600",
  },
  rangeTabTextActive: {
    color: "#2EBD85",
  },

  /* History list monthly */
  historyList: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: "#1E2329",
  },
  historyRowLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  historyBadgeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(46, 189, 133, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  historyMonth: {
    color: "#EAECEF",
    fontSize: 14,
    fontWeight: "600",
  },
  historyValue: {
    color: "#EAECEF",
    fontSize: 14,
    fontWeight: "600",
  },

  /* Deposit Selection Screen */
  depositOptionList: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  depositOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E2329",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "transparent",
  },
  depositOptionRowSelected: {
    borderColor: "#2EBD85",
  },
  depositOptionName: {
    color: "#EAECEF",
    fontSize: 15,
    fontWeight: "600",
  },
  depositOptionSub: {
    color: "#848E9C",
    fontSize: 12,
    marginTop: 2,
  },
  depositOptionDetails: {
    color: "#848E9C",
    fontSize: 12,
  },
  sandboxCard: {
    backgroundColor: "#1a1e24",
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 12,
    padding: 16,
  },
  sandboxCardTitle: {
    color: "#EAECEF",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 6,
  },
  sandboxCardDesc: {
    color: "#848E9C",
    fontSize: 12,
    lineHeight: 18,
  },
  bottomCtaRow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
    backgroundColor: "#0B0E11",
    borderTopWidth: 0.5,
    borderTopColor: "#1E2329",
  },
  primaryActionBtn: {
    backgroundColor: "#2EBD85",
    height: 50,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  primaryActionBtnText: {
    color: "#0B0E11",
    fontSize: 16,
    fontWeight: "700",
  },

  /* Deposit Details (QR Code) */
  qrCodeCard: {
    backgroundColor: "#1E2329",
    borderRadius: 16,
    marginHorizontal: 16,
    padding: 20,
    alignItems: "center",
    marginTop: 10,
  },
  qrCodeWrapper: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  qrDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2B3139",
  },
  qrDetailLabel: {
    color: "#848E9C",
    fontSize: 13,
  },
  qrDetailValue: {
    color: "#EAECEF",
    fontSize: 13,
    fontWeight: "600",
    maxWidth: "60%",
  },
  qrActionButtonsRow: {
    flexDirection: "row",
    width: "100%",
    marginTop: 20,
    gap: 12,
  },
  qrActionBtn: {
    flex: 1,
    backgroundColor: "#2EBD85",
    height: 44,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  qrActionBtnText: {
    color: "#0B0E11",
    fontSize: 14,
    fontWeight: "700",
  },
  importantAlertCard: {
    backgroundColor: "rgba(240, 165, 0, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(240, 165, 0, 0.2)",
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
  },
  importantAlertTitle: {
    color: "#F0A500",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 6,
  },
  importantAlertText: {
    color: "#848E9C",
    fontSize: 12,
    lineHeight: 18,
  },

  /* Simulate Deposit Form screen */
  formContainer: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  formLabel: {
    color: "#848E9C",
    fontSize: 13,
    marginBottom: 8,
    marginTop: 16,
    fontWeight: "500",
  },
  formDisabledInput: {
    backgroundColor: "#1E2329",
    height: 48,
    borderRadius: 10,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  formDisabledInputText: {
    color: "#EAECEF",
    fontSize: 15,
    fontWeight: "600",
  },
  formTextInput: {
    backgroundColor: "#1E2329",
    height: 48,
    borderRadius: 10,
    color: "#EAECEF",
    paddingHorizontal: 16,
    fontSize: 15,
    fontWeight: "600",
  },
  delaySelectorsRow: {
    flexDirection: "row",
    gap: 8,
  },
  delayTab: {
    flex: 1,
    backgroundColor: "#1E2329",
    height: 40,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  delayTabActive: {
    backgroundColor: "rgba(46, 189, 133, 0.15)",
    borderWidth: 1,
    borderColor: "#2EBD85",
  },
  delayTabText: {
    color: "#848E9C",
    fontSize: 12,
    fontWeight: "600",
  },
  delayTabTextActive: {
    color: "#2EBD85",
  },
  depositPreviewCard: {
    backgroundColor: "#1E2329",
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    alignItems: "center",
  },
  depositPreviewTitle: {
    color: "#848E9C",
    fontSize: 12,
  },
  depositPreviewAmount: {
    color: "#2EBD85",
    fontSize: 28,
    fontWeight: "700",
    marginVertical: 8,
  },
  depositPreviewSub: {
    color: "#848E9C",
    fontSize: 12,
    textAlign: "center",
  },
  overlayLoadingScreen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(11, 14, 17, 0.95)",
    zIndex: 1000,
    justifyContent: "center",
    alignItems: "center",
  },
  overlayLoadingText: {
    color: "#EAECEF",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 20,
  },
  overlayCountdownText: {
    color: "#2EBD85",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 8,
  },

  /* Withdraw Screen specific */
  assetDropdownRow: {
    flexDirection: "row",
    gap: 10,
  },
  assetDropdownPill: {
    flex: 1,
    backgroundColor: "#1E2329",
    height: 44,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  assetDropdownPillActive: {
    backgroundColor: "#2EBD85",
  },
  assetDropdownText: {
    color: "#848E9C",
    fontSize: 14,
    fontWeight: "700",
  },
  assetDropdownTextActive: {
    color: "#0B0E11",
  },
  assetBalanceHint: {
    color: "#848E9C",
    fontSize: 12,
    marginTop: 6,
    textAlign: "right",
  },
  limitInfoCard: {
    backgroundColor: "rgba(46, 189, 133, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(46, 189, 133, 0.15)",
    borderRadius: 10,
    padding: 14,
    marginTop: 20,
  },
  limitInfoTitle: {
    color: "#2EBD85",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 4,
  },
  limitInfoText: {
    color: "#848E9C",
    fontSize: 12,
  },

  /* Confirm Withdrawal Screen */
  confirmAmountSection: {
    alignItems: "center",
    marginVertical: 24,
  },
  confirmAmountValue: {
    color: "#EAECEF",
    fontSize: 34,
    fontWeight: "700",
  },
  confirmDetailsCard: {
    backgroundColor: "#1E2329",
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 16,
  },
  confirmDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2B3139",
  },
  confirmDetailLabel: {
    color: "#848E9C",
    fontSize: 13,
  },
  confirmDetailValue: {
    color: "#EAECEF",
    fontSize: 13,
    fontWeight: "600",
    maxWidth: "60%",
  },
  pinSection: {
    alignItems: "center",
    marginTop: 32,
  },
  pinLabel: {
    color: "#848E9C",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 16,
  },
  pinDotRow: {
    flexDirection: "row",
    gap: 16,
  },
  pinDot: {
    width: 44,
    height: 48,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#2B3139",
    backgroundColor: "#1E2329",
    justifyContent: "center",
    alignItems: "center",
  },
  pinDotFilled: {
    borderColor: "#2EBD85",
  },
  pinDotInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#2EBD85",
  },
  hiddenInput: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },

  /* Withdrawal Submitted Screen */
  successCheckWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(46, 189, 133, 0.12)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  submittedTitle: {
    color: "#EAECEF",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
  },
  submittedSubtitle: {
    color: "#848E9C",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  submittedDetailsCard: {
    backgroundColor: "#1E2329",
    borderRadius: 14,
    marginHorizontal: 16,
    padding: 16,
    marginTop: 28,
  },
  submittedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2B3139",
  },
  submittedLabel: {
    color: "#848E9C",
    fontSize: 13,
  },
  submittedValue: {
    color: "#EAECEF",
    fontSize: 13,
    fontWeight: "600",
  },
  bottomDoubleCtaRow: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: "#0B0E11",
    borderTopWidth: 0.5,
    borderTopColor: "#1E2329",
  },

  /* Tab Pills Row */
  tabPillRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  tabPillBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1E2329",
  },
  tabPillBtnActive: {
    backgroundColor: "#2EBD85",
  },
  tabPillText: {
    color: "#848E9C",
    fontSize: 12,
    fontWeight: "700",
  },
  tabPillTextActive: {
    color: "#0B0E11",
  },

  /* Transaction Details specific */
  detailsHeaderSection: {
    alignItems: "center",
    paddingVertical: 24,
  },
  detailsHeaderLabel: {
    color: "#848E9C",
    fontSize: 14,
    fontWeight: "500",
    textTransform: "capitalize",
  },
  detailsHeaderAmount: {
    fontSize: 32,
    fontWeight: "700",
    marginVertical: 10,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  detailsGridCard: {
    backgroundColor: "#1E2329",
    borderRadius: 14,
    marginHorizontal: 16,
    padding: 16,
  },
  detailsGridRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#2B3139",
  },
  detailsGridLabel: {
    color: "#848E9C",
    fontSize: 13,
  },
  detailsGridValue: {
    color: "#EAECEF",
    fontSize: 13,
    fontWeight: "600",
  },

  /* KYC Unavailable banner */
  withdrawBanner: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#1a1e24",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(240,165,0,0.25)",
    padding: 16,
    gap: 10,
    marginTop: 16,
  },
  withdrawBannerTop: {
    flexDirection: "row",
  },
  withdrawBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(240,165,0,0.12)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 5,
  },
  withdrawBadgeText: {
    color: "#f0a500",
    fontSize: 11,
    fontWeight: "600",
  },
  withdrawBannerMsg: {
    color: "#848E9C",
    fontSize: 12,
    lineHeight: 17,
  },
  withdrawLimitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  withdrawLimitLabel: {
    color: "#848E9C",
    fontSize: 12,
  },
  withdrawLimitValue: {
    color: "#EAECEF",
    fontSize: 12,
    fontWeight: "600",
  },
  withdrawStatusBtn: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#2EBD85",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  withdrawStatusBtnText: {
    color: "#2EBD85",
    fontSize: 12,
    fontWeight: "600",
  },
});
