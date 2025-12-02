import { useState, useEffect, useCallback, useRef } from 'react';
import { Scan, Heart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import Notification from '../components/Notification';
import api from '../services/api';

const RFIDScan = () => {
  const [scanning, setScanning] = useState(false);
  const [rfidCode, setRfidCode] = useState('');
  const [notification, setNotification] = useState(null);
  const [esp32Connected, setEsp32Connected] = useState(false);
  const { userLogin } = useAuth();
  const navigate = useNavigate();
  const isProcessingRef = useRef(false); // 用於防止重複處理
  const processedUidsRef = useRef(new Set()); // 已處理的 UID 集合
  const failedUidsRef = useRef(new Map()); // 失敗的 UID 及失敗次數
  const MAX_RETRY_COUNT = 3; // 最大重試次數

  const showNotification = useCallback((message, type = 'success') => {
    setNotification({ message, type });
  }, []);

  const handleRFIDScan = useCallback(async (code) => {
    // 防止重複掃描
    if (isProcessingRef.current) {
      return;
    }

    // 檢查是否已處理過這個 UID
    if (processedUidsRef.current.has(code)) {
      return;
    }

    // 檢查失敗次數，超過最大重試次數則跳過
    const failCount = failedUidsRef.current.get(code) || 0;
    if (failCount >= MAX_RETRY_COUNT) {
      showNotification(`卡片 ${code} 註冊失敗次數過多，請聯繫管理員`, 'error');
      processedUidsRef.current.add(code); // 標記為已處理，不再重試
      return;
    }

    if (!code || !code.trim()) {
      showNotification('RFID 代碼無效', 'error');
      return;
    }

    // 設置處理中標誌並記錄已處理
    isProcessingRef.current = true;
    processedUidsRef.current.add(code); // 標記為已處理
    setScanning(true);

    try {
      // 嘗試使用 RFID 代碼登入
      const response = await api.userLogin(code);

      // 如果使用者存在,直接登入
      showNotification('RFID 識別成功,正在登入...', 'success');
      await userLogin(code);
      processedUidsRef.current.delete(code);
      isProcessingRef.current = false;
      setTimeout(() => navigate('/dashboard'), 500);

    } catch (error) {
      // 使用者不存在，自動建立帳號
      try {
        showNotification('新卡片，正在建立帳號...', 'info');

        // 自動創建使用者（使用 RFID 作為預設名稱）
        await api.createUser({
          uid: code,
          name: `使用者-${code}`,
          student_id: code,
          gender: 'male',
          birth_date: '2000-01-01',
          phone: '',
          email: ''
        });

        showNotification('帳號建立成功，正在登入...', 'success');

        // 自動登入
        await userLogin(code);

        // 清理並導航
        processedUidsRef.current.delete(code);
        isProcessingRef.current = false;
        setTimeout(() => navigate('/dashboard'), 500);

      } catch (createError) {
        // 增加失敗計數
        const currentFailCount = failedUidsRef.current.get(code) || 0;
        const newFailCount = currentFailCount + 1;
        failedUidsRef.current.set(code, newFailCount);

        // 顯示錯誤訊息
        if (newFailCount >= MAX_RETRY_COUNT) {
          showNotification(`建立帳號失敗 (${newFailCount}/${MAX_RETRY_COUNT})，已停止重試`, 'error');
        } else {
          showNotification(`建立帳號失敗 (${newFailCount}/${MAX_RETRY_COUNT})，將自動重試`, 'warning');
          // 允許重試：從 processedUidsRef 中移除
          processedUidsRef.current.delete(code);
        }

        setScanning(false);
        isProcessingRef.current = false;
      }
    }
  }, [userLogin, navigate, showNotification]);

  useEffect(() => {
    // 模擬 RFID 讀取器監聽
    const handleKeyPress = (e) => {
      // 如果焦點在輸入框或表單元素上，不處理全局按鍵事件
      const target = e.target;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        return;
      }

      if (e.key === 'Enter' && rfidCode.length > 0) {
        handleRFIDScan(rfidCode);
        setRfidCode('');
      } else if (e.key.length === 1) {
        setRfidCode(prev => prev + e.key);
      }
    };

    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, [rfidCode, handleRFIDScan]);

  // ESP32 待註冊列表輪詢
  useEffect(() => {
    let pollingInterval;

    const pollPendingRegistrations = async () => {
      // 如果正在處理中，暫停輪詢
      if (isProcessingRef.current) {
        return;
      }

      try {
        const response = await api.getPendingRegistrations();
        const pendingList = response.data;

        if (pendingList && pendingList.length > 0) {
          // 有待註冊的 RFID，自動建立帳號並登入
          const latestPending = pendingList[0];
          // 檢查是否已處理過
          if (latestPending.uid &&
              !processedUidsRef.current.has(latestPending.uid) &&
              !isProcessingRef.current) {
            setEsp32Connected(true);
            await handleRFIDScan(latestPending.uid);
          }
        }
      } catch (error) {
        // 靜默失敗，不顯示錯誤
      }
    };

    // 每秒輪詢一次
    pollingInterval = setInterval(pollPendingRegistrations, 1000);

    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [handleRFIDScan]);

  const handleManualScan = async () => {
    if (!rfidCode.trim()) {
      showNotification('請輸入 RFID 代碼', 'error');
      return;
    }
    await handleRFIDScan(rfidCode);
    setRfidCode('');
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

      <div className="w-full max-w-2xl mx-auto py-8">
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
              <h3 className="font-bold text-blue-800 mb-2">使用說明:</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• 使用現有帳號: TEST001, TEST002, TEST003</li>
                <li>• 新 RFID 卡片會自動建立帳號並登入</li>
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
