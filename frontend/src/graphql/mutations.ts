import { gql } from '@apollo/client';

export const LOGOUT = gql`
  mutation Logout {
    logout
  }
`;

export const LOGIN = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      token
      user {
        id
        name
        username
        role
        tenant {
          id
          registration_code
          name
          type
          created_at
        }
        created_at
      }
    }
  }
`;

// COMMENTED OUT: Signup mutation disabled - can be restored if needed in future
// export const REGISTER = gql`
//   mutation Register($username: String!, $password: String!) {
//     register(username: $username, password: $password) {
//       token
//       user {
//         id
//         name
//         username
//         role
//         tenant {
//           id
//           registration_code
//           name
//           type
//           created_at
//         }
//         created_at
//       }
//     }
//   }
// `;

export const CREATE_RESERVATION = gql`
  mutation CreateReservation(
    $guestFirstName: String!
    $guestLastName: String!
    $guestMobileNumber: String!
    $reservationNumber: String
    $roomNumber: String
    $vehicleMake: String
    $vehicleModel: String
    $vehicleColor: String
    $licensePlate: String
    $startDatetime: DateTime!
    $endDatetime: DateTime!
    $parkingSpotId: ID!
    $checkedOut: Boolean
    $billingMode: BillingMode
  ) {
    createReservation(
      guest_first_name: $guestFirstName
      guest_last_name: $guestLastName
      guest_mobile_number: $guestMobileNumber
      reservation_number: $reservationNumber
      room_number: $roomNumber
      vehicle_make: $vehicleMake
      vehicle_model: $vehicleModel
      vehicle_color: $vehicleColor
      license_plate: $licensePlate
      start_datetime: $startDatetime
      end_datetime: $endDatetime
      parking_spot_id: $parkingSpotId
      checked_out: $checkedOut
      billing_mode: $billingMode
    ) {
      id
      guest_first_name
      guest_last_name
      guest_mobile_number
      reservation_number
      room_number
      vehicle_make
      vehicle_model
      vehicle_color
      license_plate
      start_datetime
      end_datetime
      checked_out
      total_amount
      spot_id
      qr_code
      billing_mode
      hourly_rate
    }
  }
`;

export const UPDATE_RESERVATION = gql`
  mutation UpdateReservation(
    $id: ID!
    $guestFirstName: String
    $guestLastName: String
    $guestMobileNumber: String
    $reservationNumber: String
    $roomNumber: String
    $vehicleMake: String
    $vehicleModel: String
    $vehicleColor: String
    $licensePlate: String
    $startDatetime: DateTime
    $endDatetime: DateTime
    $parkingSpotId: ID
    $checkedOut: Boolean
    $billingMode: BillingMode
  ) {
    updateReservation(
      id: $id
      guest_first_name: $guestFirstName
      guest_last_name: $guestLastName
      guest_mobile_number: $guestMobileNumber
      reservation_number: $reservationNumber
      room_number: $roomNumber
      vehicle_make: $vehicleMake
      vehicle_model: $vehicleModel
      vehicle_color: $vehicleColor
      license_plate: $licensePlate
      start_datetime: $startDatetime
      end_datetime: $endDatetime
      parking_spot_id: $parkingSpotId
      checked_out: $checkedOut
      billing_mode: $billingMode
    ) {
      id
      guest_first_name
      guest_last_name
      guest_mobile_number
      reservation_number
      room_number
      vehicle_make
      vehicle_model
      vehicle_color
      license_plate
      start_datetime
      end_datetime
      checked_out
      total_amount
      spot_id
    }
  }
`;

export const CHECKOUT_RESERVATION = gql`
  mutation CheckoutReservation($id: ID!, $actualCheckoutDatetime: DateTime) {
    checkoutReservation(id: $id, actual_checkout_datetime: $actualCheckoutDatetime) {
      id
      guest_first_name
      guest_last_name
      guest_mobile_number
      license_plate
      start_datetime
      end_datetime
      checked_out
      total_amount
      spot_id
      actual_checkout_datetime
    }
  }
`;

