"""
智慧醫療IoT系統 - SQLite 版本 (整合專家系統)
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import (JWTManager, create_access_token, get_jwt,
                                get_jwt_identity, verify_jwt_in_request)
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta, timezone
from functools import wraps
import hmac
import secrets
import sqlite3
import os

# 引入專家系統
from expert_system import MedicalExpertSystem

app = Flask(__name__)

IS_PRODUCTION = os.environ.get('FLASK_ENV') == 'production'


def _secret(name):
    """讀取密鑰：正式環境沒設定就拒絕啟動；開發環境每次啟動隨機產生。"""
    value = os.environ.get(name)
    if value:
        return value
    if IS_PRODUCTION:
        raise RuntimeError(f'{name} must be set in production')
    return secrets.token_hex(32)


app.config['SECRET_KEY'] = _secret('SECRET_KEY')
app.config['JWT_SECRET_KEY'] = _secret('JWT_SECRET_KEY')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=1)

# IoT 裝置上傳用的金鑰（放在 X-Device-Key 標頭）
DEVICE_API_KEY = os.environ.get('DEVICE_API_KEY', '')
# 展示模式：瀏覽器裡的 IoT 模擬器不用金鑰就能上傳。開發預設開、正式預設關
DEMO_MODE = os.environ.get('DEMO_MODE', '0' if IS_PRODUCTION else '1') == '1'
# 初始化／清理資料庫這類維護端點，預設關閉（回 404）
ENABLE_ADMIN_ENDPOINTS = os.environ.get('ENABLE_ADMIN_ENDPOINTS') == '1'
MIN_PASSWORD_LENGTH = 8

# 初始化擴展
# 允許來自 React 開發伺服器和部署的請求
_default_origins = "http://localhost:3000,http://127.0.0.1:3000"
CORS(app, resources={
    r"/api/*": {
        "origins": [o.strip() for o in os.environ.get('CORS_ORIGINS', _default_origins).split(',') if o.strip()],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True
    }
})
jwt = JWTManager(app)

# SQLite 資料庫路徑
# 使用持久化存儲目錄，避免容器重啟後資料遺失
if os.environ.get('FLASK_ENV') == 'production':
    # 優先使用環境變數指定的資料庫路徑
    # Zeabur/Railway 等平台可設定 DATA_DIR 環境變數指向持久化卷
    data_dir = os.environ.get('DATA_DIR', '/data')
    # 確保目錄存在
    os.makedirs(data_dir, exist_ok=True)
    DB_PATH = os.path.join(data_dir, 'smart_medical.db')
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), 'smart_medical.db')
DB_PATH = os.environ.get('DATABASE_PATH', DB_PATH)

# 初始化專家系統
expert_system = MedicalExpertSystem()

# 台北時區 (UTC+8)
TAIPEI_TZ = timezone(timedelta(hours=8))

# 待註冊的 RFID UID 列表 (記憶體暫存)
pending_registrations = {}

# 自動初始化資料庫 (在模組導入時執行)
def init_db_on_startup():
    """啟動時初始化資料庫"""
    if not os.path.exists(DB_PATH):
        print(f"\n⚠ 資料庫不存在，正在自動建立...")
        print(f"資料庫路徑: {DB_PATH}")

        # 生產環境直接調用初始化函數
        if os.environ.get('FLASK_ENV') == 'production':
            try:
                from init_db_production import init_database
                init_database()
                print("✓ 生產環境資料庫建立成功")
            except Exception as e:
                print(f"✗ 資料庫建立失敗: {e}")
                import traceback
                traceback.print_exc()
        else:
            # 本地開發環境執行腳本
            import subprocess
            result = subprocess.run(['python', 'init_db_production.py'],
                                  capture_output=True, text=True, cwd=os.path.dirname(__file__))
            if result.returncode == 0:
                print("✓ 資料庫建立成功")
            else:
                print(f"✗ 資料庫建立失敗")
                print(result.stderr)

# 在生產環境中自動初始化
if os.environ.get('FLASK_ENV') == 'production':
    init_db_on_startup()

def get_taipei_time():
    """取得台北時間"""
    return datetime.now(TAIPEI_TZ)

def log_with_time(message):
    """輸出帶有台北時間戳記的 LOG"""
    timestamp = get_taipei_time().strftime('%Y-%m-%d %H:%M:%S')
    print(f"[{timestamp}] {message}")

def get_db_connection():
    """建立 SQLite 連線"""
    conn = sqlite3.connect(DB_PATH, timeout=10.0)  # 增加 timeout
    conn.row_factory = sqlite3.Row
    # 啟用 WAL 模式以改善併發性能
    conn.execute('PRAGMA journal_mode=WAL')
    return conn

def dict_from_row(row):
    """將 SQLite Row 轉換為字典"""
    return dict(zip(row.keys(), row)) if row else None

# ========== 權限與共用工具 ==========

SENSITIVE_FIELDS = {'password_hash'}


def public_user(user_dict):
    """回給前端的使用者資料，一律拿掉密碼雜湊。"""
    if not user_dict:
        return None
    return {k: v for k, v in user_dict.items() if k not in SENSITIVE_FIELDS}


def issue_token(role, subject):
    return create_access_token(identity=str(subject), additional_claims={'role': role})


def current_principal():
    """回傳 (角色, 身分)；沒帶或帶了無效的 token 回 (None, None)。"""
    try:
        verify_jwt_in_request(optional=True)
    except Exception:
        return None, None
    identity = get_jwt_identity()
    if not identity:
        return None, None
    return get_jwt().get('role'), identity


def require_role(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            role, _ = current_principal()
            if role is None:
                return jsonify({'error': 'Authentication required'}), 401
            if role not in roles:
                return jsonify({'error': 'Forbidden'}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def require_self_or_doctor(fn):
    """病患只能看自己的資料，醫生可以看所有病患。路由參數名稱必須是 uid。"""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        role, identity = current_principal()
        if role is None:
            return jsonify({'error': 'Authentication required'}), 401
        if role == 'doctor' or (role == 'user' and identity == kwargs.get('uid')):
            return fn(*args, **kwargs)
        return jsonify({'error': 'Forbidden'}), 403
    return wrapper


def device_authorized():
    """IoT 上傳：帶正確的 X-Device-Key，或展示模式，或已登入的醫生。"""
    key = request.headers.get('X-Device-Key', '')
    if DEVICE_API_KEY and key and hmac.compare_digest(key, DEVICE_API_KEY):
        return True
    if DEMO_MODE:
        return True
    role, _ = current_principal()
    return role == 'doctor'


def require_device(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not device_authorized():
            return jsonify({'error': 'Device key required'}), 401
        return fn(*args, **kwargs)
    return wrapper


def admin_endpoint(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not ENABLE_ADMIN_ENDPOINTS:
            return jsonify({'error': 'Not found'}), 404
        role, _ = current_principal()
        if role != 'doctor':
            return jsonify({'error': 'Forbidden'}), 403
        return fn(*args, **kwargs)
    return wrapper


def server_error(e):
    """記錄詳細錯誤，對外只回通用訊息。"""
    log_with_time(f"伺服器錯誤: {e!r}")
    return jsonify({'error': 'Internal server error'}), 500


VITAL_RANGES = {
    'heart_rate': (20, 250),
    'blood_pressure_systolic': (50, 260),
    'blood_pressure_diastolic': (30, 180),
    'body_temperature': (30.0, 45.0),
    'spo2': (50, 100),
}


def validate_vitals(values):
    """檢查生理數值型別與合理範圍；回傳錯誤訊息或 None。"""
    for field, (low, high) in VITAL_RANGES.items():
        v = values.get(field)
        if v is None:
            continue
        if isinstance(v, bool) or not isinstance(v, (int, float)):
            return f'{field} must be a number'
        if not (low <= v <= high):
            return f'{field} out of range ({low}-{high})'
    return None


def user_exists(cursor, uid):
    cursor.execute("SELECT 1 FROM users WHERE uid = ?", (uid,))
    return cursor.fetchone() is not None

# API 路由

@app.route('/api/health', methods=['GET'])
def health_check():
    """健康檢查"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # 檢查資料庫表是否存在
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [row[0] for row in cursor.fetchall()]

        # 統計數據
        stats = {}
        if 'users' in tables:
            cursor.execute("SELECT COUNT(*) FROM users")
            stats['users_count'] = cursor.fetchone()[0]
        if 'doctors' in tables:
            cursor.execute("SELECT COUNT(*) FROM doctors")
            stats['doctors_count'] = cursor.fetchone()[0]
        if 'vital_signs' in tables:
            cursor.execute("SELECT COUNT(*) FROM vital_signs")
            stats['vital_signs_count'] = cursor.fetchone()[0]

        conn.close()

        return jsonify({
            'status': 'healthy',
            'database': 'connected',
            'type': 'sqlite',
            'stats': stats
        })
    except Exception as e:
        return server_error(e)

