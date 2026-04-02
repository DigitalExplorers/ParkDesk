import { GraphQLContext } from "../types/graphql";
import { UnauthorizedError } from "./errors";

export const requireTenant = (ctx: GraphQLContext): void => {
    if (!ctx.tenant) throw new Error("Missing X-Tenant-Code");
}

export const requireAuth = (ctx: GraphQLContext): void => {
    if (!ctx.user) throw new Error("Unauthorized");
}

export const requireSameTenant = (ctx: GraphQLContext): void => {
    if (!ctx.user || !ctx.tenant) {
        throw new Error("Missing authentication or tenant context");
    }
    if (ctx.user.tenantId !== ctx.tenant.id) {
        throw new Error("Cross-tenant access denied");
    }
}

export const requireRole = (ctx: GraphQLContext, roles: string[]): void => {
    if (!ctx.user) throw new UnauthorizedError("Unauthorized");
    if (!roles.includes(ctx.user.role)) {
        throw new UnauthorizedError("Forbidden");
    }
}
