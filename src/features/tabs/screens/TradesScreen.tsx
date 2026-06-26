import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Rect } from "react-native-svg";
import type {
  Asset,
  LivePrice,
} from "../../auth/auth_services/market_services";
import {
  getAssetIconUri,
  useGetAssetsQuery,
  useGetLivePricesQuery,
} from "../../auth/auth_services/market_services";
import type { Quote } from "../../auth/auth_services/trade_services";
import {
  useCreateQuoteMutation,
  useExecuteTradeMutation,
} from "../../auth/auth_services/trade_services";
import { useGetMeQuery } from "../../auth/auth_services/user_services";
import type { Transaction } from "../../auth/auth_services/wallet_services";
import { useGetWalletQuery } from "../../auth/auth_services/wallet_services";

// ─── Constants ────────────────────────────────────────────────────────────────

const BG = "#121619";
const CARD = "#1a2228";
const BORDER = "#2d3748";
const GREEN = "#60d3a5";
const RED = "#f6465d";
const AMBER = "#f0a500";
const PURPLE = "#a78bfa";
const TEXT_DIM = "#8b95a1";
const { width: SCREEN_W } = Dimensions.get("window");

type ViewState =
  | "hub"
  | "buy"
  | "sell"
  | "swap"
  | "quote"
  | "expired"
  | "pin"
  | "completed"
  | "failed";
type TradeTab = "Buy" | "Sell" | "Swap";

// ─── Hub Bar Chart ─────────────────────────────────────────────────────────────

const HubChart = ({ prices }: { prices: LivePrice[] }) => {
  const btc = prices.find((p) => p.symbol === "BTC");
  const change = btc?.change24h ?? 0;
  const isPos = change >= 0;
  const barW = 5;
  const gap = 3;
  const count = 20;
  const h = 48;
  const bars = Array.from({ length: count }, (_, i) => {
    const seed = Math.abs(
      Math.sin(i * 127.1 + (btc?.priceUsd ?? 64000) * 0.0001),
    );
    const barH = 10 + seed * (h - 10);
    return barH;
  });
  return (
    <Svg width={(barW + gap) * count} height={h}>
      {bars.map((barH, i) => (
        <Rect
          key={i}
          x={i * (barW + gap)}
          y={h - barH}
          width={barW}
          height={barH}
          fill={isPos ? GREEN : RED}
          opacity={0.6 + (i / count) * 0.4}
          rx={2}
        />
      ))}
    </Svg>
  );
};

// ─── Asset Selector Pill ──────────────────────────────────────────────────────

const AssetPill = ({
  symbol,
  assets,
  iconUrl,
  onPress,
}: {
  symbol: string;
  assets: Asset[];
  iconUrl?: string;
  onPress: () => void;
}) => {
  const asset = assets.find((a) => a.symbol === symbol);
  const uri = asset?.iconUrl ? getAssetIconUri(asset.iconUrl) : undefined;
  return (
    <TouchableOpacity
      style={styles.assetPill}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {uri ? (
        <Image source={{ uri }} style={styles.pillIcon} contentFit="contain" />
      ) : (
        <View
          style={[
            styles.pillIcon,
            { backgroundColor: BORDER, borderRadius: 10 },
          ]}
        />
      )}
      <Text style={styles.pillText}>{symbol}</Text>
      <Ionicons
        name="chevron-down"
        size={14}
        color={TEXT_DIM}
        style={{ marginLeft: 2 }}
      />
    </TouchableOpacity>
  );
};

// ─── Asset Picker Modal (inline list) ─────────────────────────────────────────