@app.route('/api/init-database', methods=['POST'])
@admin_endpoint
def init_database_endpoint():
    """手動初始化資料庫（緊急修復用）"""
    try:
        import traceback

        log_with_time("開始手動初始化資料庫...")

        # 檢查資料庫是否已存在
        if os.path.exists(DB_PATH):
            log_with_time(f"資料庫已存在於: {DB_PATH}")

            # 檢查表結構
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
            existing_tables = [row[0] for row in cursor.fetchall()]
            conn.close()

            if len(existing_tables) > 0:
                return jsonify({
                    'status': 'already_initialized',
                    'message': 'Database already has tables',
                    'tables': existing_tables
                }), 200

        # 執行初始化
        try:
            from init_db_production import init_database
            init_database()
            log_with_time("✓ 資料庫初始化成功")

            return jsonify({
                'status': 'success',
                'message': 'Database initialized successfully'
            }), 201

        except Exception as init_error:
            log_with_time(f"✗ 資料庫初始化失敗: {init_error}")
            return server_error(init_error)

    except Exception as e:
        import traceback
        log_with_time(f"初始化端點錯誤: {e}")
        return server_error(e)

@app.route('/api/cleanup-empty-uid', methods=['POST'])
@admin_endpoint
def cleanup_empty_uid():
    """清除空 UID 的使用者記錄（管理用）"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # 刪除空 UID 的記錄
        cursor.execute("DELETE FROM users WHERE uid = '' OR uid IS NULL")
        deleted = cursor.rowcount
        conn.commit()
        conn.close()

        log_with_time(f"清除了 {deleted} 筆空UID的記錄")
        return jsonify({'message': f'Deleted {deleted} empty UID records', 'deleted_count': deleted}), 200
    except Exception as e:
        log_with_time(f"清除空UID錯誤: {e}")
        return server_error(e)

@app.route('/api/check-uid/<uid>', methods=['GET'])
@require_device
def check_uid(uid):
    """
    檢查 UID 是否已註冊 (專為 IoT 裝置設計)

    回傳格式:
    - 已註冊: {"registered": true, "user": {...}}
    - 未註冊: {"registered": false, "uid": "xxx", "message": "User not found"}
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM users WHERE uid = ?", (uid,))
        user = cursor.fetchone()
        conn.close()

        if user:
            user_dict = dict_from_row(user)
            log_with_time(f"IoT 裝置查詢 UID: {uid} - 已註冊 ({user_dict.get('name')})")

            # 從待註冊列表移除（如果存在）
            if uid in pending_registrations:
                del pending_registrations[uid]

            return jsonify({
                'registered': True,
                'user': {
                    'uid': user_dict['uid'],
                    'name': user_dict['name'],
                    'gender': user_dict.get('gender'),
                    'birth_date': user_dict.get('birth_date')
                }
            }), 200
        else:
            log_with_time(f"IoT 裝置查詢 UID: {uid} - 未註冊")

            # 加入待註冊列表
            pending_registrations[uid] = get_taipei_time()

            return jsonify({
                'registered': False,
                'uid': uid,
                'message': 'User not found. Please register this UID first.',
                'registration_url': f'/api/users'
            }), 404

    except Exception as e:
        log_with_time(f"檢查 UID 錯誤: {e}")
        return server_error(e)

