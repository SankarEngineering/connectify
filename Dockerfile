# ==============================================================================
# Multi-stage Dockerfile for Chat Application
# Includes: PostgreSQL 16 + Spring Boot Backend + Expo Web Frontend
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build the Spring Boot backend
# ------------------------------------------------------------------------------
FROM eclipse-temurin:17-jdk AS backend-builder

WORKDIR /app

# Copy Gradle wrapper and build files
COPY gradlew gradlew
COPY gradle gradle
COPY build.gradle build.gradle
COPY settings.gradle settings.gradle

# Make gradlew executable
RUN chmod +x gradlew

# Download dependencies (cached layer)
RUN ./gradlew dependencies --no-daemon || true

# Copy source code
COPY src/main src/main

# Build the application
RUN ./gradlew bootJar --no-daemon -x test

# ------------------------------------------------------------------------------
# Stage 2: Build the Expo web frontend
# ------------------------------------------------------------------------------
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# Copy package files
COPY src/ui/chat/package.json src/ui/chat/package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY src/ui/chat/ ./

# Build for web (static export)
RUN npx expo export --platform web

# ------------------------------------------------------------------------------
# Stage 3: Final runtime image
# ------------------------------------------------------------------------------
FROM ubuntu:24.04

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive
ENV LANG=en_US.UTF-8
ENV LC_ALL=en_US.UTF-8

# Install dependencies
RUN apt-get update && apt-get install -y \
    curl \
    gnupg \
    lsb-release \
    locales \
    supervisor \
    nginx \
    openjdk-17-jre-headless \
    postgresql-16 \
    postgresql-contrib-16 \
    && rm -rf /var/lib/apt/lists/* \
    && locale-gen en_US.UTF-8

# Create app directories
RUN mkdir -p /app/backend /app/frontend /var/log/supervisor /run/postgresql
RUN chown -R postgres:postgres /run/postgresql

# Copy the Spring Boot JAR from builder stage
COPY --from=backend-builder /app/build/libs/core-0.0.1-SNAPSHOT.jar /app/backend/app.jar

# Copy the built frontend from builder stage
COPY --from=frontend-builder /app/dist /app/frontend

# Copy configuration files
COPY docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf
COPY docker/nginx.conf /etc/nginx/sites-available/default
COPY docker/init-db.sh /docker-entrypoint-initdb.d/
COPY docker/startup.sh /app/startup.sh

# Make startup script executable
RUN chmod +x /app/startup.sh /docker-entrypoint-initdb.d/init-db.sh

# Expose ports
# 80   - Nginx (frontend)
# 9090 - Spring Boot backend
# 5432 - PostgreSQL (optional, for external access)
EXPOSE 80 9090 5432

# Environment variables for configuration
ENV POSTGRES_USER=postgres
ENV POSTGRES_PASSWORD=postgres
ENV POSTGRES_DB=postgres
ENV SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/postgres
ENV SPRING_DATASOURCE_USERNAME=postgres
ENV SPRING_DATASOURCE_PASSWORD=postgres
ENV API_BASE_URL=http://localhost:9090

# Start supervisor (manages all services)
CMD ["/app/startup.sh"]

