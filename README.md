# 智慧醫療 IoT 監測系統 · Smart Medical IoT Monitor

刷卡辨識身分、量測生理參數、上傳雲端，由**規則式專家系統**即時判斷風險並產生警報；病患看自己的趨勢，醫生在管理端看所有病患並處理警報。

RFID check-in → vital-sign measurement → cloud API → a **rule-based expert system** raises alerts in real time. Patients see their own trends; doctors triage alerts for every patient.

![使用者儀表板](docs/images/user-dashboard.png)

## 架構 Architecture

```mermaid
flowchart LR
  A[RFID 讀卡機<br/>生理量測裝置] -- X-Device-Key --> B[Flask REST API]
  S[瀏覽器 IoT 模擬器] -- 展示模式 --> B
  B --> E[專家系統<br/>19 條規則]
  E --> D[(SQLite)]
  B --> D
  B -- JWT --> P[病患儀表板<br/>React]
  B -- JWT --> M[醫生管理端<br/>React]
```

| | 技術 |
|---|---|
| 後端 | Python 3.11、Flask 3、flask-jwt-extended、SQLite（WAL） |
| 前端 | React 18、Vite、Tailwind CSS、Chart.js |
| 測試 | pytest（15 個 API 權限與輸入檢查測試） |

## 功能 Features

- **刷卡登入與自動註冊**：新卡片第一次刷會自動建立帳號，之後刷卡即登入；也可用學號密碼登入。
- **生理參數**：心率、收縮壓／舒張壓、體溫、血氧，24 小時／7 天／30 天趨勢圖。
- **專家系統**（[說明](docs/expert-system.md)）：19 條規則，分單項（心率、血壓、體溫、血氧）、組合（心血管高風險、感染徵兆、休克風險）與趨勢（血壓持續上升、心率變異過大）三類；每則警報附嚴重度、建議、解釋與信心度。
- **醫生管理端**：病患列表、各病患趨勢、待處理警報、填寫處理紀錄。
- **IoT 裝置模擬器**：在瀏覽器模擬「刷卡 → 量測 → 上傳」整個流程，沒有硬體也能展示。

![醫生管理端](docs/images/doctor-dashboard.png)
![IoT 裝置模擬器](docs/images/iot-simulator.png)

## 安全設計 Security

| 項目 | 做法 |
|---|---|
| 身分 | 病患與醫生登入後都拿 JWT，token 內帶角色 |
| 資料隔離 | 病患只能讀寫自己的資料（其他人回 403）；病患列表、處理警報限醫生 |
| 裝置上傳 | `X-Device-Key` 金鑰（常數時間比對）；正式環境關閉免金鑰的展示模式 |
| 密碼 | Werkzeug 雜湊，最少 8 碼；任何 API 都不回傳密碼雜湊 |
| 帳號 | 第一位醫生可自行註冊，之後只能由已登入的醫生新增 |
| 輸入 | 生理數值檢查型別與合理範圍，未知的病患 UID 拒收 |
| 設定 | 正式環境沒設 `SECRET_KEY`／`JWT_SECRET_KEY` 會拒絕啟動；維護端點預設關閉；錯誤只回通用訊息 |

> 這是展示用專題，刷卡即身分（卡片 UID 當作登入憑證），實際醫療場域需要再加第二因素與稽核紀錄。

## 執行 Run locally

```bash
# 後端 http://localhost:5000
cd smart-medical-iot/backend
pip install -r requirements.txt
python app_sqlite.py          # 第一次啟動會建立資料庫與示範帳號

# 前端 http://localhost:3000
cd frontend-react
npm install
npm run dev
```

示範帳號（只在開發環境建立）：病患 `TEST001`／`password123`，醫生 `doctor1`／`doctor123`。

環境變數見 [`smart-medical-iot/backend/.env.example`](smart-medical-iot/backend/.env.example)。

## 測試 Tests

```bash
cd smart-medical-iot/backend
pip install -r requirements-dev.txt
python -m pytest -q
```

## API

| 方法 | 路徑 | 權限 |
|---|---|---|
| POST | `/api/user-login`、`/api/rfid-login`、`/api/token` | 公開（登入） |
| POST | `/api/users` | 公開（註冊） |
| GET | `/api/users` | 醫生 |
| GET/PUT | `/api/users/<uid>` | 本人或醫生 |
| GET | `/api/vital-signs/<uid>`、`/api/statistics/<uid>`、`/api/alerts/<uid>` | 本人或醫生 |
| POST | `/api/vital-signs`、`/api/iot/data` | 裝置金鑰 |
| GET | `/api/check-uid/<uid>`、`/api/pending-registrations` | 裝置金鑰 |
| PUT | `/api/alerts/<id>/resolve` | 醫生 |
| POST | `/api/expert-analysis` | 本人或醫生 |

---

截圖使用本機示範資料。舊版文件與腳本保留在 [`docs/notes/`](docs/notes/)。
