# --- Build the Vite app ---
FROM node:18-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
# Railway injects service variables as build args; declare it so it reaches
# this stage, where vite bakes it into the bundle at build time.
ARG CARTO_BASEMAP_API_KEY
ENV CARTO_BASEMAP_API_KEY=$CARTO_BASEMAP_API_KEY
RUN npm run build

# --- Serve the static bundle with Caddy ---
# Caddy gives us SPA routing, gzip/zstd, and HTTP range requests (range matters
# if we later switch the point data to PMTiles) with almost no config.
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY caddy/origin-lock.caddy /etc/caddy/available/origin-lock.caddy
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
COPY --from=build /app/dist /srv

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