const AssetPicker = ({
  assets,
  onSelect,
  onClose,
}: {
  assets: Asset[];
  onSelect: (symbol: string) => void;
  onClose: () => void;
}) => (
  <View style={styles.pickerOverlay}>
    <View style={styles.pickerCard}>
      <View style={styles.pickerHeader}>
        <Text style={styles.pickerTitle}>Select asset</Text>
        <TouchableOpacity onPress={onClose}>
          <Ionicons name="close" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {assets.map((a) => (
          <TouchableOpacity
            key={a.symbol}
            style={styles.pickerRow}
            onPress={() => {
              onSelect(a.symbol);
              onClose();
            }}
            activeOpacity={0.7}
          >
            <Image
              source={{ uri: getAssetIconUri(a.iconUrl) }}
              style={styles.pickerIcon}
              contentFit="contain"
            />
            <View>
              <Text style={styles.pickerSymbol}>{a.symbol}</Text>
              <Text style={styles.pickerName}>{a.name}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  </View>
);

// ─── Info Row ─────────────────────────────────────────────────────────────────

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

// ─── Detail Row ───────────────────────────────────────────────────────────────

const DetailRow = ({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text
      style={[
        styles.detailValue,
        valueColor ? { color: valueColor } : undefined,
      ]}
    >
      {value}
    </Text>
  </View>
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TradesScreen() {
  const router = useRouter();
  const [view, setView] = useState<ViewState>("hub");
  const [activeTab, setActiveTab] = useState<TradeTab>("Buy");
  const [fromAmount, setFromAmount] = useState("250.00");
  const [fromAsset, setFromAsset] = useState("USDT");
  const [toAsset, setToAsset] = useState("BTC");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [pin, setPin] = useState("");
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [tradeError, setTradeError] = useState<string>("");
  const [pickerTarget, setPickerTarget] = useState<"from" | "to" | null>(null);
  const pinInputRef = useRef<TextInput>(null);

  const { data: walletData } = useGetWalletQuery();
  const { data: pricesData } = useGetLivePricesQuery(undefined, {
    pollingInterval: 10000,
  });
  const { data: assetsData } = useGetAssetsQuery();
  const { data: meData } = useGetMeQuery();
  const [createQuote, { isLoading: isCreatingQuote }] =
    useCreateQuoteMutation();
  const [executeTrade, { isLoading: isExecuting }] = useExecuteTradeMutation();

  const assets: Asset[] = assetsData?.data ?? [];
  const prices: LivePrice[] = pricesData?.data ?? [];
  const balances = walletData?.data?.wallet?.balances ?? [];

  const btcPrice = prices.find((p) => p.symbol === "BTC");
  const btcChange = btcPrice?.change24h ?? 0;

  const verification = meData?.data?.verification;
  const canTrade = verification?.canTrade ?? true;
  const tradeLimit = verification?.limits?.tradePerTransactionUsd ?? Infinity;
  const kycStatus = meData?.data?.kycStatus ?? "none";

  // Live toAmount computed from price while user types
  const rateMap = React.useMemo(() => {
    const m: Record<string, number> = { USDT: 1, USDC: 1, USD: 1 };
    prices.forEach((p) => {
      m[p.symbol] = p.priceUsd;
    });
    return m;
  }, [prices]);

  const fromAmountNum = parseFloat(fromAmount) || 0;
  const fromRate = rateMap[fromAsset] ?? 1;
  const toRate = rateMap[toAsset] ?? 1;
  const liveToAmount = fromAmountNum * (fromRate / toRate);

  const getBalance = (symbol: string) =>
    balances.find((b) => b.assetSymbol === symbol)?.available ?? 0;

  // Countdown timer for quote
  useEffect(() => {
    if (view !== "quote" || !quote) return;
    setCountdown(quote.expiresInSeconds ?? 30);
    const id = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setView("expired");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [view, quote]);

  // Sync tabs with view
  useEffect(() => {
    if (view === "buy") setActiveTab("Buy");
    else if (view === "sell") setActiveTab("Sell");
    else if (view === "swap") setActiveTab("Swap");
  }, [view]);

  const handleTabPress = (tab: TradeTab) => {
    setActiveTab(tab);
    setPin("");
    if (tab === "Buy") {
      setFromAsset("USDT");
      setToAsset("BTC");
      setFromAmount("250.00");
      setView("buy");
    } else if (tab === "Sell") {
      setFromAsset("ETH");
      setToAsset("USDT");
      setFromAmount("0.50");
      setView("sell");
    } else {
      setFromAsset("SOL");
      setToAsset("BTC");
      setFromAmount("8.00");
      setView("swap");
    }
  };

  const goBack = () => {
    if (view === "quote" || view === "expired") {
      setView(
        activeTab === "Buy" ? "buy" : activeTab === "Sell" ? "sell" : "swap",
      );
    } else if (view === "pin") {
      setView("quote");
    } else if (view === "completed" || view === "failed") {
      setView("hub");
    } else {
      setView("hub");
    }
  };

  const handleGetQuote = async () => {
    const type =
      activeTab === "Buy" ? "buy" : activeTab === "Sell" ? "sell" : "swap";
    try {
      const res = await createQuote({
        type,
        fromAsset,
        toAsset,
        fromAmount: fromAmountNum,
      }).unwrap();
      setQuote(res.data);
      setView("quote");
    } catch {
      // silently ignore; user stays on form
    }
  };

  const handleExecute = async () => {
    if (!quote || pin.length < 4) return;
    try {
      const res = await executeTrade({ quoteId: quote.id, pin }).unwrap();
      setTransaction(res.data.transaction);
      setView("completed");
    } catch (err: any) {
      setTradeError(
        err?.data?.message ?? err?.message ?? "Insufficient balance",
      );
      setView("failed");
    }
  };

  const fmtNum = (n: number, decimals = 2) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

  const fmtCrypto = (n: number) => (n < 0.01 ? n.toFixed(5) : n.toFixed(4));

  const fmtCountdown = (s: number) => {
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  };

  // ── Hub View ─────────────────────────────────────────────────────────────────

  if (view === "hub") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.hubHeader}>
            <Text style={styles.hubTitle}>Trade</Text>
            <Text style={styles.hubSubtitle}>
              Buy, sell or swap with quotes that expire before execution
            </Text>
          </View>

          {/* BTC live price + chart */}
          <View style={styles.hubPriceCard}>
            <View style={styles.hubPriceLeft}>
              <Text style={styles.hubPairLabel}>BTC / USDT</Text>
              <Text style={styles.hubPrice}>
                {btcPrice ? fmtNum(btcPrice.priceUsd, 2) : "—"}
              </Text>
              <View
                style={[
                  styles.changeBadge,
                  {
                    backgroundColor: btcChange >= 0 ? `${GREEN}22` : `${RED}22`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.changeBadgeText,
                    { color: btcChange >= 0 ? GREEN : RED },
                  ]}
                >
                  {btcChange >= 0 ? "+" : ""}
                  {btcChange.toFixed(2)}%
                </Text>
              </View>
            </View>
            <HubChart prices={prices} />
          </View>

          {/* KYC locked overlay on price card */}
          {!canTrade && (
            <View style={styles.lockedOverlay}>
              <View style={styles.lockedBadge}>
                <Ionicons name="lock-closed" size={14} color="#fff" />
                <Text style={styles.lockedBadgeText}>Locked</Text>
              </View>
            </View>
          )}

          {/* Action cards or locked CTA */}
          {canTrade ? (
            <View style={styles.actionCards}>
              <TouchableOpacity
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => {
                  setFromAsset("USDT");
                  setToAsset("BTC");
                  setFromAmount("250.00");
                  setActiveTab("Buy");
                  setView("buy");
                }}
              >
                <View
                  style={[
                    styles.actionCardIcon,
                    { backgroundColor: `${GREEN}22` },
                  ]}
                >
                  <Ionicons
                    name="trending-up-outline"
                    size={20}
                    color={GREEN}
                  />
                </View>
                <View style={styles.actionCardText}>
                  <Text style={styles.actionCardTitle}>Buy crypto</Text>
                  <Text style={styles.actionCardSub}>Buy and receive BTC</Text>
                </View>
                <View
                  style={[
                    styles.actionBadge,
                    { backgroundColor: `${GREEN}33` },
                  ]}
                >
                  <Text style={[styles.actionBadgeText, { color: GREEN }]}>
                    Buy
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => {
                  setFromAsset("ETH");
                  setToAsset("USDT");
                  setFromAmount("0.50");
                  setActiveTab("Sell");
                  setView("sell");
                }}
              >
                <View
                  style={[
                    styles.actionCardIcon,
                    { backgroundColor: `${RED}22` },
                  ]}
                >
                  <Ionicons
                    name="trending-down-outline"
                    size={20}
                    color={RED}
                  />
                </View>
                <View style={styles.actionCardText}>
                  <Text style={styles.actionCardTitle}>Sell crypto</Text>
                  <Text style={styles.actionCardSub}>
                    Sell ETH BTC leave in USDT
                  </Text>
                </View>
                <View
                  style={[styles.actionBadge, { backgroundColor: `${RED}33` }]}
                >
                  <Text style={[styles.actionBadgeText, { color: RED }]}>
                    Sell
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => {
                  setFromAsset("SOL");
                  setToAsset("BTC");
                  setFromAmount("8.00");
                  setActiveTab("Swap");
                  setView("swap");
                }}
              >
                <View
                  style={[
                    styles.actionCardIcon,
                    { backgroundColor: `${PURPLE}22` },
                  ]}
                >
                  <Ionicons
                    name="swap-horizontal-outline"
                    size={20}
                    color={PURPLE}
                  />
                </View>
                <View style={styles.actionCardText}>
                  <Text style={styles.actionCardTitle}>Swap assets</Text>
                  <Text style={styles.actionCardSub}>
                    Convert between supported crypto
                  </Text>
                </View>
                <View
                  style={[
                    styles.actionBadge,
                    { backgroundColor: `${PURPLE}33` },
                  ]}
                >
                  <Text style={[styles.actionBadgeText, { color: PURPLE }]}>
                    Swap
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.lockedSection}>
              <Text style={styles.lockedMsg}>
                {kycStatus === "pending"
                  ? "Your KYC is under review. Trading unlocks after approval."
                  : "Complete KYC before you can request buy, sell, or swap quotes."}
              </Text>
              <View style={styles.lockedLimitRow}>
                <Text style={styles.lockedLimitLabel}>Trade limit</Text>
                <Text style={styles.lockedLimitValue}>$0</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { backgroundColor: GREEN, marginTop: 0 },
                ]}
                onPress={() => router.push("/kyc" as any)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color="#000"
                  style={{ marginRight: 2 }}
                />
                <Text style={[styles.primaryBtnText, { color: "#000" }]}>
                  Verify identity
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Shared header + tab bar for buy/sell/swap/quote ──────────────────────────

  const renderFormHeader = (title: string) => (
    <View style={styles.formHeader}>
      <TouchableOpacity style={styles.backBtn} onPress={goBack}>
        <Ionicons name="arrow-back" size={22} color="#fff" />
      </TouchableOpacity>
      <Text style={styles.formTitle}>{title}</Text>
      <View style={{ width: 38 }} />
    </View>
  );

  const renderTabBar = () => (
    <View style={styles.tabBar}>
      {(["Buy", "Sell", "Swap"] as TradeTab[]).map((tab) => (
        <TouchableOpacity
          key={tab}
          style={styles.tabItem}
          onPress={() => handleTabPress(tab)}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabLabel,
              activeTab === tab && styles.tabLabelActive,
            ]}
          >
            {tab}
          </Text>
          {activeTab === tab && <View style={styles.tabUnderline} />}
        </TouchableOpacity>
      ))}
    </View>
  );

  // ── Buy Form ─────────────────────────────────────────────────────────────────

  if (view === "buy" || view === "sell") {
    const isBuy = view === "buy";
    const accentColor = isBuy ? GREEN : RED;
    const availBal = getBalance(fromAsset);
    const rateDisplay = isBuy
      ? `1 ${toAsset} = ${fmtNum(rateMap[toAsset] ?? 0, 2)} ${fromAsset}`
      : `1 ${fromAsset} = ${fmtNum(rateMap[fromAsset] ?? 0, 2)} ${toAsset}`;
    const feeEst = isBuy ? 0 : fromAmountNum * (rateMap[fromAsset] ?? 0) * 0.01;
    const receiveAfterFees = isBuy
      ? 0
      : fromAmountNum * (rateMap[fromAsset] ?? 0) - feeEst;

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          {renderFormHeader(isBuy ? "Buy Bitcoin" : "Sell Ethereum")}
          {renderTabBar()}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formScroll}
            keyboardShouldPersistTaps="handled"
          >
            {/* You pay */}
            <View style={styles.amountBlock}>
              <Text style={styles.amountLabel}>
                {isBuy ? "You pay" : "You pay"}
              </Text>
              <View style={styles.amountRow}>
                <TextInput
                  style={styles.amountInput}
                  value={fromAmount}
                  onChangeText={setFromAmount}
                  keyboardType="decimal-pad"
                  placeholderTextColor={TEXT_DIM}
                  selectionColor={accentColor}
                />
                {pickerTarget === "from" ? (
                  <AssetPicker
                    assets={assets.filter((a) => a.symbol !== toAsset)}
                    onSelect={(s) => setFromAsset(s)}
                    onClose={() => setPickerTarget(null)}
                  />
                ) : (
                  <AssetPill
                    symbol={fromAsset}
                    assets={assets}
                    onPress={() => setPickerTarget("from")}
                  />
                )}
              </View>
            </View>

            <View style={styles.divider} />

            {/* You receive */}
            <View style={styles.amountBlock}>
              <Text style={styles.amountLabel}>You receive</Text>
              <View style={styles.amountRow}>
                <Text style={styles.amountDisplayLarge}>
                  {fmtCrypto(liveToAmount)}
                </Text>
                {pickerTarget === "to" ? (
                  <AssetPicker
                    assets={assets.filter((a) => a.symbol !== fromAsset)}
                    onSelect={(s) => setToAsset(s)}
                    onClose={() => setPickerTarget(null)}
                  />
                ) : (
                  <AssetPill
                    symbol={toAsset}
                    assets={assets}
                    onPress={() => setPickerTarget("to")}
                  />
                )}
              </View>
            </View>

            <View style={styles.infoBlock}>
              <InfoRow
                label="Available"
                value={`${fmtNum(availBal, 2)} ${fromAsset}`}
              />
              <InfoRow label="Estimated cost" value={rateDisplay} />
              {isBuy ? (
                <InfoRow label="Verification limit" value="$5,000" />
              ) : (
                <>
                  <InfoRow
                    label="Tax estimate"
                    value={`${fmtNum(feeEst, 2)} USDT`}
                  />
                  <InfoRow
                    label="Receive after fees"
                    value={`${fmtNum(receiveAfterFees, 2)} USDT`}
                  />
                </>
              )}
            </View>
          </ScrollView>

          <View style={styles.bottomBtn}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: accentColor },
                isCreatingQuote && { opacity: 0.7 },
              ]}
              onPress={handleGetQuote}
              disabled={isCreatingQuote || fromAmountNum <= 0}
              activeOpacity={0.85}
            >
              {isCreatingQuote ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Get quote</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ── Swap Form ─────────────────────────────────────────────────────────────────

  if (view === "swap") {
    const availBal = getBalance(fromAsset);
    const swapRateDisplay = `${fromAsset} → ${toAsset} + ${fromAsset === "BTC" || toAsset === "BTC" ? "BTC" : toAsset}`;
    const feeEst = fromAmountNum * (rateMap[fromAsset] ?? 0) * 0.005;

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          {renderFormHeader("Swap assets")}
          {renderTabBar()}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formScroll}
            keyboardShouldPersistTaps="handled"
          >
            {/* You send */}
            <View style={styles.amountBlock}>
              <Text style={styles.amountLabel}>You send</Text>
              <View style={styles.amountRow}>
                <TextInput
                  style={styles.amountInput}
                  value={fromAmount}
                  onChangeText={setFromAmount}
                  keyboardType="decimal-pad"
                  placeholderTextColor={TEXT_DIM}
                  selectionColor={GREEN}
                />
                {pickerTarget === "from" ? (
                  <AssetPicker
                    assets={assets.filter((a) => a.symbol !== toAsset)}
                    onSelect={(s) => setFromAsset(s)}
                    onClose={() => setPickerTarget(null)}
                  />
                ) : (
                  <AssetPill
                    symbol={fromAsset}
                    assets={assets}
                    onPress={() => setPickerTarget("from")}
                  />
                )}
              </View>
            </View>

            {/* Swap icon */}
            <View style={styles.swapIconRow}>
              <TouchableOpacity
                style={styles.swapIconBtn}
                onPress={() => {
                  const tmp = fromAsset;
                  setFromAsset(toAsset);
                  setToAsset(tmp);
                }}
              >
                <Ionicons name="swap-vertical" size={20} color={TEXT_DIM} />
              </TouchableOpacity>
            </View>

            {/* You receive */}
            <View style={styles.amountBlock}>
              <Text style={styles.amountLabel}>You receive</Text>
              <View style={styles.amountRow}>
                <Text style={styles.amountDisplayLarge}>
                  {fmtCrypto(liveToAmount)}
                </Text>
                {pickerTarget === "to" ? (
                  <AssetPicker
                    assets={assets.filter((a) => a.symbol !== fromAsset)}
                    onSelect={(s) => setToAsset(s)}
                    onClose={() => setPickerTarget(null)}
                  />
                ) : (
                  <AssetPill
                    symbol={toAsset}
                    assets={assets}
                    onPress={() => setPickerTarget("to")}
                  />
                )}
              </View>
            </View>

            <View style={styles.infoBlock}>
              <InfoRow
                label="Available"
                value={`${fmtNum(availBal, 4)} ${fromAsset}`}
              />
              <InfoRow
                label="Rate"
                value={`${fromAsset} → ${toAsset} + ${toAsset}`}
              />
              <InfoRow
                label="Fee estimate"
                value={`${fmtNum(feeEst, 2)} ${toAsset === "USDT" ? "USDT" : "USD"}`}
              />
              <InfoRow label="Quote expires" value="30 seconds" />
            </View>
          </ScrollView>

          <View style={styles.bottomBtn}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: GREEN },
                isCreatingQuote && { opacity: 0.7 },
              ]}
              onPress={handleGetQuote}
              disabled={isCreatingQuote || fromAmountNum <= 0}
              activeOpacity={0.85}
            >
              {isCreatingQuote ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Preview swap</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ── Quote Preview ─────────────────────────────────────────────────────────────

  if (view === "quote" && quote) {
    const feeAsset = quote.toAsset === "USDT" ? "USDT" : quote.fromAsset;
    const fromUsd =
      quote.fromAmount *
      (quote.fromAsset === "USDT" || quote.fromAsset === "USDC"
        ? 1
        : (rateMap[quote.fromAsset] ?? 1));
    const isLimitExceeded = isFinite(tradeLimit) && fromUsd > tradeLimit;

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        {renderFormHeader("Quote preview")}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.formScroll}
        >
          {isLimitExceeded ? (
            <>
              <View style={styles.limitWarningBox}>
                <Ionicons
                  name="warning-outline"
                  size={18}
                  color={AMBER}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.limitWarningText}>
                  The top amount is above your current verification level.
                </Text>
              </View>

              <View style={styles.limitAmountRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.limitAmountLarge}>
                    {fmtNum(quote.fromAmount, 2)} {quote.fromAsset}
                  </Text>
                  <Text style={styles.limitReceiveLarge}>
                    {fmtCrypto(quote.toAmount)} {quote.toAsset}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 6 }}>
                  {verification?.status === "approved" &&
                    verification.level > 0 && (
                      <View style={styles.level2Badge}>
                        <Text style={styles.level2BadgeText}>
                          Level {verification.level} limits active
                        </Text>
                      </View>
                    )}
                  <View style={styles.limitExceededBadge}>
                    <Ionicons name="lock-closed" size={12} color={RED} />
                    <Text style={styles.limitExceededText}>Limit exceeded</Text>
                  </View>
                </View>
              </View>

              <View style={styles.limitRow}>
                <Text style={styles.limitRowLabel}>Current trade limit</Text>
                <Text style={styles.limitRowValue}>
                  ${fmtNum(tradeLimit, 0)}
                </Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.countdownBlock}>
                <Text style={styles.countdownLabel}>Expires in</Text>
                <Text style={styles.countdownTimer}>
                  {fmtCountdown(countdown)}
                </Text>
              </View>
              <View style={styles.quoteDetailsCard}>
                <DetailRow
                  label="From"
                  value={`${fmtNum(quote.fromAmount, 2)} ${quote.fromAsset}`}
                />
                <DetailRow
                  label="To"
                  value={`${fmtCrypto(quote.toAmount)} ${quote.toAsset}`}
                />
                <DetailRow
                  label="Rate"
                  value={`1 ${quote.fromAsset === "USDT" ? quote.toAsset : quote.fromAsset} = ${fmtNum(quote.rate, 2)} ${quote.fromAsset === "USDT" ? quote.fromAsset : quote.toAsset}`}
                />
                <DetailRow
                  label="Fee"
                  value={`${fmtNum(quote.feeAmount, 2)} ${feeAsset}`}
                />
                <DetailRow
                  label="Estimated receive"
                  value={`${fmtCrypto(quote.toAmount)} ${quote.toAsset}`}
                  valueColor={GREEN}
                />
              </View>
            </>
          )}
        </ScrollView>

        <View style={styles.bottomBtn}>
          {isLimitExceeded ? (
            <>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { backgroundColor: RED, marginBottom: 12 },
                ]}
                onPress={goBack}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryBtnText}>Edit amount</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  {
                    backgroundColor: "transparent",
                    borderWidth: 1,
                    borderColor: BORDER,
                  },
                ]}
                activeOpacity={0.85}
              >
                <Text style={[styles.primaryBtnText, { color: "#fff" }]}>
                  View limits
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: GREEN }]}
              onPress={() => {
                setPin("");
                setView("pin");
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>Confirm with PIN</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // ── Quote Expired ─────────────────────────────────────────────────────────────

  if (view === "expired") {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        {renderFormHeader("Quote preview")}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.formScroll, styles.centeredContent]}
        >
          <View style={styles.statusIconCircle}>
            <Text style={styles.warningExclaim}>!</Text>
          </View>
          <Text style={styles.statusTitle}>Quote expired</Text>
          <Text style={styles.statusSubtitle}>
            This quote is no longer valid
          </Text>
          <Text style={styles.statusHint}>
            Get a new quote on the rate, fee, and receive amount are current.
          </Text>

          <View
            style={[styles.quoteDetailsCard, { marginTop: 28, width: "100%" }]}
          >
            <DetailRow
              label="Expired quote"
              value={quote?.id ?? "quote_abc123"}
            />
            <DetailRow
              label="Previous receive"
              value={
                quote
                  ? `${fmtCrypto(quote.toAmount)} ${quote.toAsset}`
                  : "0.00384 BTC"
              }
            />
          </View>
        </ScrollView>

        <View style={styles.bottomBtn}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: AMBER }]}
            onPress={handleGetQuote}
            disabled={isCreatingQuote}
            activeOpacity={0.85}
          >
            {isCreatingQuote ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Get new quote</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── PIN Entry ─────────────────────────────────────────────────────────────────

  if (view === "pin") {
    const summaryFrom = quote
      ? `${fmtNum(quote.fromAmount, 2)} ${quote.fromAsset}`
      : "";
    const summaryTo = quote
      ? `${fmtCrypto(quote.toAmount)} ${quote.toAsset}`
      : "";
    const summaryFee = quote
      ? `${fmtNum(quote.feeAmount, 2)} ${quote.fromAsset === "USDT" ? "USDT" : quote.fromAsset}`
      : "";
    const tradeTypeLabel =
      activeTab === "Buy" ? "Buy" : activeTab === "Sell" ? "Sell" : "Swap";

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        {renderFormHeader("Confirm trade")}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.pinSummaryCard}>
              <Text style={styles.pinSummaryTitle}>
                {tradeTypeLabel} {quote?.toAsset ?? "BTC"}
              </Text>
              <Text style={styles.pinSummaryDetail}>
                {summaryFrom} → {summaryTo}
              </Text>
              <Text style={styles.pinSummaryFee}>Fee {summaryFee}</Text>
            </View>

            <Text style={styles.pinSectionLabel}>Transaction PIN</Text>

            {/* PIN dots */}
            <TouchableOpacity
              style={styles.pinDotsRow}
              onPress={() => pinInputRef.current?.focus()}
              activeOpacity={1}
            >
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[styles.pinDot, pin.length > i && styles.pinDotFilled]}
                />
              ))}
            </TouchableOpacity>

            {/* Hidden PIN input */}
            <TextInput
              ref={pinInputRef}
              value={pin}
              onChangeText={(v) => setPin(v.replace(/[^0-9]/g, "").slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              style={styles.hiddenInput}
              autoFocus
            />

            <Text style={styles.pinHint}>
              The API executes only after POST /trade/execute with quoteId and
              PIN.
            </Text>
          </ScrollView>

          <View style={styles.bottomBtn}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: GREEN },
                (pin.length < 4 || isExecuting) && styles.btnDisabled,
              ]}
              onPress={handleExecute}
              disabled={pin.length < 4 || isExecuting}
              activeOpacity={0.85}
            >
              {isExecuting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Execute trade</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ── Trade Completed ───────────────────────────────────────────────────────────

  if (view === "completed" && transaction) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        {renderFormHeader("Trade completed")}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.formScroll, styles.centeredContent]}
        >
          <View
            style={[
              styles.statusIconCircle,
              { backgroundColor: `${GREEN}22`, borderColor: GREEN },
            ]}
          >
            <Ionicons name="checkmark" size={36} color={GREEN} />
          </View>
          <Text style={styles.statusTitle}>Trade completed</Text>
          <Text style={styles.completedAmount}>
            {fmtCrypto(transaction.toAmount)} {transaction.toAsset} received
          </Text>

          <View
            style={[styles.quoteDetailsCard, { marginTop: 28, width: "100%" }]}
          >
            <DetailRow label="Reference" value={transaction.reference} />
            <DetailRow
              label="Paid"
              value={`${fmtNum(transaction.fromAmount, 2)} ${transaction.fromAsset}`}
            />
            <DetailRow
              label="Received"
              value={`${fmtCrypto(transaction.toAmount)} ${transaction.toAsset}`}
              valueColor={GREEN}
            />
            <DetailRow
              label="Fee"
              value={`${fmtNum(transaction.feeAmount, 2)} USDT`}
            />
            <DetailRow label="Status" value="Completed" valueColor={GREEN} />
          </View>
        </ScrollView>

        <View style={styles.bottomBtn}>
          <TouchableOpacity
            style={[styles.outlineBtn]}
            onPress={() => setView("hub")}
            activeOpacity={0.85}
          >
            <Text style={styles.outlineBtnText}>View transaction</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Trade Failed ──────────────────────────────────────────────────────────────

  if (view === "failed") {
    const required = quote
      ? `${fmtNum(quote.fromAmount, 2)} ${quote.fromAsset}`
      : "250.00 USDT";
    const available = `${fmtNum(getBalance(fromAsset), 2)} ${fromAsset}`;

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        {renderFormHeader("Trade failed")}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.formScroll, styles.centeredContent]}
        >
          <View
            style={[
              styles.statusIconCircle,
              { backgroundColor: `${RED}22`, borderColor: RED },
            ]}
          >
            <Ionicons name="close" size={36} color={RED} />
          </View>
          <Text style={styles.statusTitle}>Trade failed</Text>
          <Text style={styles.statusSubtitle}>
            {tradeError || "Insufficient balance"}
          </Text>
          <Text style={styles.statusHint}>
            Your available USDT balance changed before the quote was executed.
          </Text>

          <View
            style={[styles.quoteDetailsCard, { marginTop: 28, width: "100%" }]}
          >
            <DetailRow label="Required" value={required} />
            <DetailRow label="Available" value={available} valueColor={RED} />
            <DetailRow label="Status" value="Failed" valueColor={RED} />
          </View>
        </ScrollView>

        <View style={styles.bottomBtn}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: RED }]}
            onPress={() =>
              setView(
                activeTab === "Buy"
                  ? "buy"
                  : activeTab === "Sell"
                    ? "sell"
                    : "swap",
              )
            }
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Edit amount</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Fallback (quote loaded but view=quote without quote object) - return to hub
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={GREEN} size="large" />
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // ── KYC Locked hub ──────────────────────────────────────────────────────────
  lockedOverlay: {
    marginHorizontal: 20,
    marginTop: -8,
    marginBottom: 8,
    alignItems: "center",
  },
  lockedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: RED,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },
  lockedBadgeText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
  },
  lockedSection: {
    marginHorizontal: 20,
    marginTop: 8,
    gap: 16,
  },
  lockedMsg: {
    color: TEXT_DIM,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  lockedLimitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: CARD,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  lockedLimitLabel: {
    color: TEXT_DIM,
    fontSize: 13,
  },
  lockedLimitValue: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },

  // ── Quote limit exceeded ─────────────────────────────────────────────────────
  limitWarningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(240,165,0,0.1)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(240,165,0,0.25)",
    padding: 14,
    marginBottom: 24,
  },
  limitWarningText: {
    color: "#f0a500",
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
  limitAmountRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
    gap: 12,
  },
  limitAmountLarge: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "700",
    marginBottom: 6,
  },
  limitReceiveLarge: {
    color: TEXT_DIM,
    fontSize: 18,
    fontWeight: "500",
  },
  level2Badge: {
    backgroundColor: `${GREEN}22`,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  level2BadgeText: {
    color: GREEN,
    fontSize: 11,
    fontWeight: "700",
  },
  limitExceededBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: `${RED}22`,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    gap: 5,
    marginBottom: 20,
  },
  limitExceededText: {
    color: RED,
    fontSize: 12,
    fontWeight: "600",
  },
  limitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: CARD,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  limitRowLabel: {
    color: TEXT_DIM,
    fontSize: 13,
  },
  limitRowValue: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },

  // ── Hub ─────────────────────────────────────────────────────────────────────
  hubHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  hubTitle: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "700",
  },
  hubSubtitle: {
    color: TEXT_DIM,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  hubPriceCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  hubPriceLeft: {
    flex: 1,
  },
  hubPairLabel: {
    color: TEXT_DIM,
    fontSize: 12,
    marginBottom: 4,
  },
  hubPrice: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  changeBadge: {
    alignSelf: "flex-start",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
  },
  changeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  actionCards: {
    marginHorizontal: 20,
    marginTop: 24,
    gap: 12,
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    gap: 12,
  },
  actionCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  actionCardText: {
    flex: 1,
  },
  actionCardTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  actionCardSub: {
    color: TEXT_DIM,
    fontSize: 12,
    marginTop: 2,
  },
  actionBadge: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  actionBadgeText: {
    fontSize: 13,
    fontWeight: "700",
  },

  // ── Form shared ─────────────────────────────────────────────────────────────
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: CARD,
    justifyContent: "center",
    alignItems: "center",
  },
  formTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    marginBottom: 4,
  },
  tabItem: {
    marginRight: 24,
    paddingBottom: 10,
    position: "relative",
  },
  tabLabel: {
    color: TEXT_DIM,
    fontSize: 15,
    fontWeight: "600",
  },
  tabLabelActive: {
    color: "#fff",
  },
  tabUnderline: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: GREEN,
    borderRadius: 2,
  },
  formScroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  amountBlock: {
    marginVertical: 8,
  },
  amountLabel: {
    color: TEXT_DIM,
    fontSize: 13,
    marginBottom: 8,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  amountInput: {
    flex: 1,
    color: "#fff",
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: -0.5,
    padding: 0,
  },
  amountDisplayLarge: {
    flex: 1,
    color: "#fff",
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  assetPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: BORDER,
    gap: 6,
  },
  pillIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  pillText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: BORDER,
    marginVertical: 16,
  },
  infoBlock: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoLabel: {
    color: TEXT_DIM,
    fontSize: 13,
  },
  infoValue: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "500",
  },
  bottomBtn: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: BG,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  btnDisabled: {
    opacity: 0.45,
  },
  outlineBtn: {
    height: 54,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: GREEN,
  },
  outlineBtnText: {
    color: GREEN,
    fontSize: 16,
    fontWeight: "700",
  },

  // ── Swap ─────────────────────────────────────────────────────────────────────
  swapIconRow: {
    alignItems: "center",
    marginVertical: 4,
  },
  swapIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    justifyContent: "center",
    alignItems: "center",
  },

  // ── Quote preview ─────────────────────────────────────────────────────────────
  countdownBlock: {
    alignItems: "center",
    paddingVertical: 24,
  },
  countdownLabel: {
    color: TEXT_DIM,
    fontSize: 13,
    marginBottom: 8,
  },
  countdownTimer: {
    color: GREEN,
    fontSize: 52,
    fontWeight: "800",
    letterSpacing: 2,
    fontVariant: ["tabular-nums"],
  },
  quoteDetailsCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: BORDER,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    color: TEXT_DIM,
    fontSize: 13,
  },
  detailValue: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "500",
  },

  // ── Status screens ────────────────────────────────────────────────────────────
  centeredContent: {
    alignItems: "center",
  },
  statusIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${AMBER}22`,
    borderWidth: 2,
    borderColor: AMBER,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 32,
    marginBottom: 20,
  },
  warningExclaim: {
    color: AMBER,
    fontSize: 36,
    fontWeight: "800",
  },
  statusTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  statusSubtitle: {
    color: TEXT_DIM,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 6,
  },
  statusHint: {
    color: TEXT_DIM,
    fontSize: 12,
    textAlign: "center",
    maxWidth: 260,
    lineHeight: 18,
  },
  completedAmount: {
    color: GREEN,
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 4,
  },

  // ── PIN ──────────────────────────────────────────────────────────────────────
  pinSummaryCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 28,
  },
  pinSummaryTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  pinSummaryDetail: {
    color: TEXT_DIM,
    fontSize: 13,
    marginBottom: 4,
  },
  pinSummaryFee: {
    color: TEXT_DIM,
    fontSize: 12,
  },
  pinSectionLabel: {
    color: TEXT_DIM,
    fontSize: 13,
    marginBottom: 20,
  },
  pinDotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginBottom: 24,
  },
  pinDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: BORDER,
    backgroundColor: "transparent",
  },
  pinDotFilled: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  hiddenInput: {
    position: "absolute",
    opacity: 0,
    width: 1,
    height: 1,
  },
  pinHint: {
    color: TEXT_DIM,
    fontSize: 11,
    textAlign: "center",
    lineHeight: 17,
    marginTop: 8,
    maxWidth: 280,
    alignSelf: "center",
  },

  // ── Asset picker ─────────────────────────────────────────────────────────────
  pickerOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    zIndex: 100,
  },
  pickerCard: {
    backgroundColor: "#1e2a34",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    width: 200,
    maxHeight: 260,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  pickerTitle: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    gap: 10,
  },
  pickerIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  pickerSymbol: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  pickerName: {
    color: TEXT_DIM,
    fontSize: 11,
  },
});
