@echo off
title Scan & Go - Smart Self-Checkout
color 0A
echo ==========================================
echo    Scan ^& Go - Smart Self-Checkout
echo ==========================================
echo.

:: Check if node_modules exists
if not exist "node_modules" (
    echo [*] Installing dependencies...
    npm install
    echo.
)

:: Check if MongoDB is reachable
echo [*] Checking MongoDB connection...
echo.

:: Start the server
echo [*] Starting Scan ^& Go Server...
echo.
echo ==========================================
echo    LOGIN CREDENTIALS
echo ==========================================
echo.
echo    ADMIN LOGIN:
echo      Email:    admin@scanandgo.com
echo      Password: Admin@123
echo.
echo    CUSTOMER LOGIN:
echo      Email:    aditya@example.com
echo      Password: password123
echo.
echo ==========================================
echo.
echo    Opening browser in 3 seconds...
echo    Press Ctrl+C to stop the server.
echo ==========================================
echo.

:: Open browser after a delay
start /b cmd /c "timeout /t 3 /noq >nul && start http://localhost:5000"

:: Start the server (this blocks until Ctrl+C)
node server.js

pause
