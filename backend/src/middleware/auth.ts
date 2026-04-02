import jwt from "jsonwebtoken";
import { prismaClient } from "../db/prisma-client";
import { AUTH_TENANT_CODE_HEADER, AUTH_TOKEN_PREFIX } from "../constants";
import { GraphQLContext, JWTPayload, Tenant } from "../types/graphql";

const extractBearerToken = (header: unknown): string | null => {
    if (typeof header !== "string") return null;
    const trimmed = header.trim();
    return trimmed.startsWith(AUTH_TOKEN_PREFIX) ? trimmed.slice(7) : null;
}

const extractTenantCode = (header: unknown): string | null => {
    if (typeof header !== "string") return null;
    const code = header.trim();
    return code.length > 0 ? code : null;
}

const verifyJwtToken = (token: string): JWTPayload | null => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload;
    } catch (error) {
        console.log("Error verifying JWT token", error);
        return null;
    }
}

const resolveTenant = async (tenantCode: string | null): Promise<Tenant | null> => {
    if (!tenantCode) {
        return null;
    }
    const tenant = await prismaClient.tenant.findUnique({
        where: { registration_code: tenantCode },
    });
    if (!tenant) {
        console.log("Invalid Tenant Code");
        return null;
    }
    return tenant as Tenant;
}

export const authContext = async (req: { headers: Record<string, unknown> }): Promise<GraphQLContext> => {
    const token = extractBearerToken(req.headers.authorization);

    const tenantCode = extractTenantCode(req.headers[AUTH_TENANT_CODE_HEADER]);

    const tenant = await resolveTenant(tenantCode);

    const user = token ? verifyJwtToken(token) : null;

    return {
        user,
        tenant,
    };
}
