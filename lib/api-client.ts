import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type {
  LoginRequest,
  TokenResponse,
  UserProfile,
  Waybill,
  WaybillCreatePayload,
  Delivery,
  DeliveryUpdatePayload,
  ScanAssignResult,
  PaginatedResponse,
  Customer,
  PickupRequest,
  LogisticsDispatch,
  ProviderOfficeNearby,
  PickupRequestCreatePayload,
  NotificationItem,
  DeliveryMessage,
  CustomerDashboard,
  ProviderSummary,
  WalletAccount,
  WalletTransaction,
  MmQrConfig,
  WalletTopup,
  CourierMonthlySummary,
  CustomerAddress,
  ReceiverSearchResult,
  AddressTownship,
  AddressWard,
  PickupPricePreview,
  PaymentOptions,
  ProviderDashboard,
  ProviderWaybill,
  ProviderStaff,
  ProviderAccountSummary,
  ProviderRegistrationResponse,
  ProviderTopup,
  ProviderConfigItem,
  MarketplaceShop,
  MarketplaceProduct,
  MarketplaceOrder,
  MarketplaceAccess,
  MarketplaceStatus,
  AdminProvider,
  AdminProduct,
} from '@/shared/types';

// ─── Token Storage ────────────────────────────────────────────────────────────

const KEYS = {
  ACCESS_TOKEN: 'royal_access_token',
  REFRESH_TOKEN: 'royal_refresh_token',
  BASE_URL: 'royal_base_url',
};

export const tokenStorage = {
  async saveTokens(accessToken: string, refreshToken: string) {
    if (Platform.OS === 'web') {
      localStorage.setItem(KEYS.ACCESS_TOKEN, accessToken);
      localStorage.setItem(KEYS.REFRESH_TOKEN, refreshToken);
    } else {
      await SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, accessToken);
      await SecureStore.setItemAsync(KEYS.REFRESH_TOKEN, refreshToken);
    }
  },
  async getAccessToken(): Promise<string | null> {
    if (Platform.OS === 'web') return localStorage.getItem(KEYS.ACCESS_TOKEN);
    return SecureStore.getItemAsync(KEYS.ACCESS_TOKEN);
  },
  async getRefreshToken(): Promise<string | null> {
    if (Platform.OS === 'web') return localStorage.getItem(KEYS.REFRESH_TOKEN);
    return SecureStore.getItemAsync(KEYS.REFRESH_TOKEN);
  },
  async clearTokens() {
    if (Platform.OS === 'web') {
      localStorage.removeItem(KEYS.ACCESS_TOKEN);
      localStorage.removeItem(KEYS.REFRESH_TOKEN);
    } else {
      await SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN);
      await SecureStore.deleteItemAsync(KEYS.REFRESH_TOKEN);
    }
  },
  async saveBaseUrl(url: string) {
    if (Platform.OS === 'web') {
      localStorage.setItem(KEYS.BASE_URL, url);
    } else {
      await SecureStore.setItemAsync(KEYS.BASE_URL, url);
    }
  },
  async getBaseUrl(): Promise<string | null> {
    if (Platform.OS === 'web') return localStorage.getItem(KEYS.BASE_URL);
    return SecureStore.getItemAsync(KEYS.BASE_URL);
  },
};

// ─── API Client Factory ───────────────────────────────────────────────────────

let _baseUrl = '';
let _isRefreshing = false;
let _refreshSubscribers: ((token: string) => void)[] = [];

function onRefreshed(token: string) {
  _refreshSubscribers.forEach((cb) => cb(token));
  _refreshSubscribers = [];
}

function addRefreshSubscriber(cb: (token: string) => void) {
  _refreshSubscribers.push(cb);
}

