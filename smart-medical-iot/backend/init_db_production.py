"""
生產環境資料庫初始化腳本
用於在 Zeabur 等容器環境中自動創建資料庫
"""
import sqlite3
import os
from werkzeug.security import generate_password_hash

# 資料庫路徑 - 與 app_sqlite.py 保持一致
if os.environ.get('FLASK_ENV') == 'production':
    # 使用持久化存儲目錄，避免容器重啟後資料遺失
    data_dir = os.environ.get('DATA_DIR', '/data')
    os.makedirs(data_dir, exist_ok=True)
    DB_PATH = os.path.join(data_dir, 'smart_medical.db')
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), 'smart_medical.db')
DB_PATH = os.environ.get('DATABASE_PATH', DB_PATH)

def init_database(force_reset=False, db_path=None):
    """初始化資料庫

    Args:
        force_reset: 是否強制重置資料庫（預設為 False，保留現有資料）
    """
    global DB_PATH
    if db_path:
        DB_PATH = db_path
    print(f"初始化資料庫: {DB_PATH}")

    # 只在強制重置或資料庫不存在時才創建
    if os.path.exists(DB_PATH):
        if force_reset:
            print("強制重置：刪除舊資料庫...")
            os.remove(DB_PATH)
        else:
            print("資料庫已存在，跳過初始化以保留現有資料")
            print("如需重置資料庫，請使用: python init_db_production.py --reset")
            return False

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # 建立 users 表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            uid TEXT PRIMARY KEY,
            student_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            gender TEXT,
            birth_date TEXT,
            phone TEXT,
            email TEXT,
            emergency_contact TEXT,
            medical_history TEXT,
            allergies TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # 建立 doctors 表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS doctors (
            doctor_id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            department TEXT,
            phone TEXT,
            email TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # 建立 vital_signs 表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS vital_signs (
            vital_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_uid TEXT NOT NULL,
            heart_rate INTEGER,
            blood_pressure_systolic INTEGER,
            blood_pressure_diastolic INTEGER,
            body_temperature REAL,
            spo2 INTEGER,
            respiratory_rate INTEGER,
            blood_glucose INTEGER,
            measured_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_uid) REFERENCES users(uid)
        )
    """)

    # 建立 health_alerts 表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS health_alerts (
            alert_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_uid TEXT NOT NULL,
            alert_type TEXT NOT NULL,
            severity TEXT NOT NULL,
            message TEXT NOT NULL,
            threshold_exceeded REAL,
            resolved INTEGER DEFAULT 0,
            resolved_at TIMESTAMP,
            resolved_by TEXT,
            resolution_notes TEXT,
            rule_id TEXT,
            recommendation TEXT,
            explanation TEXT,
            confidence REAL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_uid) REFERENCES users(uid)
        )
    """)

    # 示範資料：開發環境預設建立；正式環境要設 SEED_DEMO_DATA=1 才建立
    is_production = os.environ.get('FLASK_ENV') == 'production'
    if os.environ.get('SEED_DEMO_DATA', '0' if is_production else '1') != '1':
        conn.commit()
        conn.close()
        print(f"[OK] 資料表建立完成（未建立示範帳號）: {DB_PATH}")
        return True

    # 插入測試使用者
    default_password_hash = generate_password_hash('password123')
    test_users = [
        ('TEST001', 'TEST001', '測試使用者001', 'male', '1990-01-01', '0912345678', 'test001@example.com'),
        ('TEST002', 'TEST002', '測試使用者002', 'female', '1992-05-15', '0923456789', 'test002@example.com'),
        ('TEST003', 'TEST003', '測試使用者003', 'male', '1988-08-20', '0934567890', 'test003@example.com'),
    ]

    for user in test_users:
        try:
            cursor.execute("""
                INSERT INTO users (uid, student_id, name, password_hash, gender, birth_date, phone, email)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (user[0], user[1], user[2], default_password_hash, user[3], user[4], user[5], user[6]))
            print(f"[OK] 創建測試使用者: {user[2]} (學號: {user[1]}, 密碼: password123)")
        except sqlite3.IntegrityError:
            print(f"  使用者已存在: {user[0]}")

    # 插入測試醫生帳號
    password_hash = generate_password_hash('doctor123')
    try:
        cursor.execute("""
            INSERT INTO doctors (username, password_hash, name, department, phone)
            VALUES (?, ?, ?, ?, ?)
        """, ('doctor1', password_hash, '王醫師', '心臟科', '0987654321'))
        print(f"[OK] 創建測試醫生: doctor1 (密碼: doctor123)")
    except sqlite3.IntegrityError:
        print(f"  醫生帳號已存在: doctor1")

    # 插入測試生理數據
    import random
    from datetime import datetime, timedelta

    print("\n[OK] 開始插入測試生理數據...")
    for user_uid in ['TEST001', 'TEST002', 'TEST003']:
        # 為每個使用者插入最近 10 筆數據
        for i in range(10):
            # 生成過去 10 小時內的隨機時間戳
            measured_time = datetime.now() - timedelta(hours=i, minutes=random.randint(0, 59))

            # 生成正常範圍內的生理數據（添加一些隨機變化）
            heart_rate = random.randint(65, 85)
            blood_pressure_sys = random.randint(110, 130)
            blood_pressure_dia = random.randint(70, 85)
            body_temp = round(random.uniform(36.3, 36.9), 1)
            spo2 = random.randint(96, 99)

            try:
                cursor.execute("""
                    INSERT INTO vital_signs
                    (user_uid, heart_rate, blood_pressure_systolic, blood_pressure_diastolic,
                     body_temperature, spo2, measured_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (user_uid, heart_rate, blood_pressure_sys, blood_pressure_dia,
                      body_temp, spo2, measured_time.isoformat()))
            except sqlite3.IntegrityError as e:
                print(f"  插入數據失敗: {e}")

        print(f"[OK] 為使用者 {user_uid} 插入 10 筆測試數據")

    conn.commit()
    conn.close()

    print(f"[OK] 資料庫初始化完成: {DB_PATH}")
    return True

if __name__ == '__main__':
    import sys

    # 檢查命令列參數
    force_reset = '--reset' in sys.argv or '-r' in sys.argv

    if force_reset:
        print("⚠️  警告：即將重置資料庫，所有現有資料將被刪除！")
        confirm = input("確定要繼續嗎？(yes/no): ")
        if confirm.lower() != 'yes':
            print("已取消操作")
            exit(0)

    try:
        result = init_database(force_reset=force_reset)
        if result is False:
            print("\n資料庫已存在，未進行任何更改")
        else:
            print("\n資料庫初始化成功!")
    except Exception as e:
        print(f"\n資料庫初始化失敗: {e}")
        exit(1)
