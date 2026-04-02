import express from "express";
import cors from "cors";
import { ApolloServer } from "@apollo/server";
import bodyParser from "body-parser";
import { expressMiddleware } from "@as-integrations/express5";

import { typeDefs } from "./graphql/schema";
import { resolvers } from "./graphql/resolvers";
import { initializeDatabase } from "./db/seed-init";
import { authContext } from "./middleware/auth";

async function startServer() {
    try {
        await initializeDatabase();
        const port = Number(process.env.PORT || 4000);

        const server = new ApolloServer({
            typeDefs,
            resolvers,
        });

        await server.start();

        const app = express();

        const allowedOrigins = process.env.ALLOWED_ORIGINS
            ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
            : ["http://localhost:3000"];

        app.use(cors({
            origin: allowedOrigins,
            credentials: true,
        }));

        app.use((req, res, next) => {
            console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
            next();
        });

        app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
            console.error("Express error:", err);
            res.status(500).json({ error: "Internal server error" });
        });


        app.get("/health", (req, res) => {
            res.status(200).json({ status: "ok" });
        });

        app.use("/graphql", bodyParser.json(), expressMiddleware(server, {
            context: async ({ req }) => authContext(req),
        }));

        const serverInstance = app.listen(port, () => {
            console.log(
                `🚀 GraphQL server running at http://localhost:${port}/graphql`
            );
        });

        serverInstance.on("error", (error) => {
            console.error("Server error:", error);
        });

    } catch (error) {
        console.error("Error while starting server:", error);
        process.exit(1);
    }
}

process.on("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
});

process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled rejection at:", promise, "reason:", reason);
});

startServer();
