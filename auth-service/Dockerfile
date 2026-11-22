FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN apk add --no-cache python3 make g++
RUN npm install --build-from-source

# Instala prisma globalmente
RUN npm install -g prisma

COPY . .

RUN prisma generate

EXPOSE 3001
CMD ["npm", "start"]
