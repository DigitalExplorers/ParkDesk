import "dotenv/config";

function requireEnv(name: string, minLength = 1): string {
    const value = process.env[name];
    if (!value || value.length < minLength) {
        throw new Error(
            `Missing or invalid env var: ${name}${minLength > 1 ? ` (minimum ${minLength} characters)` : ""}`
        );
    }
    return value;
}

export const config = {
    jwtSecret: requireEnv("JWT_SECRET", 32),
    port: Number(process.env.PORT ?? 4000),
    nodeEnv: process.env.NODE_ENV ?? "development",
};
