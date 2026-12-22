# syntax=docker/dockerfile:1

# ---- Stage 1: build the Vite/three.js client ----
FROM node:24-bookworm-slim AS client-build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
COPY public ./public
RUN npm run build

# ---- Stage 2: runtime (static dist + WebSocket server) ----
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev
COPY server/index.js ./server/
COPY --from=client-build /app/dist ./dist
EXPOSE 3000
USER node
CMD ["node", "server/index.js"]
