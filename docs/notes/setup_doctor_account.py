import sqlite3
import os
from werkzeug.security import generate_password_hash

# 切換到正確目錄
DB_PATH = os.path.join('smart-medical-iot', 'backend', 'smart_medical.db')

print("="*50)
print("設定醫生帳號")
print("="*50)

if not os.path.exists(DB_PATH):
    print(f'❌ 找不到資料庫: {DB_PATH}')
    input("按 Enter 結束...")
    exit(1)

try:
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # 檢查現有醫生
    cursor.execute('SELECT username, name, department FROM doctors')
    doctors = cursor.fetchall()

    print(f'\n目前有 {len(doctors)} 個醫生帳號:')
    for doc in doctors:
        print(f'  - {doc[0]} ({doc[1]}, {doc[2]})')

    # 創建測試醫生帳號
    test_doctors = [
        ('doctor1', 'password123', '張醫師', '心臟內科', '0912345678'),
        ('doctor2', 'password123', '李醫師', '內分泌科', '0923456789'),
        ('admin', 'admin123', '管理員', '總務科', '0934567890')
    ]

    print('\n正在創建/更新測試帳號...\n')

    for username, password, name, dept, phone in test_doctors:
        # 檢查是否存在
        cursor.execute('SELECT username FROM doctors WHERE username = ?', (username,))
        existing = cursor.fetchone()

        if existing:
            # 更新密碼
            password_hash = generate_password_hash(password)
            cursor.execute('''
                UPDATE doctors
                SET password_hash = ?, name = ?, department = ?, phone = ?
                WHERE username = ?
            ''', (password_hash, name, dept, phone, username))
            print(f'✓ 更新: {username} / {password}')
        else:
            # 新增
            password_hash = generate_password_hash(password)
            cursor.execute('''
                INSERT INTO doctors (username, password_hash, name, department, phone)
                VALUES (?, ?, ?, ?, ?)
            ''', (username, password_hash, name, dept, phone))
            print(f'✓ 新增: {username} / {password}')

    conn.commit()
    conn.close()

    print('\n' + '='*50)
    print('✅ 醫生帳號設定完成！')
    print('='*50)
    print('\n可用的醫生帳號:')
    print('  1. 帳號: doctor1  密碼: password123')
    print('  2. 帳號: doctor2  密碼: password123')
    print('  3. 帳號: admin    密碼: admin123')
    print('\n測試網址: http://localhost:3000')
    print('='*50)

except Exception as e:
    print(f'❌ 錯誤: {e}')

input('\n按 Enter 結束...')
