import { gql } from '@apollo/client';

export const GET_PARKING_SPOTS = gql`
  query GetParkingSpots($tenant_id: ID!) {
    parkingSpots(tenant_id: $tenant_id) {
      id
      spot_number
      status
    }
  }
`;

export const GET_PARKING_SPOT = gql`
  query GetParkingSpot($id: ID!) {
    parkingSpot(id: $id) {
      id
      spot_number
      status
    }
  }
`;

export const GET_RESERVATIONS = gql`
  query GetReservations {
    reservations(checked_out: false) {
      id
      guest_first_name
      guest_last_name
      guest_mobile_number
      reservation_number
      license_plate
      start_datetime
      end_datetime
      checked_out
      total_amount
      spot_id
      qr_code
      billing_mode
      actual_checkout_datetime
      hourly_rate
      room_number
      vehicle_make
      vehicle_model
      vehicle_color
    }
  }
`;

export const GET_RESERVATION = gql`
  query GetReservation($id: ID!) {
    reservation(id: $id) {
      id
      guest_first_name
      guest_last_name
      guest_mobile_number
      reservation_number
      license_plate
      start_datetime
      end_datetime
      checked_out
      total_amount
      spot_id
      qr_code
      billing_mode
      actual_checkout_datetime
      hourly_rate
      room_number
      vehicle_make
      vehicle_model
      vehicle_color
    }
  }
`;

export const GET_ACTIVE_GUESTS = gql`
  query GetActiveGuests($tenantId: ID!) {
    activeGuests(tenant_id: $tenantId) {
      id
      guest_first_name
      guest_last_name
      guest_mobile_number
      reservation_number
      license_plate
      start_datetime
      end_datetime
      checked_out
      total_amount
      spot_id
      qr_code
      billing_mode
      actual_checkout_datetime
      hourly_rate
    }
  }
`;

export const GET_DASHBOARD_STATS = gql`
  query GetDashboardStats($start: DateTime!, $end: DateTime!) {
    comprehensiveReport(start: $start, end: $end) {
      total_revenue
      occupancy_percentage
    }
  }
`;

export const GET_COMPREHENSIVE_REPORT = gql`
  query GetComprehensiveReport($start: DateTime!, $end: DateTime!) {
    comprehensiveReport(start: $start, end: $end) {
      start
      end
      total_revenue
      total_reservations
      active_reservations
      occupancy_percentage
      average_duration_hours
      revenue_by_day {
        date
        revenue
      }
      spot_usage {
        spot_number
        usage_count
        revenue
      }
      long_term_parkers {
        id
        guest_first_name
        guest_last_name
        guest_mobile_number
        start_datetime
        end_datetime
        total_amount
        checked_out
        spot_id
      }
      reservations {
        id
        guest_first_name
        guest_last_name
        guest_mobile_number
        start_datetime
        end_datetime
        total_amount
        checked_out
        spot_id
      }
    }
  }
`;

export const GET_SYSTEM_SETTINGS = gql`
  query GetSystemSettings {
    systemSettings {
      id
      price_per_day
      price_per_hour
      total_spots
      tenant_id
    }
  }
`;

// User Management Queries (ADMIN only)
export const GET_USERS = gql`
  query GetUsers($page: Int, $pageSize: Int, $filters: UserFilters) {
    users(page: $page, pageSize: $pageSize, filters: $filters) {
      users {
        id
        username
        name
        role
        is_active
        created_at
        updated_at
      }
      pagination {
        total
        page
        pageSize
        totalPages
      }
    }
  }
`;


export const GET_USER = gql`
  query GetUser($id: ID!) {
    user(id: $id) {
      id
      username
      name
      role
      is_active
      created_at
      updated_at
    }
  }
`;

// Superadmin Queries
export const GET_TENANTS = gql`
  query GetTenants {
    tenants {
      id
      registration_code
      name
      type
      created_at
    }
  }
`;

export const GET_TENANT = gql`
  query GetTenant($id: ID!) {
    tenant(id: $id) {
      id
      registration_code
      name
      type
      created_at
    }
  }
`;

export const GET_ADMIN_USERS = gql`
  query GetAdminUsers($tenantId: ID) {
    adminUsers(tenantId: $tenantId) {
      id
      username
      name
      role
      is_active
      created_at
      updated_at
      tenant {
        id
        name
        registration_code
      }
    }
  }
`;

// Layout Management Queries (ADMIN only)
export const GET_PARKING_LAYOUTS = gql`
  query GetParkingLayouts($tenant_id: ID!) {
    parkingLayouts(tenant_id: $tenant_id) {
      id
      name
      layout_type
      total_spots
      config
      is_active
      tenant_id
      created_at
      updated_at
    }
  }
`;

export const GET_ACTIVE_LAYOUT = gql`
  query GetActiveLayout($tenant_id: ID!) {
    activeLayout(tenant_id: $tenant_id) {
      id
      name
      layout_type
      total_spots
      config
      is_active
      tenant_id
      created_at
      updated_at
    }
  }
`;

export const GET_LAYOUT_PRESETS = gql`
  query GetLayoutPresets {
    layoutPresets {
      name
      layout_type
      config
    }
  }
`;
