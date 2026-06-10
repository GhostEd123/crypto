import { api } from '../../../store/api';

// ─── Shared Types ─────────────────────────────────────────────────────────────

export interface Balance {
  assetSymbol: string;
  available: number;
  locked: number;
}

export interface DepositAddress {
  assetSymbol: string;
  network: string;
  address: string;
  qrPayload: string;
}

export interface Wallet {
  id: string;
  userId: string;
  fiatCurrency: string;
  depositAddresses: DepositAddress[];
  balances: Balance[];
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'buy' | 'sell' | 'swap' | 'deposit' | 'withdrawal';
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  fromAsset: string;
  toAsset: string;
  fromAmount: number;
  toAmount: number;
  feeAmount: number;
  rate: number;
  reference: string;
  note: string;
  createdAt: string;
  completedAt: string | null;
}

export interface Withdrawal {
  id: string;
  userId: string;
  assetSymbol: string;
  amount: number;
  feeAssetAmount: number;
  address: string;
  network: string;
  status: string;
  createdAt: string;
  reviewedAt: string | null;
  reviewerNote: string | null;
}

// ─── Response Types ───────────────────────────────────────────────────────────

export interface WalletResponse {
  data: {
    wallet: Wallet;
    portfolioValueUsd: number;
  };
}

export interface PortfolioHistoryPoint {
  time: string;
  valueUsd: number;
}

export interface PortfolioHistoryResponse {
  data: PortfolioHistoryPoint[];
  meta: {
    count: number;
    range: string;
    latestValueUsd: number;
  };
}

export interface DepositAddressListResponse {
  data: DepositAddress[];
  meta: { count: number };
}

export interface DepositAddressResponse {
  data: DepositAddress;
}

export interface TransactionListResponse {
  data: Transaction[];
  meta: { count: number };
}

export interface TransactionResponse {
  data: Transaction;
}

export interface GetTransactionsParams {
  status?: 'pending' | 'completed' | 'failed' | 'cancelled';
  type?: 'buy' | 'sell' | 'swap' | 'deposit' | 'withdrawal';
  page?: number;
  limit?: number;
  order?: 'asc' | 'desc';
}

export interface SimulateDepositRequest {
  amount: number;
  settlementDelaySeconds?: number;
}

export interface SimulateDepositResponse {
  data: {
    transaction: Transaction;
    wallet: Wallet;
    estimatedCompletionAt: string;
    pollingUrl: string;
  };
}

export interface WithdrawalRequest {
  assetSymbol: string;
  amount: number;
  address: string;
  network: string;
}

export interface WithdrawalResponse {
  data: Withdrawal;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

export const walletApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWallet: builder.query<WalletResponse, void>({
      query: () => '/wallet',
      providesTags: ['Wallet'],
    }),

    getPortfolioHistory: builder.query<PortfolioHistoryResponse, { range?: '1D' | '1W' | '1M' | '1Y' } | void>({
      query: (params) => ({
        url: '/wallet/portfolio/history',
        params: params ?? {},
      }),
    }),

    getDepositAddresses: builder.query<DepositAddressListResponse, void>({
      query: () => '/wallet/deposit-addresses',
    }),

    getDepositAddressBySymbol: builder.query<DepositAddressResponse, string>({
      query: (symbol) => `/wallet/deposit-addresses/${symbol}`,
    }),

    getTransactions: builder.query<TransactionListResponse, GetTransactionsParams | void>({
      query: (params) => ({
        url: '/wallet/transactions',
        params: params ?? {},
      }),
      providesTags: ['Transactions'],
    }),

    getTransactionById: builder.query<TransactionResponse, string>({
      query: (transactionId) => `/wallet/transactions/${transactionId}`,
    }),

    simulateDeposit: builder.mutation<SimulateDepositResponse, SimulateDepositRequest>({
      query: (data) => ({
        url: '/wallet/deposit/simulate',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Wallet', 'Transactions'],
    }),

    requestWithdrawal: builder.mutation<WithdrawalResponse, WithdrawalRequest>({
      query: (data) => ({
        url: '/wallet/withdrawals',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Wallet', 'Transactions'],
    }),
  }),
});

export const {
  useGetWalletQuery,
  useGetPortfolioHistoryQuery,
  useGetDepositAddressesQuery,
  useGetDepositAddressBySymbolQuery,
  useGetTransactionsQuery,
  useGetTransactionByIdQuery,
  useSimulateDepositMutation,
  useRequestWithdrawalMutation,
} = walletApi;
