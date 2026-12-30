FROM --platform=linux/amd64 node:24

WORKDIR /app

# Copy dependency definitions and install
COPY package*.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund

# Copy the rest of the source code and build the app
COPY . .
RUN npm run build

EXPOSE 3000


# Serve the app
CMD ["npm", "run", "serve"]



