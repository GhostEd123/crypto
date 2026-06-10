import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import BottomSheet, { BottomSheetView, BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import {
  getAssetIconUri,
  useGetAssetsQuery,
  useGetAssetBySymbolQuery,
} from '../../auth/auth_services/market_services';
import type { Asset, ChartPoint } from '../../auth/auth_services/market_services';
import {
  useGetWatchlistQuery,
  useCreatePriceAlertMutation,
} from '../../auth/auth_services/user_services';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const BG = '#121619';
const CARD = '#1a2228';
const BORDER = '#2d3748';
const GREEN = '#60d3a5';
const RED = '#f6465d';
const TEXT = '#ffffff';
const SUBTEXT = '#8b95a1';

// ─── Sparkline ────────────────────────────────────────────────────────────────

const generateSparkline = (seed: number, length = 8) =>
  Array.from({ length }, (_, i) => {
    const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    return Math.abs(x - Math.floor(x)) * 20 + 5;
  });

const Sparkline = ({ data, color }: { data: number[]; color: string }) => {
  const w = 64;
  const h = 28;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data
    .map((d, i) => `${(i / (data.length - 1)) * w},${h - ((d - min) / range) * (h - 2) + 1}`)
    .join(' L ');
  return (
    <Svg width={w} height={h}>
      <Path d={`M ${pts}`} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
};

// ─── Asset Detail Chart ────────────────────────────────────────────────────────

const DetailChart = ({ chartData, color }: { chartData: ChartPoint[]; color: string }) => {
  if (!chartData || chartData.length < 2) return null;
  const w = SCREEN_WIDTH - 32;
  const h = 140;
  const prices = chartData.map((p) => p.priceUsd);
  const max = Math.max(...prices);
  const min = Math.min(...prices);
  const range = max - min || 1;
  const pts = prices.map((p, i) => ({
    x: (i / (prices.length - 1)) * w,
    y: h - ((p - min) / range) * (h - 10) + 5,
  }));
  const linePath = pts.map((p, i) => (i === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`)).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x},${h} L ${pts[0].x},${h} Z`;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.3" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={areaPath} fill="url(#areaGrad)" />
      <Path d={linePath} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
};

// ─── Coin Row ─────────────────────────────────────────────────────────────────

interface CoinRowProps {
  asset: Asset;
  index: number;
  onPress: (asset: Asset) => void;
  rightAction?: React.ReactNode;
}

const CoinRow = ({ asset, index, onPress, rightAction }: CoinRowProps) => {
  const isPositive = asset.change24h >= 0;
  const color = isPositive ? GREEN : RED;
  const sparkline = generateSparkline(index * 3.7 + asset.priceUsd * 0.001);

  return (
    <TouchableOpacity style={styles.coinRow} activeOpacity={0.7} onPress={() => onPress(asset)}>
      <View style={styles.coinLeft}>
        <View style={styles.iconCircle}>
          <Image
            source={{ uri: getAssetIconUri(asset.iconUrl) }}
            style={styles.coinIcon}
            contentFit="contain"
          />
        </View>
        <View style={styles.coinMeta}>
          <Text style={styles.coinName} numberOfLines={1}>{asset.name}</Text>
          <Text style={styles.coinSymbol}>{asset.symbol}</Text>
        </View>
      </View>

      <View style={styles.sparklineContainer}>
        <Sparkline data={sparkline} color={color} />
      </View>

      <View style={styles.coinRight}>
        <Text style={styles.coinPrice}>
          ${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>
        <View style={[styles.changeBadge, { backgroundColor: isPositive ? 'rgba(96,211,165,0.15)' : 'rgba(246,70,93,0.15)' }]}>
          <Text style={[styles.coinChange, { color }]}>
            {isPositive ? '+' : ''}{asset.change24h.toFixed(2)}%
          </Text>
        </View>
      </View>

      {rightAction}
    </TouchableOpacity>
  );
};

// ─── Asset Detail Bottom Sheet ────────────────────────────────────────────────

interface AssetDetailSheetProps {
  symbol: string | null;
  bottomSheetRef: React.RefObject<BottomSheetMethods | null>;
  onClose: () => void;
}

const AssetDetailSheet = ({ symbol, bottomSheetRef, onClose }: AssetDetailSheetProps) => {
  const { data, isLoading } = useGetAssetBySymbolQuery(symbol ?? '', { skip: !symbol });
  const asset = data?.data;
  const isPositive = (asset?.change24h ?? 0) >= 0;
  const color = isPositive ? GREEN : RED;
  const snapPoints = useMemo(() => ['65%', '90%'], []);

  const renderBackdrop = useCallback(
    (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />,
    []
  );

  return (
    <BottomSheet
      ref={bottomSheetRef as React.RefObject<BottomSheetMethods>}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.sheetBg}
      handleIndicatorStyle={styles.sheetHandle}
      onClose={onClose}
    >
      <BottomSheetView style={styles.sheetContent}>
        {isLoading || !asset ? (
          <ActivityIndicator color={GREEN} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.sheetHeader}>
              <View style={styles.iconCircle}>
                <Image source={{ uri: getAssetIconUri(asset.iconUrl) }} style={styles.coinIcon} contentFit="contain" />
              </View>
              <Text style={styles.sheetTitle}>{asset.name}</Text>
            </View>

            <Text style={styles.detailPrice}>
              {asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
            <View style={[styles.changeBadge, { backgroundColor: isPositive ? 'rgba(96,211,165,0.15)' : 'rgba(246,70,93,0.15)', alignSelf: 'flex-start', marginBottom: 20 }]}>
              <Text style={[styles.coinChange, { color }]}>
                {isPositive ? '+' : ''}{asset.change24h.toFixed(2)}%
              </Text>
            </View>

            <View style={styles.detailChartWrap}>
              <DetailChart chartData={asset.chart} color={color} />
            </View>

            <TouchableOpacity style={styles.buyButton} activeOpacity={0.85}>
              <Text style={styles.buyButtonText}>Buy</Text>
            </TouchableOpacity>
          </>
        )}
      </BottomSheetView>
    </BottomSheet>
  );
};

// ─── Price Alert Bottom Sheet ─────────────────────────────────────────────────

interface AlertSheetProps {
  asset: Asset | null;
  bottomSheetRef: React.RefObject<BottomSheetMethods | null>;
  onClose: () => void;
  onCreated: (asset: Asset, direction: 'above' | 'below', target: number) => void;
}

const PriceAlertSheet = ({ asset, bottomSheetRef, onClose, onCreated }: AlertSheetProps) => {
  const [direction, setDirection] = useState<'above' | 'below'>('above');
  const [targetPrice, setTargetPrice] = useState('');
  const [createAlert, { isLoading }] = useCreatePriceAlertMutation();
  const snapPoints = useMemo(() => ['75%'], []);

  const renderBackdrop = useCallback(
    (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />,
    []
  );

  const handleCreate = async () => {
    if (!asset || !targetPrice) return;
    const target = parseFloat(targetPrice);
    if (isNaN(target) || target <= 0) return;
    try {
      await createAlert({ assetSymbol: asset.symbol, direction, targetPriceUsd: target }).unwrap();
      onCreated(asset, direction, target);
    } catch {}
  };

  return (
    <BottomSheet
      ref={bottomSheetRef as React.RefObject<BottomSheetMethods>}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.sheetBg}
      handleIndicatorStyle={styles.sheetHandle}
      onClose={onClose}
      keyboardBehavior="interactive"
    >
      <BottomSheetScrollView contentContainerStyle={styles.alertSheetContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.alertSheetTitle}>Create price alert</Text>
        <Text style={styles.alertSheetSubtitle}>Get notified when BTC crosses your target.</Text>

        {asset && (
          <View style={styles.alertAssetRow}>
            <View style={styles.iconCircle}>
              <Image source={{ uri: getAssetIconUri(asset.iconUrl) }} style={styles.coinIcon} contentFit="contain" />
            </View>
            <View>
              <Text style={styles.alertAssetName}>{asset.name}</Text>
              <Text style={styles.coinSymbol}>{asset.symbol}</Text>
            </View>
            <Text style={styles.alertAssetPrice}>
              ${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
        )}

        <View style={styles.directionToggle}>
          <TouchableOpacity
            style={[styles.directionBtn, direction === 'above' && styles.directionBtnActive]}
            onPress={() => setDirection('above')}
          >
            <Text style={[styles.directionBtnText, direction === 'above' && styles.directionBtnTextActive]}>Above</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.directionBtn, direction === 'below' && styles.directionBtnActive]}
            onPress={() => setDirection('below')}
          >
            <Text style={[styles.directionBtnText, direction === 'below' && styles.directionBtnTextActive]}>Below</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.alertLabel}>Target price</Text>
        <View style={styles.targetInputRow}>
          <TextInput
            style={styles.targetInput}
            value={targetPrice}
            onChangeText={setTargetPrice}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={SUBTEXT}
          />
          <Text style={styles.targetCurrency}>USD</Text>
        </View>

        <View style={styles.alertInfoRow}>
          <Text style={styles.alertInfoLabel}>Trigger</Text>
          <Text style={styles.alertInfoValue}>
            {asset?.symbol ?? ''} {direction} ${targetPrice || '—'}
          </Text>
        </View>
        <View style={styles.alertInfoRow}>
          <Text style={styles.alertInfoLabel}>Status</Text>
          <Text style={styles.alertInfoValue}>Active after creation</Text>
        </View>

        <TouchableOpacity
          style={[styles.buyButton, { marginTop: 24 }, (!targetPrice || isLoading) && { opacity: 0.5 }]}
          onPress={handleCreate}
          disabled={!targetPrice || isLoading}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.buyButtonText}>Create alert</Text>
          )}
        </TouchableOpacity>
      </BottomSheetScrollView>
    </BottomSheet>
  );
};

// ─── Alert Created Overlay ────────────────────────────────────────────────────

interface AlertCreatedOverlayProps {
  visible: boolean;
  asset: Asset | null;
  direction: 'above' | 'below' | null;
  target: number | null;
  onClose: () => void;
}

const AlertCreatedOverlay = ({ visible, asset, direction, target, onClose }: AlertCreatedOverlayProps) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlayBg}>
      <View style={styles.overlayCard}>
        <View style={styles.overlayCheckCircle}>
          <Ionicons name="checkmark" size={36} color="#000" />
        </View>
        <Text style={styles.overlayTitle}>Alert created</Text>
        <Text style={styles.overlaySummary}>
          {asset?.symbol} {direction} ${target?.toLocaleString('en-US')}
        </Text>
        <View style={styles.overlayDivider} />
        <View style={styles.overlayDetailRow}>
          <Text style={styles.overlayDetailLabel}>Asset</Text>
          <Text style={styles.overlayDetailValue}>{asset?.symbol}</Text>
        </View>
        <View style={styles.overlayDetailRow}>
          <Text style={styles.overlayDetailLabel}>Direction</Text>
          <Text style={[styles.overlayDetailValue, { textTransform: 'capitalize' }]}>{direction}</Text>
        </View>
        <View style={styles.overlayDetailRow}>
          <Text style={styles.overlayDetailLabel}>Target</Text>
          <Text style={styles.overlayDetailValue}>${target?.toLocaleString('en-US')}</Text>
        </View>
        <TouchableOpacity style={[styles.buyButton, { marginTop: 28, backgroundColor: CARD, borderWidth: 1, borderColor: BORDER }]} onPress={onClose}>
          <Text style={[styles.buyButtonText, { color: TEXT }]}>View alerts</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

