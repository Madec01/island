@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Installez Node.js 24 LTS depuis nodejs.org puis relancez. & pause & exit /b 1)
if not exist node_modules (call npm ci || (pause & exit /b 1))
if not exist dist\index.html (call npm run build || (pause & exit /b 1))
node launch.js
pause
