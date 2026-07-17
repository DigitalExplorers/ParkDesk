import { gql } from "graphql-tag";

export const typeDefs = gql`
    scalar DateTime
    scalar JSON

    enum Role {
        SUPER_ADMIN
        ADMIN
        FRONT_DESK
    }

    enum TenantType {
        HOTEL
        PARKING_LOT
        SHOPPING_MALL
    }

    enum ParkingSpotStatus {
        AVAILABLE
        OCCUPIED
        RESERVED
        OUT_OF_SERVICE
    }

    enum LayoutType {
        GRID
        U_SHAPE
        DOUBLE_AISLE
        CUSTOM
    }

    enum BillingMode {
        DAILY
        HOURLY
    }

    type Tenant {
        id: ID!
        registration_code: String!
        name: String!
        type: TenantType!
        created_at: DateTime!
    }

    type User {
        id: ID!
        name: String
        username: String!
        role: Role!
        is_active: Boolean!
        tenant: Tenant!
        created_at: DateTime!
        updated_at: DateTime!
    }

    type ParkingSpot {
        id: ID!
        spot_number: Int!
        status: ParkingSpotStatus!
    }

    type GuestParkingRecord {
        id: ID!
        guest_first_name: String!
        guest_last_name: String!
        guest_mobile_number: String!
        reservation_number: String
        room_number: String
        vehicle_make: String
        vehicle_model: String
        vehicle_color: String
        license_plate: String
        start_datetime: DateTime!
        end_datetime: DateTime!
        checked_out: Boolean!
        total_amount: Float
        spot_id: ID
        qr_code: String
        billing_mode: BillingMode!
        actual_checkout_datetime: DateTime
        hourly_rate: Float
    }

    type AuthPayload {
        token: String!
        user: User!
    }



    type SystemSettings {
        id: ID!
        price_per_day: Float!
        price_per_hour: Float!
        total_spots: Int!
        tenant_id: ID!
    }

    type ParkingLayout {
        id: ID!
        name: String!
        layout_type: LayoutType!
        total_spots: Int!
        config: JSON!
        is_active: Boolean!
        tenant_id: ID!
        created_at: DateTime!
        updated_at: DateTime!
    }

    type LayoutPreset {
        name: String!
        layout_type: LayoutType!
        config: JSON!
    }

    input UserFilters {
        search: String
        role: Role
        status: String
    }

    type PaginationInfo {
        total: Int!
        page: Int!
        pageSize: Int!
        totalPages: Int!
    }

    type UsersResponse {
        users: [User!]!
        pagination: PaginationInfo!
    }

    type SpotUsage {
        spot_number: Int!
        usage_count: Int!
        revenue: Float!
    }

    type RevenueByDay {
        date: String!
        revenue: Float!
    }

    type ComprehensiveReport {
        start: DateTime!
        end: DateTime!
        total_revenue: Float!
        total_reservations: Int!
        active_reservations: Int!
        occupancy_percentage: Float!
        average_duration_hours: Float!
        revenue_by_day: [RevenueByDay!]!
        spot_usage: [SpotUsage!]!
        long_term_parkers: [GuestParkingRecord!]!
        reservations: [GuestParkingRecord!]!
    }

    type Query {
        tenants: [Tenant!]!
        tenant(id: ID!): Tenant
        adminUsers(tenantId: ID): [User!]!
        users(page: Int, pageSize: Int, filters: UserFilters): UsersResponse!
        user(id: ID!): User
        parkingSpots(tenant_id: ID!): [ParkingSpot!]!
        parkingSpot(id: ID!): ParkingSpot
        activeGuests(tenant_id: ID!): [GuestParkingRecord!]!
        reservations: [GuestParkingRecord!]!
        reservation(id: ID!): GuestParkingRecord

        comprehensiveReport(start: DateTime!, end: DateTime!): ComprehensiveReport!
        systemSettings: SystemSettings
        parkingLayouts(tenant_id: ID!): [ParkingLayout!]!
        activeLayout(tenant_id: ID!): ParkingLayout
        layoutPresets: [LayoutPreset!]!
    }

    type Mutation {
        login(username: String!, password: String!): AuthPayload!
        # COMMENTED OUT: Signup functionality disabled - can be restored if needed in future
        # register(username: String!, password: String!): AuthPayload!
        createTenant(code: String!, name: String!, type: TenantType!): Tenant!
        updateTenant(id: ID!, name: String, type: TenantType): Tenant!
        deleteTenant(id: ID!): Boolean!
        createAdmin(tenantId: ID!, username: String!, password: String!, name: String, role: Role!): User!
        updateAdmin(userId: ID!, name: String, username: String, tenantId: ID, isActive: Boolean): User!
        deleteAdmin(userId: ID!): Boolean!
        createUser(username: String!, password: String!, name: String, role: Role!): User!
        updateUserRole(userId: ID!, role: Role!): User!
        updateUserStatus(userId: ID!, isActive: Boolean!): User!
        updateUser(userId: ID!, username: String, name: String, role: Role): User!
        deleteUser(userId: ID!): Boolean!
        createParkingSpot(tenant_id: ID!, spot_number: Int!): ParkingSpot!
        updateParkingSpot(id: ID!, status: ParkingSpotStatus!): ParkingSpot!
        assignParking(
            tenant_id: ID!,
            guest_first_name: String!,
            guest_last_name: String!,
            guest_mobile_number: String!,
            start_datetime: DateTime!,
            end_datetime: DateTime!,
            spot_id: ID
        ): GuestParkingRecord!
        createReservation(
            guest_first_name: String!,
            guest_last_name: String!,
            guest_mobile_number: String!,
            reservation_number: String,
            room_number: String,
            vehicle_make: String,
            vehicle_model: String,
            vehicle_color: String,
            license_plate: String,
            start_datetime: DateTime!,
            end_datetime: DateTime!,
            parking_spot_id: ID!,
            checked_out: Boolean,
            billing_mode: BillingMode
        ): GuestParkingRecord!
        updateReservation(
            id: ID!,
            guest_first_name: String,
            guest_last_name: String,
            guest_mobile_number: String,
            reservation_number: String,
            room_number: String,
            vehicle_make: String,
            vehicle_model: String,
            vehicle_color: String,
            license_plate: String,
            start_datetime: DateTime,
            end_datetime: DateTime,
            parking_spot_id: ID,
            checked_out: Boolean,
            billing_mode: BillingMode
        ): GuestParkingRecord!
        checkoutReservation(id: ID!, actual_checkout_datetime: DateTime): GuestParkingRecord!
        updateSystemSettings(price_per_day: Float, price_per_hour: Float): SystemSettings!
        createLayout(
            tenant_id: ID!,
            name: String!,
            layout_type: LayoutType!,
            config: JSON!
        ): ParkingLayout!
        updateLayout(
            id: ID!,
            name: String,
            config: JSON
        ): ParkingLayout!
        setActiveLayout(id: ID!): ParkingLayout!
        deleteLayout(id: ID!): Boolean!
    }

`;
