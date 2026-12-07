"""API 權限與輸入檢查測試。"""
from conftest import login_doctor, login_user

VITALS = {'user_uid': 'TEST001', 'heart_rate': 72, 'blood_pressure_systolic': 118,
          'blood_pressure_diastolic': 76, 'body_temperature': 36.6, 'spo2': 98}


def test_health_hides_internal_details(client):
    data = client.get('/api/health').get_json()
    assert data['status'] == 'healthy'
    assert 'db_path' not in data and 'tables' not in data


def test_patient_data_requires_login(client):
    for url in ['/api/vital-signs/TEST001', '/api/alerts/TEST001',
                '/api/statistics/TEST001', '/api/users/TEST001']:
        assert client.get(url).status_code == 401, url


def test_user_list_is_doctor_only(client):
    assert client.get('/api/users').status_code == 401
    assert client.get('/api/users', headers=login_user(client)).status_code == 403
    r = client.get('/api/users', headers=login_doctor(client))
    assert r.status_code == 200
    assert all('password_hash' not in u for u in r.get_json())


def test_patient_sees_only_own_data(client):
    headers = login_user(client, 'TEST001')
    assert client.get('/api/vital-signs/TEST001', headers=headers).status_code == 200
    assert client.get('/api/vital-signs/TEST002', headers=headers).status_code == 403
    assert client.put('/api/users/TEST002', json={'name': 'x'}, headers=headers).status_code == 403


def test_doctor_sees_any_patient(client):
    headers = login_doctor(client)
    r = client.get('/api/vital-signs/TEST002?limit=5', headers=headers)
    assert r.status_code == 200 and len(r.get_json()) == 5


def test_login_never_returns_password_hash(client):
    r = client.post('/api/user-login', json={'student_id': 'TEST001', 'password': 'password123'})
    body = r.get_json()
    assert 'password_hash' not in body['user'] and body['access_token']
    r = client.post('/api/rfid-login', json={'uid': 'TEST001'})
    assert r.status_code == 200 and 'password_hash' not in r.get_json()['user']


def test_wrong_password_rejected(client):
    r = client.post('/api/token', json={'username': 'doctor1', 'password': 'nope'})
    assert r.status_code == 401


def test_device_upload_needs_key_outside_demo_mode(client):
    assert client.post('/api/iot/data', json=VITALS).status_code == 401
    r = client.post('/api/iot/data', json=VITALS, headers={'X-Device-Key': 'wrong'})
    assert r.status_code == 401
    r = client.post('/api/iot/data', json=VITALS, headers={'X-Device-Key': 'test-device-key'})
    assert r.status_code == 201


def test_demo_mode_allows_simulator(make_client):
    c = make_client(demo_mode='1')
    assert c.post('/api/vital-signs', json=VITALS).status_code == 201


def test_vitals_validation(client):
    headers = {'X-Device-Key': 'test-device-key'}
    bad = dict(VITALS, heart_rate=999)
    assert client.post('/api/vital-signs', json=bad, headers=headers).status_code == 400
    bad = dict(VITALS, spo2='98')
    assert client.post('/api/vital-signs', json=bad, headers=headers).status_code == 400
    unknown = dict(VITALS, user_uid='NOPE')
    assert client.post('/api/vital-signs', json=unknown, headers=headers).status_code == 404


def test_expert_system_creates_alert_for_abnormal_vitals(client):
    headers = {'X-Device-Key': 'test-device-key'}
    abnormal = dict(VITALS, heart_rate=150, blood_pressure_systolic=185, spo2=88)
    r = client.post('/api/vital-signs', json=abnormal, headers=headers)
    assert r.status_code == 201 and r.get_json()['alerts_generated'] >= 1
    alerts = client.get('/api/alerts/TEST001', headers=login_doctor(client)).get_json()
    assert len(alerts) >= 1


def test_resolve_alert_is_doctor_only(client):
    client.post('/api/vital-signs', json=dict(VITALS, heart_rate=150),
                headers={'X-Device-Key': 'test-device-key'})
    doctor = login_doctor(client)
    alert_id = client.get('/api/alerts/TEST001', headers=doctor).get_json()[0]['alert_id']
    url = f'/api/alerts/{alert_id}/resolve'
    assert client.put(url, json={'notes': 'x'}, headers=login_user(client)).status_code == 403
    assert client.put(url, json={'notes': 'ok'}, headers=doctor).status_code == 200


def test_doctor_registration_locked_after_first(client):
    new = {'username': 'doc2', 'password': 'longenough1', 'name': '新醫師', 'department': '內科'}
    assert client.post('/api/register-doctor', json=new).status_code == 403
    assert client.post('/api/register-doctor', json=new, headers=login_doctor(client)).status_code == 201


def test_registration_rejects_short_password(client):
    r = client.post('/api/users', json={'uid': 'CARD9', 'name': 'A', 'password': '123'})
    assert r.status_code == 400


def test_admin_endpoints_off_by_default(client):
    assert client.post('/api/init-database').status_code == 404
    assert client.post('/api/cleanup-empty-uid').status_code == 404
