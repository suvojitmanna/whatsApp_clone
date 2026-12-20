FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY . .

RUN mkdir -p uploads/ai-generated

ENV NODE_ENV=production
ENV SERVICE_ENTRY=microservices/gateway/index.js

CMD ["sh", "-c", "node $SERVICE_ENTRY"]
