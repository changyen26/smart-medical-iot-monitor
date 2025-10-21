# 智慧醫療IoT監測系統 - React + Flask 版本

## 📋 系統簡介

這是一個基於 **React + Vite + Flask + SQLite** 的現代化智慧醫療IoT監測系統，提供:

- 👤 **使用者端**: 即時查看個人生理數據、健康警報和趨勢分析
- 👨‍⚕️ **醫生端**: 管理病患、查看健康警報、產生分析報告
- 🎨 **現代化 UI**: React + Tailwind CSS 響應式設計
- 🚀 **快速開發**: Vite 熱更新，開發體驗極佳
- 💾 **輕量級資料庫**: SQLite，無需額外安裝

## 🆕 與舊版本的差異

### React 版本 (推薦)
- ✅ 使用現代化 React 18 + Hooks
- ✅ 組件化開發，易於維護
- ✅ Tailwind CSS，樣式統一美觀
- ✅ Vite 建置工具，開發速度快
- ✅ TypeScript 支援 (可選)
- ✅ 自動路由管理
- ✅ 狀態管理 (Context API)

### 傳統版本 (frontend/)
- ❌ 原生 HTML + JavaScript
- ❌ 無組件化
- ❌ 傳統 CSS
- ❌ 手動管理 DOM
- ❌ 無建置工具

## 🚀 快速開始

### 方法一: 一鍵啟動 (推薦)

雙擊執行:
```
啟動React版本.bat
```

系統會自動:
1. 檢查 Node.js 安裝
2. 安裝前端依賴 (首次運行)
3. 啟動後端 API (port 5000)
4. 啟動前端開發伺服器 (port 3000)

### 方法二: 手動啟動

#### 1. 安裝前端依賴
```bash
cd frontend-react
npm install
```

#### 2. 啟動後端 API
```bash
cd smart-medical-iot/backend
python app_sqlite.py
```

#### 3. 啟動前端開發伺服器
```bash
cd frontend-react
npm run dev
```

#### 4. 開啟瀏覽器
訪問 http://localhost:3000

---

## 📖 詳細說明

### 系統需求

#### 必要軟體
- **Node.js** >= 18.x (前端開發)
- **Python** >= 3.8 (後端 API)
- **npm** >= 9.x (包管理工具)

#### Python 依賴套件
```bash
pip install flask flask-cors flask-jwt-extended werkzeug
```

### 初始化資料庫

如果資料庫不存在,執行:
```bash
python init_db.py
```

這會自動:
- 建立資料庫檔案 `smart-medical-iot/backend/smart_medical.db`
- 建立所需的資料表
- 插入測試使用者和醫生帳號
- 產生 30 天的測試生理數據

---

## 👤 測試帳號

### 使用者帳號 (直接輸入 UID 即可登入)
- `TEST001` - 王大明
- `TEST002` - 李小華
- `TEST003` - 陳志強

### 醫生帳號 (需要帳號密碼)
- 帳號: `doctor1` / 密碼: `password123`
- 帳號: `doctor2` / 密碼: `password123`

---

## 📁 專案結構

```
智慧衣療/
├── frontend-react/                  # React 前端 (新版)
│   ├── src/
│   │   ├── components/             # 可重用組件
│   │   │   ├── Loader.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Notification.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   └── VitalSignCard.jsx
│   │   ├── contexts/               # React Context
│   │   │   └── AuthContext.jsx
│   │   ├── pages/                  # 頁面組件
│   │   │   ├── Login.jsx
│   │   │   ├── UserDashboard.jsx
│   │   │   └── DoctorDashboard.jsx
│   │   ├── services/               # API 服務
│   │   │   └── api.js
│   │   ├── App.jsx                 # 根組件
│   │   ├── main.jsx                # 入口文件
│   │   └── index.css               # 全域樣式
│   ├── .env                        # 環境變數
│   ├── package.json                # 依賴配置
│   ├── tailwind.config.js          # Tailwind 設定
│   ├── vite.config.js              # Vite 設定
│   └── README.md                   # 前端文檔
│
├── frontend/                        # 傳統前端 (舊版)
│   ├── index.html
│   ├── app.js
│   ├── api.js
│   └── styles.css
│
├── smart-medical-iot/
│   └── backend/
│       ├── app_sqlite.py           # Flask 後端 API
│       └── smart_medical.db        # SQLite 資料庫
│
├── init_db.py                      # 資料庫初始化腳本
├── 啟動React版本.bat                # React 版本啟動器 (新)
├── 啟動SQLite版本.bat               # 傳統版本啟動器 (舊)
├── README-React.md                 # React 版本說明 (本文檔)
└── README.md                       # 傳統版本說明
```

