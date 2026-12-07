import sqlite3

conn = sqlite3.connect('smart-medical-iot/backend/smart_medical.db')
cursor = conn.cursor()

cursor.execute("SELECT uid, name FROM users")
users = cursor.fetchall()
print(f"總共 {len(users)} 個使用者:")
for uid, name in users:
    print(f"  UID: [{uid}], Name: {name}")

cursor.execute("DELETE FROM users WHERE uid = '' OR uid IS NULL")
deleted = cursor.rowcount
conn.commit()

print(f"\n已刪除 {deleted} 筆空UID的記錄")

cursor.execute("SELECT COUNT(*) FROM users")
remaining = cursor.fetchone()[0]
print(f"剩餘使用者數量: {remaining}")

conn.close()
print("\n清理完成！")
