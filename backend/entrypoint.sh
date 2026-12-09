#!/bin/sh
set -e

echo "Making migrations..."
python manage.py makemigrations --noinput

# Ensure DB directory exists
mkdir -p /app/db

echo "Running migrations..."
python manage.py migrate --noinput

echo "Collecting static files..."
python manage.py collectstatic --noinput

echo "Seeding database..."
python manage.py populate_db || echo "populate_db skipped (already seeded or command not found)"

exec "$@"
