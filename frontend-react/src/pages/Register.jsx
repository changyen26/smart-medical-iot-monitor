import { useState } from 'react';
import { Heart, User, UserCog, Lock, Mail, Phone, Calendar, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Notification from '../components/Notification';

const Register = () => {
  const [registerType, setRegisterType] = useState('user'); // 'user' or 'doctor'
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const navigate = useNavigate();

  // 使用者註冊表單
  const [userForm, setUserForm] = useState({
    uid: '',
    name: '',
    gender: 'male',
    birth_date: '',
    phone: '',
    email: ''
  });

  // 醫生註冊表單
  const [doctorForm, setDoctorForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    name: '',
    department: '',
    phone: ''
  });

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const handleUserChange = (e) => {
    setUserForm({
      ...userForm,
      [e.target.name]: e.target.value
    });
  };

  const handleDoctorChange = (e) => {
    setDoctorForm({
      ...doctorForm,
      [e.target.name]: e.target.value
    });
  };

  const handleUserRegister = async (e) => {
    e.preventDefault();

    // 驗證必填欄位
    if (!userForm.uid.trim() || !userForm.name.trim()) {
      showNotification('請填寫 UID 和姓名', 'error');
      return;
    }

    // 驗證 UID 格式（建議英文字母和數字）
    if (!/^[A-Za-z0-9]+$/.test(userForm.uid)) {
      showNotification('UID 只能包含英文字母和數字', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await api.createUser(userForm);
      showNotification('註冊成功！即將跳轉到登入頁面...', 'success');
      setTimeout(() => navigate('/login'), 2000);
    } catch (error) {
      showNotification(error.response?.data?.error || '註冊失敗，UID 可能已被使用', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorRegister = async (e) => {
    e.preventDefault();

    // 驗證必填欄位
    if (!doctorForm.username.trim() || !doctorForm.password.trim() || !doctorForm.name.trim()) {
      showNotification('請填寫帳號、密碼和姓名', 'error');
      return;
    }

    // 驗證密碼強度
    if (doctorForm.password.length < 6) {
      showNotification('密碼長度至少需要 6 個字元', 'error');
      return;
    }

    // 驗證密碼確認
    if (doctorForm.password !== doctorForm.confirmPassword) {
      showNotification('兩次輸入的密碼不一致', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await api.registerDoctor({
        username: doctorForm.username,
        password: doctorForm.password,
        name: doctorForm.name,
        department: doctorForm.department,
        phone: doctorForm.phone
      });
      showNotification('註冊成功！即將跳轉到登入頁面...', 'success');
      setTimeout(() => navigate('/login'), 2000);
    } catch (error) {
      showNotification(error.response?.data?.error || '註冊失敗，帳號可能已被使用', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      <div className="w-full max-w-2xl">
        <div className="card fade-in">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center">
                <UserPlus className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              帳號註冊
            </h1>
            <p className="text-gray-600">建立您的智慧醫療 IoT 帳號</p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setRegisterType('user')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${
                registerType === 'user'
                  ? 'bg-white text-green-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <User className="w-4 h-4" />
              使用者註冊
            </button>
            <button
              onClick={() => setRegisterType('doctor')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${
                registerType === 'doctor'
                  ? 'bg-white text-green-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <UserCog className="w-4 h-4" />
              醫生註冊
            </button>
          </div>

          {/* User Register Form */}
          {registerType === 'user' && (
            <form onSubmit={handleUserRegister} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="label">
                    <User className="w-4 h-4 inline mr-2" />
                    使用者 UID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="uid"
                    value={userForm.uid}
                    onChange={handleUserChange}
                    placeholder="例如: USER001 (建議使用英文+數字)"
                    className="input"
                    disabled={loading}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">UID 將作為您的登入帳號，只能包含英文字母和數字</p>
                </div>

                <div className="md:col-span-2">
                  <label className="label">
                    姓名 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={userForm.name}
                    onChange={handleUserChange}
                    placeholder="請輸入您的姓名"
                    className="input"
                    disabled={loading}
                    required
                  />
                </div>

                <div>
                  <label className="label">性別</label>
                  <select
                    name="gender"
                    value={userForm.gender}
                    onChange={handleUserChange}
                    className="input"
                    disabled={loading}
                  >
                    <option value="male">男</option>
                    <option value="female">女</option>
                  </select>
                </div>

                <div>
                  <label className="label">
                    <Calendar className="w-4 h-4 inline mr-2" />
                    生日
                  </label>
                  <input
                    type="date"
                    name="birth_date"
                    value={userForm.birth_date}
                    onChange={handleUserChange}
                    className="input"
                    disabled={loading}
                  />
                </div>

                <div>
                  <label className="label">
                    <Phone className="w-4 h-4 inline mr-2" />
                    電話
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={userForm.phone}
                    onChange={handleUserChange}
                    placeholder="0912-345-678"
                    className="input"
                    disabled={loading}
                  />
                </div>

                <div>
                  <label className="label">
                    <Mail className="w-4 h-4 inline mr-2" />
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={userForm.email}
                    onChange={handleUserChange}
                    placeholder="example@email.com"
                    className="input"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    註冊中...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    建立帳號
                  </>
                )}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-sm text-blue-600 hover:underline"
                >
                  已有帳號？返回登入
                </button>
              </div>
            </form>
          )}

          {/* Doctor Register Form */}
          {registerType === 'doctor' && (
            <form onSubmit={handleDoctorRegister} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="label">
                    <User className="w-4 h-4 inline mr-2" />
                    帳號 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="username"
                    value={doctorForm.username}
                    onChange={handleDoctorChange}
                    placeholder="請設定登入帳號"
                    className="input"
                    disabled={loading}
                    required
                  />
                </div>

                <div>
                  <label className="label">
                    <Lock className="w-4 h-4 inline mr-2" />
                    密碼 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={doctorForm.password}
                    onChange={handleDoctorChange}
                    placeholder="至少 6 個字元"
                    className="input"
                    disabled={loading}
                    required
                  />
                </div>

                <div>
                  <label className="label">
                    <Lock className="w-4 h-4 inline mr-2" />
                    確認密碼 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={doctorForm.confirmPassword}
                    onChange={handleDoctorChange}
                    placeholder="再次輸入密碼"
                    className="input"
                    disabled={loading}
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="label">
                    姓名 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={doctorForm.name}
                    onChange={handleDoctorChange}
                    placeholder="請輸入醫生姓名"
                    className="input"
                    disabled={loading}
                    required
                  />
                </div>

                <div>
                  <label className="label">科別</label>
                  <select
                    name="department"
                    value={doctorForm.department}
                    onChange={handleDoctorChange}
                    className="input"
                    disabled={loading}
                  >
                    <option value="">請選擇科別</option>
                    <option value="內科">內科</option>
                    <option value="外科">外科</option>
                    <option value="心臟內科">心臟內科</option>
                    <option value="神經內科">神經內科</option>
                    <option value="家庭醫學科">家庭醫學科</option>
                    <option value="急診醫學科">急診醫學科</option>
                    <option value="其他">其他</option>
                  </select>
                </div>

                <div>
                  <label className="label">
                    <Phone className="w-4 h-4 inline mr-2" />
                    聯絡電話
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={doctorForm.phone}
                    onChange={handleDoctorChange}
                    placeholder="0912-345-678"
                    className="input"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    註冊中...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    建立帳號
                  </>
                )}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-sm text-blue-600 hover:underline"
                >
                  已有帳號？返回登入
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-white text-sm">
          <p>智慧醫療IoT監測系統 v2.0</p>
          <p className="mt-1 opacity-75">Powered by React + Flask</p>
        </div>
      </div>
    </div>
  );
};

export default Register;
