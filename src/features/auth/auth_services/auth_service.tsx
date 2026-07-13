import { api } from '../../../store/api';

export interface UserSettings {
  language: string;
  fiatCurrency: string;
  theme: string;
  priceAlerts: boolean;
  pushNotifications: boolean;
  biometricEnabled: boolean;
}

export interface VerificationLimits {
  depositPerTransactionUsd: number;
  tradePerTransactionUsd: number;
  withdrawalPerTransactionUsd: number;
  dailyWithdrawalUsd: number;
}

export interface Verification {
  status: 'none' | 'pending' | 'approved' | 'rejected';
  tier: string;
  level: number;
  label: string;
  limits: VerificationLimits;
  canTrade: boolean;
  canWithdraw: boolean;
  canUseSandboxDeposits: boolean;
}

export interface User {
  id: string;
  role: string;
  fullName: string;
  email: string;
  phone: string;
  twoFactorEnabled: boolean;
  kycStatus: string;
  verification?: Verification;
  avatarUrl: string | null;
  watchlist: string[];
  settings: UserSettings;
  createdAt: string;
}

export interface AuthTokenData {
  user: User;
  token: string;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresAt: string;
  expiresInSeconds: number;
  refreshTokenExpiresAt: string;
}

export interface AuthResponse {
  data: AuthTokenData;
}

export interface TwoFactorChallengeResponse {
  data: {
    requiresTwoFactor: true;
    challengeId: string;
    attemptsRemaining: number;
    expiresAt: string;
  };
}

export interface TwoFactorStatusResponse {
  data: {
    twoFactorEnabled: boolean;
    twoFactorSetupStarted: boolean;
    recoveryCodesConfigured: boolean;
    recoveryCodesRemaining: number;
  };
}

export interface Setup2FAResponse {
  data: {
    secret: string;
    otpauthUri: string;
    enabled: boolean;
  };
}

export interface Enable2FAResponse {
  data: {
    enabled: boolean;
    recoveryCodes: string[];
    recoveryCodeCount: number;
  };
}

export interface Toggle2FAResponse {
  data: {
    enabled: boolean;
    recoveryCodeCount: number;
  };
}

