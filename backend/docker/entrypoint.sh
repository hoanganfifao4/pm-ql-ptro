#!/usr/bin/env bash
set -e

PORT_TO_USE="${PORT:-10000}"

# Bind Apache to Render's dynamic $PORT
sed -i "s/Listen 80/Listen ${PORT_TO_USE}/g" /etc/apache2/ports.conf
sed -i "s/:80>/:${PORT_TO_USE}>/g" /etc/apache2/sites-available/*.conf

# Ensure runtime directories are writable
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

# Refresh config/route caches using production environment variables
php artisan config:clear
php artisan config:cache
php artisan route:cache

exec apache2-foreground
