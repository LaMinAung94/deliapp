// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  token_type?: string;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  company_id?: number;
  company_name?: string;
  company_ids?: number[];
  companies?: Array<{ id: number; name: string }>;
  is_operator?: boolean;
  is_courier?: boolean;
  is_customer?: boolean;
  is_provider_admin?: boolean;
  provider_company_id?: number;
  groups?: string[];
  phone?: string;
  role?: string;
  avatar?: string;
  registered_logistics_company?: M2ORef;
  marketplace_role?: 'buyer' | 'customer';
  marketplace_access?: boolean;
  marketplace_access_state?: 'pending' | 'approved' | 'rejected' | 'unpaid';
  profile_image_url?: string | null;
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: Pagination;
}

// ─── Many2One Reference ───────────────────────────────────────────────────────

export interface M2ORef {
  id: number;
  name: string;
}

export interface CustomerAddress {
  id: number;
  name: string;
  identity_no?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  mobile2?: string;
  street?: string;
  street2?: string;
  city?: string;
  zip?: string;
  country_id?: M2ORef;
  state_id?: M2ORef;
  l10n_mm_township_id?: M2ORef;
  l10n_mm_ward_id?: M2ORef;
}

export interface ReceiverSearchResult extends CustomerAddress {}

export interface AddressTownship extends M2ORef {
  state_id?: M2ORef;
  country_id?: M2ORef;
}

export interface AddressWard extends M2ORef {
  postal_code?: string;
  township_id: number;
}

export interface PickupPricePreviewItem {
  service_charges: number;
  duration_days: number;
  arrival_date?: string | null;
  zone_id?: M2ORef | null;
}

export interface PickupPricePreview {
  items: PickupPricePreviewItem[];
  total_service_charges: number;
}

// ─── Waybill ──────────────────────────────────────────────────────────────────

export type WaybillState =
  | 'draft'
  | 'approved'
  | 'in_transit'
  | 'arrived'
  | 'completed'
  | 'cancelled';

export interface Waybill {
  id: number;
  name: string;
  company_id?: M2ORef;
  pickup_request_id?: M2ORef;
  deliveries?: Array<{ id: number; name: string; state: DeliveryState; delivery_man_id?: M2ORef; assigned_time?: string; completed_time?: string }>;
  tracking?: Array<{ state?: string; message?: string; tracking_time?: string }>;
  sender_id?: M2ORef;
  receiver_id?: M2ORef;
  sender_city_id?: M2ORef;
  receiver_city_id?: M2ORef;
  weight?: number;
  service_type_id?: M2ORef;
  payment_by?: string;
  payment_by_id?: M2ORef;
  payment_type_id?: M2ORef;
  service_charges?: number;
  service_cod?: boolean;
  cod: number;
  cod_commission?: number;
  net_service_charges?: number;
  waybill_date?: string;
  state: WaybillState;
  arrival_date?: string;
  operating_unit_id?: M2ORef;
  priority?: string;
}

export interface WaybillCreatePayload {
  sender_id: number;
  receiver_id: number;
  sender_city_id: number;
  receiver_city_id: number;
  weight: number;
  payment_by_id: number;
  payment_type_id: number;
  service_type_id?: number;
  service_charges?: number;
  cod?: number;
  priority?: 'low' | 'medium' | 'high';
  special_instruction?: string;
  operating_unit_id?: number;
}

// ─── Delivery ─────────────────────────────────────────────────────────────────

export type DeliveryState =
  | 'assigned'
  | 'accepted'
  | 'ongoing'
  | 'arrived'
  | 'completed'
  | 'damaged'
  | 'lost'
  | 'rejected'
  | 'cancelled';

export interface Delivery {
  id: number;
  name: string;
  company_id?: M2ORef;
  sender_id?: M2ORef;
  sender_city_id?: M2ORef;
  receiver_id?: M2ORef;
  receiver_city_id?: M2ORef;
  service_type_id?: M2ORef;
  state: DeliveryState;
  priority?: string;
  delivery_man_id?: M2ORef;
  waybill_id?: M2ORef;
  to_collected_amount: number;
  collected_amount: number;
  assigned_time?: string;
  completed_time?: string;
  rejected_time?: string;
  cancelled_time?: string;
  recipient_name?: string;
  recipient_phone?: string;
  pod_image?: string;
  status_lat?: number;
  status_lng?: number;
}

