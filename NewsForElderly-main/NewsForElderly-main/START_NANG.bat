@echo off
setlocal
chcp 65001 >nul
set "ROOT=%~dp0"

echo ========================================
echo       NANG - KHOI DONG DU AN
echo ========================================

if not exist "%ROOT%frontend\package.json" (
  echo [LOI] Khong tim thay frontend\package.json.
  echo Hay dat file START_NANG.bat cung cap voi hai thu muc frontend va tts-server.
  pause
  exit /b 1
)
if not exist "%ROOT%tts-server\package.json" (
  echo [LOI] Khong tim thay tts-server\package.json.
  echo Hay dat file START_NANG.bat cung cap voi hai thu muc frontend va tts-server.
  pause
  exit /b 1
)
if not exist "%ROOT%tts-server\.env" (
  echo [CANH BAO] Chua co tts-server\.env. TTS se khong the xac thuc Viettel AI.
  echo Tao file .env voi PORT=3001 va VIETTEL_TTS_TOKEN=token_cua_ban.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty OwningProcess; if($p){$c=(Get-CimInstance Win32_Process -Filter ('ProcessId = '+$p)).CommandLine; if($c -like '*%ROOT%tts-server*server.js*'){Write-Host 'Backend cua dung du an nay dang chay.' -ForegroundColor Green; exit 0}else{Write-Host ('Cong 3001 dang bi tien trinh khac chiem (PID '+$p+'). Hay dong Backend cu truoc.') -ForegroundColor Red; exit 2}} else {exit 1}"
if %ERRORLEVEL%==2 (
  pause
  exit /b 2
)
if %ERRORLEVEL%==1 (
  echo Dang mo Backend...
  start "NANG - Backend TTS" cmd /k "cd /d ""%ROOT%tts-server"" && npm start"
  timeout /t 2 /nobreak >nul
) else (
  echo Bo qua khoi dong Backend vi no da chay.
)

echo Dang mo Frontend...
start "NANG - Frontend Vite" cmd /k "cd /d ""%ROOT%frontend"" && npm run dev"
echo.
echo Hay giu ca hai cua so Backend va Frontend mo.
echo Mo dia chi Local do Vite hien thi, thuong la http://localhost:5173/ hoac 5174/.
echo Kiem tra Backend: http://127.0.0.1:3001/api/health
echo ========================================
pause
