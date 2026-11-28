@echo off
title Campus Issue App - Go Live (Public Internet Access)
color 0A
cls

echo =====================================================================
echo            CAMPUS ISSUE REPORTING - GO LIVE TOOL
echo =====================================================================
echo.
echo Starting secure public Cloudflare Tunnel for Port 8000...
echo This will generate a public HTTPS link accessible from ANY phone,
echo ANY network, 4G/5G, or location worldwide!
echo.
echo =====================================================================
echo.

:: Check if server is running
netstat -ano | findstr :8000 >nul
if %errorlevel% neq 0 (
    echo [INFO] Starting backend server in background first...
    start /b python -m uvicorn main:app --app-dir backend --host 0.0.0.0 --port 8000
    timeout /t 3 /nobreak >nul
)

echo Generating your public HTTPS link (look for the trycloudflare.com URL below):
echo.
cloudflared.exe tunnel --protocol http2 --url http://127.0.0.1:8000
pause
