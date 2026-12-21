@echo off
cd /d "%~dp0"
if not exist "node_modules\hardhat" (
  echo Installing dependencies...
  call npm.cmd install
  if errorlevel 1 goto :error
)
call npm.cmd run web
if errorlevel 1 goto :error
goto :eof

:error
echo.
echo Failed to start the demo. Check that Node.js is installed and port 8545/4173 is free.
pause