export interface DeliveryUpdatePayload {
  state?: DeliveryState;
  recipient_name?: string;
  recipient_phone?: string;
  collected_amount?: number;
  difference_reason?: string;
  recipient_signature?: string;
  pod_image?: string;
  completed_lat?: number;
  completed_lng?: number;
  status_lat?: number;
  status_lng?: number;
}

// ─── Scan Result ──────────────────────────────────────────────────────────────

export interface ScanAssignResult {
  delivery_id: number;
  delivery_no: string;
  waybill_no: string;
  state: DeliveryState;
  company_id?: M2ORef;
}

// ─── Pickup Requests ──────────────────────────────────────────────────────────
export type PickupRequestState = 'requested' | 'confirmed' | 'assigned' | 'accepted' | 'picked_up' | 'cancelled' | 'rejected';

export interface PaymentOption {
  id: number;
  name: string;
  code?: string;
}

export interface PaymentOptions {
  payment_by: PaymentOption[];
  payment_type: PaymentOption[];
  default_payment_by_id?: M2ORef;
  default_payment_type_id?: M2ORef;
  customer_type?: M2ORef;
  allow_bypass?: 'all' | 'allow';
}

export interface ProviderOfficeNearby { id: number; name: string; provider_id: number; provider_name: string; address: string; city_id: M2ORef; latitude: number; longitude: number; phone?: string; distance_km: number; }
export interface LogisticsDispatch { id: number; name: string; dispatch_type: 'taxi' | 'rider'; state: 'offered' | 'accepted' | 'rejected' | 'done'; pickup_request_id: M2ORef; pickup_address: string; pickup_city_id?: M2ORef; pickup_lat?: number; pickup_lng?: number; office?: { id: number; name: string; provider_id: number; provider_name: string; address: string; city_id?: M2ORef; latitude: number; longitude: number; phone?: string } | null; fleet_asset_id?: M2ORef; distance_km: number; fare: number; dropoff_status?: 'pending' | 'approved'; dropoff_location_link?: string; dropoff_lat?: number; dropoff_lng?: number; dropped_off_at?: string; }

export interface PickupRequest {
  id: number;
  name: string;
  company_id?: M2ORef;
  customer_id?: M2ORef;
  pickup_address: string;
  pickup_city_id?: M2ORef;
  contact_name: string;
  contact_phone: string;
  package_description: string;
  weight: number;
  receiver_id?: M2ORef;
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  receiver_city_id?: M2ORef;
  service_type_id?: M2ORef;
  payment_by_id?: M2ORef;
  payment_type_id?: M2ORef;
  requested_date?: string;
  service_cod?: boolean;
  cod?: number;
  notes?: string;
  state: PickupRequestState;
  pickup_user_id?: M2ORef;
  waybill_id?: M2ORef;
  waybills?: M2ORef[];
  waybill_count?: number;
  planned_waybill_count?: number;
  pickup_charge?: number;
  wallet_balance?: number;
  lines?: PickupRequestLine[];
  assigned_time?: string;
  accepted_time?: string;
  picked_up_time?: string;
  pickup_signature?: string;
  pickup_image?: string;
  pickup_signed_at?: string;
  pickup_lat?: number;
  pickup_lng?: number;
  pickup_location_link?: string;
  pickup_distance_from_branch?: number;
  taxi_dispatches?: { id: number; name: string; state: string; office_name?: string; dropoff_status?: string; dropoff_location_link?: string; dropped_off_at?: string }[];
}

export interface PickupRequestLine {
  id?: number;
  receiver_id?: M2ORef;
  receiver_name: string;
  receiver_phone: string;
  receiver_mobile?: string;
  receiver_mobile2?: string;
  receiver_identity_no?: string;
  receiver_address: string;
  receiver_street2?: string;
  receiver_country_id?: M2ORef;
  receiver_state_id?: M2ORef;
  receiver_township_id?: M2ORef;
  receiver_ward_id?: M2ORef;
  receiver_city_id?: M2ORef;
  weight: number;
  service_type_id?: M2ORef;
  payment_by_id?: M2ORef;
  payment_type_id?: M2ORef;
  service_cod?: boolean;
  cod?: number;
  package_description: string;
  waybill_id?: M2ORef;
}

export interface ProviderSummary {
  id: number;
  name: string;
  provider_code?: string;
  currency?: string;
  wallet_balance: number;
  pickup_charge: number;
  free_waybill_threshold: number;
  waybill_count: number;
  state_counts?: Partial<Record<WaybillState, number>>;
}

