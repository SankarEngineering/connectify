# Multi-stage build for Spring Boot backend + React frontend + PostgreSQL
# All-in-one container using supervisord for process management
# Compatible with both Docker and Podman
#
# Build:
#   docker build -t core-app .
#   OR
#   podman build -t core-app .
#
# Run:
#   docker run -p 8443:8443 -p 9090:9090 -p 5432:5432 core-app
#   OR
#   podman run -p 8443:8443 -p 9090:9090 -p 5432:5432 core-app

# =============================================================================
# Stage 1: Build the Spring Boot backend
# =============================================================================
FROM docker.io/eclipse-temurin:17-jdk AS backend-builder

WORKDIR /app

# Copy gradle wrapper and build files
COPY gradlew gradlew.bat build.gradle settings.gradle ./
COPY gradle/ gradle/

# Download dependencies (cached layer)
RUN chmod +x gradlew && ./gradlew dependencies --no-daemon || true

# Copy source code
COPY src/ src/

# Build the application (skip tests for faster build)
RUN ./gradlew bootJar --no-daemon -x test

# =============================================================================
# Stage 2: Final runtime image with all services
# =============================================================================
FROM docker.io/fedora:40

LABEL maintainer="sankar"
LABEL description="Core application with UI, Backend, and PostgreSQL"

# Install required packages
RUN dnf -y update && dnf -y install \
    java-17-openjdk-headless \
    postgresql-server \
    postgresql-contrib \
    nginx \
    supervisor \
    procps-ng \
    curl \
    && dnf clean all

# Environment variables
ENV JAVA_HOME=/usr/lib/jvm/jre-17-openjdk
ENV PATH="${JAVA_HOME}/bin:${PATH}"
ENV PGDATA=/var/lib/pgsql/data
ENV POSTGRES_USER=postgres
ENV POSTGRES_PASSWORD=Idmp@213
ENV POSTGRES_DB=postgres

# =============================================================================
# PostgreSQL Setup
# =============================================================================
USER postgres
RUN initdb -D ${PGDATA} --encoding=UTF8 --locale=C

# Configure PostgreSQL for local connections
RUN echo "host all all 0.0.0.0/0 md5" >> ${PGDATA}/pg_hba.conf && \
    echo "local all all trust" >> ${PGDATA}/pg_hba.conf && \
    echo "listen_addresses = '*'" >> ${PGDATA}/postgresql.conf && \
    echo "port = 5432" >> ${PGDATA}/postgresql.conf

USER root

# =============================================================================
# Backend Setup
# =============================================================================
WORKDIR /app