@app.route('/api/pending-registrations', methods=['GET'])
@require_device
def get_pending_registrations():
    """取得待註冊的 RFID 列表 (供前端輪詢)"""
    try:
        # 清理超過 5 分鐘的待註冊記錄
        current_time = get_taipei_time()
        expired_uids = [
            uid for uid, timestamp in pending_registrations.items()
            if (current_time - timestamp).total_seconds() > 300
        ]
        for uid in expired_uids:
            del pending_registrations[uid]
            log_with_time(f"清理過期待註冊 UID: {uid}")

        # 返回待註冊列表
        result = [{'uid': uid, 'timestamp': timestamp.isoformat()}
                  for uid, timestamp in pending_registrations.items()]

        return jsonify(result), 200
    except Exception as e:
        log_with_time(f"取得待註冊列表錯誤: {e}")
        return server_error(e)

@app.route('/api/rfid-login', methods=['POST'])
def rfid_login():
    """刷卡登入：卡片 UID 已註冊就發 token（展示用設計：卡片即身分）。"""
    try:
        uid = ((request.get_json(silent=True) or {}).get('uid') or '').strip()
        if not uid:
            return jsonify({'error': 'uid is required'}), 400
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE uid = ?", (uid,))
        user = cursor.fetchone()
        conn.close()
        if not user:
            pending_registrations[uid] = get_taipei_time()
            return jsonify({'error': 'User not found', 'uid': uid, 'needs_registration': True}), 404
        pending_registrations.pop(uid, None)
        return jsonify({'user': public_user(dict_from_row(user)),
                        'access_token': issue_token('user', uid)}), 200
    except Exception as e:
        return server_error(e)


