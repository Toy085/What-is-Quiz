FROM node:24-slim

WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080

COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

COPY backend/ ./

EXPOSE 8080
CMD ["node", "index.ts"]
