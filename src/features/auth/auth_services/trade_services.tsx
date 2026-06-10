import { api } from '../../../store/api';
import { Transaction, Wallet } from './wallet_services';

// ─── Types ────────────────────────────────────────────────────────────────────

export type TradeType = 'buy' | 'sell' | 'swap';

export interface Quote {
  id: string;
  type: TradeType;
  fromAsset: string;
  toAsset: string;
  fromAmount: number;
  toAmount: number;
  rate: number;
  feeAmount: number;
  expiresAt: string;
  expiresInSeconds: number;
  isExpired: boolean;
}

export interface CreateQuoteRequest {
  type: TradeType;
  fromAsset: string;
  toAsset: string;
  fromAmount: number;
}

export interface QuoteResponse {
  data: Quote;
}

export interface ExecuteTradeRequest {
  quoteId: string;
  pin: string;
}

export interface ExecuteTradeResponse {
  data: {
    transaction: Transaction;
    wallet: Wallet;
  };
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export const tradeApi = api.injectEndpoints({
  endpoints: (builder) => ({
    createQuote: builder.mutation<QuoteResponse, CreateQuoteRequest>({
      query: (data) => ({
        url: '/trade/quotes',
        method: 'POST',
        body: data,
      }),
    }),

    getQuote: builder.query<QuoteResponse, string>({
      query: (quoteId) => `/trade/quotes/${quoteId}`,
    }),

    executeTrade: builder.mutation<ExecuteTradeResponse, ExecuteTradeRequest>({
      query: (data) => ({
        url: '/trade/execute',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Wallet', 'Transactions'],
    }),
  }),
});

export const {
  useCreateQuoteMutation,
  useGetQuoteQuery,
  useExecuteTradeMutation,
} = tradeApi;
