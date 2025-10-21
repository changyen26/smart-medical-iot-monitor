# Zeabur 部署設定指南

## 部署資訊

- **前端 URL**: https://doctor.zeabur.app
- **後端 URL**: https://doctor-backend.zeabur.app

## 環境變數設定

### 後端 (Backend) - `doctor-backend`

在 Zeabur 後端專案中設定以下環境變數:

```bash
# Flask 密鑰 (請替換為隨機生成的強密鑰)
SECRET_KEY=your-production-secret-key-here

# JWT 密鑰 (請替換為隨機生成的強密鑰)
JWT_SECRET_KEY=your-production-jwt-secret-key-here

# Python 環境
PYTHONUNBUFFERED=1

# Flask 環境
FLASK_ENV=production
```

#### 如何生成強密鑰:

在 Python 中執行:
```python
import secrets
print(secrets.token_hex(32))
```

### 前端 (Frontend) - `doctor`

在 Zeabur 前端專案中設定以下環境變數:

```bash
# 後端 API URL
VITE_API_URL=https://doctor-backend.zeabur.app/api
```

## 部署步驟

### 1. 後端部署 (Backend)

1. 在 Zeabur 創建新專案
2. 連接 GitHub 倉庫: `https://github.com/changyen26/doctor`
3. 選擇根目錄: `smart-medical-iot/backend`
4. 設定環境變數 (見上方)
5. 確保以下檔案存在:
   - `app_sqlite.py` (主程式)
   - `expert_system.py` (專家系統)
   - `requirements.txt` (依賴套件)
   - `smart_medical.db` (SQLite 資料庫)

#### Backend 必要檔案清單:

**requirements.txt** (如果不存在,請創建):
```
flask==3.0.0
flask-cors==4.0.0
flask-jwt-extended==4.6.0
werkzeug==3.0.1
```

**啟動命令** (Zeabur 自動偵測):
```bash
python app_sqlite.py
```

或在 Zeabur 設定中指定:
```
Start Command: python app_sqlite.py
```

### 2. 前端部署 (Frontend)

1. 在 Zeabur 創建新專案
2. 連接 GitHub 倉庫: `https://github.com/changyen26/doctor`
3. 選擇根目錄: `frontend-react`
4. 設定環境變數: `VITE_API_URL=https://doctor-backend.zeabur.app/api`
5. Zeabur 會自動偵測 Vite 專案並構建

#### Frontend 構建設定:

**Build Command** (Zeabur 自動偵測):
```bash
npm install && npm run build
```

**Output Directory**:
```
dist
```

## 資料庫設定

### SQLite 注意事項:

Zeabur 使用容器部署,每次重啟會重置檔案系統。建議:

1. **方案 1**: 使用 Zeabur 的持久化儲存 (Volume)
   - 在 Zeabur 專案設定中啟用 Volume
   - 掛載點: `/app/smart_medical.db`

2. **方案 2**: 改用 PostgreSQL/MySQL (推薦生產環境)
   - 在 Zeabur 創建 PostgreSQL 服務
   - 修改後端連接 PostgreSQL 而非 SQLite

3. **方案 3**: 使用外部資料庫服務
   - Supabase (PostgreSQL)
   - PlanetScale (MySQL)
   - MongoDB Atlas

## 測試部署

### 測試後端 API:

```bash
# 健康檢查
curl https://doctor-backend.zeabur.app/api/health

# 預期回應:
# {"status": "healthy", "database": "connected", "type": "sqlite"}
```

### 測試前端:

1. 訪問: https://doctor.zeabur.app
2. 應該看到 RFID 掃描登入頁面
3. 嘗試登入 (TEST001, TEST002, TEST003)

## 常見問題

### 1. CORS 錯誤

**症狀**: 前端無法連接後端,瀏覽器顯示 CORS 錯誤

**解決方案**:
- 確認後端 `app_sqlite.py` 的 CORS 設定包含前端域名
- 目前已設定: `https://doctor.zeabur.app`

### 2. 404 Not Found

**症狀**: API 請求返回 404

**解決方案**:
- 確認前端 `.env` 中的 `VITE_API_URL` 設定正確
- 確認後端已正確部署並運行

### 3. 資料庫不存在

**症狀**: 後端返回資料庫連接錯誤

**解決方案**:
- 確保 `smart_medical.db` 檔案已上傳
- 或設定 Volume 持久化儲存
- 考慮使用雲端資料庫服務

### 4. 環境變數未生效

**症狀**: 系統使用預設值而非設定的環境變數

**解決方案**:
- 在 Zeabur 專案設定中檢查環境變數
- 重新部署專案以套用新的環境變數

## 本地開發

如果要切換回本地開發環境:

### 前端 `.env`:
```bash
VITE_API_URL=http://localhost:5000/api
```

### 後端 CORS:
```python
"origins": ["http://localhost:3000", "http://127.0.0.1:3000"]
```

## 監控與日誌

在 Zeabur 專案中可以:
- 查看部署日誌
- 監控服務狀態
- 檢視資源使用情況

## 安全建議

1. **密鑰管理**: 使用強隨機密鑰,不要使用預設值
2. **HTTPS**: Zeabur 自動提供 HTTPS,確保全程加密
3. **資料庫**: 生產環境建議使用專業資料庫服務
4. **環境變數**: 敏感資訊僅存放在環境變數中,不要提交到 Git
5. **備份**: 定期備份資料庫

## 更新部署

提交程式碼到 GitHub 後,Zeabur 會自動觸發重新部署:

```bash
git add .
git commit -m "更新訊息"
git push origin main
```

Zeabur 會自動:
1. 拉取最新代碼
2. 重新構建
3. 部署新版本

---

**部署完成後,您的智慧醫療IoT系統將可以透過以下網址訪問:**

- 使用者/醫生入口: https://doctor.zeabur.app
- API 端點: https://doctor-backend.zeabur.app/api