---

## 🎯 功能特色

### 使用者端功能
- ✅ 使用者 UID 登入
- ✅ 即時生理數據監測
  - 心率 (HR)
  - 收縮壓/舒張壓 (SYS/DIA)
  - 血氧濃度 (SpO2)
  - 體溫 (Temp)
- ✅ 生理數據狀態判斷 (正常/異常/危急)
- ✅ 健康警報通知
- ✅ 30天健康統計
- ✅ 個人資料管理
- ✅ 響應式設計 (手機/平板/桌面)

### 醫生端功能
- ✅ 醫生帳號密碼登入 (JWT 認證)
- ✅ 病患列表管理
- ✅ 病患搜尋功能
- ✅ 病患詳細資訊查看
  - 基本資料
  - 最近生理參數
  - 30天統計數據
- ✅ 健康警報處理
- ✅ 警報備註記錄
- 🚧 數據分析圖表 (開發中)
- 🚧 醫療報告生成 (開發中)
- 🚧 AI 預測功能 (規劃中)

### 技術特色
- ✅ React 18 + Hooks
- ✅ React Router 路由管理
- ✅ Context API 狀態管理
- ✅ Axios HTTP 客戶端
- ✅ Tailwind CSS 響應式設計
- ✅ Lucide React 圖標庫
- ✅ JWT 身份驗證
- ✅ RESTful API 設計
- ✅ CORS 跨域支援
- ✅ 自動 token 管理
- ✅ 錯誤處理與通知

---

## 🔧 技術棧

### 前端技術
| 技術 | 版本 | 用途 |
|------|------|------|
| React | 18.3 | UI 框架 |
| Vite | 5.4 | 建置工具 |
| React Router | 6.26 | 路由管理 |
| Axios | 1.7 | HTTP 客戶端 |
| Tailwind CSS | 3.4 | CSS 框架 |
| Lucide React | - | 圖標庫 |
| Chart.js | 4.4 | 圖表庫 |

### 後端技術
| 技術 | 用途 |
|------|------|
| Flask | Python Web 框架 |
| Flask-CORS | 跨域資源共享 |
| Flask-JWT-Extended | JWT 身份驗證 |
| SQLite | 輕量級資料庫 |
| Werkzeug | 密碼加密 |

---

## 🌐 API 端點

### 認證
- `POST /api/token` - 醫生登入 (返回 JWT token)

### 使用者管理
- `GET /api/health` - 健康檢查
- `GET /api/users/:uid` - 取得使用者資訊
- `GET /api/users` - 取得所有使用者 (醫生專用)
- `POST /api/users` - 建立新使用者

### 生理數據
- `GET /api/vital-signs/:uid` - 取得生理數據
- `POST /api/vital-signs` - 記錄生理數據

### 統計與警報
- `GET /api/statistics/:uid` - 取得統計資料
- `GET /api/alerts/:uid` - 取得健康警報
- `PUT /api/alerts/:id/resolve` - 處理警報 (需要 JWT)

### IoT 裝置
- `POST /api/iot/data` - 接收 IoT 裝置數據

詳細 API 文檔請參考後端代碼註釋。