export function createApiClient(baseUrl: string): AxiosInstance {
  const client = axios.create({
    baseURL: baseUrl,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  });

  client.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    const token = await tokenStorage.getAccessToken();
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
      if (error.response?.status === 401 && !originalRequest._retry) {
        if (_isRefreshing) {
          return new Promise((resolve) => {
            addRefreshSubscriber((token) => {
              if (originalRequest.headers) {
                (originalRequest.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
              }
              resolve(client(originalRequest));
            });
          });
        }
        originalRequest._retry = true;
        _isRefreshing = true;
        try {
          const refreshToken = await tokenStorage.getRefreshToken();
          if (!refreshToken) throw new Error('No refresh token');
          const savedUrl = await tokenStorage.getBaseUrl();
          const refreshUrl = (savedUrl ?? '').replace(/\/api\/v1\/?$/, '');
          const res = await axios.post<{ access_token: string; refresh_token: string }>(
            `${refreshUrl}/auth/refresh`,
            { refresh_token: refreshToken }
          );
          const { access_token, refresh_token } = res.data;
          await tokenStorage.saveTokens(access_token, refresh_token);
          onRefreshed(access_token);
          if (originalRequest.headers) {
            (originalRequest.headers as Record<string, string>)['Authorization'] = `Bearer ${access_token}`;
          }
          return client(originalRequest);
        } catch {
          await tokenStorage.clearTokens();
          throw error;
        } finally {
          _isRefreshing = false;
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

let _client: AxiosInstance | null = null;

export async function getApiClient(): Promise<AxiosInstance> {
  if (!_client) {
    const savedUrl = await tokenStorage.getBaseUrl();
    _baseUrl = savedUrl ? `${savedUrl}/api/v1` : '';
    _client = createApiClient(_baseUrl);
  }
  return _client;
}

export function resetApiClient(apiBaseUrl: string) {
  _baseUrl = apiBaseUrl;
  _client = createApiClient(apiBaseUrl);
  return _client;
}

export function getApiErrorMessage(error: unknown, fallback = 'Unable to complete the request.'): string {
  if (typeof error === 'string' && error.trim()) return error;
  if (error instanceof Error && error.message.trim()) return error.message;
  if (!error || typeof error !== 'object') return fallback;

  const root = error as Record<string, unknown>;
  const response = root.response as Record<string, unknown> | undefined;
  const data = response?.data as Record<string, unknown> | undefined;
  const candidates = [data?.error, data?.message, root.message, root.error, root.detail];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate;
    if (candidate && typeof candidate === 'object') {
      const nested = candidate as Record<string, unknown>;
      for (const key of ['message', 'detail', 'error', 'name']) {
        if (typeof nested[key] === 'string' && (nested[key] as string).trim()) return nested[key] as string;
      }
    }
  }
  return fallback;
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export async function apiLogin(serverUrl: string, payload: LoginRequest): Promise<TokenResponse> {
  const cleanUrl = serverUrl.replace(/\/+$/, '');
  const rootUrl = cleanUrl.endsWith('/api/v1') ? cleanUrl.slice(0, -7) : cleanUrl;
  
  await tokenStorage.saveBaseUrl(rootUrl);
  
  const res = await axios.post<{ success: boolean; data: TokenResponse }>(
    `${rootUrl}/api/v1/auth/login`, 
    payload, 
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  resetApiClient(rootUrl);

  // 💡 404 ပြင်တုန်းက res.data လို့ပဲ ပြန်ခဲ့ရင် Odoo Response ရဲ့ wrapper object ကြီး ဖြစ်နေပါလိမ့်မယ်။
  // Swagger ပုံအရ အစစ်အမှန် token တွေက res.data.data ထဲမှာ ရှိနေတာမို့ အောက်ပါအတိုင်း ပြင်ပေးပါ -
  return res.data.data; 
}

export async function apiGetMe(): Promise<UserProfile> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: UserProfile } | UserProfile>('/auth/me');
  const d = res.data as { success?: boolean; data?: UserProfile };
  return d.data ?? (res.data as unknown as UserProfile);
}

// ─── Provider API ──────────────────────────────────────────────────────────────

export async function apiGetProviderRegistrationPayment(serverUrl: string): Promise<MmQrConfig> {
  const rootUrl = serverUrl.replace(/\/+$/, '').replace(/\/api\/v1\/?$/, '');
  const res = await axios.get<{ success: boolean; data: MmQrConfig }>(`${rootUrl}/api/v1/providers/registration-payment-info`);
  return res.data.data;
}

export async function apiRegisterProvider(serverUrl: string, payload: { company_name: string; email: string; password: string; phone?: string; address?: string; country?: string; state?: string; city?: string; provider_code?: string; payment_phone?: string; bank_name?: string; bank_account_name?: string; bank_account_number?: string; payment_instructions?: string; registration_transfer_reference?: string; registration_receipt_base64?: string; registration_receipt_filename?: string }): Promise<ProviderRegistrationResponse> {
  const rootUrl = serverUrl.replace(/\/+$/, '').replace(/\/api\/v1\/?$/, '');
  await tokenStorage.saveBaseUrl(rootUrl);
  const res = await axios.post<{ success: boolean; data: ProviderRegistrationResponse }>(`${rootUrl}/api/v1/providers/register`, payload);
  return res.data.data;
}

export async function apiProviderRegistrationStatus(token: string): Promise<ProviderRegistrationResponse & { rejection_reason?: string }> {
  const rootUrl = ((await tokenStorage.getBaseUrl()) || '').replace(/\/api\/v1\/?$/, '');
  const res = await axios.get<{ success: boolean; data: ProviderRegistrationResponse & { rejection_reason?: string } }>(`${rootUrl}/api/v1/providers/registration-status`, { params: { token } });
  return res.data.data;
}

export async function apiProviderDashboard(): Promise<ProviderDashboard> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderDashboard }>('/provider/dashboard');
  return res.data.data;
}

export async function apiProviderAccount(): Promise<ProviderAccountSummary> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderAccountSummary }>('/provider/account');
  return res.data.data;
}