# Copy the built JAR from the builder stage
COPY --from=backend-builder /app/build/libs/*.jar /app/app.jar

# Create application configuration for container environment
RUN mkdir -p /app/config

# Application config for container
COPY <<EOF /app/config/application-container.yml
spring:
  application:
    name: core
  datasource:
    url: jdbc:postgresql://localhost:5432/postgres
    username: postgres
    password: Idmp@213
    driver-class-name: org.postgresql.Driver
  flyway:
    enabled: true
    baseline-on-migrate: true
    locations:
      - classpath:db/migration
  jpa:
    show-sql: false
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
        format_sql: true
server:
  port: 9090
auth:
  token:
    secret: rmacY0ePU/JBob35baQmwi8xRku0O3HpKYqrgAPpBdc=
springdoc:
  api-docs:
    path: /v3/api-docs
  swagger-ui:
    path: /swagger-ui.html
    enabled: true
EOF

# =============================================================================
# Frontend (UI) Setup - Nginx serving on port 8443
# =============================================================================
# Copy UI dist files
COPY src/ui/chat/dist/ /usr/share/nginx/html/app/

# Create nginx server configuration
COPY <<EOF /etc/nginx/conf.d/app.conf
server {
    listen 8443;
    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # UI application - root
    location = / {
        return 302 /app/home.html;
    }

    # UI application routes
    location /app {
        alias /usr/share/nginx/html/app;
        try_files \$uri \$uri/ /app/home.html;
    }

    location /app/auth {
        alias /usr/share/nginx/html/app;
        try_files \$uri \$uri/ /app/auth.html;
    }

    location /app/home {
        alias /usr/share/nginx/html/app;
        try_files \$uri \$uri/ /app/home.html;
    }

    location /app/organization {
        alias /usr/share/nginx/html/app;
        try_files \$uri \$uri/ /app/organization.html;
    }

    # Proxy API requests to Spring Boot backend
    location /api {
        proxy_pass http://127.0.0.1:9090;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_connect_timeout 60s;
        proxy_read_timeout 60s;
    }

    # WebSocket support
    location /ws {
        proxy_pass http://127.0.0.1:9090;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }

    # Swagger UI proxy
    location /swagger-ui {
        proxy_pass http://127.0.0.1:9090;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }

    location /v3/api-docs {
        proxy_pass http://127.0.0.1:9090;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }

    # Static assets with caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Health check endpoint
    location /health {
        return 200 'OK';
        add_header Content-Type text/plain;
    }
}
EOF

# Main nginx configuration
COPY <<EOF /etc/nginx/nginx.conf
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;
    
    log_format main '\$remote_addr - \$remote_user [\$time_local] "\$request" '
                    '\$status \$body_bytes_sent "\$http_referer" '
                    '"\$http_user_agent" "\$http_x_forwarded_for"';
    
    access_log /var/log/nginx/access.log main;
    
    sendfile on;
    keepalive_timeout 65;
    
    include /etc/nginx/conf.d/*.conf;
}
EOF

# =============================================================================
# Supervisord Configuration
# =============================================================================
COPY <<EOF /etc/supervisord.conf
[supervisord]
nodaemon=true
user=root
logfile=/var/log/supervisord.log
pidfile=/var/run/supervisord.pid
loglevel=info

[program:postgresql]
command=/usr/bin/postgres -D /var/lib/pgsql/data
user=postgres
autostart=true
autorestart=true
priority=10
stdout_logfile=/var/log/postgresql.log
stderr_logfile=/var/log/postgresql_error.log

[program:backend]
command=java -jar /app/app.jar --spring.profiles.active=container --spring.config.additional-location=/app/config/
directory=/app
autostart=true
autorestart=true
priority=20
startsecs=30
startretries=5
stdout_logfile=/var/log/backend.log
stderr_logfile=/var/log/backend_error.log

[program:nginx]
command=/usr/sbin/nginx -g "daemon off;"
autostart=true
autorestart=true
priority=30
stdout_logfile=/var/log/nginx_stdout.log
stderr_logfile=/var/log/nginx_stderr.log
EOF

# =============================================================================
# Startup Script
# =============================================================================
COPY <<'STARTUP' /app/start.sh
#!/bin/bash
set -e

echo "========================================="
echo "  Starting Core Application Container"
echo "========================================="

# Initialize PostgreSQL with password
echo "[1/4] Initializing PostgreSQL..."
su - postgres -c "pg_ctl -D /var/lib/pgsql/data -l /var/log/postgresql_init.log start" || true
sleep 3

# Set postgres password
su - postgres -c "psql -c \"ALTER USER postgres WITH PASSWORD 'Idmp@213';\"" 2>/dev/null || echo "Password already set"

# Stop PostgreSQL (supervisord will manage it)
su - postgres -c "pg_ctl -D /var/lib/pgsql/data stop" 2>/dev/null || true
sleep 2

echo "[2/4] Starting supervisord..."
echo "[3/4] Services: PostgreSQL, Backend (Spring Boot), Nginx (Frontend)"
echo "[4/4] Ports: 8443 (UI), 9090 (Backend API), 5432 (PostgreSQL)"
echo ""
echo "========================================="
echo "  Container Ready!"
echo "  UI:      http://localhost:8443/app"
echo "  API:     http://localhost:9090/api"
echo "  Swagger: http://localhost:9090/swagger-ui.html"
echo "========================================="

exec /usr/bin/supervisord -c /etc/supervisord.conf
STARTUP

RUN chmod +x /app/start.sh

# Create required directories and set permissions
RUN mkdir -p /var/log/nginx /run/nginx && \
    chown -R nginx:nginx /var/log/nginx /run/nginx /usr/share/nginx/html

# Expose ports
EXPOSE 8443 9090 5432

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8443/health || exit 1

# Start all services
CMD ["/app/start.sh"]

