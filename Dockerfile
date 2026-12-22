FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build && mkdir -p /app/data && chmod -R 777 /app/data

ENV NODE_ENV=production
ENV PORT=7860
EXPOSE 7860

CMD ["node", "server.js"]
