# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- serve ----
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# 讓單頁路由重整不 404
COPY default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
