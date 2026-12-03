@echo off
chcp 65001 >nul
cd /d "%~dp0"
type "msg\start.txt"

set "NODEDIR=%ProgramFiles%\nodejs"
where npx >nul 2>nul
if not errorlevel 1 goto deploy
if exist "%NODEDIR%\npx.cmd" goto addpath

type "msg\node.txt"
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
if exist "%NODEDIR%\npx.cmd" goto addpath
type "msg\nonode.txt"
pause
exit /b 1

:addpath
set "PATH=%NODEDIR%;%APPDATA%\npm;%PATH%"

:deploy
call npx --yes wrangler@4 deploy
if errorlevel 1 goto failed
type "msg\ok.txt"
pause
exit /b 0

:failed
type "msg\fail.txt"
pause
exit /b 1
