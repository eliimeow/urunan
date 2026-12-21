@echo off
rem Server development di http://localhost:8080 dengan OPcache aktif.
rem "artisan serve" tidak mengaktifkan OPcache sehingga tiap request jauh lebih lambat.
rem Batas unggah disamakan dengan docker\php.ini; bawaan PHP hanya 2 MB per berkas.
setlocal
set "PHP=php"
rem Terminal yang dibuka sebelum PHP dipasang belum mengenal perintah php
where php >nul 2>nul || set "PHP=%LOCALAPPDATA%\Microsoft\WinGet\Packages\PHP.PHP.8.4_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe"
"%PHP%" -r "exit(PHP_VERSION_ID < 80401 ? 1 : 0);" 2>nul || (
  echo Backend butuh PHP 8.4. Pasang dengan: winget install PHP.PHP.8.4
  echo Pengaturan ekstensinya ada di README.md, bagian "PHP di Windows".
  exit /b 1
)
cd /d "%~dp0public"
echo Backend berjalan di http://localhost:8080  (Ctrl+C untuk berhenti)
"%PHP%" -d zend_extension=opcache -d opcache.enable=1 -d upload_max_filesize=8M -d post_max_size=32M -d memory_limit=256M -S localhost:8080 ..\vendor\laravel\framework\src\Illuminate\Foundation\resources\server.php