---

## 📊 資料庫結構

### users (使用者表)
- uid (主鍵)
- name, gender, birth_date
- phone, email
- emergency_contact
- medical_history, allergies

### doctors (醫生表)
- doctor_id (主鍵)
- username, password_hash
- name, department, phone

### vital_signs (生理數據表)
- vital_id (主鍵)
- user_uid (外鍵)
- heart_rate, blood_pressure_systolic, blood_pressure_diastolic
- body_temperature, spo2, respiratory_rate, blood_glucose
- measured_at, created_at

### health_alerts (健康警報表)
- alert_id (主鍵)
- user_uid (外鍵)
- alert_type, severity, message
- threshold_exceeded
- resolved, resolved_at, resolved_by, resolution_notes

---

## ❓ 常見問題

### Q: 前端無法連接到後端?
**A:**
1. 確認後端已啟動: `http://localhost:5000/api/health`
2. 檢查 `frontend-react/.env` 中的 `VITE_API_URL`
3. 查看瀏覽器控制台是否有 CORS 錯誤
4. 確認防火牆沒有阻擋 5000 端口

### Q: npm install 失敗?
**A:**
1. 檢查 Node.js 版本: `node --version` (需要 >= 18.x)
2. 清除 npm 快取: `npm cache clean --force`
3. 刪除 `node_modules` 和 `package-lock.json` 後重新安裝
4. 嘗試使用 `npm install --legacy-peer-deps`

### Q: 登入後沒有數據?
**A:**
1. 確認資料庫已初始化: `python init_db.py`
2. 檢查資料庫檔案是否存在: `smart-medical-iot/backend/smart_medical.db`
3. 查看後端控制台的錯誤訊息
4. 檢查瀏覽器開發者工具的 Network 標籤

### Q: Tailwind 樣式不生效?
**A:**
1. 確認已安裝 Tailwind: `npm list tailwindcss`
2. 檢查 `tailwind.config.js` 配置
3. 重啟開發伺服器: `npm run dev`

### Q: 熱更新不工作?
**A:**
1. 重啟 Vite 開發伺服器
2. 清除瀏覽器快取 (Ctrl + F5)
3. 檢查檔案是否在 `src` 目錄下

### Q: 如何切換 API 端點?
**A:**
修改 `frontend-react/.env` 檔案:
```
VITE_API_URL=http://your-api-domain.com/api
```
然後重啟開發伺服器。

---

## 🚀 部署指南

### 前端部署

#### 1. 建置生產版本
```bash
cd frontend-react
npm run build
```

生產文件會在 `dist` 目錄中生成。

#### 2. 部署選項

**選項 A: 靜態主機部署**
- Vercel: `npm i -g vercel && vercel`
- Netlify: 拖放 `dist` 目錄到 Netlify
- GitHub Pages: 使用 GitHub Actions

**選項 B: 傳統伺服器**
- 將 `dist` 目錄內容複製到 Web 伺服器
- 配置 Nginx/Apache

#### 3. 環境變數設定
```bash
# 生產環境
VITE_API_URL=https://api.your-domain.com/api
```

### 後端部署

#### 1. 使用 Gunicorn (生產環境)
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app_sqlite:app
```

#### 2. 使用 Docker (推薦)
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5000", "app_sqlite:app"]
```

#### 3. 使用雲服務
- Heroku
- AWS Elastic Beanstalk
- Google Cloud Run
- Azure App Service

---

## 📈 效能優化建議

### 前端優化
- ✅ 使用 React.memo 避免不必要的重渲染
- ✅ 實作虛擬滾動 (長列表)
- ✅ 圖片懶加載
- ✅ Code Splitting (路由懶加載)
- ✅ 使用 CDN 加速靜態資源

### 後端優化
- ✅ 添加資料庫索引
- ✅ 實作 Redis 快取
- ✅ API 回應壓縮 (gzip)
- ✅ 資料庫連線池
- ✅ 升級到 PostgreSQL (生產環境)

