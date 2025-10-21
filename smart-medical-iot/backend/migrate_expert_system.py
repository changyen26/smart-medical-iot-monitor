"""
資料庫遷移腳本 - 添加專家系統支援欄位

執行此腳本以更新 health_alerts 表，添加專家系統所需的欄位
"""

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'smart_medical.db')

def migrate_database():
    """執行資料庫遷移"""

    print("="*60)
    print("資料庫遷移 - 添加專家系統支援")
    print("="*60)

    if not os.path.exists(DB_PATH):
        print(f"\n❌ 錯誤: 資料庫檔案不存在: {DB_PATH}")
        return False

    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        # 檢查 health_alerts 表的現有欄位
        cursor.execute("PRAGMA table_info(health_alerts)")
        existing_columns = {row[1] for row in cursor.fetchall()}

        print(f"\n✓ 找到資料庫: {DB_PATH}")
        print(f"✓ 現有欄位: {', '.join(existing_columns)}")

        # 定義需要添加的新欄位
        new_columns = {
            'rule_id': ('rule_id TEXT', '規則ID'),
            'recommendation': ('recommendation TEXT', '建議措施'),
            'explanation': ('explanation TEXT', '解釋說明'),
            'confidence': ('confidence REAL DEFAULT 0.7', '信心度')
        }

        added_columns = []

        # 添加新欄位
        for col_name, (col_def, col_desc) in new_columns.items():
            if col_name not in existing_columns:
                try:
                    sql = f"ALTER TABLE health_alerts ADD COLUMN {col_def}"
                    cursor.execute(sql)
                    added_columns.append(f"{col_name} ({col_desc})")
                    print(f"  ✓ 添加欄位: {col_name} - {col_desc}")
                except sqlite3.OperationalError as e:
                    print(f"  ⚠ 欄位 {col_name} 可能已存在: {e}")
            else:
                print(f"  ○ 欄位已存在: {col_name}")

        conn.commit()

        # 驗證欄位已添加
        cursor.execute("PRAGMA table_info(health_alerts)")
        updated_columns = {row[1] for row in cursor.fetchall()}

        print(f"\n✓ 更新後欄位: {', '.join(updated_columns)}")

        if added_columns:
            print(f"\n✓ 成功添加 {len(added_columns)} 個新欄位:")
            for col in added_columns:
                print(f"  - {col}")
        else:
            print(f"\n○ 所有欄位已存在，無需添加")

        # 顯示範例查詢
        print(f"\n範例查詢 SQL:")
        print(f"  SELECT alert_id, alert_type, severity, message,")
        print(f"         rule_id, recommendation, explanation, confidence")
        print(f"  FROM health_alerts;")

        conn.close()

        print(f"\n{'='*60}")
        print(f"✅ 遷移完成！資料庫已準備好使用專家系統")
        print(f"{'='*60}\n")

        return True

    except Exception as e:
        print(f"\n❌ 遷移失敗: {e}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == '__main__':
    success = migrate_database()
    exit(0 if success else 1)