// ─── All / Gainers tab ────────────────────────────────────────────────────────

type MarketTab = 'All' | 'Gainers' | 'Watchlist';

interface AllGainersListProps {
  tab: 'All' | 'Gainers';
  search: string;
  onCoinPress: (asset: Asset) => void;
}

const AllGainersList = ({ tab, search, onCoinPress }: AllGainersListProps) => {
  const params = useMemo(() => {
    const base = tab === 'Gainers' ? { sort: 'change24h' as const, order: 'desc' as const } : {};
    return search ? { ...base, q: search } : base;
  }, [tab, search]);

  const { data, isLoading, isFetching } = useGetAssetsQuery(params, { pollingInterval: 15000 });
  const assets = data?.data ?? [];

  if (isLoading) {
    return <ActivityIndicator color={GREEN} style={{ marginTop: 40 }} />;
  }

  return (
    <FlatList
      data={assets}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <CoinRow asset={item} index={index} onPress={onCoinPress} />
      )}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No assets found</Text>
      }
      ListFooterComponent={
        isFetching && !isLoading ? (
          <ActivityIndicator color={GREEN} style={{ marginVertical: 12 }} />
        ) : null
      }
    />
  );
};

// ─── Watchlist tab ────────────────────────────────────────────────────────────

interface WatchlistTabProps {
  onCoinPress: (asset: Asset) => void;
  onAlertPress: (asset: Asset) => void;
  onExplorePress: () => void;
}