@app.route('/api/users/<uid>', methods=['GET', 'PUT'])
@require_self_or_doctor
def user_operations(uid):
    """取得或更新使用者資訊"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        if request.method == 'GET':
            cursor.execute("SELECT * FROM users WHERE uid = ?", (uid,))
            user = cursor.fetchone()

            if user:
                user_dict = dict_from_row(user)
                conn.close()

                # 如果使用者已存在,從待註冊列表中移除
                if uid in pending_registrations:
                    del pending_registrations[uid]
                    log_with_time(f"UID {uid} 已註冊,從待註冊列表移除")

                return jsonify(public_user(user_dict))
            else:
                conn.close()
                return jsonify({'error': 'User not found', 'uid': uid}), 404

        elif request.method == 'PUT':
            data = request.get_json(silent=True) or {}
            log_with_time(f"更新使用者資料 - UID: {uid}")

            # 檢查使用者是否存在
            cursor.execute("SELECT uid FROM users WHERE uid = ?", (uid,))
            if not cursor.fetchone():
                conn.close()
                return jsonify({'error': 'User not found'}), 404

            # 更新使用者資料
            cursor.execute("""
                UPDATE users
                SET name = ?,
                    gender = ?,
                    birth_date = ?,
                    phone = ?,
                    email = ?,
                    emergency_contact = ?,
                    medical_history = ?,
                    allergies = ?
                WHERE uid = ?
            """, (
                data.get('name'),
                data.get('gender'),
                data.get('birth_date'),
                data.get('phone'),
                data.get('email'),
                data.get('emergency_contact'),
                data.get('medical_history'),
                data.get('allergies'),
                uid
            ))
            conn.commit()

            # 取得更新後的使用者資料
            cursor.execute("SELECT * FROM users WHERE uid = ?", (uid,))
            updated_user = dict_from_row(cursor.fetchone())
            conn.close()

            log_with_time(f"使用者資料更新成功 - UID: {uid}")
            return jsonify(public_user(updated_user)), 200

    except Exception as e:
        log_with_time(f"使用者操作錯誤: {e}")
        return server_error(e)

@app.route('/api/users', methods=['GET', 'POST'])
def users():
    """使用者列表或建立使用者"""
    conn = None
    try:
        if request.method == 'POST':
            data = request.get_json(silent=True) or {}
            uid = (data.get('uid') or '').strip()
            student_id = (data.get('student_id') or uid).strip()  # 預設使用 UID 作為學號
            name = (data.get('name') or '').strip()
            password = data.get('password')
            if password is None:
                # 刷卡自動建立的帳號：給隨機密碼，只能刷卡登入，之後可再設定
                password = secrets.token_urlsafe(16)
            elif len(password) < MIN_PASSWORD_LENGTH:
                return jsonify({'error': f'Password must be at least {MIN_PASSWORD_LENGTH} characters'}), 400

            log_with_time(f"使用者註冊請求 - UID: {uid}, 學號: {student_id}, 姓名: {name}")

            # 驗證必填欄位
            if not uid or not name or not student_id:
                log_with_time(f"註冊失敗 - UID、學號或姓名為空")
                return jsonify({'error': 'UID, student_id and name are required'}), 400

            conn = get_db_connection()
            cursor = conn.cursor()

            # 檢查 UID 是否已存在
            cursor.execute("SELECT uid FROM users WHERE uid = ?", (uid,))
            if cursor.fetchone():
                log_with_time(f"註冊失敗 - UID 已存在: {uid}")
                return jsonify({'error': 'UID already exists'}), 400

            # 檢查學號是否已存在
            cursor.execute("SELECT student_id FROM users WHERE student_id = ?", (student_id,))
            if cursor.fetchone():
                log_with_time(f"註冊失敗 - 學號已存在: {student_id}")
                return jsonify({'error': 'Student ID already exists'}), 400

            # 生成密碼 hash
            password_hash = generate_password_hash(password)

            cursor.execute("""
                INSERT INTO users (uid, student_id, name, password_hash, gender, birth_date, phone, email)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                uid,
                student_id,
                name,
                password_hash,
                data.get('gender', 'male'),
                data.get('birth_date'),
                data.get('phone'),
                data.get('email')
            ))
            conn.commit()

            log_with_time(f"使用者註冊成功 - UID: {uid}, 學號: {student_id}")

            # 從待註冊列表移除（如果存在）
            if uid in pending_registrations:
                del pending_registrations[uid]
                log_with_time(f"已從待註冊列表移除: {uid}")

            return jsonify({'message': 'User registered successfully', 'uid': uid}), 201

        # GET - 返回所有使用者（只有醫生可以看）
        role, _ = current_principal()
        if role != 'doctor':
            return jsonify({'error': 'Forbidden' if role else 'Authentication required'}), 403 if role else 401
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users")
        users = [public_user(dict_from_row(row)) for row in cursor.fetchall()]
        return jsonify(users)

    except Exception as e:
        log_with_time(f"使用者API錯誤: {e}")
        return server_error(e)

    finally:
        # 確保連線總是被關閉
        if conn:
            conn.close()

@app.route('/api/token', methods=['POST'])
def login():
    """醫生登入"""
    try:
        data = request.get_json(silent=True) or {}
        username = data.get('username')
        password = data.get('password') or ''

        log_with_time(f"登入嘗試 - 使用者: {username}")

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM doctors WHERE username = ?", (username,))
        doctor = cursor.fetchone()
        conn.close()

        if doctor:
            doctor_dict = dict_from_row(doctor)
            log_with_time(f"找到醫生: {doctor_dict.get('name')}")

            is_valid = check_password_hash(doctor_dict['password_hash'], password)
            log_with_time(f"密碼驗證: {'✓ 通過' if is_valid else '✗ 失敗'}")

            if is_valid:
                access_token = issue_token('doctor', username)
                log_with_time(f"登入成功 - Token 已發放")
                return jsonify({
                    'access_token': access_token,
                    'doctor': {
                        'username': username,
                        'name': doctor_dict['name'],
                        'department': doctor_dict['department']
                    }
                })
        else:
            log_with_time(f"錯誤 - 找不到使用者: {username}")

        log_with_time(f"登入失敗 - Invalid credentials")
        return jsonify({'error': 'Invalid credentials'}), 401

    except Exception as e:
        log_with_time(f"登入錯誤: {e}")
        return server_error(e)

