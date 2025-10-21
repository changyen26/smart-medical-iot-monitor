-- 添加專家系統所需的欄位到 health_alerts 表
-- 如果欄位已存在會產生錯誤，可以忽略

ALTER TABLE health_alerts ADD COLUMN rule_id TEXT;
ALTER TABLE health_alerts ADD COLUMN recommendation TEXT;
ALTER TABLE health_alerts ADD COLUMN explanation TEXT;
ALTER TABLE health_alerts ADD COLUMN confidence REAL DEFAULT 0.7;