export async function apiProviderTopup(payload: { amount: number; transfer_reference: string; receipt_base64: string; receipt_filename?: string; note?: string }): Promise<ProviderTopup> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: ProviderTopup }>('/provider/topups', payload);
  return res.data.data;
}

export async function apiProviderConfig(key: string): Promise<ProviderConfigItem[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderConfigItem[] }>(`/provider/config/${key}`);
  return res.data.data;
}

export async function apiProviderWalletTopups(state = 'pending'): Promise<ProviderTopup[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderTopup[] }>('/provider/wallet-topups', { params: { state } });
  return res.data.data;
}

export async function apiApproveProviderCustomerTopup(id: number): Promise<{ id: number; state: string }> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: { id: number; state: string } }>(`/provider/wallet-topups/${id}/approve`);
  return res.data.data;
}

export async function apiRejectProviderCustomerTopup(id: number, reason?: string): Promise<{ id: number; state: string }> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: { id: number; state: string } }>(`/provider/wallet-topups/${id}/reject`, { reason });
  return res.data.data;
}

export async function apiProviderWaybills(): Promise<ProviderWaybill[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderWaybill[] }>('/provider/waybills');
  return res.data.data;
}

export async function apiProviderStaff(): Promise<ProviderStaff[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderStaff[] }>('/provider/staff');
  return res.data.data;
}

export async function apiCreateProviderStaff(payload: { name: string; login: string; email?: string; password: string; role: 'courier' | 'staff' }): Promise<ProviderStaff> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: ProviderStaff }>('/provider/staff', payload);
  return res.data.data;
}

export async function apiUpdateProviderStaff(id: number, active: boolean): Promise<ProviderStaff> {
  const client = await getApiClient();
  const res = await client.patch<{ success: boolean; data: ProviderStaff }>(`/provider/staff/${id}`, { active });
  return res.data.data;
}

export async function apiImportProviderConfig(configKey: string, rows: Record<string, unknown>[]): Promise<{ config_key: string; imported: number }> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: { config_key: string; imported: number } }>('/provider/config/import', { config_key: configKey, rows });
  return res.data.data;
}

