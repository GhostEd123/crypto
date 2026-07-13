import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: 'https://crypto-api-guwm.onrender.com',
  timeout: 90000,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: { token: string | null } }).auth.token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithLogging: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const url = typeof args === 'string' ? args : args.url;
  const method = typeof args === 'string' ? 'GET' : (args.method ?? 'GET');
  console.log(`[API] ${method} ${url}`);

  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error) {
    console.log(`[API] ${method} ${url} — ERROR`, result.error);
  } else {
    console.log(`[API] ${method} ${url} — OK`, result.data);
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  tagTypes: ['Me', 'Wallet', 'Transactions', 'Notifications', 'Watchlist', 'PriceAlerts', 'Devices'],
  baseQuery: baseQueryWithLogging,
  endpoints: () => ({}),
});
