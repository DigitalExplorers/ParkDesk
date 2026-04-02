export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  FRONT_DESK = 'FRONT_DESK',
}

export enum ParkingSpotStatus {
  AVAILABLE = 'AVAILABLE',
  OCCUPIED = 'OCCUPIED',
  RESERVED = 'RESERVED',
  OUT_OF_SERVICE = 'OUT_OF_SERVICE',
}

export enum TenantType {
  HOTEL = 'HOTEL',
  PARKING_LOT = 'PARKING_LOT',
  SHOPPING_MALL = 'SHOPPING_MALL',
}

export enum BillingMode {
  DAILY = 'DAILY',
  HOURLY = 'HOURLY',
}

export interface Tenant {
  id: string;
  registration_code: string;
  name: string;
  type: TenantType;
  created_at: string;
}

export interface User {
  id: string;
  name?: string;
  username: string;
  role: Role;
  is_active: boolean;
  tenant: Tenant;
  created_at: string;
  updated_at: string;
}

export interface ParkingSpot {
  id: string;
  spot_number: number;
  status: ParkingSpotStatus;
}

export interface GuestParkingRecord {
  id: string;
  guest_first_name: string;
  guest_last_name: string;
  guest_mobile_number: string;
  reservation_number?: string;
  room_number?: string;
  vehicle_make?: string;
  vehicle_model?: string;
  vehicle_color?: string;
  license_plate?: string;
  start_datetime: string;
  end_datetime: string;
  checked_out: boolean;
  total_amount?: number;
  spot_id?: string;
  parking_spot?: ParkingSpot;
  qr_code?: string;
  billing_mode: BillingMode;
  actual_checkout_datetime?: string;
  hourly_rate?: number;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface SystemSettings {
  id: string;
  price_per_day: number;
  price_per_hour: number;
  total_spots: number;
  tenant_id: string;
}

export interface SpotUsage {
    spot_number: number;
    usage_count: number;
    revenue: number;
}

export interface RevenueByDay {
    date: string;
    revenue: number;
}

export interface ComprehensiveReport {
    start: string;
    end: string;
    total_revenue: number;
    total_reservations: number;
    active_reservations: number;
    occupancy_percentage: number;
    average_duration_hours: number;
    revenue_by_day: RevenueByDay[];
    spot_usage: SpotUsage[];
    long_term_parkers: GuestParkingRecord[];
    reservations: GuestParkingRecord[];
}

export interface UserFilters {
  search?: string;
  role?: Role;
  status?: string;
}

export interface PaginationInfo {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UsersResponse {
  users: User[];
  pagination: PaginationInfo;
}

