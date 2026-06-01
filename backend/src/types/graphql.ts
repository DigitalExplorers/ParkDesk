import { GraphQLResolveInfo } from "graphql";
import type { Response } from "express";
import type { Logger } from "pino";
import { BillingMode } from "../utils/billing-calculator";

export interface JWTPayload {
    userId: string;
    tenantId: string;
    role: "SUPER_ADMIN" | "ADMIN" | "FRONT_DESK";
}

export interface Tenant {
    id: string;
    registration_code: string;
    name: string;
    type: "HOTEL" | "PARKING_LOT" | "SHOPPING_MALL";
    created_at: Date;
}

export interface GraphQLContext {
    user: JWTPayload | null;
    tenant: Tenant | null;
    res: Response;
    requestId: string;
    log: Logger;
}

export type ResolverFunction<TArgs = Record<string, unknown>, TResult = unknown> = (
    parent: unknown,
    args: TArgs,
    context: GraphQLContext,
    info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export interface LoginArgs {
    username: string;
    password: string;
}

export interface UpdateParkingSpotArgs {
    id: string;
    status: ParkingSpotStatusEnum;
}

export interface CreateReservationArgs {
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
    parking_spot_id: string;
    billing_mode?: BillingMode;
}

export interface UpdateReservationArgs {
    id: string;
    guest_first_name?: string;
    guest_last_name?: string;
    guest_mobile_number?: string;
    reservation_number?: string;
    room_number?: string;
    vehicle_make?: string;
    vehicle_model?: string;
    vehicle_color?: string;
    license_plate?: string;
    start_datetime?: string;
    end_datetime?: string;
    parking_spot_id?: string;
    checked_out?: boolean;
    billing_mode?: BillingMode;
}

export interface CheckoutReservationArgs {
    id: string;
}

export interface ParkingSpotArgs {
    id: string;
}

export interface ReservationArgs {
    id: string;
}

export interface ComprehensiveReportArgs {
    start: string;
    end: string;
}

export interface UpdateSystemSettingsArgs {
    price_per_day?: number;
}


export interface ActiveGuestsArgs {
    tenant_id: string;
}

export enum RolesEnum {
    SUPER_ADMIN = "SUPER_ADMIN",
    ADMIN = "ADMIN",
    FRONT_DESK = "FRONT_DESK",
}

export enum ParkingSpotStatusEnum {
    AVAILABLE = "AVAILABLE",
    OCCUPIED = "OCCUPIED",
    RESERVED = "RESERVED",
    OUT_OF_SERVICE = "OUT_OF_SERVICE",
}

export interface UserFilters {
    search?: string;
    role?: RolesEnum;
    status?: string;
}

export interface UsersArgs {
    page?: number;
    pageSize?: number;
    filters?: UserFilters;
}

export interface PaginationInfo {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

export interface UsersResponse {
    users: any[];
    pagination: PaginationInfo;
}

export enum LayoutTypeEnum {
    GRID = "GRID",
    U_SHAPE = "U_SHAPE",
    CUSTOM = "CUSTOM",
}

export interface ParkingLayoutsArgs {
    tenant_id: string;
}

export interface ActiveLayoutArgs {
    tenant_id: string;
}

export interface CreateLayoutArgs {
    tenant_id: string;
    name: string;
    layout_type: LayoutTypeEnum;
    config: any; // JSON
}

export interface UpdateLayoutArgs {
    id: string;
    name?: string;
    config?: any; // JSON
}

export interface SetActiveLayoutArgs {
    id: string;
}

export interface DeleteLayoutArgs {
    id: string;
}