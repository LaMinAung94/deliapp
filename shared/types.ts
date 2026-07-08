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
  | 'rejected';

export interface Delivery {
  id: number;
  name: string;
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
}

// ─── Customer ─────────────────────────────────────────────────────────────────

export interface Customer {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  is_company?: boolean;
}