@app.route('/api/user-login', methods=['POST'])
def user_login():
    """使用者學號密碼登入"""
    try:
        data = request.get_json(silent=True) or {}
        student_id = data.get('student_id')
        password = data.get('password')

        log_with_time(f"使用者登入嘗試 - 學號: {student_id}")

        if not student_id or not password:
            return jsonify({'error': '請輸入學號和密碼'}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM users WHERE student_id = ?", (student_id,))
        user = cursor.fetchone()
        conn.close()

        if user:
            user_dict = dict_from_row(user)
            log_with_time(f"找到使用者: {user_dict.get('name')}")

            is_valid = check_password_hash(user_dict['password_hash'], password)
            log_with_time(f"密碼驗證: {'✓ 通過' if is_valid else '✗ 失敗'}")

            if is_valid:
                log_with_time(f"使用者登入成功: {user_dict['uid']}")
                return jsonify({'user': public_user(user_dict),
                                'access_token': issue_token('user', user_dict['uid'])}), 200
        else:
            log_with_time(f"錯誤 - 找不到學號: {student_id}")

        log_with_time(f"登入失敗 - 學號或密碼錯誤")
        return jsonify({'error': '學號或密碼錯誤'}), 401

    except Exception as e:
        log_with_time(f"使用者登入錯誤: {e}")
        return server_error(e)

@app.route('/api/register-doctor', methods=['POST'])
def register_doctor():
    """註冊醫生：系統還沒有任何醫生時可自行註冊第一位，之後只能由已登入的醫生新增。"""
    try:
        data = request.get_json(silent=True) or {}
        username = (data.get('username') or '').strip()
        password = data.get('password') or ''
        name = (data.get('name') or '').strip()
        department = data.get('department')

        if not username or not name:
            return jsonify({'error': 'username and name are required'}), 400
        if len(password) < MIN_PASSWORD_LENGTH:
            return jsonify({'error': f'Password must be at least {MIN_PASSWORD_LENGTH} characters'}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("SELECT COUNT(*) FROM doctors")
        has_doctors = cursor.fetchone()[0] > 0
        role, _ = current_principal()
        if has_doctors and role != 'doctor':
            conn.close()
            return jsonify({'error': 'Only a signed-in doctor can add doctors'}), 403

        # 檢查是否已存在
        cursor.execute("SELECT * FROM doctors WHERE username = ?", (username,))
        if cursor.fetchone():
            conn.close()
            return jsonify({'error': 'Username already exists'}), 400

        # 建立新醫生
        password_hash = generate_password_hash(password)
        cursor.execute("""
            INSERT INTO doctors (username, password_hash, name, department, phone)
            VALUES (?, ?, ?, ?, ?)
        """, (username, password_hash, name, department, data.get('phone', '')))

        conn.commit()
        conn.close()

        return jsonify({'message': 'Doctor registered successfully'}), 201

    except Exception as e:
        return server_error(e)

@app.route('/api/vital-signs/<uid>', methods=['GET'])
@require_self_or_doctor
def get_vital_signs(uid):
    """取得生理數據"""
    try:
        limit = max(1, min(request.args.get('limit', 30, type=int) or 30, 500))
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT * FROM vital_signs
            WHERE user_uid = ?
            ORDER BY measured_at DESC
            LIMIT ?
        """, (uid, limit))

        vital_signs = []
        for row in cursor.fetchall():
            data = dict_from_row(row)
            # 轉換欄位名稱給前端使用
            vital_signs.append({
                'vital_id': data.get('vital_id'),
                'user_uid': data.get('user_uid'),
                'hr': data.get('heart_rate'),  # heart_rate -> hr
                'sys': data.get('blood_pressure_systolic'),  # -> sys
                'dia': data.get('blood_pressure_diastolic'),  # -> dia
                'temp': data.get('body_temperature'),  # -> temp
                'spo2': data.get('spo2'),
                'measured_at': data.get('measured_at'),
                'created_at': data.get('created_at'),
                # 保留原始欄位名稱以便相容
                'heart_rate': data.get('heart_rate'),
                'blood_pressure_systolic': data.get('blood_pressure_systolic'),
                'blood_pressure_diastolic': data.get('blood_pressure_diastolic'),
                'body_temperature': data.get('body_temperature')
            })
        conn.close()
        return jsonify(vital_signs)

    except Exception as e:
        return server_error(e)

@app.route('/api/vital-signs', methods=['POST'])
@require_device
def create_vital_signs():
    """記錄生理數據"""
    conn = None
    try:
        data = request.get_json(silent=True) or {}
        if not data.get('user_uid'):
            return jsonify({'error': 'user_uid is required'}), 400
        error = validate_vitals(data)
        if error:
            return jsonify({'error': error}), 400
        conn = get_db_connection()
        cursor = conn.cursor()
        if not user_exists(cursor, data['user_uid']):
            return jsonify({'error': 'Unknown user_uid'}), 404

        cursor.execute("""
            INSERT INTO vital_signs
            (user_uid, heart_rate, blood_pressure_systolic, blood_pressure_diastolic,
             body_temperature, spo2, measured_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get('user_uid'),
            data.get('heart_rate'),
            data.get('blood_pressure_systolic'),
            data.get('blood_pressure_diastolic'),
            data.get('body_temperature'),
            data.get('spo2'),
            data.get('measured_at', get_taipei_time().isoformat())
        ))

        conn.commit()
        vital_id = cursor.lastrowid

        # ========== 使用專家系統進行智能分析 ==========
        alerts = []
        try:
            # 準備當前數據
            current_data = {
                'hr': data.get('heart_rate'),
                'sys': data.get('blood_pressure_systolic'),
                'dia': data.get('blood_pressure_diastolic'),
                'temp': data.get('body_temperature'),
                'spo2': data.get('spo2')
            }

            # 獲取歷史數據用於趨勢分析
            cursor.execute("""
                SELECT heart_rate as hr, blood_pressure_systolic as sys,
                       blood_pressure_diastolic as dia, body_temperature as temp,
                       spo2
                FROM vital_signs
                WHERE user_uid = ?
                ORDER BY measured_at DESC
                LIMIT 10
            """, (data.get('user_uid'),))

            history_data = []
            for row in cursor.fetchall():
                row_dict = dict_from_row(row)
                if row_dict:
                    history_data.append(row_dict)

            # 調用專家系統分析
            alerts = expert_system.analyze(
                current_data=current_data,
                history_data=history_data if len(history_data) > 1 else None
            )

            # 將專家系統產生的警報儲存到資料庫
            for alert in alerts:
                cursor.execute("""
                    INSERT INTO health_alerts
                    (user_uid, alert_type, severity, message, threshold_exceeded,
                     rule_id, recommendation, explanation, confidence)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    data.get('user_uid'),
                    alert['alert_type'],
                    alert['severity'],
                    alert['message'],
                    None,  # threshold_exceeded (保留舊欄位)
                    alert['rule_id'],
                    alert['recommendation'],
                    alert['explanation'],
                    alert['confidence']
                ))

            conn.commit()

        except Exception as e:
            log_with_time(f"專家系統分析錯誤: {e}")
            # 如果專家系統失敗，不影響數據儲存
            pass

        return jsonify({'id': vital_id, 'user_uid': data['user_uid'], 'alerts_generated': len(alerts)}), 201

    except Exception as e:
        log_with_time(f"記錄生理數據錯誤: {e}")
        return server_error(e)

    finally:
        # 確保連線總是被關閉
        if conn:
            conn.close()

@app.route('/api/statistics/<uid>', methods=['GET'])
@require_self_or_doctor
def get_statistics(uid):
    """取得統計資料"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # 計算統計資料
        cursor.execute("""
            SELECT
                AVG(heart_rate) as avg_heart_rate,
                AVG(blood_pressure_systolic) as avg_bp_sys,
                AVG(blood_pressure_diastolic) as avg_bp_dia,
                AVG(body_temperature) as avg_temperature,
                COUNT(*) as total_measurements
            FROM vital_signs
            WHERE user_uid = ?
            AND measured_at >= datetime('now', '-30 days')
        """, (uid,))

        stats = dict_from_row(cursor.fetchone())

        # 計算警報數量
        cursor.execute("""
            SELECT COUNT(*) as alert_count
            FROM health_alerts
            WHERE user_uid = ?
            AND resolved = 0
        """, (uid,))

        alert_count = cursor.fetchone()[0]
        conn.close()

        result = {
            'avg_heart_rate': int(stats['avg_heart_rate']) if stats['avg_heart_rate'] else 0,
            'avg_blood_pressure': f"{int(stats['avg_bp_sys']) if stats['avg_bp_sys'] else 0}/{int(stats['avg_bp_dia']) if stats['avg_bp_dia'] else 0}",
            'avg_temperature': float(stats['avg_temperature']) if stats['avg_temperature'] else 0,
            'total_measurements': stats['total_measurements'],
            'alerts_count': alert_count
        }

        return jsonify(result)

    except Exception as e:
        return server_error(e)

@app.route('/api/alerts/<uid>', methods=['GET'])
@require_self_or_doctor
def get_alerts(uid):
    """取得健康警報"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT * FROM health_alerts
            WHERE user_uid = ?
            ORDER BY created_at DESC
            LIMIT 20
        """, (uid,))

        alerts = [dict_from_row(row) for row in cursor.fetchall()]
        conn.close()
        return jsonify(alerts)

    except Exception as e:
        return server_error(e)

@app.route('/api/alerts/<int:alert_id>/resolve', methods=['PUT'])
@require_role('doctor')
def resolve_alert(alert_id):
    """處理警報（醫生）"""
    try:
        doctor_username = get_jwt_identity()
        data = request.get_json(silent=True) or {}

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            UPDATE health_alerts
            SET resolved = 1,
                resolved_at = ?,
                resolved_by = ?,
                resolution_notes = ?
            WHERE alert_id = ?
        """, (get_taipei_time().isoformat(), doctor_username, data.get('notes', ''), alert_id))

        conn.commit()

        # 取得更新後的警報
        cursor.execute("SELECT * FROM health_alerts WHERE alert_id = ?", (alert_id,))
        alert = cursor.fetchone()
        conn.close()

        if alert:
            return jsonify(dict_from_row(alert))
        else:
            return jsonify({'error': 'Alert not found'}), 404

    except Exception as e:
        return server_error(e)

@app.route('/api/expert-analysis', methods=['POST'])
def expert_analysis():
    """
    專家系統分析端點 - 即時分析生理數據

    Request Body:
    {
        "user_uid": "TEST001",
        "current_data": {
            "hr": 110,
            "sys": 155,
            "dia": 95,
            "temp": 36.8,
            "spo2": 97
        }
    }

    Returns:
    {
        "alerts": [
            {
                "rule_id": "HR001",
                "severity": "high",
                "message": "心率過高: 110 bpm",
                "recommendation": "建議立即休息",
                "explanation": "...",
                "confidence": 0.85
            }
        ]
    }
    """
    try:
        data = request.get_json(silent=True) or {}
        user_uid = data.get('user_uid')
        current_data = data.get('current_data')

        if not current_data:
            return jsonify({'error': 'Missing current_data'}), 400

        role, identity = current_principal()
        if role is None:
            return jsonify({'error': 'Authentication required'}), 401
        if role != 'doctor' and identity != user_uid:
            return jsonify({'error': 'Forbidden'}), 403

        # 獲取歷史數據
        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT heart_rate as hr, blood_pressure_systolic as sys,
                   blood_pressure_diastolic as dia, body_temperature as temp,
                   spo2
            FROM vital_signs
            WHERE user_uid = ?
            ORDER BY measured_at DESC
            LIMIT 10
        """, (user_uid,))

        history_data = []
        for row in cursor.fetchall():
            row_dict = dict_from_row(row)
            if row_dict:
                history_data.append(row_dict)

        conn.close()

        # 調用專家系統分析
        alerts = expert_system.analyze(
            current_data=current_data,
            history_data=history_data if len(history_data) > 1 else None
        )

        return jsonify({
            'success': True,
            'alerts': alerts,
            'alerts_count': len(alerts),
            'analyzed_at': get_taipei_time().isoformat()
        })

    except Exception as e:
        return server_error(e)