export async function apiSaveProviderConfig(key: string, payload: Record<string, unknown>): Promise<ProviderConfigItem> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: ProviderConfigItem }>(`/provider/config/${key}`, payload);
  return res.data.data;
}

export async function apiProviderCustomers(): Promise<Customer[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: Customer[] }>('/provider/customers');
  return res.data.data;
}

export async function apiCreateProviderCustomer(payload: Record<string, unknown>): Promise<Customer> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: Customer }>('/provider/customers', payload);
  return res.data.data;
}

export async function apiImportProviderCouriers(payload: { filename: string; file_base64: string; update_existing?: boolean }): Promise<{ result_message: string }> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: { result_message: string } }>('/provider/couriers/import', payload);
  return res.data.data;
}

// ─── Waybills API ─────────────────────────────────────────────────────────────

export interface WaybillListParams {
  page?: number;
  limit?: number;
  search?: string;
  state?: string;
  order?: string;
}

export async function apiListWaybills(params?: WaybillListParams): Promise<PaginatedResponse<Waybill>> {
  const client = await getApiClient();
  const res = await client.get<PaginatedResponse<Waybill>>('/waybills', { params });
  return res.data;
}

export async function apiGetWaybill(id: number): Promise<Waybill> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: Waybill }>(`/waybills/${id}`);
  return res.data.data;
}

export async function apiCreateWaybill(payload: WaybillCreatePayload): Promise<Waybill> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: Waybill }>('/waybills', payload);
  return res.data.data;
}

export async function apiUpdateWaybill(id: number, payload: Partial<WaybillCreatePayload>): Promise<Waybill> {
  const client = await getApiClient();
  const res = await client.put<{ success: boolean; data: Waybill }>(`/waybills/${id}`, payload);
  return res.data.data;
}

export async function apiScanToAssign(waybillName: string): Promise<{ success: boolean; data: ScanAssignResult; message: string }> {
  const client = await getApiClient();
  const res = await client.post('/waybill/scan_to_assign', { waybill_name: waybillName });
  return res.data;
}

export interface LookupItem {
  id: number;
  name: string;
}

export async function apiListProviders(): Promise<ProviderSummary[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderSummary[] }>('/config/providers');
  return res.data.data;
}

export async function apiListCities(companyId?: number): Promise<LookupItem[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: LookupItem[] }>('/config/cities', { params: companyId ? { company_id: companyId } : undefined });
  return res.data.data;
}

export async function apiListCountries(): Promise<LookupItem[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: LookupItem[] }>('/config/countries');
  return res.data.data;
}

export async function apiGetPaymentOptions(companyId?: number): Promise<PaymentOptions> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: PaymentOptions }>('/config/payment-options', { params: companyId ? { company_id: companyId } : undefined });
  return res.data.data;
}

export async function apiListServiceTypes(companyId?: number): Promise<LookupItem[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: LookupItem[] }>('/config/service-types', { params: companyId ? { company_id: companyId } : undefined });
  return res.data.data;
}

export async function apiGetCustomerProfile(): Promise<CustomerAddress> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: CustomerAddress }>('/customer/profile');
  return res.data.data;
}

export async function apiSearchReceivers(companyId: number, query: string): Promise<ReceiverSearchResult[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ReceiverSearchResult[] }>('/receivers/search', { params: { company_id: companyId, q: query } });
  return res.data.data;
}

export async function apiListTownships(companyId: number, cityId: number): Promise<AddressTownship[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: AddressTownship[] }>('/address/townships', { params: { company_id: companyId, city_id: cityId } });
  return res.data.data;
}

export async function apiListWards(townshipId: number): Promise<AddressWard[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: AddressWard[] }>('/address/wards', { params: { township_id: townshipId } });
  return res.data.data;
}

export async function apiPreviewPickupPrice(payload: Record<string, unknown>): Promise<PickupPricePreview> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: PickupPricePreview }>('/pickup-requests/price-preview', payload);
  return res.data.data;
}

export async function apiGetCustomerDashboard(): Promise<CustomerDashboard> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: CustomerDashboard }>('/customer/dashboard');
  return res.data.data;
}

