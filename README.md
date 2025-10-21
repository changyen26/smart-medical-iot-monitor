# 智慧醫療IoT監測系統 - SQLite 版本

## 📋 系統簡介

這是一個基於 **Flask + SQLite + HTML/JavaScript** 的智慧醫療IoT監測系統，提供：
- 👤 **使用者端**：即時查看個人生理數據、健康警報和趨勢分析
- 👨‍⚕️ **醫生端**：管理病患、查看健康警報、產生分析報告
- 💾 **SQLite 資料庫**：輕量級、無需安裝額外服務、適合開發測試

## 🚀 快速開始

### 步驟 1：一鍵啟動（推薦）

雙擊執行：
```
啟動SQLite版本.bat
```

### 步驟 2：開啟前端

用瀏覽器打開：
```
frontend/index.html
```

或執行：
```
open_frontend.bat
```

就這麼簡單！🎉

---

## 📖 詳細安裝步驟

### 1. 安裝 Python 依賴套件

```bash
pip install flask flask-cors flask-jwt-extended werkzeug
```

### 2. 建立 SQLite 資料庫

```bash
python quick_setup_sqlite.py
```

這會自動：
- 建立資料庫檔案 `smart-medical-iot/backend/smart_medical.db`
- 建立所需的資料表
- 插入測試使用者和醫生帳號
- 產生 30 天的測試生理數據

### 3. 啟動後端伺服器

```bash
python smart-medical-iot/backend/app_sqlite.py
```

伺服器會在 `http://localhost:5000` 啟動

### 4. 開啟前端頁面

用瀏覽器開啟 `frontend/index.html`

---

## 👤 測試帳號

### 使用者帳號（直接輸入 UID 即可登入）
- `TEST001` - 王大明
- `TEST002` - 李小華
- `TEST003` - 陳志強

### 醫生帳號（需要帳號密碼）
- 帳號：`doctor1` / 密碼：`password123`
- 帳號：`doctor2` / 密碼：`password123`

---

## 🧪 系統測試

### 執行完整測試
```bash
python test_system.py
```

此腳本會自動檢查：
- ✅ 必要檔案是否存在
- ✅ Python 模組是否已安裝
- ✅ 資料庫是否正確建立
- ✅ 測試資料是否完整
- ✅ 前端 API 配置是否正確

### API 測試

#### 健康檢查
```bash
curl http://localhost:5000/api/health
```

#### 取得使用者資訊
```bash
curl http://localhost:5000/api/users/TEST001
```

#### 取得生理數據
```bash
curl http://localhost:5000/api/vital-signs/TEST001
```

#### 醫生登入
```bash
curl -X POST http://localhost:5000/api/token \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"doctor1\",\"password\":\"password123\"}"
```

更多 API 測試請參考：`SQLite測試說明.md`

---

## 📁 檔案結構

```
智慧衣療/
├── smart-medical-iot/
│   └── backend/
│       ├── app_sqlite.py              # SQLite 後端程式
│       └── smart_medical.db           # SQLite 資料庫（執行後自動生成）
├── frontend/
│   ├── index.html                     # 前端主頁面
│   ├── api.js                         # API 呼叫模組
│   ├── app.js                         # 應用邏輯
│   ├── charts.js                      # 圖表功能
│   ├── animations.js                  # 動畫效果
│   └── styles.css                     # 樣式表
├── quick_setup_sqlite.py              # 資料庫快速設定腳本
├── test_system.py                     # 系統測試腳本
├── 啟動SQLite版本.bat                  # 一鍵啟動批次檔
├── open_frontend.bat                  # 開啟前端批次檔
├── README.md                          # 本文檔
├── README_SQLITE.md                   # SQLite 詳細說明
└── SQLite測試說明.md                   # 測試指南
```

---

## 🎯 功能特色

### 使用者端功能
- ✅ 即時生理數據監測（心率、血壓、體溫、血氧等）
- ✅ 健康警報通知
- ✅ 歷史數據趨勢圖表
- ✅ 統計資料分析
- ✅ 個人資訊管理

