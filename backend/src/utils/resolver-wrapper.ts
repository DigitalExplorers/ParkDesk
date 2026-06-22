import { requireAuth, requireTenant, requireSameTenant, requireRole } from "./guards";
import { ResolverFunction, RolesEnum } from "../types/graphql";
import { InternalServerError } from "./errors";

interface AuthOptions {
    requireAuth?: boolean;
    requireTenant?: boolean;
    requireSameTenant?: boolean;
    roles?: string[];
    errorMessage?: string;
}

/**
 * Wraps a resolver with authentication, authorization guards, and automatic error handling
 * @param resolver - The resolver function to wrap
 * @param options - Auth requirements and custom error message
 */
export const withAuth = <TArgs = Record<string, unknown>, TResult = unknown>(
    resolver: ResolverFunction<TArgs, TResult>,
    options: AuthOptions = {}
): ResolverFunction<TArgs, TResult> => {
    const {
        requireAuth: needsAuth = true,
        requireTenant: needsTenant = true,
        requireSameTenant: needsSameTenant = true,
        roles = [],
        errorMessage = "An error occurred. Please try again later.",
    } = options;

    return async (parent, args, context, info) => {
        try {
            // Apply guards based on options
            if (needsTenant) requireTenant(context);
            if (needsAuth) requireAuth(context);
            if (needsSameTenant) requireSameTenant(context);
            if (roles.length > 0) requireRole(context, roles);

            return await resolver(parent, args, context, info);
        } catch (error: any) {
            if (error.extensions?.code) {
                throw error;
            }
            context.log.error({ err: error, field: info.fieldName }, "Resolver error");
            throw new InternalServerError(errorMessage);
        }
    };
};

/**
 * Shorthand for public resolvers (no auth required, but with error handling)
 * @param resolver - The resolver function to wrap
 * @param errorMessage - Optional custom error message for unknown errors
 */
export const publicResolver = <TArgs = Record<string, unknown>, TResult = unknown>(
    resolver: ResolverFunction<TArgs, TResult>,
    errorMessage?: string
): ResolverFunction<TArgs, TResult> => {
    return withAuth(resolver, {
        requireAuth: false,
        requireTenant: false,
        requireSameTenant: false,
        errorMessage,
    });
};

/**
 * Shorthand for admin-only resolvers
 * @param resolver - The resolver function to wrap
 * @param errorMessage - Optional custom error message for unknown errors
 */
export const adminOnly = <TArgs = Record<string, unknown>, TResult = unknown>(
    resolver: ResolverFunction<TArgs, TResult>,
    errorMessage?: string
): ResolverFunction<TArgs, TResult> => {
    return withAuth(resolver, {
        roles: [RolesEnum.SUPER_ADMIN, RolesEnum.ADMIN].map(String),
        errorMessage,
    });
};

