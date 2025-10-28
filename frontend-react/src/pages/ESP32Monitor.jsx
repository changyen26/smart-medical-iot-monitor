import { useState, useEffect } from 'react';
import { Activity, Wifi, WifiOff, UserPlus, Clock, CheckCircle, XCircle, Radio } from 'lucide-react';
import api from '../services/api';
import Notification from '../components/Notification';

const ESP32Monitor = () => {
  const [pendingUIDs, setPendingUIDs] = useState([]);
  const [recentData, setRecentData] = useState([]);
  const [esp32Status, setEsp32Status] = useState('offline');
  const [notification, setNotification] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  // 註冊表單
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [selectedUID, setSelectedUID] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [registerGender, setRegisterGender] = useState('male');

  // 輪詢待註冊列表
  useEffect(() => {
    const pollPending = async () => {
      try {
        const response = await api.getPendingRegistrations();
        const list = response.data || [];

        setPendingUIDs(list);
        setLastUpdate(new Date());

        if (list.length > 0) {
          setEsp32Status('active');
        } else {
          setEsp32Status('idle');
        }
      } catch (error) {
        console.error('輪詢錯誤:', error);
        setEsp32Status('offline');
      }
    };

    // 立即執行一次
    pollPending();

    // 每秒輪詢
    const interval = setInterval(pollPending, 1000);

    return () => clearInterval(interval);
  }, []);

  // 獲取最近數據
  useEffect(() => {
    const fetchRecentData = async () => {
      try {
        // 獲取所有用戶的最新數據（簡化版）
        const users = ['TEST001', 'TEST002', 'TEST003'];
        const dataPromises = users.map(uid =>
          api.getVitalSigns(uid, 1).catch(() => null)
        );

        const results = await Promise.all(dataPromises);
        const validData = results
          .filter(r => r && r.data && r.data.length > 0)
          .map(r => r.data[0])
          .sort((a, b) => new Date(b.measured_at) - new Date(a.measured_at))
          .slice(0, 5);

        setRecentData(validData);
      } catch (error) {
        console.error('獲取數據錯誤:', error);
      }
    };

    fetchRecentData();
    const interval = setInterval(fetchRecentData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleQuickRegister = (uid) => {
    setSelectedUID(uid);
    setShowRegisterForm(true);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();

    if (!registerName.trim()) {
      showNotification('請輸入姓名', 'error');
      return;
    }

    try {
      await api.createUser({
        uid: selectedUID,
        name: registerName,
        gender: registerGender,
        birth_date: '2000-01-01',
        phone: '',
        email: ''
      });

      showNotification(`成功註冊: ${registerName}`, 'success');
      setShowRegisterForm(false);
      setRegisterName('');
      setSelectedUID('');
    } catch (error) {
      showNotification('註冊失敗: ' + error.message, 'error');
    }
  };

  const showNotification = (message, type) => {
    setNotification({ message, type });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '--';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-TW', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-green-600';
      case 'idle': return 'text-blue-600';
      default: return 'text-gray-400';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'active': return '活躍';
      case 'idle': return '待機';
      default: return '離線';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      <div className="max-w-7xl mx-auto">
        {/* 標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Radio className="w-8 h-8 text-blue-600" />
            ESP32 即時監控
          </h1>
          <p className="text-gray-600">即時監控 ESP32 裝置活動與待註冊 RFID 卡片</p>
        </div>

        {/* 狀態卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* ESP32 狀態 */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">ESP32 狀態</p>
                <p className={`text-2xl font-bold ${getStatusColor(esp32Status)}`}>
                  {getStatusText(esp32Status)}
                </p>
              </div>
              {esp32Status === 'active' ? (
                <Wifi className="w-12 h-12 text-green-600" />
              ) : (
                <WifiOff className="w-12 h-12 text-gray-400" />
              )}
            </div>
          </div>

          {/* 待註冊數量 */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">待註冊 UID</p>
                <p className="text-2xl font-bold text-orange-600">
                  {pendingUIDs.length}
                </p>
              </div>
              <UserPlus className="w-12 h-12 text-orange-600" />
            </div>
          </div>

          {/* 最後更新 */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">最後更新</p>
                <p className="text-lg font-bold text-gray-700">
                  {lastUpdate ? formatTime(lastUpdate) : '--'}
                </p>
              </div>
              <Clock className="w-12 h-12 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左側：待註冊列表 */}
          <div className="card">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-orange-600" />
              待註冊 RFID 卡片
              {pendingUIDs.length > 0 && (
                <span className="ml-auto px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">
                  {pendingUIDs.length} 個待處理
                </span>
              )}
            </h2>

            {pendingUIDs.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <UserPlus className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p>目前沒有待註冊的卡片</p>
                <p className="text-sm mt-2">ESP32 掃描未註冊卡片時會出現在這裡</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {pendingUIDs.map((item) => (
                  <div
                    key={item.uid}
                    className="bg-orange-50 border border-orange-200 rounded-lg p-4 hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></div>
                        <div>
                          <p className="font-mono font-bold text-gray-800">{item.uid}</p>
                          <p className="text-xs text-gray-600">
                            掃描時間: {formatTime(item.timestamp)}
                          </p>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleQuickRegister(item.uid)}
                      className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-all"
                    >
                      快速註冊
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 右側：最近數據 */}
          <div className="card">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-green-600" />
              最近接收的數據
            </h2>

            {recentData.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Activity className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p>尚無數據</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {recentData.map((data, index) => (
                  <div
                    key={index}
                    className="bg-green-50 border border-green-200 rounded-lg p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-bold text-gray-800">{data.user_uid}</p>
                      <p className="text-xs text-gray-600">
                        {formatTime(data.measured_at)}
                      </p>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="bg-white rounded p-2">
                        <p className="text-xs text-gray-600">心率</p>
                        <p className="font-bold text-red-600">{data.hr}</p>
                      </div>
                      <div className="bg-white rounded p-2">
                        <p className="text-xs text-gray-600">血壓</p>
                        <p className="font-bold text-blue-600 text-sm">
                          {data.sys}/{data.dia}
                        </p>
                      </div>
                      <div className="bg-white rounded p-2">
                        <p className="text-xs text-gray-600">體溫</p>
                        <p className="font-bold text-orange-600">{data.temp}</p>
                      </div>
                      <div className="bg-white rounded p-2">
                        <p className="text-xs text-gray-600">血氧</p>
                        <p className="font-bold text-green-600">{data.spo2}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 註冊表單 Modal */}
        {showRegisterForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                快速註冊 RFID 卡片
              </h3>

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <label className="label">UID</label>
                  <input
                    type="text"
                    value={selectedUID}
                    className="input bg-gray-100"
                    disabled
                  />
                </div>

                <div>
                  <label className="label">姓名 *</label>
                  <input
                    type="text"
                    value={registerName}
                    onChange={(e) => setRegisterName(e.target.value)}
                    className="input"
                    placeholder="請輸入姓名"
                    autoFocus
                    required
                  />
                </div>

                <div>
                  <label className="label">性別</label>
                  <select
                    value={registerGender}
                    onChange={(e) => setRegisterGender(e.target.value)}
                    className="input"
                  >
                    <option value="male">男性</option>
                    <option value="female">女性</option>
                  </select>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowRegisterForm(false);
                      setRegisterName('');
                      setSelectedUID('');
                    }}
                    className="btn btn-secondary flex-1"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary flex-1"
                  >
                    <UserPlus className="w-5 h-5" />
                    確認註冊
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ESP32Monitor;
