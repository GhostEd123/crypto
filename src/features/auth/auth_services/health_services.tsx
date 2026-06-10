import { api } from '../../../store/api';

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
}

export const healthApi = api.injectEndpoints({
  endpoints: (builder) => ({
    checkHealth: builder.query<HealthResponse, void>({
      query: () => '/health',
    }),
  }),
});

export const { useCheckHealthQuery } = healthApi;