export interface WalletAccount {
  id: number;
  company_id: M2ORef;
  customer_id?: M2ORef;
  currency?: string;
  balance: number;
}

export interface WalletTransaction {
  id: number;
  transaction_type: 'credit' | 'debit' | 'adjustment';
  amount: number;
  balance_after: number;
  reference: string;
  created_at?: string;
  waybill_id?: M2ORef;
  pickup_request_id?: M2ORef;
  topup_id?: M2ORef;
}

export interface MmQrConfig {
  company_id: number;
  name: string;
  payment_phone?: string;
  bank_name?: string;
  account_name?: string;
  account_number?: string;
  instructions?: string;
  qr_image?: string;
  qr_filename?: string;
}

export interface WalletTopup {
  id: number;
  name: string;
  company_id: M2ORef;
  customer_id?: M2ORef;
  amount: number;
  currency?: string;
  transfer_reference: string;
  receipt_filename?: string;
  receipt_image_url?: string;
  note?: string;
  state: 'pending' | 'approved' | 'rejected';
  submitted_at?: string;
  approved_at?: string;
  rejected_reason?: string;
}

export interface CustomerDashboard {
  customer_id: number;
  providers: ProviderSummary[];
}

export interface ProviderAccountSummary {
  company_id: number;
  balance: number;
  currency: string;
  credit_limit: number;
  monthly_subscription_fee: number;
  completed_waybill_fee: number;
  registration_deposit: number;
}

export interface ProviderDashboard {
  company: { id: number; name: string; approval_state: string; vendor_active: boolean };
  account: ProviderAccountSummary;
  counts: { customers: number; pickups: number; waybills: number };
}

export interface ProviderRegistrationResponse {
  registration_token: string;
  state: 'pending' | 'approved' | 'rejected';
  company_id: number;
  company_name: string;
  message?: string;
}

export interface ProviderTopup {
  id: number;
  name: string;
  state: 'pending' | 'approved' | 'rejected';
  company_id?: number;
  customer_id?: M2ORef;
  amount: number;
  currency?: string;
  transfer_reference?: string;
  receipt_image_url?: string;
  receipt_filename?: string;
  submitted_at?: string;
  approved_at?: string;
  rejected_reason?: string;
}

export interface ProviderWaybill {
  id: number;
  name: string;
  provider_id?: number;
  state?: string;
  from_city?: string;
  to_city?: string;
  sender?: string;
  weight?: number;
  price?: number;
  currency?: string;
  service_charges?: number;
  waybill_date?: string;
}

export interface ProviderStaff {
  id: number;
  name: string;
  login: string;
  email?: string;
  active: boolean;
  role: 'courier' | 'staff' | 'admin' | string;
}

