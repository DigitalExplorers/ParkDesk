import jwt from "jsonwebtoken";
import type { Response } from "express";
import { prismaClient } from "../db/prisma-client";
import { AUTH_TENANT_CODE_HEADER, AUTH_TOKEN_PREFIX, AUTH_COOKIE_NAME } from "../constants";
import { GraphQLContext, JWTPayload, Tenant } from "../types/graphql";

const extractBearerToken = (header: unknown): string | null => {
    if (typeof header !== "string") return null;
    const trimmed = header.trim();
    return trimmed.startsWith(AUTH_TOKEN_PREFIX) ? trimmed.slice(AUTH_TOKEN_PREFIX.length) : null;
}

const extractCookieToken = (cookieHeader: unknown): string | null => {
    if (typeof cookieHeader !== "string" || !cookieHeader) return null;
    const match = cookieHeader
        .split(";")
        .map(c => c.trim())
        .find(c => c.startsWith(`${AUTH_COOKIE_NAME}=`));
    return match ? decodeURIComponent(match.slice(AUTH_COOKIE_NAME.length + 1)) : null;
}

const extractTenantCode = (header: unknown): string | null => {
    if (typeof header !== "string") return null;
    const code = header.trim();
    return code.length > 0 ? code : null;
}

const verifyJwtToken = (token: string): JWTPayload | null => {
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET!, { algorithms: ['HS256'] });
        if (
            typeof payload !== 'object' ||
            payload === null ||
            !('userId' in payload) ||
            !('tenantId' in payload) ||
            !('role' in payload)
        ) {
            return null;
        }
        return payload as JWTPayload;
    } catch (error) {
        console.error("JWT verification failed:", error instanceof Error ? error.message : 'unknown error');
        return null;
    }
}

const resolveTenant = async (tenantCode: string | null): Promise<Tenant | null> => {
    if (!tenantCode) return null;
    const tenant = await prismaClient.tenant.findUnique({
        where: { registration_code: tenantCode },
    });
    if (!tenant) {
        console.log("Invalid Tenant Code");
        return null;
    }
    return tenant as Tenant;
}

export const authContext = async (
    req: { headers: Record<string, unknown> },
    res: Response
): Promise<GraphQLContext> => {
    // Cookie takes priority over Authorization header
    const token =
        extractCookieToken(req.headers.cookie) ||
        extractBearerToken(req.headers.authorization);

    const tenantCode = extractTenantCode(req.headers[AUTH_TENANT_CODE_HEADER]);
    const tenant = await resolveTenant(tenantCode);
    const user = token ? verifyJwtToken(token) : null;

    return { user, tenant, res };
}
