"""
Zeabur 部署入口點
"""
import os
import sys

# 添加當前目錄到 Python 路徑
sys.path.insert(0, os.path.dirname(__file__))

print("="*50)
print("正在啟動智慧醫療IoT系統...")
print(f"Python 版本: {sys.version}")
print(f"當前目錄: {os.getcwd()}")
print(f"PORT: {os.environ.get('PORT', '未設定')}")
print(f"FLASK_ENV: {os.environ.get('FLASK_ENV', '未設定')}")
print("="*50)

try:
    from app_sqlite import app
    print("✓ 成功導入 app_sqlite")
except Exception as e:
    print(f"✗ 導入 app_sqlite 失敗: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

if __name__ == '__main__':
    try:
        # 從環境變數讀取 PORT
        port = int(os.environ.get('PORT', 5000))

        # 生產環境關閉 debug 模式
        is_production = os.environ.get('FLASK_ENV') == 'production'

        print(f"\n啟動 Flask 服務:")
        print(f"  - 端口: {port}")
        print(f"  - 主機: 0.0.0.0")
        print(f"  - 環境: {'生產' if is_production else '開發'}")
        print(f"  - Debug: {not is_production}")
        print("="*50)

        app.run(debug=not is_production, port=port, host='0.0.0.0')
    except Exception as e:
        print(f"✗ 啟動失敗: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