export async function apiGetWallet(companyId: number): Promise<WalletAccount> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: WalletAccount }>('/wallet', { params: { company_id: companyId } });
  return res.data.data;
}

export async function apiListWalletTransactions(companyId: number): Promise<WalletTransaction[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: WalletTransaction[] }>('/wallet/transactions', { params: { company_id: companyId } });
  return res.data.data;
}

export async function apiGetMmQr(companyId: number): Promise<MmQrConfig> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: MmQrConfig }>('/wallet/mm-qr', { params: { company_id: companyId } });
  return res.data.data;
}

export async function apiListWalletTopups(): Promise<WalletTopup[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: WalletTopup[] }>('/wallet/topups');
  return res.data.data;
}

export async function apiCreateWalletTopup(payload: { company_id: number; amount: number; transfer_reference: string; receipt_base64: string; receipt_filename?: string; note?: string }): Promise<WalletTopup> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: WalletTopup }>('/wallet/topups', payload);
  return res.data.data;
}

// ─── Pickup Requests API ──────────────────────────────────────────────────────
export interface PickupListParams {
  page?: number;
  limit?: number;
  search?: string;
  state?: string;
}

export async function apiListPickupRequests(params?: PickupListParams): Promise<PaginatedResponse<PickupRequest>> {
  const client = await getApiClient();
  const res = await client.get<PaginatedResponse<PickupRequest>>('/pickup-requests', { params });
  return res.data;
}

export async function apiCreatePickupRequest(payload: PickupRequestCreatePayload): Promise<PickupRequest> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: PickupRequest }>('/pickup-requests', payload);
  return res.data.data;
}

export async function apiUpdatePickupRequest(id: number, payload: Record<string, unknown>): Promise<PickupRequest> {
  const client = await getApiClient();
  const res = await client.patch<{ success: boolean; data: PickupRequest }>(`/pickup-requests/${id}`, payload);
  return res.data.data;
}


// ─── Taxi and independent-rider dispatch API ─────────────────────────────────
export async function apiListNearbyProviderOffices(latitude: number, longitude: number): Promise<ProviderOfficeNearby[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: ProviderOfficeNearby[] }>('/provider-offices/nearby', { params: { latitude, longitude } });
  return res.data.data;
}

export async function apiRequestTaxiDispatch(pickupId: number, payload: { office_id: number; pickup_latitude: number; pickup_longitude: number }): Promise<LogisticsDispatch> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: LogisticsDispatch }>(`/pickup-requests/${pickupId}/taxi-dispatch`, payload);
  return res.data.data;
}

export async function apiListTaxiDispatches(): Promise<LogisticsDispatch[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: LogisticsDispatch[] }>('/taxi/dispatches');
  return res.data.data;
}

export async function apiAcceptTaxiDispatch(id: number): Promise<LogisticsDispatch> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: LogisticsDispatch }>(`/taxi/dispatches/${id}/accept`);
  return res.data.data;
}

export async function apiCompleteTaxiDispatch(id: number, payload: { status: string; dropoff_location_link: string; dropoff_latitude: number; dropoff_longitude: number }): Promise<LogisticsDispatch> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: LogisticsDispatch }>(`/taxi/dispatches/${id}/complete`, payload);
  return res.data.data;
}

export async function apiListRiderDispatches(): Promise<LogisticsDispatch[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: LogisticsDispatch[] }>('/rider/dispatches');
  return res.data.data;
}

export async function apiAcceptRiderDispatch(id: number): Promise<LogisticsDispatch> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: LogisticsDispatch }>(`/rider/dispatches/${id}/accept`);
  return res.data.data;
}

export async function apiGetCourierMonthlySummary(): Promise<CourierMonthlySummary[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: CourierMonthlySummary[] }>('/courier/monthly-summary');
  return res.data.data;
}

// ─── Notifications API ────────────────────────────────────────────────────────
export async function apiListNotifications(unread = false): Promise<NotificationItem[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: NotificationItem[] }>('/notifications', {
    params: unread ? { unread: 'true' } : undefined,
  });
  return res.data.data;
}

