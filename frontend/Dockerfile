# Stage 1: build the React app
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# "/api" works because nginx (stage 2) forwards /api to the backend container
ARG VITE_API_BASE_URL=/api
ARG VITE_PAYMENT_DELAY_MS=1500
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_PAYMENT_DELAY_MS=$VITE_PAYMENT_DELAY_MS
RUN npm run build

# Stage 2: serve the built files with nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
