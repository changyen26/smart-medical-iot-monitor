import { useState } from 'react';
import { Heart, User, UserCog, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Notification from '../components/Notification';

const Login = () => {
  const [loginType, setLoginType] = useState('user'); // 'user' or 'doctor'
  const [uid, setUid] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const { userLogin, doctorLogin } = useAuth();
  const navigate = useNavigate();

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const handleUserLogin = async (e) => {
    e.preventDefault();

    if (!uid.trim()) {
      showNotification('請輸入 UID', 'error');
      return;
    }

    setLoading(true);
    try {
      await userLogin(uid);
      showNotification('登入成功!', 'success');
      setTimeout(() => navigate('/dashboard'), 500);
    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorLogin = async (e) => {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      showNotification('請輸入使用者名稱和密碼', 'error');
      return;
    }

    setLoading(true);
    try {
      await doctorLogin(username, password);
      showNotification('登入成功!', 'success');
      setTimeout(() => navigate('/doctor'), 500);
    } catch (error) {
      showNotification(error.message, 'error');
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

      <div className="w-full max-w-md">
        <div className="card fade-in">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
                <Heart className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              智慧醫療IoT系統
            </h1>
            <p className="text-gray-600">專業醫療數據監控平台</p>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setLoginType('user')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${
                loginType === 'user'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <User className="w-4 h-4" />
              使用者登入
            </button>
            <button
              onClick={() => setLoginType('doctor')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${
                loginType === 'doctor'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <UserCog className="w-4 h-4" />
              醫生登入
            </button>
          </div>

          {/* User Login Form */}
          {loginType === 'user' && (
            <form onSubmit={handleUserLogin} className="space-y-4">
              <div>
                <label className="label">
                  <User className="w-4 h-4 inline mr-2" />
                  使用者 UID
                </label>
                <input
                  type="text"
                  value={uid}
                  onChange={(e) => setUid(e.target.value)}
                  placeholder="請輸入您的 UID (例如: TEST001)"
                  className="input"
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    登入中...
                  </>
                ) : (
                  <>
                    <User className="w-4 h-4" />
                    登入系統
                  </>
                )}
              </button>

              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800 font-medium mb-1">測試帳號:</p>
                <p className="text-xs text-blue-600">TEST001 - 王大明</p>
                <p className="text-xs text-blue-600">TEST002 - 李小華</p>
                <p className="text-xs text-blue-600">TEST003 - 陳志強</p>
              </div>

              <div className="text-center mt-4">
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="text-sm text-blue-600 hover:underline"
                >
                  還沒有帳號？立即註冊
                </button>
              </div>
            </form>
          )}

          {/* Doctor Login Form */}
          {loginType === 'doctor' && (
            <form onSubmit={handleDoctorLogin} className="space-y-4">
              <div>
                <label className="label">
                  <User className="w-4 h-4 inline mr-2" />
                  使用者名稱
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="請輸入醫生帳號"
                  className="input"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="label">
                  <Lock className="w-4 h-4 inline mr-2" />
                  密碼
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="請輸入密碼"
                  className="input"
                  disabled={loading}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    登入中...
                  </>
                ) : (
                  <>
                    <UserCog className="w-4 h-4" />
                    登入系統
                  </>
                )}
              </button>

              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800 font-medium mb-1">測試帳號:</p>
                <p className="text-xs text-blue-600">帳號: doctor1 / 密碼: password123</p>
                <p className="text-xs text-blue-600">帳號: doctor2 / 密碼: password123</p>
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

export default Login;
