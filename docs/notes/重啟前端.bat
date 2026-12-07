@echo off
chcp 65001 >nul
echo ==========================================
echo   重新啟動前端開發服務器
echo ==========================================
echo.
echo 請先在運行前端的終端按 Ctrl+C 停止舊服務器
echo 然後執行此腳本
echo.
pause

cd /d "%~dp0\frontend-react"
echo.
echo 正在啟動前端...
npm run dev
