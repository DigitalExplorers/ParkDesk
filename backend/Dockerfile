FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install

COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build TypeScript
RUN npx tsc

# Stage 2: Production
FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

# Install only production dependencies
RUN npm install --omit=dev

# Copy built application
COPY --from=builder /app/dist ./dist
# Copy generated Prisma client
COPY --from=builder /app/src/generated/prisma ./dist/src/generated/prisma
COPY prisma.config.ts ./
COPY tsconfig.json ./

EXPOSE 4000

# Set NODE_ENV
ENV NODE_ENV=production

CMD ["sh", "-c", "npm run db:prod && node dist/src/app.js"]
