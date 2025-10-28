import { useState, useEffect } from 'react';
import { Scan, UserPlus, Heart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Notification from '../components/Notification';
import IoTSimulatorCompact from '../components/IoTSimulatorCompact';
import api from '../services/api';

const RFIDScan = () => {
  const [scanning, setScanning] = useState(false);
  const [rfidCode, setRfidCode] = useState('');
  const [scannedRfid, setScannedRfid] = useState(''); // 保存掃描到的 RFID 用於註冊
  const [showRegistration, setShowRegistration] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [notification, setNotification] = useState(null);
  const [esp32Connected, setEsp32Connected] = useState(false);
  const { userLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // 模擬 RFID 讀取器監聽
    const handleKeyPress = (e) => {
      if (e.key === 'Enter' && rfidCode.length > 0) {
        handleRFIDScan(rfidCode);
        setRfidCode('');
      } else if (e.key.length === 1 && !showRegistration) {
        setRfidCode(prev => prev + e.key);
      }
    };

    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, [rfidCode, showRegistration]);

  // ESP32 待註冊列表輪詢
  useEffect(() => {
    let pollingInterval;

    const pollPendingRegistrations = async () => {
      try {
        const response = await api.getPendingRegistrations();
        const pendingList = response.data;

        if (pendingList && pendingList.length > 0) {
          // 有待註冊的 RFID，自動觸發註冊流程
          const latestPending = pendingList[0];
          if (latestPending.uid && latestPending.uid !== scannedRfid) {
            setEsp32Connected(true);
            await handleRFIDScan(latestPending.uid);
          }
        }
      } catch (error) {
        // 靜默失敗，不顯示錯誤
        console.log('ESP32 polling:', error.message);
      }
    };

    // 每秒輪詢一次
    pollingInterval = setInterval(pollPendingRegistrations, 1000);

    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [scannedRfid]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const handleRFIDScan = async (code) => {
    setScanning(true);
    setScannedRfid(code); // 保存掃描的 RFID

    try {
      // 嘗試使用 RFID 代碼登入
      const response = await api.userLogin(code);

      // 如果使用者存在,直接登入
      showNotification('RFID 識別成功,正在登入...', 'success');
      await userLogin(code);
      setTimeout(() => navigate('/dashboard'), 500);

    } catch (error) {
      // 使用者不存在,顯示註冊畫面
      showNotification('未找到此 RFID,請註冊', 'warning');
      setShowRegistration(true);
    } finally {
      setScanning(false);
    }
  };

  const handleManualScan = async () => {
    if (!rfidCode.trim()) {
      showNotification('請輸入 RFID 代碼', 'error');
      return;
    }
    await handleRFIDScan(rfidCode);
    setRfidCode('');
  };

  const handleRegistration = async (e) => {
    e.preventDefault();

    if (!scannedRfid.trim()) {
      showNotification('RFID 代碼遺失，請重新掃描', 'error');
      cancelRegistration();
      return;
    }

    if (!studentId.trim() || !name.trim()) {
      showNotification('請填寫完整資料', 'error');
      return;
    }

    try {
      // 創建新使用者
      await api.createUser({
        uid: scannedRfid,
        name: name,
        student_id: studentId,
        gender: 'male',
        birth_date: '2000-01-01',
        phone: '',
        email: ''
      });

      showNotification('註冊成功,正在登入...', 'success');
      await userLogin(scannedRfid);
      setTimeout(() => navigate('/dashboard'), 500);

    } catch (error) {
      showNotification('註冊失敗: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const cancelRegistration = () => {
    setShowRegistration(false);
    setRfidCode('');
    setScannedRfid('');
    setStudentId('');
    setName('');
  };

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      <div className="w-full max-w-7xl mx-auto py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 左側：RFID 掃描 */}
          <div>
        <div className="card fade-in shadow-xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Heart className="w-8 h-8 text-white animate-heartbeat" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">
              智慧醫療 IoT 系統
            </h1>
            <p className="text-gray-500 text-sm">Smart Medical Monitoring System</p>
          </div>

          {!showRegistration ? (
            <div className="space-y-6">
              {/* RFID 掃描區域 */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-8 text-center border border-blue-100">
                <div className="flex justify-center mb-6">
                  <div className={`w-28 h-28 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                    scanning
                      ? 'bg-blue-600 shadow-lg shadow-blue-300 animate-breathe'
                      : 'bg-white border-2 border-blue-200 shadow-md'
                  }`}>
                    <Scan className={`w-14 h-14 transition-all ${
                      scanning ? 'text-white animate-spin' : 'text-blue-600'
                    }`} />
                  </div>
                </div>

                <h2 className="text-xl font-bold text-gray-800 mb-1">
                  {scanning ? '正在識別...' : '準備掃描'}
                </h2>
                <p className="text-gray-500 text-sm mb-6">
                  {scanning ? '系統處理中，請稍候' : '請將 RFID 卡片靠近讀卡機'}
                </p>

                {/* 手動輸入區域 */}
                <div className="max-w-md mx-auto">
                  <label className="label text-left">或手動輸入 RFID 代碼</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rfidCode}
                      onChange={(e) => setRfidCode(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleManualScan()}
                      placeholder="輸入 RFID 代碼 (例如: TEST001)"
                      className="input flex-1"
                      disabled={scanning}
                    />
                    <button
                      onClick={handleManualScan}
                      disabled={scanning}
                      className="btn btn-primary"
                    >
                      <Scan className="w-5 h-5" />
                      掃描
                    </button>
                  </div>
                </div>
              </div>

              {/* ESP32 連線狀態指示 */}
              {esp32Connected && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 fade-in">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium text-green-800">ESP32 RFID 讀卡機已連線</span>
                  </div>
                </div>
              )}

              {/* 提示訊息 */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-bold text-blue-800 mb-2">測試說明:</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• 使用現有帳號: TEST001, TEST002, TEST003</li>
                  <li>• 使用新 RFID 代碼會進入註冊流程</li>
                  <li>• 系統會自動識別並開始量測</li>
                  <li>• 支援 ESP32 硬體讀卡機自動掃描</li>
                </ul>
              </div>

              {/* 其他入口 */}
              <div className="text-center pt-4 border-t border-gray-200 space-y-2">
                <button
                  onClick={() => navigate('/esp32-monitor')}
                  className="block w-full text-green-600 hover:text-green-800 text-sm font-medium"
                >
                  📡 ESP32 即時監控 →
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="block w-full text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  醫生/管理員登入 →
                </button>
              </div>
            </div>
          ) : (
            /* 註冊表單 */
            <form onSubmit={handleRegistration} className="space-y-6">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                <div className="flex items-center gap-3">
                  <UserPlus className="w-6 h-6 text-amber-600" />
                  <div>
                    <h3 className="font-bold text-amber-800">新使用者註冊</h3>
                    <p className="text-sm text-amber-700">RFID: {scannedRfid}</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="label">學號 *</label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="請輸入學號"
                  className="input"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="label">姓名 *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="請輸入姓名"
                  className="input"
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={cancelRegistration}
                  className="btn btn-secondary flex-1"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                >
                  <UserPlus className="w-5 h-5" />
                  完成註冊並開始量測
                </button>
              </div>
            </form>
          )}
        </div>

          </div>

          {/* 右側：IoT 模擬器 */}
          <div className="fade-in">
            <IoTSimulatorCompact
              onNotification={showNotification}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-gray-600 text-sm">
          <p>智慧醫療IoT監測系統 v2.0</p>
          <p className="mt-1 opacity-75">Powered by React + Flask + IoT</p>
        </div>
      </div>
    </div>
  );
};

export default RFIDScan;