const WatchlistTab = ({ onCoinPress, onAlertPress, onExplorePress }: WatchlistTabProps) => {
  const { data, isLoading } = useGetWatchlistQuery();
  const assets = data?.data ?? [];

  if (isLoading) {
    return <ActivityIndicator color={GREEN} style={{ marginTop: 40 }} />;
  }

  return (
    <FlatList
      data={assets}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <CoinRow
          asset={item}
          index={index}
          onPress={onCoinPress}
          rightAction={
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={() => onAlertPress(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="notifications-outline" size={18} color={SUBTEXT} />
            </TouchableOpacity>
          }
        />
      )}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No watchlist assets yet</Text>
      }
      ListFooterComponent={
        <View style={styles.watchlistFooter}>
          <Text style={styles.watchlistFooterTitle}>Add more assets</Text>
          <Text style={styles.watchlistFooterSub}>Explore the market to add coins to your watchlist.</Text>
          <TouchableOpacity style={styles.buyButton} onPress={onExplorePress} activeOpacity={0.85}>
            <Text style={styles.buyButtonText}>Explore markets</Text>
          </TouchableOpacity>
        </View>
      }
    />
  );
};

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function MarketsScreen() {
  const [activeTab, setActiveTab] = useState<MarketTab>('All');
  const [search, setSearch] = useState('');

  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [alertAsset, setAlertAsset] = useState<Asset | null>(null);

  const [alertCreated, setAlertCreated] = useState(false);
  const [alertDirection, setAlertDirection] = useState<'above' | 'below' | null>(null);
  const [alertTarget, setAlertTarget] = useState<number | null>(null);

  const detailSheetRef = useRef<BottomSheet>(null);
  const alertSheetRef = useRef<BottomSheet>(null);

  const handleCoinPress = useCallback((asset: Asset) => {
    setSelectedAsset(asset);
    detailSheetRef.current?.expand();
  }, []);

  const handleDetailClose = useCallback(() => {
    setSelectedAsset(null);
  }, []);

  const handleAlertPress = useCallback((asset: Asset) => {
    setAlertAsset(asset);
    alertSheetRef.current?.expand();
  }, []);

  const handleAlertClose = useCallback(() => {
    setAlertAsset(null);
  }, []);

  const handleAlertCreated = useCallback((asset: Asset, direction: 'above' | 'below', target: number) => {
    alertSheetRef.current?.close();
    setAlertDirection(direction);
    setAlertTarget(target);
    setAlertCreated(true);
  }, []);

  const handleAlertCreatedClose = useCallback(() => {
    setAlertCreated(false);
    setAlertAsset(null);
    setAlertDirection(null);
    setAlertTarget(null);
  }, []);

  const TABS: MarketTab[] = ['All', 'Gainers', 'Watchlist'];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Markets</Text>
        <Text style={styles.pageSubtitle}>Search assets, see the prices, and open a coin detail screen</Text>
      </View>

      <View style={styles.searchBarWrap}>
        <Ionicons name="search-outline" size={18} color={SUBTEXT} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search coin or symbol"
          placeholderTextColor={SUBTEXT}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={18} color={SUBTEXT} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tabRow}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabPill, activeTab === tab && styles.tabPillActive]}
            onPress={() => setActiveTab(tab)}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabPillText, activeTab === tab && styles.tabPillTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'All' || activeTab === 'Gainers' ? (
        <AllGainersList tab={activeTab} search={search} onCoinPress={handleCoinPress} />
      ) : (
        <WatchlistTab
          onCoinPress={handleCoinPress}
          onAlertPress={handleAlertPress}
          onExplorePress={() => setActiveTab('All')}
        />
      )}

      <AssetDetailSheet
        symbol={selectedAsset?.symbol ?? null}
        bottomSheetRef={detailSheetRef}
        onClose={handleDetailClose}
      />

      <PriceAlertSheet
        asset={alertAsset}
        bottomSheetRef={alertSheetRef}
        onClose={handleAlertClose}
        onCreated={handleAlertCreated}
      />

      <AlertCreatedOverlay
        visible={alertCreated}
        asset={alertAsset}
        direction={alertDirection}
        target={alertTarget}
        onClose={handleAlertCreatedClose}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },

  pageHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  pageTitle: {
    color: TEXT,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 4,
  },
  pageSubtitle: {
    color: SUBTEXT,
    fontSize: 12,
    lineHeight: 17,
  },

  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    marginHorizontal: 16,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: TEXT,
    fontSize: 14,
    padding: 0,
  },

  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 8,
  },
  tabPill: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  tabPillActive: {
    backgroundColor: BORDER,
  },
  tabPillText: {
    color: SUBTEXT,
    fontSize: 13,
    fontWeight: '500',
  },
  tabPillTextActive: {
    color: TEXT,
    fontWeight: '600',
  },

  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  emptyText: {
    color: SUBTEXT,
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },

  coinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
  },
  coinLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CARD,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    overflow: 'hidden',
  },
  coinIcon: {
    width: 26,
    height: 26,
  },
  coinMeta: {
    justifyContent: 'center',
  },
  coinName: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
    maxWidth: 100,
  },
  coinSymbol: {
    color: SUBTEXT,
    fontSize: 11,
    fontWeight: '400',
  },
  sparklineContainer: {
    width: 72,
    alignItems: 'center',
    marginHorizontal: 6,
  },
  coinRight: {
    alignItems: 'flex-end',
    minWidth: 84,
  },
  coinPrice: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 3,
  },
  changeBadge: {
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  coinChange: {
    fontSize: 11,
    fontWeight: '600',
  },
  bellBtn: {
    marginLeft: 10,
    padding: 4,
  },

  watchlistFooter: {
    marginTop: 28,
    paddingTop: 24,
    borderTopWidth: 0.5,
    borderTopColor: BORDER,
    alignItems: 'center',
    paddingBottom: 20,
  },
  watchlistFooterTitle: {
    color: TEXT,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  watchlistFooterSub: {
    color: SUBTEXT,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },

  // Bottom sheets
  sheetBg: {
    backgroundColor: CARD,
  },
  sheetHandle: {
    backgroundColor: BORDER,
  },
  sheetContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    color: TEXT,
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 10,
  },
  detailPrice: {
    color: TEXT,
    fontSize: 34,
    fontWeight: '700',
    marginBottom: 6,
  },
  detailChartWrap: {
    marginVertical: 20,
    alignItems: 'center',
  },
  buyButton: {
    backgroundColor: GREEN,
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 'auto' as any,
  },
  buyButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },

  alertSheetContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  alertSheetTitle: {
    color: TEXT,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  alertSheetSubtitle: {
    color: SUBTEXT,
    fontSize: 13,
    marginBottom: 20,
  },
  alertAssetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  alertAssetName: {
    color: TEXT,
    fontSize: 14,
    fontWeight: '600',
  },
  alertAssetPrice: {
    color: TEXT,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 'auto',
  },
  directionToggle: {
    flexDirection: 'row',
    backgroundColor: BG,
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  directionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  directionBtnActive: {
    backgroundColor: GREEN,
  },
  directionBtnText: {
    color: SUBTEXT,
    fontSize: 14,
    fontWeight: '500',
  },
  directionBtnTextActive: {
    color: '#000',
    fontWeight: '700',
  },
  alertLabel: {
    color: SUBTEXT,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  targetInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingBottom: 8,
    marginBottom: 20,
  },
  targetInput: {
    flex: 1,
    color: TEXT,
    fontSize: 36,
    fontWeight: '700',
    padding: 0,
  },
  targetCurrency: {
    color: SUBTEXT,
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  alertInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
  },
  alertInfoLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  alertInfoValue: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '500',
  },

  // Alert created overlay
  overlayBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  overlayCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 28,
    width: '100%',
    alignItems: 'center',
  },
  overlayCheckCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: GREEN,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  overlayTitle: {
    color: TEXT,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  overlaySummary: {
    color: SUBTEXT,
    fontSize: 14,
    marginBottom: 20,
    textTransform: 'capitalize',
  },
  overlayDivider: {
    width: '100%',
    height: 0.5,
    backgroundColor: BORDER,
    marginBottom: 16,
  },
  overlayDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
  },
  overlayDetailLabel: {
    color: SUBTEXT,
    fontSize: 13,
  },
  overlayDetailValue: {
    color: TEXT,
    fontSize: 13,
    fontWeight: '500',
  },
});
