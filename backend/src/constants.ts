import "dotenv/config";

const AUTH_TOKEN_PREFIX = "Bearer ";
const AUTH_TENANT_CODE_HEADER = "x-tenant-code";
const AUTH_COOKIE_NAME = "auth_token";

const DEFAULT_REGISTRATION_CODE = process.env.DEFAULT_TENANT_CODE?.trim() || "default";
const DEFAULT_TENANT_NAME = process.env.DEFAULT_TENANT_NAME?.trim() || "Default Tenant";
const DEFAULT_TENANT_TYPE = process.env.DEFAULT_TENANT_TYPE?.trim() || "HOTEL";
const SYSTEM_TENANT_NAME = process.env.SYSTEM_TENANT_NAME?.trim() || "System";
const SYSTEM_TENANT_CODE = "SYSTEM";
const DEFAULT_PARKING_SPOTS = 35;
const DEFAULT_PRICING_PER_DAY = 20.0;
const LONG_TERM_THRESHOLD_DAYS = 3;

const ERROR_MESSAGES = {
    TENANTS_QUERY: "Failed to fetch tenants.",
    PARKING_SPOTS_QUERY: "Failed to fetch parking spots.",
    PARKING_SPOT_QUERY: "Failed to fetch parking spot.",
    RESERVATIONS_QUERY: "Failed to fetch reservations.",
    RESERVATION_QUERY: "Failed to fetch reservation.",
    ACTIVE_GUESTS_QUERY: "Failed to fetch active guests.",
    DAILY_REPORT_QUERY: "Failed to generate daily report.",
    RANGE_REPORT_QUERY: "Failed to generate range report.",
    UPDATE_PARKING_SPOT_MUTATION: "Failed to update parking spot.",
    CREATE_RESERVATION_MUTATION: "Failed to create reservation.",
    UPDATE_RESERVATION_MUTATION: "Failed to update reservation.",
    CHECKOUT_RESERVATION_MUTATION: "Failed to checkout reservation.",
    LOGIN_MUTATION: "Failed to login. Please try again later.",
    REGISTER_MUTATION: "Failed to register user. Please try again later.",
    SYSTEM_SETTINGS_QUERY: "Failed to fetch system settings.",
    UPDATE_SYSTEM_SETTINGS_MUTATION: "Failed to update system settings.",
    ACCOUNT_SUSPENDED: "Your account has been suspended. Please contact your administrator.",
}

export {
    AUTH_TOKEN_PREFIX,
    AUTH_TENANT_CODE_HEADER,
    AUTH_COOKIE_NAME,
    DEFAULT_REGISTRATION_CODE,
    DEFAULT_TENANT_NAME,
    DEFAULT_TENANT_TYPE,
    SYSTEM_TENANT_NAME,
    SYSTEM_TENANT_CODE,
    ERROR_MESSAGES,
    DEFAULT_PARKING_SPOTS,
    DEFAULT_PRICING_PER_DAY,
    LONG_TERM_THRESHOLD_DAYS,
};