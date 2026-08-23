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
  phone?: string;
  role?: string;
  avatar?: string;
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
  recipient_name?: string;
  recipient_phone?: string;
  pod_image?: string;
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
export type PickupRequestState = 'requested' | 'confirmed' | 'assigned' | 'picked_up' | 'cancelled' | 'rejected';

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
  requested_date?: string;
  notes?: string;
  state: PickupRequestState;
  pickup_user_id?: M2ORef;
  waybill_id?: M2ORef;
  assigned_time?: string;
  picked_up_time?: string;
}

export interface PickupRequestCreatePayload {
  pickup_address: string;
  pickup_city_id: number;
  contact_name: string;
  contact_phone: string;
  package_description: string;
  weight: number;
  receiver_name: string;
  receiver_phone: string;
  receiver_address: string;
  receiver_city_id: number;
  service_type_id?: number;
  requested_date?: string;
  notes?: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  notification_type: 'delivery_completed' | 'pickup' | 'message' | 'system';
  delivery_id?: M2ORef;
  pickup_request_id?: M2ORef;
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
  id: number;
  name: string;
  email?: string;
  phone?: string;
  is_company?: boolean;
}