@app.route('/api/iot/data', methods=['POST'])
@require_device
def receive_iot_data():
    """接收真實IoT裝置數據（含專家系統分析）"""
    try:
        data = request.get_json(silent=True) or {}
        target_uid = data.get('device_uid') or data.get('user_uid')
        if not target_uid:
            return jsonify({'error': 'device_uid or user_uid is required'}), 400
        normalized = dict(data)
        if 'temperature' in data and 'body_temperature' not in data:
            normalized['body_temperature'] = data['temperature']
        error = validate_vitals(normalized)
        if error:
            return jsonify({'error': error}), 400

        log_with_time(f"IoT數據接收 - UID: {data.get('device_uid')}")
        log_with_time(f"  心率: {data.get('heart_rate')} bpm")
        log_with_time(f"  血壓: {data.get('blood_pressure_systolic')}/{data.get('blood_pressure_diastolic')} mmHg")
        log_with_time(f"  體溫: {data.get('temperature')} °C")
        log_with_time(f"  血氧: {data.get('spo2')} %")

        conn = get_db_connection()
        cursor = conn.cursor()
        if not user_exists(cursor, target_uid):
            conn.close()
            return jsonify({'error': 'Unknown device_uid'}), 404

        # 插入生理數據
        cursor.execute("""
            INSERT INTO vital_signs
            (user_uid, heart_rate, blood_pressure_systolic, blood_pressure_diastolic,
             body_temperature, spo2, measured_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get('device_uid') or data.get('user_uid'),  # 支援兩種欄位名稱
            data.get('heart_rate'),
            data.get('blood_pressure_systolic'),
            data.get('blood_pressure_diastolic'),
            data.get('temperature') or data.get('body_temperature'),  # 支援兩種欄位名稱
            data.get('spo2'),
            data.get('timestamp') or data.get('measured_at') or get_taipei_time().isoformat()
        ))

        conn.commit()
        data_id = cursor.lastrowid

        # ========== 整合專家系統分析 ==========
        alerts = []
        try:
            # 準備當前數據
            current_data = {
                'hr': data.get('heart_rate'),
                'sys': data.get('blood_pressure_systolic'),
                'dia': data.get('blood_pressure_diastolic'),
                'temp': data.get('temperature') or data.get('body_temperature'),
                'spo2': data.get('spo2')
            }

            user_uid = data.get('device_uid') or data.get('user_uid')

            # 獲取歷史數據用於趨勢分析
            cursor.execute("""
                SELECT heart_rate as hr, blood_pressure_systolic as sys,
                       blood_pressure_diastolic as dia, body_temperature as temp,
                       spo2
                FROM vital_signs
                WHERE user_uid = ?
                ORDER BY measured_at DESC
                LIMIT 10
            """, (user_uid,))

            history_data = []
            for row in cursor.fetchall():
                row_dict = dict_from_row(row)
                if row_dict:
                    history_data.append(row_dict)

            # 調用專家系統分析
            alerts = expert_system.analyze(
                current_data=current_data,
                history_data=history_data if len(history_data) > 1 else None
            )

            log_with_time(f"  專家系統產生 {len(alerts)} 個警報")

            # 將專家系統產生的警報儲存到資料庫
            for alert in alerts:
                cursor.execute("""
                    INSERT INTO health_alerts
                    (user_uid, alert_type, severity, message, threshold_exceeded,
                     rule_id, recommendation, explanation, confidence)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    user_uid,
                    alert['alert_type'],
                    alert['severity'],
                    alert['message'],
                    None,
                    alert['rule_id'],
                    alert['recommendation'],
                    alert['explanation'],
                    alert['confidence']
                ))
                log_with_time(f"    - {alert['rule_id']}: {alert['severity'].upper()} - {alert['message']}")

            conn.commit()

        except Exception as e:
            log_with_time(f"  專家系統錯誤: {e}")
            # 如果專家系統失敗，不影響數據儲存
            pass

        conn.close()

        return jsonify({
            'status': 'success',
            'message': 'IoT data received and analyzed',
            'data_id': data_id,
            'alerts_generated': len(alerts)
        }), 201

    except Exception as e:
        log_with_time(f"IoT數據錯誤: {e}")
        return server_error(e)

