FROM node:20-bookworm-slim

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./frontend/
COPY backend/package.json backend/package-lock.json ./backend/

RUN npm install --prefix frontend \
 && npm install --prefix backend --omit=dev

COPY frontend ./frontend
COPY backend ./backend

RUN npm run build --prefix frontend \
 && mkdir -p backend/uploads

ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000

CMD ["node", "backend/server.js"]
