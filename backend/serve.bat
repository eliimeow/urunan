@echo off
rem Server development di http://localhost:8080 dengan OPcache aktif.
rem "artisan serve" tidak mengaktifkan OPcache sehingga tiap request jauh lebih lambat.
setlocal
set "PHP=php"
where php >nul 2>nul || set "PHP=C:\xampp\php\php.exe"
cd /d "%~dp0public"
echo Backend berjalan di http://localhost:8080  (Ctrl+C untuk berhenti)
"%PHP%" -d zend_extension=opcache -d opcache.enable=1 -S localhost:8080 ..\vendor\laravel\framework\src\Illuminate\Foundation\resources\server.php