export interface RecoveryCodesResponse {
  data: {
    recoveryCodes: string[];
    recoveryCodeCount: number;
  };
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginRequest {
  loginType: 'email' | 'phone';
  identifier: string;
  password: string;
}

export interface Enable2FARequest {
  code: string;
}

export interface Verify2FARequest {
  challengeId: string;
  code?: string;
  recoveryCode?: string;
}

export interface Disable2FARequest {
  password: string;
  code?: string;
  recoveryCode?: string;
}

export interface RegenerateRecoveryCodesRequest {
  password: string;
  code: string;
}

export interface OTPRequest {
  email: string;
}

export interface OTPResponse {
  data: {
    message: string;
    demoCode: string;
    expiresInSeconds: number;
  };
}

export interface OTPVerifyRequest {
  email: string;
  code: string;
}

export interface OTPVerifyResponse {
  data: {
    verified: boolean;
  };
}

export interface KYCRequest {
  legalName: string;
  country: string;
  documentType: 'national_id' | 'passport' | 'drivers_license';
  documentNumber: string;
  selfieImageUrl?: string;
  documentImageUrl?: string;
}

export interface KYCRecord {
  id: string;
  userId: string;
  legalName: string;
  country: string;
  documentType: string;
  documentNumber: string;
  selfieImageUrl: string;
  documentImageUrl: string;
  status: string;
  submittedAt: string;
  reviewedAt: string | null;
  reviewerNote: string | null;
}

export interface KYCResponse {
  data: KYCRecord;
}

export interface KYCUploadRequest {
  fileName: string;
  contentType: string;
  documentKind?: 'selfie' | 'document_front' | 'document_back';
}

export interface KYCUploadResponse {
  data: {
    uploadId: string;
    provider: string;
    storageKey: string;
    uploadUrl: string;
    publicUrl: string;
    method: string;
    headers: Record<string, string>;
    expiresAt: string;
  };
}

export interface SessionResponse {
  data: {
    authenticated: boolean;
    user: User;
    accessToken: string;
    token: string;
    refreshToken: string;
    tokenType: string;
    expiresAt: string;
    expiresInSeconds: number;
    refreshTokenExpiresAt: string;
  };
}

export interface LogoutResponse {
  data: { loggedOut: boolean };
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

/** Strips a leading zero from a Nigerian phone number and prepends +234 */
export const cleanNigerianPhone = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `+234${digits.slice(1)}`;
  }
  return phone.startsWith('+') ? phone : `+234${digits}`;
};

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    registerCustomer: builder.mutation<AuthResponse, RegisterRequest>({
      query: (credentials) => ({
        url: '/auth/register',
        method: 'POST',
        body: {
          ...credentials,
          phone: cleanNigerianPhone(credentials.phone),
        },
      }),
    }),

    login: builder.mutation<AuthResponse | TwoFactorChallengeResponse, LoginRequest>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),

    getSession: builder.query<SessionResponse, void>({
      query: () => '/auth/session',
    }),

    logout: builder.mutation<LogoutResponse, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
    }),

    refreshToken: builder.mutation<AuthResponse, RefreshTokenRequest>({
      query: (data) => ({
        url: '/auth/refresh',
        method: 'POST',
        body: data,
      }),
    }),

    get2FAStatus: builder.query<TwoFactorStatusResponse, void>({
      query: () => '/auth/2fa/status',
    }),

    setup2FA: builder.mutation<Setup2FAResponse, void>({
      query: () => ({
        url: '/auth/2fa/setup',
        method: 'POST',
      }),
    }),

    enable2FA: builder.mutation<Enable2FAResponse, Enable2FARequest>({
      query: (data) => ({
        url: '/auth/2fa/enable',
        method: 'POST',
        body: data,
      }),
    }),

    verify2FA: builder.mutation<AuthResponse, Verify2FARequest>({
      query: (data) => ({
        url: '/auth/2fa/verify',
        method: 'POST',
        body: data,
      }),
    }),

    regenerateRecoveryCodes: builder.mutation<RecoveryCodesResponse, RegenerateRecoveryCodesRequest>({
      query: (data) => ({
        url: '/auth/2fa/recovery-codes/regenerate',
        method: 'POST',
        body: data,
      }),
    }),

    disable2FA: builder.mutation<Toggle2FAResponse, Disable2FARequest>({
      query: (data) => ({
        url: '/auth/2fa/disable',
        method: 'POST',
        body: data,
      }),
    }),

    requestOTP: builder.mutation<OTPResponse, OTPRequest>({
      query: (data) => ({
        url: '/auth/otp/request',
        method: 'POST',
        body: data,
      }),
    }),

    verifyOTP: builder.mutation<OTPVerifyResponse, OTPVerifyRequest>({
      query: (data) => ({
        url: '/auth/otp/verify',
        method: 'POST',
        body: data,
      }),
    }),

    submitKYC: builder.mutation<KYCResponse, KYCRequest>({
      query: (data) => ({
        url: '/auth/kyc',
        method: 'POST',
        body: data,
      }),
    }),

    createKYCUpload: builder.mutation<KYCUploadResponse, KYCUploadRequest>({
      query: (data) => ({
        url: '/auth/kyc/uploads',
        method: 'POST',
        body: data,
      }),
    }),
  }),
});

export const {
  useRegisterCustomerMutation,
  useLoginMutation,
  useGetSessionQuery,
  useLogoutMutation,
  useRefreshTokenMutation,
  useGet2FAStatusQuery,
  useSetup2FAMutation,
  useEnable2FAMutation,
  useVerify2FAMutation,
  useRegenerateRecoveryCodesMutation,
  useDisable2FAMutation,
  useRequestOTPMutation,
  useVerifyOTPMutation,
  useSubmitKYCMutation,
  useCreateKYCUploadMutation,
} = authApi;
