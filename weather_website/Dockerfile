FROM --platform=linux/amd64 node:18

WORKDIR /app

# Copy dependency definitions and install
COPY package*.json ./
RUN npm install

# Copy the rest of the source code and build the app
COPY . .
RUN npm run build

# Install a simple static server to serve the production build
RUN npm install -g serve

EXPOSE 3000


# Serve the app
CMD ["serve", "-s", "build"]