### 醫生端功能
- ✅ 病患列表管理
- ✅ 查看病患詳細資訊
- ✅ 健康警報管理與處理
- ✅ 生理數據分析報告
- ✅ 多病患監控

### 技術特色
- ✅ 使用 SQLite 資料庫，無需額外安裝
- ✅ RESTful API 設計
- ✅ JWT 身份驗證
- ✅ CORS 跨域支援
- ✅ 響應式前端設計
- ✅ 圖表視覺化
- ✅ 動畫效果增強使用體驗

---

## 🔧 技術棧

### 後端
- **Flask** - Python Web 框架
- **Flask-CORS** - 跨域資源共享
- **Flask-JWT-Extended** - JWT 身份驗證
- **SQLite** - 輕量級資料庫
- **Werkzeug** - 密碼加密

### 前端
- **HTML5/CSS3** - 頁面結構與樣式
- **JavaScript (ES6+)** - 應用邏輯
- **Chart.js** - 數據視覺化
- **Fetch API** - 後端通訊

---

## 📊 資料庫結構

### users（使用者表）
- uid, name, gender, birth_date, phone, email
- emergency_contact, medical_history, allergies

### doctors（醫生表）
- username, password_hash, name, department, phone

### vital_signs（生理數據表）
- heart_rate, blood_pressure, body_temperature
- spo2, respiratory_rate, blood_glucose

### health_alerts（健康警報表）
- alert_type, severity, message, resolved

---

## ❓ 常見問題

### Q: 如何修改伺服器端口？

修改 `smart-medical-iot/backend/app_sqlite.py` 最後一行：
```python
app.run(debug=True, port=5001, host='0.0.0.0')
```

同時修改 `frontend/api.js` 的第 1 行：
```javascript
const API_BASE_URL = 'http://localhost:5001/api';
```

### Q: 如何重置資料庫？

重新執行：
```bash
python quick_setup_sqlite.py
```

### Q: 前端無法連線到後端？

1. 確認後端伺服器正在執行
2. 檢查瀏覽器控制台（F12）的錯誤訊息
3. 確認 API 端口配置正確（5000）

### Q: 出現 CORS 錯誤？

確保已安裝 flask-cors：
```bash
pip install flask-cors
```

---

## 📈 效能說明

- **資料庫大小**：約 100-200 KB（含測試資料）
- **API 回應時間**：< 100ms
- **建議使用人數**：1-10 個同時連線
- **記憶體使用**：< 50 MB

**注意**：SQLite 適合開發和小規模測試。正式部署建議使用 MySQL 或 PostgreSQL。

---

## 📝 測試檢查清單

### 後端測試
- [ ] 伺服器成功啟動
- [ ] 資料庫連線正常
- [ ] API 健康檢查通過
- [ ] 使用者 API 正常運作
- [ ] 醫生登入功能正常
- [ ] 生理數據查詢正常
- [ ] 警報系統正常

### 前端測試
- [ ] 使用者登入成功
- [ ] 儀表板正常顯示
- [ ] 圖表正常繪製
- [ ] 醫生登入成功
- [ ] 病患列表顯示
- [ ] 警報管理功能正常

### 整合測試
- [ ] 前後端通訊正常
- [ ] 資料即時更新
- [ ] 登入登出流程順暢
- [ ] 所有功能可正常使用

---

## 📚 延伸閱讀

- `README_SQLITE.md` - SQLite 詳細使用說明
- `SQLite測試說明.md` - 完整測試指南

---

## 📄 授權

本專案僅供學習和開發測試使用。

---

## 🎉 開始使用

準備好了嗎？執行以下命令開始：

```bash
# 1. 執行啟動腳本
啟動SQLite版本.bat

# 2. 開啟瀏覽器並訪問
frontend/index.html

# 3. 使用測試帳號登入
# 使用者：TEST001
# 醫生：doctor1 / password123
```

祝您使用愉快！ 🚀