export const UPDATE_PARKING_SPOT = gql`
  mutation UpdateParkingSpot($id: ID!, $status: ParkingSpotStatus!) {
    updateParkingSpot(id: $id, status: $status) {
      id
      spot_number
      status
    }
  }
`;

export const UPDATE_SYSTEM_SETTINGS = gql`
  mutation UpdateSystemSettings($pricePerDay: Float, $pricePerHour: Float) {
    updateSystemSettings(price_per_day: $pricePerDay, price_per_hour: $pricePerHour) {
      id
      price_per_day
      price_per_hour
      total_spots
      tenant_id
    }
  }
`;

// User Management Mutations (ADMIN only)
export const CREATE_USER = gql`
  mutation CreateUser($username: String!, $password: String!, $name: String, $role: Role!) {
    createUser(username: $username, password: $password, name: $name, role: $role) {
      id
      username
      name
      role
      is_active
      created_at
    }
  }
`;

export const UPDATE_USER_ROLE = gql`
  mutation UpdateUserRole($userId: ID!, $role: Role!) {
    updateUserRole(userId: $userId, role: $role) {
      id
      username
      role
    }
  }
`;

export const UPDATE_USER = gql`
  mutation UpdateUser($userId: ID!, $username: String, $name: String, $role: Role) {
    updateUser(userId: $userId, username: $username, name: $name, role: $role) {
      id
      username
      name
      role
      updated_at
    }
  }
`;

export const UPDATE_USER_STATUS = gql`
  mutation UpdateUserStatus($userId: ID!, $isActive: Boolean!) {
    updateUserStatus(userId: $userId, isActive: $isActive) {
      id
      username
      is_active
    }
  }
`;

export const DELETE_USER = gql`
  mutation DeleteUser($userId: ID!) {
    deleteUser(userId: $userId)
  }
`;

// Superadmin Mutations
export const CREATE_TENANT = gql`
  mutation CreateTenant($code: String!, $name: String!, $type: TenantType!) {
    createTenant(code: $code, name: $name, type: $type) {
      id
      registration_code
      name
      type
      created_at
    }
  }
`;

export const UPDATE_TENANT = gql`
  mutation UpdateTenant($id: ID!, $name: String, $type: TenantType) {
    updateTenant(id: $id, name: $name, type: $type) {
      id
      registration_code
      name
      type
      created_at
    }
  }
`;

export const DELETE_TENANT = gql`
  mutation DeleteTenant($id: ID!) {
    deleteTenant(id: $id)
  }
`;

export const CREATE_ADMIN = gql`
  mutation CreateAdmin($tenantId: ID!, $username: String!, $password: String!, $name: String, $role: Role!) {
    createAdmin(tenantId: $tenantId, username: $username, password: $password, name: $name, role: $role) {
      id
      username
      name
      role
      is_active
      created_at
      tenant {
        id
        name
        registration_code
      }
    }
  }
`;

export const UPDATE_ADMIN = gql`
  mutation UpdateAdmin($userId: ID!, $name: String, $username: String, $tenantId: ID, $isActive: Boolean) {
    updateAdmin(userId: $userId, name: $name, username: $username, tenantId: $tenantId, isActive: $isActive) {
      id
      username
      name
      is_active
      updated_at
      tenant {
        id
        name
        registration_code
      }
    }
  }
`;

export const DELETE_ADMIN = gql`
  mutation DeleteAdmin($userId: ID!) {
    deleteAdmin(userId: $userId)
  }
`;

// Layout Management Mutations (ADMIN only)
export const CREATE_LAYOUT = gql`
  mutation CreateLayout($tenantId: ID!, $name: String!, $layoutType: LayoutType!, $config: JSON!) {
    createLayout(tenant_id: $tenantId, name: $name, layout_type: $layoutType, config: $config) {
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

export const UPDATE_LAYOUT = gql`
  mutation UpdateLayout($id: ID!, $name: String, $config: JSON) {
    updateLayout(id: $id, name: $name, config: $config) {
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

export const SET_ACTIVE_LAYOUT = gql`
  mutation SetActiveLayout($id: ID!) {
    setActiveLayout(id: $id) {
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

export const DELETE_LAYOUT = gql`
  mutation DeleteLayout($id: ID!) {
    deleteLayout(id: $id)
  }
`;
