FROM node:18-alpine

# Set dummy DATABASE_URL for Prisma generate (real one provided at runtime)
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"

WORKDIR /app

# Copy all files first to bust cache
COPY . .

# Install dependencies
RUN npm ci

# Generate Prisma client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
RUN chown -R nodejs:nodejs /app
USER nodejs

EXPOSE 3001

# Run migrations and start server
CMD ["sh", "-c", "npx prisma db push && npm run start"]
