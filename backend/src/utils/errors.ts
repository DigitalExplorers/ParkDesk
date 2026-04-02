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
