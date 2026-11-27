# 建置階段：安裝依賴並產出 Vite 靜態檔。此層不會進入最終映像。
FROM node:22-alpine AS build

WORKDIR /app

# 先複製清單，依賴沒變時可沿用快取
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# 執行階段：只留 nginx 與 dist，不帶 Node 與原始碼
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

# 映像內確認首頁有回應；wget 為 alpine 內建
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
