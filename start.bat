@echo off
setlocal
REM Starts the consolidated backend and React frontend.
REM Backend :8080 | Frontend :5173
REM Requires Java 17+ and Node 18+.
cd /d "%~dp0"

where java >nul 2>nul || (echo ERROR: Java 17+ is required. & pause & exit /b 1)
where node >nul 2>nul || (echo ERROR: Node.js 18+ is required. & pause & exit /b 1)
where npm >nul 2>nul || (echo ERROR: npm is required. & pause & exit /b 1)

start "Zinewood Hub Backend (8080)" cmd /k "cd /d ""%~dp0backend"" && call mvnw.cmd spring-boot:run"

cd /d "%~dp0frontend"
if not exist node_modules (
  echo Installing frontend dependencies...
  call npm install
  if errorlevel 1 (echo ERROR: npm install failed. & pause & exit /b 1)
)
call npm run dev
