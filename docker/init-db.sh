#!/bin/bash
set -e

# Initialize PostgreSQL database
echo "Initializing PostgreSQL database..."

# Update PostgreSQL authentication config to allow password auth
PG_HBA_CONF="/etc/postgresql/16/main/pg_hba.conf"
POSTGRESQL_CONF="/etc/postgresql/16/main/postgresql.conf"

# Configure PostgreSQL to listen on all interfaces
sed -i "s/#listen_addresses = 'localhost'/listen_addresses = '*'/" $POSTGRESQL_CONF

# Configure authentication
cat > $PG_HBA_CONF << EOF
# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   all             postgres                                trust
local   all             all                                     md5
host    all             all             127.0.0.1/32            md5
host    all             all             ::1/128                 md5
host    all             all             0.0.0.0/0               md5
EOF

# Set password for postgres user
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD '${POSTGRES_PASSWORD:-postgres}';"

echo "PostgreSQL initialization complete!"