---

## 🔐 安全性建議

### 前端安全
- ✅ XSS 防護 (React 自動轉義)
- ✅ HTTPS only (生產環境)
- ✅ 敏感資訊不存於前端
- ✅ Token 自動過期處理

### 後端安全
- ⚠️ 更改默認 SECRET_KEY
- ⚠️ 更改默認 JWT_SECRET_KEY
- ✅ 密碼使用 bcrypt 加密
- ✅ API 速率限制 (建議添加)
- ✅ SQL 注入防護 (參數化查詢)
- ✅ CORS 白名單設定

---

## 📝 開發指南

### 添加新功能

#### 1. 添加新頁面
```jsx
// 1. 創建頁面組件
// src/pages/NewPage.jsx
export default function NewPage() {
  return <div>New Page</div>
}

// 2. 添加路由
// App.jsx
<Route path="/new-page" element={<NewPage />} />

// 3. 更新側邊欄 (如需要)
const sidebarItems = [
  { id: 'new', label: '新功能', icon: Icon }
]
```

#### 2. 添加新 API
```javascript
// src/services/api.js
export const api = {
  newEndpoint: (params) =>
    apiClient.get('/new-endpoint', { params })
}
```

#### 3. 添加新組件
```jsx
// src/components/NewComponent.jsx
export default function NewComponent({ props }) {
  return <div>New Component</div>
}
```

### 程式碼規範
- 使用 ESLint 檢查代碼
- 組件名稱使用 PascalCase
- 函數名稱使用 camelCase
- 文件名稱與組件名稱一致
- 適當添加註釋

---

## 🧪 測試指南

### 前端測試
```bash
# 單元測試 (規劃中)
npm run test

# E2E 測試 (規劃中)
npm run test:e2e
```

### 後端測試
```bash
# API 測試
python test_api.py
```

### 手動測試清單
- [ ] 使用者登入流程
- [ ] 醫生登入流程
- [ ] 生理數據顯示
- [ ] 警報系統
- [ ] 病患管理
- [ ] 響應式設計 (手機/平板)
- [ ] 不同瀏覽器測試

---

## 📚 延伸閱讀

### 官方文檔
- [React 官方文檔](https://react.dev/)
- [Vite 官方文檔](https://vitejs.dev/)
- [Tailwind CSS 文檔](https://tailwindcss.com/)
- [Flask 官方文檔](https://flask.palletsprojects.com/)

### 專案文檔
- `frontend-react/README.md` - 前端詳細說明
- `README.md` - 傳統版本說明

---

## 🤝 貢獻指南

歡迎提交 Issue 和 Pull Request!

### 提交 Issue
1. 描述問題或建議
2. 提供重現步驟 (如果是 bug)
3. 附上錯誤截圖或日誌

### 提交 Pull Request
1. Fork 專案
2. 創建功能分支: `git checkout -b feature/AmazingFeature`
3. 提交更改: `git commit -m 'Add some AmazingFeature'`
4. 推送分支: `git push origin feature/AmazingFeature`
5. 開啟 Pull Request

---

## 📄 授權

本專案僅供學習和開發測試使用。

---

## 🎉 開始使用

準備好了嗎?執行以下命令開始:

```bash
# 一鍵啟動
啟動React版本.bat

# 或手動啟動
cd frontend-react && npm install && npm run dev
```

訪問 http://localhost:3000 開始體驗!

### 快速測試
1. 使用帳號 `TEST001` 登入使用者端
2. 查看即時生理數據和健康統計
3. 登出後使用 `doctor1` / `password123` 登入醫生端
4. 瀏覽病患列表和處理健康警報

祝您使用愉快! 🚀

---

**專案狀態**: ✅ 可用於開發和測試
**版本**: 2.0.0 (React)
**最後更新**: 2024
**開發團隊**: Smart Medical IoT Team
