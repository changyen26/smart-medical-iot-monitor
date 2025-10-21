# 智慧醫療IoT監測系統 - React 前端

這是使用 **React + Vite + Tailwind CSS** 構建的現代化前端應用程式。

## 🚀 技術棧

### 前端
- **React 18** - UI 框架
- **Vite** - 建置工具
- **React Router** - 路由管理
- **Axios** - HTTP 客戶端
- **Tailwind CSS** - CSS 框架
- **Lucide React** - 圖標庫
- **Chart.js** - 圖表庫

### 後端 API
- **Flask** - Python Web 框架
- **SQLite** - 資料庫
- **Flask-CORS** - 跨域支援
- **Flask-JWT-Extended** - JWT 認證

## 📋 功能特色

### 使用者端
- ✅ 使用者登入 (UID)
- ✅ 即時生理數據監控 (心率、血壓、體溫、血氧)
- ✅ 健康警報通知
- ✅ 歷史數據查詢
- ✅ 個人資料管理
- ✅ 響應式設計

### 醫生端
- ✅ 醫生登入 (帳號密碼 + JWT)
- ✅ 病患管理與搜尋
- ✅ 病患詳細資訊查看
- ✅ 健康警報處理
- ✅ 數據分析功能 (開發中)
- ✅ 醫療報告生成 (開發中)

## 🛠️ 快速開始

### 前置需求

確保已安裝以下軟體:
- Node.js >= 18.x
- npm >= 9.x
- Python >= 3.8
- pip

### 1. 安裝前端依賴

```bash
cd frontend-react
npm install
```

### 2. 設定環境變數

複製 `.env.example` 為 `.env`:

```bash
cp .env.example .env
```

確認 API URL 設定正確:
```
VITE_API_URL=http://localhost:5000/api
```

### 3. 啟動後端 API

在另一個終端中:

```bash
cd smart-medical-iot/backend
python app_sqlite.py
```

後端會在 `http://localhost:5000` 啟動。

### 4. 啟動前端開發伺服器

```bash
npm run dev
```

前端會在 `http://localhost:3000` 啟動。

### 5. 開啟瀏覽器

訪問 http://localhost:3000

## 👥 測試帳號

### 使用者帳號 (只需要 UID)
- `TEST001` - 王大明
- `TEST002` - 李小華
- `TEST003` - 陳志強

### 醫生帳號 (需要帳號密碼)
- 帳號: `doctor1` / 密碼: `password123`
- 帳號: `doctor2` / 密碼: `password123`

## 📁 專案結構

```
frontend-react/
├── public/                 # 靜態資源
├── src/
│   ├── assets/            # 圖片、字體等資源
│   ├── components/        # 可重用組件
│   │   ├── Loader.jsx
│   │   ├── Navbar.jsx
│   │   ├── Notification.jsx
│   │   ├── Sidebar.jsx
│   │   ├── StatCard.jsx
│   │   └── VitalSignCard.jsx
│   ├── contexts/          # React Context
│   │   └── AuthContext.jsx
│   ├── hooks/             # 自定義 Hooks
│   ├── pages/             # 頁面組件
│   │   ├── Login.jsx
│   │   ├── UserDashboard.jsx
│   │   └── DoctorDashboard.jsx
│   ├── services/          # API 服務
│   │   └── api.js
│   ├── utils/             # 工具函數
│   ├── App.jsx            # 根組件
│   ├── main.jsx           # 入口文件
│   └── index.css          # 全域樣式
├── .env                   # 環境變數
├── .env.example           # 環境變數範本
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js     # Tailwind 設定
├── vite.config.js         # Vite 設定
└── README.md
```

## 🔧 可用指令

### 開發
```bash
npm run dev          # 啟動開發伺服器
```

### 建置
```bash
npm run build        # 建置生產版本
npm run preview      # 預覽生產版本
```

### 程式碼檢查
```bash
npm run lint         # 執行 ESLint
```

## 🌐 API 端點

### 使用者相關
- `GET /api/health` - 健康檢查
- `GET /api/users/:uid` - 取得使用者資訊
- `GET /api/users` - 取得所有使用者
- `POST /api/users` - 建立新使用者

### 醫生相關
- `POST /api/token` - 醫生登入
- `POST /api/register-doctor` - 註冊醫生

### 生理數據
- `GET /api/vital-signs/:uid` - 取得生理數據
- `POST /api/vital-signs` - 記錄生理數據

### 統計與警報
- `GET /api/statistics/:uid` - 取得統計資料
- `GET /api/alerts/:uid` - 取得健康警報
- `PUT /api/alerts/:alertId/resolve` - 處理警報

### IoT 數據
- `POST /api/iot/data` - 接收 IoT 裝置數據

## 🔐 認證流程

### 使用者認證
1. 輸入 UID
2. 後端驗證 UID 並返回使用者資訊
3. 前端儲存使用者資訊到 localStorage
4. 重定向到使用者儀表板

### 醫生認證
1. 輸入帳號密碼
2. 後端驗證並返回 JWT token
3. 前端儲存 token 和醫生資訊
4. 後續請求自動帶上 Authorization header
5. 重定向到醫生儀表板

## 📊 狀態管理

使用 React Context API 進行全域狀態管理:

- **AuthContext**: 管理認證狀態、使用者資訊、登入登出

## 🎨 樣式系統

使用 Tailwind CSS 進行樣式設計:

- 自定義顏色主題
- 響應式設計
- 動畫效果
- 深色/淺色主題支援 (規劃中)

## 🐛 常見問題

### Q: 前端無法連接到後端?
A:
1. 確認後端已啟動並運行在 `http://localhost:5000`
2. 檢查 `.env` 文件中的 `VITE_API_URL` 設定
3. 檢查瀏覽器控制台的 CORS 錯誤

### Q: 登入後沒有數據?
A:
1. 確認資料庫已初始化 (執行 `python init_db.py`)
2. 檢查後端資料庫連接
3. 查看瀏覽器開發者工具的 Network 標籤

### Q: 熱更新不工作?
A:
1. 重啟開發伺服器
2. 清除瀏覽器快取
3. 檢查檔案是否在 `src` 目錄下

## 📝 開發指南

### 添加新頁面
1. 在 `src/pages` 創建新組件
2. 在 `App.jsx` 中添加路由
3. 更新側邊欄菜單 (如需要)

### 添加新 API
1. 在 `src/services/api.js` 中添加 API 方法
2. 使用 axios 發送請求
3. 處理錯誤和響應

### 添加新組件
1. 在 `src/components` 創建組件
2. 使用 Tailwind CSS 進行樣式設計
3. 確保組件可重用

## 🚀 部署

### 建置生產版本
```bash
npm run build
```

生產文件會在 `dist` 目錄中生成。

### 部署到靜態主機
可以將 `dist` 目錄部署到:
- Vercel
- Netlify
- GitHub Pages
- AWS S3
- Azure Static Web Apps

### 環境變數設定
生產環境需要設定:
```
VITE_API_URL=https://your-api-domain.com/api
```

## 📄 授權

本專案僅供學習和開發測試使用。

## 🙏 致謝

- React 團隊
- Vite 團隊
- Tailwind CSS 團隊
- 所有開源貢獻者

---

**開發者**: Smart Medical IoT Team
**版本**: 2.0.0
**最後更新**: 2024
