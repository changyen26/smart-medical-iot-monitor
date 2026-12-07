import { useState, useEffect, useRef } from 'react';
import { Wifi, WifiOff, Activity, Radio, PlayCircle, StopCircle } from 'lucide-react';
import api from '../services/api';
import { generateRealtimeVitalSign } from '../utils/mockData';
import { getTaipeiTimeISO } from '../utils/timeUtils';

const IoTSimulatorCompact = ({ onNotification }) => {
  const [deviceStatus, setDeviceStatus] = useState('offline');
  const [isRunning, setIsRunning] = useState(false);
  const [rfidCards] = useState([
    { uid: 'TEST001', name: '王大明' },
    { uid: 'TEST002', name: '李小華' },
    { uid: 'TEST003', name: '陳志強' },
    { uid: 'UNKNOWN001', name: '未註冊卡片' },
  ]);
  const [currentCard, setCurrentCard] = useState(null);
  const [vitalSigns, setVitalSigns] = useState(null);
  const [measurementProgress, setMeasurementProgress] = useState(0);
  const [autoMode, setAutoMode] = useState(false);
  const [scanInterval, setScanInterval] = useState(10);
  const [customUID, setCustomUID] = useState('');

  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (isRunning) {
      setDeviceStatus('idle');
      if (autoMode) {
        startAutoMode();
      }
    } else {
      setDeviceStatus('offline');
      stopAllTimers();
    }
    return () => stopAllTimers();
  }, [isRunning, autoMode]);

  const stopAllTimers = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };

  const startAutoMode = () => {
    const cycle = async () => {
      if (!isRunning || !autoMode) return;
      const randomCard = rfidCards[Math.floor(Math.random() * rfidCards.length)];
      await simulateFullCycle(randomCard);
      timeoutRef.current = setTimeout(cycle, scanInterval * 1000);
    };
    cycle();
  };

  const simulateFullCycle = async (card) => {
    try {
      // 1. RFID 掃描
      setDeviceStatus('scanning');
      setCurrentCard(card);
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 2. 檢查 UID 是否已註冊
      try {
        const checkResponse = await api.checkUid(card.uid);
        onNotification?.(`✓ UID 已註冊: ${checkResponse.data.user.name}`, 'success');
      } catch (error) {
        if (error.response?.status === 404) {
          onNotification?.(`✗ UID 未註冊: ${card.uid}，請先註冊`, 'error');
          setDeviceStatus('idle');
          setCurrentCard(null);
          return;
        }
        throw error;
      }

      // 3. 開始量測
      setDeviceStatus('measuring');
      setMeasurementProgress(0);

      const duration = 3000;
      const steps = 20;
      const stepDuration = duration / steps;

      for (let i = 0; i <= steps; i++) {
        setMeasurementProgress((i / steps) * 100);
        if (i % 5 === 0) {
          const data = generateRealtimeVitalSign(vitalSigns);
          data.user_uid = card.uid;
          setVitalSigns(data);
        }
        await new Promise(resolve => setTimeout(resolve, stepDuration));
      }

      const finalData = generateRealtimeVitalSign(vitalSigns);
      finalData.user_uid = card.uid;
      setVitalSigns(finalData);

      setDeviceStatus('transmitting');
      const dataToSend = {
        user_uid: card.uid,
        heart_rate: finalData.hr,
        blood_pressure_systolic: finalData.sys,
        blood_pressure_diastolic: finalData.dia,
        body_temperature: finalData.temp,
        spo2: finalData.spo2,
        measured_at: getTaipeiTimeISO(),
      };

      await api.createVitalSigns(dataToSend);
      onNotification?.(`${card.name} 數據傳輸成功`, 'success');

      await new Promise(resolve => setTimeout(resolve, 1000));
      setDeviceStatus('idle');
      setCurrentCard(null);
      setMeasurementProgress(0);

    } catch (error) {
      onNotification?.('模擬失敗: ' + error.message, 'error');
      setDeviceStatus('idle');
    }
  };

  const handleManualScan = async (card) => {
    if (deviceStatus !== 'idle') {
      onNotification?.('裝置忙碌中', 'warning');
      return;
    }
    await simulateFullCycle(card);
  };

  const handleCustomScan = async () => {
    if (!customUID.trim()) {
      onNotification?.('請輸入 UID', 'error');
      return;
    }
    if (deviceStatus !== 'idle') {
      onNotification?.('裝置忙碌中', 'warning');
      return;
    }
    // 使用自定義 UID 創建一個臨時卡片
    const tempCard = { uid: customUID.trim(), name: '自定義卡片' };
    await simulateFullCycle(tempCard);
    setCustomUID(''); // 清空輸入框
  };

  return (
    <div className="card">
      {/* 標題 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Radio className="w-5 h-5 text-blue-600" />
          IoT 裝置模擬器
        </h2>
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
            isRunning
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
        >
          {isRunning ? (
            <>
              <StopCircle className="w-4 h-4" />
              關閉
            </>
          ) : (
            <>
              <PlayCircle className="w-4 h-4" />
              啟動
            </>
          )}
        </button>
      </div>

      {/* 裝置狀態 */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">網路連線:</span>
          <span className={`flex items-center gap-1 text-sm font-medium ${
            isRunning ? 'text-green-600' : 'text-red-600'
          }`}>
            {isRunning ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {isRunning ? '已連線' : '未連線'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">狀態:</span>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
            deviceStatus === 'offline' ? 'bg-gray-200 text-gray-700' :
            deviceStatus === 'idle' ? 'bg-blue-100 text-blue-700' :
            deviceStatus === 'scanning' ? 'bg-yellow-100 text-yellow-700' :
            deviceStatus === 'measuring' ? 'bg-purple-100 text-purple-700' :
            'bg-green-100 text-green-700'
          }`}>
            {deviceStatus === 'offline' ? '離線' :
             deviceStatus === 'idle' ? '待機' :
             deviceStatus === 'scanning' ? '掃描中' :
             deviceStatus === 'measuring' ? '量測中' :
             '傳輸中'}
          </span>
        </div>
      </div>

      {/* 自動模式設置 */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">自動模式</span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={autoMode}
              onChange={(e) => setAutoMode(e.target.checked)}
              disabled={!isRunning}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>
        {autoMode && isRunning && (
          <div className="space-y-2">
            <label className="text-xs text-gray-600 block">
              掃描間隔: {scanInterval} 秒
            </label>
            <input
              type="range"
              min="5"
              max="60"
              value={scanInterval}
              onChange={(e) => setScanInterval(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* 掃描狀態 */}
      {deviceStatus === 'scanning' && currentCard && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-yellow-800">正在檢查 UID...</span>
          </div>
          <div className="text-xs text-yellow-700">{currentCard.uid}</div>
        </div>
      )}

      {/* 量測進度 */}
      {deviceStatus === 'measuring' && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-purple-600 animate-pulse" />
            <span className="text-sm font-medium text-gray-700">量測中...</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div
              className="bg-purple-600 h-2.5 rounded-full transition-all duration-100"
              style={{ width: `${measurementProgress}%` }}
            ></div>
          </div>
          {vitalSigns && (
            <div className="grid grid-cols-4 gap-2 mt-4">
              <div className="bg-white p-2 rounded border border-gray-200 text-center">
                <div className="text-xs text-gray-500">心率</div>
                <div className="text-lg font-bold text-gray-800">{vitalSigns.hr}</div>
              </div>
              <div className="bg-white p-2 rounded border border-gray-200 text-center">
                <div className="text-xs text-gray-500">血壓</div>
                <div className="text-sm font-bold text-gray-800">{vitalSigns.sys}/{vitalSigns.dia}</div>
              </div>
              <div className="bg-white p-2 rounded border border-gray-200 text-center">
                <div className="text-xs text-gray-500">體溫</div>
                <div className="text-lg font-bold text-gray-800">{vitalSigns.temp.toFixed(1)}</div>
              </div>
              <div className="bg-white p-2 rounded border border-gray-200 text-center">
                <div className="text-xs text-gray-500">血氧</div>
                <div className="text-lg font-bold text-gray-800">{vitalSigns.spo2}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 自定義 UID 輸入 */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">自定義 UID</h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={customUID}
            onChange={(e) => setCustomUID(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleCustomScan()}
            placeholder="輸入任意 UID (例如: NEWCARD001)"
            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            disabled={!isRunning || deviceStatus !== 'idle'}
          />
          <button
            onClick={handleCustomScan}
            disabled={!isRunning || deviceStatus !== 'idle'}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              isRunning && deviceStatus === 'idle'
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            掃描
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          💡 提示：輸入未註冊的 UID 可以測試註冊流程
        </p>
      </div>

      {/* RFID 卡片列表 */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">預設 RFID 卡片</h3>
        <div className="space-y-2">
          {rfidCards.map((card) => (
            <div
              key={card.uid}
              className={`p-3 rounded-lg border transition-all ${
                currentCard?.uid === card.uid
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="font-medium text-gray-800 text-sm">{card.name}</div>
                  <div className="text-xs text-gray-500">{card.uid}</div>
                </div>
                {currentCard?.uid === card.uid && deviceStatus !== 'idle' && (
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                )}
              </div>
              <button
                onClick={() => handleManualScan(card)}
                disabled={!isRunning || deviceStatus !== 'idle'}
                className={`w-full px-3 py-1.5 rounded text-sm font-medium transition-all ${
                  isRunning && deviceStatus === 'idle'
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {deviceStatus === 'idle' ? '掃描此卡' : '裝置忙碌'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {autoMode && isRunning && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-blue-700 text-xs text-center">
            🤖 自動模式運行中 - 每 {scanInterval} 秒自動掃描
          </p>
        </div>
      )}
    </div>
  );
};

export default IoTSimulatorCompact;