export interface ProviderConfigItem {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface CourierMonthlySummary {
  id: number;
  company_id?: M2ORef;
  courier_id?: M2ORef;
  month_start?: string;
  pickup_waybill_count: number;
  pickup_total_distance: number;
  completed_waybill_count: number;
  completed_total_distance: number;
  rejected_waybill_count: number;
  rejected_total_distance: number;
  cancelled_waybill_count: number;
  cancelled_total_distance: number;
  last_recomputed_at?: string;
}

export interface PickupRequestCreatePayload {
  company_id?: number;
  pickup_address: string;
  pickup_city_id: number;
  pickup_lat?: number;
  pickup_lng?: number;
  contact_name: string;
  contact_phone: string;
  package_description?: string;
  weight?: number;
  receiver_id?: number;
  receiver_name?: string;
  receiver_phone?: string;
  receiver_address?: string;
  receiver_mobile?: string;
  receiver_mobile2?: string;
  receiver_identity_no?: string;
  receiver_street2?: string;
  receiver_country_id?: number;
  receiver_state_id?: number;
  receiver_township_id?: number;
  receiver_ward_id?: number;
  receiver_city_id?: number;
  service_type_id?: number;
  payment_by_id?: number;
  payment_type_id?: number;
  service_cod?: boolean;
  cod?: number;
  planned_waybill_count?: number;
  items?: Array<{
    receiver_id?: number;
    receiver_name: string;
    receiver_phone: string;
    receiver_mobile?: string;
    receiver_mobile2?: string;
    receiver_identity_no?: string;
    receiver_address: string;
    receiver_street2?: string;
    receiver_country_id?: number;
    receiver_state_id?: number;
    receiver_township_id?: number;
    receiver_ward_id?: number;
    receiver_city_id: number;
    weight: number;
    service_type_id?: number;
    payment_by_id?: number;
    payment_type_id?: number;
    service_cod?: boolean;
    cod?: number;
    package_description: string;
    notes?: string;
  }>;
  requested_date?: string;
  notes?: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  notification_type: 'delivery_completed' | 'pickup' | 'pickup_status' | 'wallet_topup' | 'message' | 'system';
  delivery_id?: M2ORef;
  pickup_request_id?: M2ORef;
  marketplace_order_id?: M2ORef;
  is_read: boolean;
  created_at?: string;
  read_at?: string;
}

export interface DeliveryMessage {
  id: number;
  name: string;
  delivery_id?: M2ORef;
  sender_id?: M2ORef;
  recipient_id?: M2ORef;
  body: string;
  sent_at?: string;
  read_at?: string;
}

// ─── Customer ─────────────────────────────────────────────────────────────────

export interface Customer {
  wallet_balance?: number;
  wallet_currency?: string;
  id: number;
  name: string;
  email?: string;
  phone?: string;
  is_company?: boolean;
}

// ─── Marketplace ──────────────────────────────────────────────────────────────
export interface MarketplaceShop { id: number; name: string; customer_id: number; phone?: string; address: string; latitude: number; longitude: number; description?: string; product_count: number; image_url?: string | null; }
export interface MarketplaceProduct { id: number; name: string; shop_id: number; shop_name: string; provider_id: number; provider_name: string; description?: string; image_url?: string | null; regular_price: number; price: number; price_kind: 'regular' | 'contract'; stock_qty: number; currency: string; }
export interface MarketplaceOrderLine { id: number; product_id: number; product_name: string; quantity: number; unit_price: number; subtotal: number; price_kind: string; }
export interface MarketplaceOrder { id: number; name: string; buyer_id: number; buyer_name: string; shop_id: number; shop_name: string; provider_id: number; state: 'pending' | 'accepted' | 'pickup_requested' | 'completed' | 'cancelled'; total_amount: number; currency: string; accepted_at?: string | null; editable: boolean; lines: MarketplaceOrderLine[]; }
export interface MarketplaceAccess { id: number; customer_id?: number; customer_name?: string; company_id: number; company_name: string; month_reference: string; amount: number; currency: string; state: 'pending' | 'approved' | 'rejected'; transfer_reference: string; receipt_image_url?: string | null; created_at?: string | null; }
export interface MarketplaceStatus {
  enabled: boolean;
  platform_company: { id: number; name: string } | null;
  monthly_fee: number;
  currency: string;
  month_reference: string;
  access_state: 'approved' | 'pending' | 'rejected' | 'unpaid';
  has_access: boolean;
  payment_details?: MmQrConfig | null;
}
export interface AdminProvider {
  id: number;
  name: string;
  provider_code?: string;
  provider_approval_state: string;
  marketplace_enabled: boolean;
  customer_pickup_enabled: boolean;
  currency: string;
  monthly_subscription_fee: number;
  product_count: number;
}
export interface AdminProduct extends MarketplaceProduct {
  active: boolean;
  description?: string;
}

// ─── Role-authorized Excel import (aok + REST gateway) ─────────────────────────
export type ExcelImportType = 'staff_courier' | 'staff_backoffice' | 'provider_settings' | 'pickup_items';
export interface ExcelImportCapabilities {
  types: Array<{ key: ExcelImportType; label: string; mode: 'commit' | 'draft'; headers: string[] }>;
  companies: Array<{ id: number; name: string }>;
  limits: { max_file_bytes: number; max_rows: number };
}
export interface ExcelImportPayload {
  import_type: ExcelImportType;
  filename: string;
  file_base64: string;
  company_id?: number;
  update_existing?: boolean;
}
export type PickupImportItem = NonNullable<PickupRequestCreatePayload['items']>[number];
export interface ExcelImportResult {
  import_type: ExcelImportType;
  mode: 'commit' | 'draft';
  row_count: number;
  summary: string;
  items?: PickupImportItem[];
  result_message?: string;
  counts?: Record<string, number>;
}
export interface ExcelImportTemplate {
  filename: string;
  mime_type: string;
  file_base64: string;
}