if __name__ == '__main__':
    import sys
    # 強制禁用輸出緩衝
    sys.stdout.reconfigure(line_buffering=True)
    sys.stderr.reconfigure(line_buffering=True)

    # 從環境變數讀取 PORT，Zeabur 使用 WEB_PORT
    port = int(os.environ.get('PORT', 5000))

    print("="*50, flush=True)
    print("智慧醫療IoT系統 - SQLite 版本", flush=True)
    print("="*50, flush=True)

    # 測試資料庫連線
    try:
        if not os.path.exists(DB_PATH):
            print(f"\n⚠ 資料庫不存在，正在自動建立...")
            print(f"資料庫路徑: {DB_PATH}")

            # 生產環境直接調用初始化函數
            if os.environ.get('FLASK_ENV') == 'production':
                try:
                    from init_db_production import init_database
                    init_database()
                    print("✓ 生產環境資料庫建立成功")
                except Exception as e:
                    print(f"✗ 資料庫建立失敗: {e}")
            else:
                # 本地開發環境執行腳本
                import subprocess
                result = subprocess.run(['python', '../../init_db.py'],
                                      capture_output=True, text=True, cwd=os.path.dirname(__file__))
                if result.returncode == 0:
                    print("✓ 資料庫建立成功")
                else:
                    print(f"✗ 資料庫建立失敗")
                    print("請手動執行: python init_db.py")

        if os.path.exists(DB_PATH):
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) as count FROM users")
            user_count = cursor.fetchone()[0]
            cursor.execute("SELECT COUNT(*) as count FROM doctors")
            doctor_count = cursor.fetchone()[0]
            conn.close()

            print(f"\n✓ SQLite 資料庫連線成功")
            print(f"✓ 資料庫路徑：{DB_PATH}")
            print(f"✓ 資料庫中有 {user_count} 個使用者")
            print(f"✓ 資料庫中有 {doctor_count} 個醫生")

    except Exception as e:
        print(f"\n✗ 資料庫連線失敗：{e}")
        print("\n請執行 setup_sqlite.py 設定資料庫")

    print(f"\n伺服器啟動於: http://0.0.0.0:{port}", flush=True)
    print("前端請在 frontend-react 執行 npm run dev", flush=True)
    print("\n按 Ctrl+C 停止伺服器", flush=True)
    print("="*50, flush=True)

    # 生產環境關閉 debug 模式
    is_production = os.environ.get('FLASK_ENV') == 'production'
    app.run(debug=False, port=port, host='0.0.0.0')
