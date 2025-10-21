"""
快速添加專家系統欄位到 health_alerts 表
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'smart_medical.db')

print("正在添加專家系統欄位...")
print(f"資料庫: {DB_PATH}")

try:
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # 添加新欄位
    columns_to_add = [
        ("rule_id", "TEXT"),
        ("recommendation", "TEXT"),
        ("explanation", "TEXT"),
        ("confidence", "REAL DEFAULT 0.7")
    ]

    for col_name, col_type in columns_to_add:
        try:
            sql = f"ALTER TABLE health_alerts ADD COLUMN {col_name} {col_type}"
            cursor.execute(sql)
            print(f"✓ 成功添加欄位: {col_name}")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower():
                print(f"○ 欄位已存在: {col_name}")
            else:
                print(f"✗ 添加欄位失敗 {col_name}: {e}")

    conn.commit()

    # 驗證
    cursor.execute("PRAGMA table_info(health_alerts)")
    columns = cursor.fetchall()
    print("\n現有欄位:")
    for col in columns:
        print(f"  - {col[1]} ({col[2]})")

    conn.close()
    print("\n✅ 遷移完成！")

except Exception as e:
    print(f"❌ 錯誤: {e}")
    import traceback
    traceback.print_exc()
