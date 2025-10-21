"""
Zeabur 部署入口點
"""
from app_sqlite import app
import os

if __name__ == '__main__':
    # 從環境變數讀取 PORT
    port = int(os.environ.get('PORT', 5000))

    # 生產環境關閉 debug 模式
    is_production = os.environ.get('FLASK_ENV') == 'production'

    print(f"啟動服務於端口: {port}")
    print(f"環境: {'生產' if is_production else '開發'}")

    app.run(debug=not is_production, port=port, host='0.0.0.0')
