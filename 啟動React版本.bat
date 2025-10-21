@echo off
chcp 65001 >nul
echo =====================================
echo   智慧醫療IoT系統 - React 版本啟動器
echo =====================================
echo.

echo [1/3] 檢查 Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 錯誤: 未安裝 Node.js
    echo 請先從 https://nodejs.org/ 下載安裝 Node.js
    pause
    exit /b 1
)

node --version
echo ✓ Node.js 已安裝
echo.

echo [2/3] 檢查依賴套件...
if not exist "frontend-react\node_modules" (
    echo 📦 首次運行，正在安裝依賴套件...
    cd frontend-react
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 依賴套件安裝失敗
        pause
        exit /b 1
    )
    cd ..
    echo ✓ 依賴套件安裝完成
) else (
    echo ✓ 依賴套件已安裝
)
echo.

echo [3/3] 啟動後端 API 和前端開發伺服器...
echo.
echo 📡 後端 API: http://localhost:5000
echo 🌐 前端頁面: http://localhost:3000
echo.
echo 按 Ctrl+C 停止伺服器
echo =====================================
echo.

:: 啟動後端 (在新視窗)
start "智慧醫療IoT - 後端API" cmd /k "cd smart-medical-iot\backend && python app_sqlite.py"

:: 等待後端啟動
timeout /t 3 /nobreak >nul

:: 啟動前端
cd frontend-react
npm run dev

pause
