import { GraphQLContext } from "../types/graphql";
import { UnauthorizedError, ForbiddenError } from "./errors";

export const requireTenant = (ctx: GraphQLContext): void => {
    if (!ctx.tenant) throw new UnauthorizedError("Missing X-Tenant-Code");
}

export const requireAuth = (ctx: GraphQLContext): void => {
    if (!ctx.user) throw new UnauthorizedError("Unauthorized");
}

export const requireSameTenant = (ctx: GraphQLContext): void => {
    if (!ctx.user || !ctx.tenant) {
        throw new UnauthorizedError("Missing authentication or tenant context");
    }
    if (ctx.user.tenantId !== ctx.tenant.id) {
        throw new ForbiddenError("Cross-tenant access denied");
    }
}

export const requireRole = (ctx: GraphQLContext, roles: string[]): void => {
    if (!ctx.user) throw new UnauthorizedError("Unauthorized");
    if (!roles.includes(ctx.user.role)) {
        throw new UnauthorizedError("Forbidden");
    }
}
