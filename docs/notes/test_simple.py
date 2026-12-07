"""
簡單測試服務器 - 用於驗證 Zeabur 部署
"""
from flask import Flask, jsonify
import os

app = Flask(__name__)

@app.route('/')
def home():
    return jsonify({
        'status': 'ok',
        'message': 'Simple test server is running',
        'port': os.environ.get('PORT', '5000'),
        'flask_env': os.environ.get('FLASK_ENV', 'development')
    })

@app.route('/api/health')
def health():
    return jsonify({
        'status': 'healthy',
        'database': 'not connected (test mode)',
        'type': 'test'
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print(f"Starting test server on port {port}")
    app.run(debug=False, port=port, host='0.0.0.0')
