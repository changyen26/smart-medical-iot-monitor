# 部署指南

## 資料持久化配置

### ⚠️ 重要：防止資料遺失

預設情況下，SQLite 資料庫存儲在容器的臨時目錄中，**容器重啟後資料會遺失**。

為了保持資料持久化，需要配置持久化存儲卷。

---

## Zeabur 部署配置

### 1. 設置持久化卷（Persistent Volume）

在 Zeabur 控制台：

1. 進入你的服務設置
2. 點擊 "Volumes" 或"存儲卷"
3. 添加新的 Volume：
   - **Mount Path**: `/data`
   - **Size**: 1GB（或根據需求調整）

### 2. 環境變數設置

在 Zeabur 服務的環境變數中設置：

```bash
FLASK_ENV=production
DATA_DIR=/data
SECRET_KEY=your-secret-key-change-this
JWT_SECRET_KEY=your-jwt-secret-key-change-this
```

### 3. 部署

設置完成後，重新部署服務。資料庫將會存儲在 `/data/smart_medical.db`，容器重啟後資料不會遺失。

---

## Railway 部署配置

### 1. 添加 Volume

在 Railway 項目設置中：

1. 進入 "Volumes" 標籤
2. 添加新 Volume：
   - **Mount Path**: `/data`
   - **Size**: 1GB

### 2. 環境變數

```bash
FLASK_ENV=production
DATA_DIR=/data
SECRET_KEY=your-secret-key-change-this
JWT_SECRET_KEY=your-jwt-secret-key-change-this
```

---

## Docker/Docker Compose 部署

### docker-compose.yml 範例

```yaml
version: '3.8'

services:
  backend:
    build: ./smart-medical-iot/backend
    ports:
      - "5000:5000"
    environment:
      - FLASK_ENV=production
      - DATA_DIR=/data
      - SECRET_KEY=your-secret-key-change-this
      - JWT_SECRET_KEY=your-jwt-secret-key-change-this
    volumes:
      - medical_data:/data  # 持久化卷
    restart: unless-stopped

  frontend:
    build: ./frontend-react
    ports:
      - "3000:80"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  medical_data:  # 定義持久化卷
    driver: local
```

### 啟動

```bash
docker-compose up -d
```

---

## 資料備份建議

### 自動備份腳本

```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_PATH="/data/smart_medical.db"

mkdir -p $BACKUP_DIR
cp $DB_PATH $BACKUP_DIR/smart_medical_$TIMESTAMP.db

# 保留最近 7 天的備份
find $BACKUP_DIR -name "smart_medical_*.db" -mtime +7 -delete

echo "Backup completed: smart_medical_$TIMESTAMP.db"
```

### 設置定時備份（Cron）

```bash
# 每天凌晨 2 點備份
0 2 * * * /path/to/backup.sh
```

---

## 故障排除

### 檢查資料庫位置

登入容器檢查：

```bash
# Zeabur/Railway CLI 或 kubectl
ls -la /data/
```

### 檢查權限

確保應用程式有寫入權限：

```bash
chmod 755 /data
chown -R appuser:appuser /data
```

### 手動初始化資料庫

如果資料庫損壞或需要重置：

```bash
rm /data/smart_medical.db
# 重啟服務，系統會自動重新初始化
```

---

## 遷移到外部資料庫（可選）

對於生產環境，建議使用 PostgreSQL 或 MySQL：

### PostgreSQL 範例

1. 安裝依賴：
```bash
pip install psycopg2-binary
```

2. 修改 `app_sqlite.py`（需要重寫為支援 PostgreSQL）

3. 設置環境變數：
```bash
DATABASE_URL=postgresql://user:password@host:5432/dbname
```

---

## 安全性建議

1. **更改預設密鑰**：絕對不要在生產環境使用預設的 SECRET_KEY 和 JWT_SECRET_KEY
2. **定期備份**：設置自動備份策略
3. **監控磁碟空間**：確保存儲卷有足夠空間
4. **訪問控制**：限制資料庫文件的訪問權限