export async function apiMarkNotificationRead(id: number): Promise<NotificationItem> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: NotificationItem }>(`/notifications/${id}/read`);
  return res.data.data;
}

export async function apiRegisterPushToken(payload: { token: string; platform: string; app_role: string }): Promise<{ id: number; token: string }> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: { id: number; token: string } }>('/notifications/push-token', payload);
  return res.data.data;
}

// ─── Deliveries API ───────────────────────────────────────────────────────────

export interface DeliveryListParams {
  page?: number;
  limit?: number;
  search?: string;
  state?: string;
  delivery_man_id?: number;
}

export async function apiListDeliveries(params?: DeliveryListParams): Promise<PaginatedResponse<Delivery>> {
  const client = await getApiClient();
  const res = await client.get<PaginatedResponse<Delivery>>('/deliveries', { params });
  return res.data;
}

export async function apiGetDelivery(id: number): Promise<Delivery> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: Delivery }>(`/deliveries/${id}`);
  return res.data.data;
}

export async function apiUpdateDelivery(id: number, payload: DeliveryUpdatePayload): Promise<Delivery> {
  const client = await getApiClient();
  const res = await client.put<{ success: boolean; data: Delivery }>(`/deliveries/${id}`, payload);
  return res.data.data;
}

export async function apiListDeliveryMessages(id: number): Promise<DeliveryMessage[]> {
  const client = await getApiClient();
  const res = await client.get<{ success: boolean; data: DeliveryMessage[] }>(`/deliveries/${id}/messages`);
  return res.data.data;
}

export async function apiSendDeliveryMessage(id: number, body: string, recipientId?: number): Promise<DeliveryMessage> {
  const client = await getApiClient();
  const res = await client.post<{ success: boolean; data: DeliveryMessage }>(`/deliveries/${id}/messages`, {
    body,
    recipient_id: recipientId,
  });
  return res.data.data;
}

// ─── Customers API ────────────────────────────────────────────────────────────

export async function apiListCustomers(params?: { page?: number; limit?: number; search?: string }): Promise<PaginatedResponse<Customer>> {
  const client = await getApiClient();
  const res = await client.get<PaginatedResponse<Customer>>('/customers', { params });
  return res.data;
}

