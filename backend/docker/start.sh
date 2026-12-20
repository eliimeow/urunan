#!/bin/sh
set -e

# Dijalankan saat start, bukan saat build, karena membaca environment dan database
php artisan migrate --force
php artisan config:cache
php artisan route:cache

# Perintah di atas berjalan sebagai root, sedangkan Apache menulis sebagai www-data
chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
