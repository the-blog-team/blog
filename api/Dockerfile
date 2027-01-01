FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
# npm is needed to install, and never again: the blog runs with node alone.
RUN npm ci --omit=dev && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY . .
# Which commit this image was made from: every answer says it.
ARG COMMIT=unknown
ENV COMMIT=$COMMIT
USER node
EXPOSE 3000
CMD ["node", "server.js"]
