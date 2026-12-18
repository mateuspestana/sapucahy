FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY statuses.json *.tsx i18n.ts capture.mjs csv.mjs locale.mjs messages.mjs style.css index.html tsconfig.json vite.config.mjs ./
COPY public ./public
RUN npm run build && npm prune --omit=dev

FROM node:26-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3110 DATA=/data
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY migrations ./migrations
COPY skills ./skills
COPY package.json statuses.json config.mjs ics.mjs recurrence.mjs model.mjs server.mjs store.mjs ops/backup.mjs ./
RUN mkdir /data && chown node:node /data
USER node
HEALTHCHECK --interval=15s --start-period=3s --timeout=5s --retries=4 CMD node -e "fetch('http://127.0.0.1:3110/api/v1/health').then(r=>process.exit(r.ok?0:1))"
CMD ["node","server.mjs"]
