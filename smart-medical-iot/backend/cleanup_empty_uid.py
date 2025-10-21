#!/usr/bin/env python3
"""清除空 UID 的使用者記錄"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'smart_medical.db')

def cleanup_empty_uid():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # 查看所有使用者
    cursor.execute("SELECT uid, name FROM users")
    users = cursor.fetchall()
    print(f"總共 {len(users)} 個使用者:")
    for uid, name in users:
        print(f"  UID: [{uid}], Name: {name}")

    # 刪除空 UID 的記錄
    cursor.execute("DELETE FROM users WHERE uid = '' OR uid IS NULL")
    deleted = cursor.rowcount
    conn.commit()

    print(f"\n已刪除 {deleted} 筆空UID的記錄")

    # 再次查看
    cursor.execute("SELECT COUNT(*) FROM users")
    remaining = cursor.fetchone()[0]
    print(f"剩餘使用者數量: {remaining}")

    conn.close()

if __name__ == '__main__':
    cleanup_empty_uid()
