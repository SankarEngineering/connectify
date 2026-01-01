#!/bin/bash
set -e

echo "=========================================="
echo "Starting Chat Application Stack"
echo "=========================================="

# Set default environment variables
export POSTGRES_USER=${POSTGRES_USER:-postgres}
export POSTGRES_PASSWORD=${POSTGRES_PASSWORD:-postgres}
export POSTGRES_DB=${POSTGRES_DB:-postgres}
export SPRING_DATASOURCE_URL=${SPRING_DATASOURCE_URL:-jdbc:postgresql://localhost:5432/postgres}
export SPRING_DATASOURCE_USERNAME=${SPRING_DATASOURCE_USERNAME:-$POSTGRES_USER}
export SPRING_DATASOURCE_PASSWORD=${SPRING_DATASOURCE_PASSWORD:-$POSTGRES_PASSWORD}

echo "Environment:"
echo "  POSTGRES_USER: $POSTGRES_USER"
echo "  POSTGRES_DB: $POSTGRES_DB"
echo "  SPRING_DATASOURCE_URL: $SPRING_DATASOURCE_URL"

# Initialize PostgreSQL if not already done
if [ ! -f /var/lib/postgresql/16/main/PG_VERSION ]; then
    echo "Initializing PostgreSQL cluster..."
    sudo -u postgres /usr/lib/postgresql/16/bin/initdb -D /var/lib/postgresql/16/main
fi

# Configure PostgreSQL
PG_HBA_CONF="/var/lib/postgresql/16/main/pg_hba.conf"
POSTGRESQL_CONF="/var/lib/postgresql/16/main/postgresql.conf"

# Update PostgreSQL config
echo "Configuring PostgreSQL..."
sed -i "s/#listen_addresses = 'localhost'/listen_addresses = '*'/" $POSTGRESQL_CONF 2>/dev/null || true

# Configure authentication
cat > $PG_HBA_CONF << EOF
# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   all             postgres                                trust
local   all             all                                     md5
host    all             all             127.0.0.1/32            md5
host    all             all             ::1/128                 md5
host    all             all             0.0.0.0/0               md5
EOF

# Fix permissions
chown postgres:postgres $PG_HBA_CONF
chown -R postgres:postgres /var/lib/postgresql/16/main
chown -R postgres:postgres /run/postgresql

# Start PostgreSQL temporarily to set password and create DB
echo "Starting PostgreSQL to initialize..."
sudo -u postgres /usr/lib/postgresql/16/bin/pg_ctl -D /var/lib/postgresql/16/main -l /var/log/supervisor/pg_init.log start

# Wait for PostgreSQL to be ready
echo "Waiting for PostgreSQL to be ready..."
for i in {1..30}; do
    if sudo -u postgres psql -c "SELECT 1" > /dev/null 2>&1; then
        echo "PostgreSQL is ready!"
        break
    fi
    echo "Waiting... ($i/30)"
    sleep 1
done

# Set password and create database
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD '$POSTGRES_PASSWORD';" || true
sudo -u postgres psql -c "CREATE DATABASE $POSTGRES_DB;" 2>/dev/null || true

# Stop PostgreSQL (supervisor will manage it)
echo "Stopping temporary PostgreSQL instance..."
sudo -u postgres /usr/lib/postgresql/16/bin/pg_ctl -D /var/lib/postgresql/16/main stop

# Wait for clean shutdown
sleep 2

echo "=========================================="
echo "Starting all services via Supervisor..."
echo "=========================================="
echo ""
echo "Services:"
echo "  - PostgreSQL: localhost:5432"
echo "  - Backend API: localhost:9090"
echo "  - Frontend: localhost:80"
echo ""
echo "Access the application at: http://localhost"
echo "API Swagger docs at: http://localhost/swagger-ui/"
echo "=========================================="

# Start supervisor (manages all processes)
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf

