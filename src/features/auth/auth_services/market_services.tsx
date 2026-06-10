import { api } from '../../../store/api';

export const API_BASE_URL = 'https://crypto-api-guwm.onrender.com';

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  network: string;
  priceUsd: number;
  change24h: number;
  isActive: boolean;
  minBuyUsd: number;
  minSellUsd: number;
  iconUrl: string;
}

export interface ChartPoint {
  time: string;
  priceUsd: number;
}

export interface AssetDetail extends Asset {
  chart: ChartPoint[];
}

export interface AssetListResponse {
  data: Asset[];
  meta: { count: number };
}

export interface AssetDetailResponse {
  data: AssetDetail;
}

export interface LivePrice {
  symbol: string;
  name: string;
  priceUsd: number;
  change24h: number;
  updatedAt: string;
}

export interface LivePricesResponse {
  data: LivePrice[];
  meta: {
    count: number;
    market: {
      mode: string;
      source: string;
      lastUpdatedAt: string;
      tickIntervalMs: number;
    };
  };
}

export interface GetAssetsParams {
  q?: string;
  search?: string;
  page?: number;
  limit?: number;
  sort?: 'symbol' | 'priceUsd' | 'change24h' | 'minBuyUsd';
  order?: 'asc' | 'desc';
}


export const getAssetIconUri = (iconUrl: string) =>
  iconUrl.startsWith('http') ? iconUrl : `${API_BASE_URL}${iconUrl}`;

export const marketApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAssets: builder.query<AssetListResponse, GetAssetsParams | void>({
      query: (params) => ({
        url: '/market/assets',
        params: params ?? {},
      }),
    }),

    getAssetBySymbol: builder.query<AssetDetailResponse, string>({
      query: (symbol) => `/market/assets/${symbol}`,
    }),

    getTrendingAssets: builder.query<AssetListResponse, void>({
      query: () => '/market/trending',
    }),

    getLivePrices: builder.query<LivePricesResponse, void>({
      query: () => '/market/prices',
    }),
  }),
});

export const {
  useGetAssetsQuery,
  useGetAssetBySymbolQuery,
  useGetTrendingAssetsQuery,
  useGetLivePricesQuery,
} = marketApi;
