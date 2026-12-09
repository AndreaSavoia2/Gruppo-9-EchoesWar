FROM node:22-alpine AS build

ARG APP
ARG VITE_API_URL
ARG VITE_SITE_URL

WORKDIR /workspace
COPY ${APP}/package.json ${APP}/package-lock.json ./${APP}/
RUN cd "$APP" && npm ci
COPY . .
RUN cd "$APP" && npm run build

FROM nginx:1.27-alpine

ARG APP
COPY --from=build /workspace/${APP}/dist/ /usr/share/nginx/html/
COPY docker/${APP}.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
