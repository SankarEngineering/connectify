# Docker/Podman Deployment Guide

This project includes containerization support compatible with both **Docker** and **Podman**.

## Quick Start

### Option 1: All-in-One Container (Simple)

Build and run a single container with PostgreSQL, Backend, and Frontend:

```bash
# Build the image
docker build -t core-app .
# OR with Podman
podman build -t core-app .

# Run the container
docker run -d --name core-app \
  -p 8443:8443 \
  -p 9090:9090 \
  -p 5432:5432 \
  core-app

# OR with Podman
podman run -d --name core-app \
  -p 8443:8443 \
  -p 9090:9090 \
  -p 5432:5432 \
  core-app
```

### Option 2: Docker Compose (Recommended for Production)

Use separate containers for better scalability and management:

```bash
# Start all services
docker-compose up -d
# OR with Podman
podman-compose up -d

# View logs
docker-compose logs -f
# OR
podman-compose logs -f

# Stop all services
docker-compose down
# OR
podman-compose down
```

## Accessing the Application

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend UI** | http://localhost:8443/app | Main application |
| **Backend API** | http://localhost:9090/api | REST API endpoints |
| **Swagger UI** | http://localhost:9090/swagger-ui.html | API documentation |
| **Health Check** | http://localhost:8443/health | Frontend health |

## Port Reference

| Port | Service |
|------|---------|
| 8443 | Nginx (Frontend UI) |
| 9090 | Spring Boot (Backend API) |
| 5432 | PostgreSQL Database |

## Container Files

| File | Purpose |
|------|---------|
| `Dockerfile` | All-in-one container with all services |
| `Dockerfile.backend` | Backend-only container |
| `Dockerfile.frontend` | Frontend-only container |
| `docker-compose.yml` | Multi-container orchestration |
| `.dockerignore` | Files to exclude from builds |

## Environment Variables

### Backend Container

| Variable | Default | Description |
|----------|---------|-------------|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://postgres:5432/postgres` | Database URL |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | Database username |
| `SPRING_DATASOURCE_PASSWORD` | `Idmp@213` | Database password |
| `SPRING_PROFILES_ACTIVE` | `docker` | Spring profile |
| `AUTH_TOKEN_SECRET` | (default in config) | JWT secret key |
| `JAVA_OPTS` | `-Xmx512m -Xms256m` | JVM options |

## Building Individual Images

### Backend Only
```bash
docker build -f Dockerfile.backend -t core-backend .
docker run -d --name core-backend -p 9090:9090 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://host:5432/postgres \
  core-backend
```

### Frontend Only
```bash
docker build -f Dockerfile.frontend -t core-frontend .
docker run -d --name core-frontend -p 8443:8443 core-frontend
```

## Development Tips

### Rebuild after code changes
```bash
# Rebuild and restart specific service
docker-compose up -d --build backend

# Rebuild all services
docker-compose up -d --build
```

### View logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

### Access container shell
```bash
docker-compose exec backend sh
docker-compose exec postgres psql -U postgres
```

### Clean up
```bash
# Stop and remove containers
docker-compose down

# Also remove volumes (database data)
docker-compose down -v

# Remove images
docker-compose down --rmi all
```

## Troubleshooting

### Backend fails to connect to database
- Ensure PostgreSQL container is healthy: `docker-compose ps`
- Check backend logs: `docker-compose logs backend`
- Verify database is ready before backend starts (handled by `depends_on` health check)

### Port already in use
```bash
# Check what's using the port
lsof -i :8443
lsof -i :9090
lsof -i :5432

# Kill the process or change the port mapping
docker-compose down
# Edit docker-compose.yml ports, then:
docker-compose up -d
```

### Build fails
```bash
# Clean docker build cache
docker builder prune

# Rebuild without cache
docker-compose build --no-cache
```

