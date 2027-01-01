FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev
COPY . .
# Which commit this image was made from: every answer says it.
ARG COMMIT=unknown
ENV COMMIT=$COMMIT
USER node
EXPOSE 3000
CMD ["node", "server.js"]
