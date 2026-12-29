# Installs, checks and compiles the app. The container is Linux: it does not open the panel.
FROM node:24-slim AS deps
WORKDIR /app
# the Electron program itself is not needed to test or compile
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1
COPY package.json package-lock.json ./
# fixes applied to the libraries after they are installed
COPY patches ./patches
RUN npm ci

FROM deps AS check
COPY . .
RUN npm test && npm run typecheck

FROM check AS build
RUN npm run build

# only the compiled files, for: docker build --output out .
FROM scratch
COPY --from=build /app/out /
