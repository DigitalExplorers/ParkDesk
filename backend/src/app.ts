import { randomUUID } from "crypto";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { ApolloServer } from "@apollo/server";
import bodyParser from "body-parser";
import { expressMiddleware } from "@as-integrations/express5";

import { GraphQLError } from "graphql";
import depthLimit from "graphql-depth-limit";
import { getComplexity, simpleEstimator } from "graphql-query-complexity";

import { typeDefs } from "./graphql/schema";
import { resolvers } from "./graphql/resolvers";
import { initializeDatabase } from "./db/seed-init";
import { authContext } from "./middleware/auth";
import { logger } from "./utils/logger";
import { config } from "./config";

async function startServer() {
    try {
        await initializeDatabase();
        const { port } = config;

        const server = new ApolloServer({
            typeDefs,
            resolvers,
            introspection: config.nodeEnv !== "production",
            validationRules: [depthLimit(10)],
            plugins: [
                {
                    async requestDidStart() {
                        return {
                            async didResolveOperation({ request, document, schema }) {
                                const complexity = getComplexity({
                                    schema,
                                    query: document,
                                    variables: request.variables,
                                    estimators: [simpleEstimator({ defaultComplexity: 1 })],
                                });
                                if (complexity > 100) {
                                    throw new GraphQLError(
                                        `Query complexity ${complexity} exceeds the maximum allowed complexity of 100.`
                                    );
                                }
                                logger.debug({ complexity }, "Query complexity");
                            },
                        };
                    },
                },
            ],
        });

        await server.start();

        const app = express();

        const allowedOrigins = process.env.ALLOWED_ORIGINS
            ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
            : ["http://localhost:3000"];

        app.use(helmet({
            contentSecurityPolicy: false, // API-only server, no HTML served
        }));

        app.use(cors({
            origin: allowedOrigins,
            credentials: true,
        }));

        app.use((req, res, next) => {
            res.locals.requestId = randomUUID();
            const start = Date.now();
            res.on("finish", () => {
                logger.info({
                    requestId: res.locals.requestId,
                    method: req.method,
                    path: req.path,
                    status: res.statusCode,
                    ms: Date.now() - start,
                }, "request");
            });
            next();
        });

        app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
            logger.error({ requestId: res.locals.requestId, err }, "Express error");
            res.status(500).json({ error: "Internal server error" });
        });

        app.get("/health", (_req, res) => {
            res.status(200).json({ status: "ok" });
        });

        app.use("/graphql", bodyParser.json({ limit: "1mb" }), expressMiddleware(server, {
            context: async ({ req, res }) => authContext(req, res),
        }));

        const serverInstance = app.listen(port, () => {
            logger.info({ port }, "GraphQL server running");
        });

        serverInstance.on("error", (error) => {
            logger.error({ err: error }, "Server error");
        });

    } catch (error) {
        logger.fatal({ err: error }, "Error starting server");
        process.exit(1);
    }
}

process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, "Uncaught exception");
});

process.on("unhandledRejection", (reason, promise) => {
    logger.fatal({ reason, promise: String(promise) }, "Unhandled rejection");
});

startServer();