// ─── Marketplace API ─────────────────────────────────────────────────────────
export async function apiPublicRegister(payload: { name: string; email: string; password: string; phone?: string; address?: string; latitude?: number; longitude?: number; image_base64?: string; image_filename?: string }) {
  const rootUrl = ((await tokenStorage.getBaseUrl()) || '').replace(/\/api\/v1\/?$/, '');
  const res = await axios.post<{ success: boolean; data: unknown }>(`${rootUrl}/api/v1/public/register`, payload);
  return res.data.data;
}
export async function apiListMarketplaceShops(): Promise<MarketplaceShop[]> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: MarketplaceShop[] }>('/marketplace/shops'); return r.data.data; }
export async function apiListMarketplaceProducts(shopId: number): Promise<MarketplaceProduct[]> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: MarketplaceProduct[] }>(`/marketplace/shops/${shopId}/products`); return r.data.data; }
export async function apiListMarketplaceOrders(forShop = false): Promise<MarketplaceOrder[]> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: MarketplaceOrder[] }>('/marketplace/orders', { params: forShop ? { for_shop: '1' } : undefined }); return r.data.data; }
export async function apiCreateMarketplaceOrder(payload: { shop_id: number; items: Array<{ product_id: number; quantity: number }>; note?: string }): Promise<MarketplaceOrder> { const c = await getApiClient(); const r = await c.post<{ success: boolean; data: MarketplaceOrder }>('/marketplace/orders', payload); return r.data.data; }
export async function apiAcceptMarketplaceOrder(id: number): Promise<MarketplaceOrder> { const c = await getApiClient(); const r = await c.post<{ success: boolean; data: MarketplaceOrder }>(`/marketplace/orders/${id}/accept`); return r.data.data; }
export async function apiRequestMarketplacePickup(id: number, providerId?: number): Promise<MarketplaceOrder> { const c = await getApiClient(); const r = await c.post<{ success: boolean; data: MarketplaceOrder }>(`/marketplace/orders/${id}/pickup`, providerId ? { provider_id: providerId } : {}); return r.data.data; }
export async function apiUpdateMarketplaceOrder(id: number, payload: { items: Array<{ product_id: number; quantity: number }>; note?: string }): Promise<MarketplaceOrder> { const c = await getApiClient(); const r = await c.patch<{ success: boolean; data: MarketplaceOrder }>(`/marketplace/orders/${id}`, payload); return r.data.data; }
export async function apiCancelMarketplaceOrder(id: number): Promise<MarketplaceOrder> { const c = await getApiClient(); const r = await c.delete<{ success: boolean; data: MarketplaceOrder }>(`/marketplace/orders/${id}`); return r.data.data; }
export async function apiListMarketplaceAccess(): Promise<MarketplaceAccess[]> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: MarketplaceAccess[] }>('/customer/marketplace/access'); return r.data.data; }
export async function apiSubmitMarketplaceFee(payload: { company_id: number; amount: number; transfer_reference: string; receipt_base64: string; receipt_filename?: string }): Promise<MarketplaceAccess> { const c = await getApiClient(); const r = await c.post<{ success: boolean; data: MarketplaceAccess }>('/customer/marketplace/access', payload); return r.data.data; }
export async function apiGetMarketplaceStatus(): Promise<MarketplaceStatus> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: MarketplaceStatus }>('/marketplace/status'); return r.data.data; }
export async function apiListAdminProviders(): Promise<AdminProvider[]> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: AdminProvider[] }>('/marketplace/admin/providers'); return r.data.data; }
export async function apiUpdateAdminProvider(id: number, payload: Record<string, unknown>): Promise<AdminProvider> { const c = await getApiClient(); const r = await c.put<{ success: boolean; data: AdminProvider }>(`/marketplace/admin/providers/${id}`, payload); return r.data.data; }
export async function apiListAdminProducts(shopId?: number): Promise<AdminProduct[]> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: AdminProduct[] }>('/marketplace/admin/products', { params: shopId ? { shop_id: shopId } : undefined }); return r.data.data; }
export async function apiCreateAdminProduct(payload: Record<string, unknown>): Promise<AdminProduct> { const c = await getApiClient(); const r = await c.post<{ success: boolean; data: AdminProduct }>('/marketplace/admin/products', payload); return r.data.data; }
export async function apiUpdateAdminProduct(id: number, payload: Record<string, unknown>): Promise<AdminProduct> { const c = await getApiClient(); const r = await c.put<{ success: boolean; data: AdminProduct }>(`/marketplace/admin/products/${id}`, payload); return r.data.data; }
export async function apiArchiveAdminProduct(id: number): Promise<{ id: number; active: boolean }> { const c = await getApiClient(); const r = await c.delete<{ success: boolean; data: { id: number; active: boolean } }>(`/marketplace/admin/products/${id}`); return r.data.data; }
export async function apiListAdminMarketplaceAccess(state = 'pending'): Promise<MarketplaceAccess[]> { const c = await getApiClient(); const r = await c.get<{ success: boolean; data: MarketplaceAccess[] }>('/marketplace/admin/access', { params: { state } }); return r.data.data; }
export async function apiApproveAdminMarketplaceAccess(id: number): Promise<MarketplaceAccess> { const c = await getApiClient(); const r = await c.post<{ success: boolean; data: MarketplaceAccess }>(`/marketplace/admin/access/${id}/approve`); return r.data.data; }
export async function apiRejectAdminMarketplaceAccess(id: number): Promise<MarketplaceAccess> { const c = await getApiClient(); const r = await c.post<{ success: boolean; data: MarketplaceAccess }>(`/marketplace/admin/access/${id}/reject`); return r.data.data; }
