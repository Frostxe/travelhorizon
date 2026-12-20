@echo off
setlocal
cd /d "%~dp0"
title TravelHorizon - http://localhost:3000/app/
set "LOG=%~dp0start.log"
echo ==== %date% %time% ==== > "%LOG%"

rem ===== Settings: fill these in so enquiries reach your Telegram bot =====
set "TELEGRAM_BOT_TOKEN="
set "TELEGRAM_CHAT_ID="
set "TELEGRAM_MESSAGE_LANG=ru"
rem Site editor sign-in (/admin), password at least 12 characters
set "ADMIN_USERNAME="
set "ADMIN_PASSWORD="
rem =========================================================================

set "PORT=3000"
set "SESSION_SECRET=local-dev-secret-0123456789abcdef"
set "CONTENT_FILE=%~dp0data\content.json"
set "USERS_FILE=%~dp0data\users.json"

echo [1/4] Looking for Node.js...
where node >> "%LOG%" 2>&1
if not errorlevel 1 goto havenode
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles%\nodejs\node.exe" goto havenode
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" goto havenode
echo Node.js not found >> "%LOG%"
echo.
echo   Node.js was not found. Install Node.js 20 or newer (LTS) from https://nodejs.org
echo   then run start.bat again.
goto fail

:havenode
node -v >> "%LOG%" 2>&1
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)"
if errorlevel 1 goto oldnode
for /f "delims=" %%v in ('node -v') do echo       Node.js %%v

echo [2/4] Checking dependencies...
if exist "node_modules\swagger-ui-dist\package.json" goto deps
echo       Installing (first run only, needs internet)...
echo --- npm install --- >> "%LOG%"
call npm install --omit=dev --no-audit --no-fund >> "%LOG%" 2>&1
if errorlevel 1 goto npmfail
if not exist "node_modules\swagger-ui-dist\package.json" goto npmfail

:deps
echo       OK
echo [3/4] Checking port %PORT%...
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" > nul
if not errorlevel 1 goto portbusy
echo       OK

if "%TELEGRAM_BOT_TOKEN%"=="" echo.
if "%TELEGRAM_BOT_TOKEN%"=="" echo   Note: TELEGRAM_BOT_TOKEN is empty, enquiries will not reach Telegram.
if "%TELEGRAM_BOT_TOKEN%"=="" echo   Open start.bat in Notepad and fill in TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.

echo [4/4] Starting the server...
echo.
echo   Site:      http://localhost:3000/app/
echo   Old site:  http://localhost:3000/
echo   Stop:      Ctrl+C or close this window
echo.
start "" cmd /c "ping -n 3 127.0.0.1 > nul & start http://localhost:3000/app/"
echo --- server --- >> "%LOG%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "& node server.js 2>&1 | ForEach-Object { \"$_\" } | Tee-Object -FilePath $env:LOG -Append"
echo.
echo   The server has stopped. Details are in start.log
goto fail

:oldnode
echo Node.js too old >> "%LOG%"
echo.
echo   Node.js 20 or newer is needed. Installed:
node -v
echo   Download the LTS version from https://nodejs.org
goto fail

:npmfail
echo.
echo   npm install failed. Check the internet connection and run start.bat again.
echo   Details are in start.log
goto fail

:portbusy
echo port busy >> "%LOG%"
echo.
echo   Port %PORT% is already in use: the server may already be running.
echo   Open http://localhost:3000/app/ or close the other window and try again.
start http://localhost:3000/app/
goto fail

:fail
echo.
pause
endlocal
