# Docker Deployment

This application is containerized with PostgreSQL, Spring Boot backend, and Expo Web frontend all running in a single Docker image.

## Quick Start

### Build the Docker Image

```bash
docker build -t chat-app .
```

### Run the Container

```bash
docker run -d \
  --name chat-app \
  -p 80:80 \
  -p 9090:9090 \
  chat-app
```

### Access the Application

- **Frontend**: http://localhost
- **Backend API**: http://localhost:9090
- **Swagger UI**: http://localhost/swagger-ui/
- **API Docs**: http://localhost/v3/api-docs

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_USER` | `postgres` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `postgres` | PostgreSQL password |
| `POSTGRES_DB` | `postgres` | PostgreSQL database name |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/postgres` | JDBC URL |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | Database username |
| `SPRING_DATASOURCE_PASSWORD` | `postgres` | Database password |
| `AUTH_TOKEN_SECRET` | (default value) | JWT secret key |
| `SERVER_PORT` | `9090` | Backend server port |

### Custom Configuration

```bash
docker run -d \
  --name chat-app \
  -p 80:80 \
  -p 9090:9090 \
  -e POSTGRES_PASSWORD=your_secure_password \
  -e AUTH_TOKEN_SECRET=your_jwt_secret_key \
  chat-app
```

### Persist Database Data

```bash
docker run -d \
  --name chat-app \
  -p 80:80 \
  -p 9090:9090 \
  -v chat-db-data:/var/lib/postgresql/16/main \
  chat-app
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Docker Container                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────┐ │
│  │   Nginx     │    │ Spring Boot │    │   PostgreSQL    │ │
│  │  (Port 80)  │───▶│ (Port 9090) │───▶│   (Port 5432)   │ │
│  │             │    │             │    │                 │ │
│  │ - Frontend  │    │ - REST API  │    │ - Flyway        │ │
│  │ - Proxy API │    │ - WebSocket │    │   migrations    │ │
│  │ - WebSocket │    │ - JWT Auth  │    │                 │ │
│  └─────────────┘    └─────────────┘    └─────────────────┘ │
│                                                             │
│  ┌─────────────────────────────────────────────────────────┐│
│  │                    Supervisor                           ││
│  │              (Process Management)                       ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

## Exposed Ports

| Port | Service | Description |
|------|---------|-------------|
| 80 | Nginx | Frontend + API proxy |
| 9090 | Spring Boot | Backend REST API (optional direct access) |
| 5432 | PostgreSQL | Database (optional direct access) |

## Logs

View logs for all services:
```bash
docker logs -f chat-app
```

View specific service logs:
```bash
# Backend logs
docker exec chat-app cat /var/log/supervisor/backend.log

# Nginx logs
docker exec chat-app cat /var/log/supervisor/nginx.log

# PostgreSQL logs
docker exec chat-app cat /var/log/supervisor/postgresql.log
```

## Health Check

```bash
curl http://localhost/health
```

## Troubleshooting

### Container won't start
Check logs:
```bash
docker logs chat-app
```

### Database connection issues
Verify PostgreSQL is running:
```bash
docker exec chat-app ps aux | grep postgres
```

### Frontend not loading
Check nginx configuration:
```bash
docker exec chat-app nginx -t
```

### Access container shell
```bash
docker exec -it chat-app /bin/bash
```

## Development

To build the image with build cache:
```bash
docker build --progress=plain -t chat-app .
```

To rebuild without cache:
```bash
docker build --no-cache -t chat-app .
```

