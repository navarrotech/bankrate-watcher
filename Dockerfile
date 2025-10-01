FROM node:24.1.0-alpine

WORKDIR /app
ENV NODE_ENV=production

# Files that will rarely change, and rarely need layer cache re-applied:
COPY package.json yarn.lock .
RUN yarn

# Files that may change often:
COPY index.ts types.ts .

CMD ["yarn", "tsx", "index.ts"]