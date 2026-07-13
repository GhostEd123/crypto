import { api } from '../../../store/api';
import { User, UserSettings } from './auth_service';
import { AssetListResponse } from './market_services';


export interface UserResponse {
  data: User;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
  avatarUrl?: string | null;
}


export interface SettingsResponse {
  data: UserSettings;
}

export interface UpdateSettingsRequest {
  theme?: 'light' | 'dark' | 'system';
  priceAlerts?: boolean;
  pushNotifications?: boolean;
  biometricEnabled?: boolean;
  fiatCurrency?: string;
  language?: string;
}


export interface UpdatePinRequest {
  currentPin: string;
  newPin: string;
}

export interface UpdatePinResponse {
  data: { updated: boolean };
}


export interface RegisterDeviceRequest {
  expoPushToken: string;
  platform: 'ios' | 'android' | 'web';
}

export interface DeviceRecord {
  id: string;
  userId: string;
  expoPushToken: string;
  platform: string;
  createdAt: string;
  lastSeenAt: string;
}

export interface RegisterDeviceResponse {
  data: DeviceRecord;
}

export interface DevicesResponse {
  data: DeviceRecord[];
  meta: { count: number; pushNotificationsEnabled: boolean };
}

export interface DeleteDeviceResponse {
  data: { deleted: boolean; deviceId: string };
}



export interface WatchlistSymbolsResponse {
  data: string[];
}


export interface PriceAlert {
  id: string;
  userId: string;
  assetSymbol: string;
  direction: 'above' | 'below';
  targetPriceUsd: number;
  isActive: boolean;
  triggeredAt: string | null;
  createdAt: string;
  asset?: { symbol: string; name: string };
}

export interface PriceAlertsResponse {
  data: PriceAlert[];
  meta: { count: number; active: number };
}

export interface PriceAlertResponse {
  data: PriceAlert;
}

export interface CreatePriceAlertRequest {
  assetSymbol: string;
  direction: 'above' | 'below';
  targetPriceUsd: number;
}

export interface UpdatePriceAlertRequest {
  direction?: 'above' | 'below';
  targetPriceUsd?: number;
  isActive?: boolean;
}

export interface DeletePriceAlertResponse {
  data: { deleted: boolean };
}


export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  data: Notification[];
  meta: { count: number; unread: number };
}

export interface NotificationResponse {
  data: Notification;
}

export interface UpdatedResponse {
  data: { updated: boolean };
}


export const userApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Profile
    getMe: builder.query<UserResponse, void>({
      query: () => '/me',
      providesTags: ['Me'],
    }),

    updateMe: builder.mutation<UserResponse, UpdateProfileRequest>({
      query: (data) => ({
        url: '/me',
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Me'],
    }),

    // Settings
    getSettings: builder.query<SettingsResponse, void>({
      query: () => '/me/settings',
      providesTags: ['Me'],
    }),

    updateSettings: builder.mutation<SettingsResponse, UpdateSettingsRequest>({
      query: (data) => ({
        url: '/me/settings',
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Me'],
    }),

    // PIN
    updatePin: builder.mutation<UpdatePinResponse, UpdatePinRequest>({
      query: (data) => ({
        url: '/me/pin',
        method: 'PATCH',
        body: data,
      }),
    }),

    // Devices
    getDevices: builder.query<DevicesResponse, void>({
      query: () => '/me/devices',
      providesTags: ['Devices'],
    }),

    registerDevice: builder.mutation<RegisterDeviceResponse, RegisterDeviceRequest>({
      query: (data) => ({
        url: '/me/devices',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Devices'],
    }),

    deleteDevice: builder.mutation<DeleteDeviceResponse, string>({
      query: (deviceId) => ({
        url: `/me/devices/${deviceId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Devices'],
    }),

    // Watchlist
    getWatchlist: builder.query<AssetListResponse, void>({
      query: () => '/me/watchlist',
      providesTags: ['Watchlist'],
    }),

    addToWatchlist: builder.mutation<WatchlistSymbolsResponse, string>({
      query: (symbol) => ({
        url: `/me/watchlist/${symbol}`,
        method: 'POST',
      }),
      invalidatesTags: ['Watchlist'],
    }),

    removeFromWatchlist: builder.mutation<WatchlistSymbolsResponse, string>({
      query: (symbol) => ({
        url: `/me/watchlist/${symbol}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Watchlist'],
    }),

    // Price Alerts
    getPriceAlerts: builder.query<PriceAlertsResponse, void>({
      query: () => '/me/price-alerts',
      providesTags: ['PriceAlerts'],
    }),

    createPriceAlert: builder.mutation<PriceAlertResponse, CreatePriceAlertRequest>({
      query: (data) => ({
        url: '/me/price-alerts',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['PriceAlerts'],
    }),

    updatePriceAlert: builder.mutation<PriceAlertResponse, { alertId: string } & UpdatePriceAlertRequest>({
      query: ({ alertId, ...data }) => ({
        url: `/me/price-alerts/${alertId}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['PriceAlerts'],
    }),

    deletePriceAlert: builder.mutation<DeletePriceAlertResponse, string>({
      query: (alertId) => ({
        url: `/me/price-alerts/${alertId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PriceAlerts'],
    }),

    // Notifications
    getNotifications: builder.query<NotificationsResponse, void>({
      query: () => '/me/notifications',
      providesTags: ['Notifications'],
    }),

    markNotificationRead: builder.mutation<NotificationResponse, string>({
      query: (notificationId) => ({
        url: `/me/notifications/${notificationId}/read`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Notifications'],
    }),

    markAllNotificationsRead: builder.mutation<UpdatedResponse, void>({
      query: () => ({
        url: '/me/notifications/read-all',
        method: 'PATCH',
      }),
      invalidatesTags: ['Notifications'],
    }),
  }),
});

export const {
  useGetMeQuery,
  useUpdateMeMutation,
  useGetSettingsQuery,
  useUpdateSettingsMutation,
  useUpdatePinMutation,
  useGetDevicesQuery,
  useRegisterDeviceMutation,
  useDeleteDeviceMutation,
  useGetWatchlistQuery,
  useAddToWatchlistMutation,
  useRemoveFromWatchlistMutation,
  useGetPriceAlertsQuery,
  useCreatePriceAlertMutation,
  useUpdatePriceAlertMutation,
  useDeletePriceAlertMutation,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = userApi;
