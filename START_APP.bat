@echo off
title Campus Issue Reporting & Management System
color 0B
cls

echo =====================================================================
echo           CAMPUS ISSUE REPORTING & MANAGEMENT SYSTEM
echo               (Design Thinking College Project)
echo =====================================================================
echo.
echo Starting backend server and web interface...
echo.

:: Get active local IPv4 address
set "LOCAL_IP=localhost"
for /f "tokens=4" %%a in ('route print ^| findstr 0.0.0.0.*0.0.0.0') do (
    if not "%%a"=="" if not "%%a"=="0.0.0.0" set "LOCAL_IP=%%a"
)

:: If route print didn't get it, try ipconfig
if "%LOCAL_IP%"=="localhost" (
    for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
        set "LOCAL_IP=%%a"
        goto :found_ip
    )
)
:found_ip
:: Trim leading space
set "LOCAL_IP=%LOCAL_IP: =%"

echo =====================================================================
echo   SERVER IS LIVE AND READY!
echo =====================================================================
echo.
echo   [PC / Desktop] Open in browser:
echo      http://localhost:8000
echo.
echo   [Phone / Mobile] Connect phone to the SAME Wi-Fi and open:
echo      http://%LOCAL_IP%:8000
echo.
echo =====================================================================
echo   HOW TO OPEN AS A DIRECT APP ON YOUR PHONE:
echo   1. On your phone (Chrome on Android / Safari on iPhone):
echo      Type: http://%LOCAL_IP%:8000
echo   2. Tap the browser menu (or Share button on iPhone)
echo   3. Select "Install App" or "Add to Home Screen"
echo   4. You now have an app icon on your phone! Tap it anytime to
echo      launch directly in full-screen mode like a native app.
echo =====================================================================
echo.
echo Launching your browser now...
start http://localhost:8000

echo.
echo Press CTRL+C to stop the server anytime.
echo.

:: Run uvicorn on 0.0.0.0 so phone can connect over Wi-Fi
python -m uvicorn main:app --app-dir backend --host 0.0.0.0 --port 8000
pause
