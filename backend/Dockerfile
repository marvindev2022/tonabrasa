FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm ci && npm run build && mkdir -p uploads && chown node:node uploads
ENV NODE_ENV=production NODE_OPTIONS=--max-old-space-size=192
USER node
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/main.js"]
