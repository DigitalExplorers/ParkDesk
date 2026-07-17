import { GraphQLError } from "graphql";

/**
 * Custom error class for GraphQL errors with HTTP status codes
 */
export class AppError extends GraphQLError {
    constructor(message: string, statusCode: number = 500, code?: string) {
        super(message, {
            extensions: {
                code: code || (statusCode === 400 ? "BAD_REQUEST" : statusCode === 500 ? "INTERNAL_SERVER_ERROR" : "ERROR"),
                http: { status: statusCode }
            }
        });
    }
}

/**
 * 400 Bad Request - Client error (validation, business logic)
 */
export class BadRequestError extends AppError {
    constructor(message: string) {
        super(message, 400, "BAD_REQUEST");
    }
}

/**
 * 401 Unauthorized - Authentication required
 */
export class UnauthorizedError extends AppError {
    constructor(message: string = "Unauthorized") {
        super(message, 401, "UNAUTHORIZED");
    }
}

/**
 * 403 Forbidden - Insufficient permissions
 */
export class ForbiddenError extends AppError {
    constructor(message: string = "Forbidden") {
        super(message, 403, "FORBIDDEN");
    }
}

/**
 * 404 Not Found - Resource not found
 */
export class NotFoundError extends AppError {
    constructor(message: string = "Not found") {
        super(message, 404, "NOT_FOUND");
    }
}

/**
 * 409 Conflict - Resource conflict (duplicate, already exists)
 */
export class ConflictError extends AppError {
    constructor(message: string) {
        super(message, 409, "CONFLICT");
    }
}

/**
 * 500 Internal Server Error - Unexpected server error
 */
export class InternalServerError extends AppError {
    constructor(message: string = "Internal server error") {
        super(message, 500, "INTERNAL_SERVER_ERROR");
    }
}

export interface AffectedSpotReservation {
    spot_id: string;
    spot_number: number;
    reservation_id: string;
    guest_name: string;
}

/**
 * 409 Conflict - A layout change would delete parking spots that still have
 * active or upcoming reservations. Carries the affected spots/reservations so
 * the client can surface exactly what is blocking the change.
 */
export class UnsafeSpotRemovalError extends AppError {
    public readonly affected: AffectedSpotReservation[];

    constructor(affected: AffectedSpotReservation[]) {
        const count = affected.length;
        super(
            `Cannot apply layout change: ${count} parking spot(s) still have active or upcoming reservations.`,
            409,
            "UNSAFE_SPOT_REMOVAL"
        );
        this.affected = affected;
        // Surface the details to GraphQL clients without leaking guest PII beyond names.
        (this.extensions as Record<string, unknown>).affectedSpots = affected;
    }
}
