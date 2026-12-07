import os
import sys
import importlib

import pytest

BACKEND = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND)


@pytest.fixture
def make_client(tmp_path, monkeypatch):
    """建立乾淨資料庫的測試用 client；可用參數切換展示模式與裝置金鑰。"""
    def _make(demo_mode='0', device_key='test-device-key', admin='0'):
        db = tmp_path / 'test.db'
        monkeypatch.setenv('DATABASE_PATH', str(db))
        monkeypatch.setenv('DEMO_MODE', demo_mode)
        monkeypatch.setenv('DEVICE_API_KEY', device_key)
        monkeypatch.setenv('ENABLE_ADMIN_ENDPOINTS', admin)
        monkeypatch.setenv('SEED_DEMO_DATA', '1')
        monkeypatch.delenv('FLASK_ENV', raising=False)
        import init_db_production
        importlib.reload(init_db_production)
        init_db_production.init_database(db_path=str(db))
        import app_sqlite
        importlib.reload(app_sqlite)
        app_sqlite.app.config['TESTING'] = True
        return app_sqlite.app.test_client()
    return _make


@pytest.fixture
def client(make_client):
    return make_client()


def login_doctor(client):
    r = client.post('/api/token', json={'username': 'doctor1', 'password': 'doctor123'})
    assert r.status_code == 200
    return {'Authorization': 'Bearer ' + r.get_json()['access_token']}


def login_user(client, student_id='TEST001', password='password123'):
    r = client.post('/api/user-login', json={'student_id': student_id, 'password': password})
    assert r.status_code == 200
    return {'Authorization': 'Bearer ' + r.get_json()['access_token']}
