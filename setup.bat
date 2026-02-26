@echo off
title Scan & Go - First Time Setup
color 0B
echo ==========================================
echo    Scan ^& Go - First Time Setup
echo ==========================================
echo.
echo [1/3] Installing dependencies...
call npm install
echo.
echo [2/3] Seeding database with sample data...
echo        (This creates admin + customer accounts and products)
call npm run seed
echo.
echo [3/3] Setup complete!
echo.
echo ==========================================
echo    SETUP COMPLETE! Now run start.bat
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
pause
