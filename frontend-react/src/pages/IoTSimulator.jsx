import { useState, useEffect, useRef } from 'react';
import { Wifi, WifiOff, Activity, Radio, Zap, PlayCircle, StopCircle, Settings } from 'lucide-react';
import api from '../services/api';
import Notification from '../components/Notification';
import { generateRealtimeVitalSign } from '../utils/mockData';
import { getTaipeiTimeISO } from '../utils/timeUtils';

const IoTSimulator = () => {
  // 裝置狀態
  const [deviceStatus, setDeviceStatus] = useState('offline'); // offline, idle, scanning, measuring, transmitting
  const [isRunning, setIsRunning] = useState(false);
  const [notification, setNotification] = useState(null);

  // RFID 相關
  const [rfidCards, setRfidCards] = useState([
    { uid: 'TEST001', name: '王大明', active: false },
    { uid: 'TEST002', name: '李小華', active: false },
    { uid: 'TEST003', name: '陳志強', active: false },
  ]);
  const [currentCard, setCurrentCard] = useState(null);
  const [scanProgress, setScanProgress] = useState(0);

  // 量測數據
  const [vitalSigns, setVitalSigns] = useState(null);
  const [measurementProgress, setMeasurementProgress] = useState(0);
  const [transmissionStatus, setTransmissionStatus] = useState('idle');

  // 設定
  const [autoMode, setAutoMode] = useState(false);
  const [scanInterval, setScanInterval] = useState(10); // 秒
  const [measurementDuration, setMeasurementDuration] = useState(5); // 秒

  // Refs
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

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  // 自動模式
  const startAutoMode = () => {
    const cycle = async () => {
      if (!isRunning || !autoMode) return;

      // 隨機選擇一張卡片
      const randomCard = rfidCards[Math.floor(Math.random() * rfidCards.length)];
      await simulateFullCycle(randomCard);

      // 等待間隔後繼續下一次循環
      timeoutRef.current = setTimeout(cycle, scanInterval * 1000);
    };

    cycle();
  };

  // 完整的量測循環
  const simulateFullCycle = async (card) => {
    try {
      // 1. RFID 掃描
      await simulateRFIDScan(card);

      // 2. 量測生理數據
      const measuredData = await simulateMeasurement(card);

      // 3. 傳輸數據 (傳入測量的數據)
      await simulateTransmission(card, measuredData);

      // 4. 完成
      setDeviceStatus('idle');
      setCurrentCard(null);
      setScanProgress(0);
      setMeasurementProgress(0);

    } catch (error) {
      console.error('Simulation error:', error);
      showNotification('模擬過程發生錯誤: ' + error.message, 'error');
      setDeviceStatus('idle');
    }
  };

  // 模擬 RFID 掃描
  const simulateRFIDScan = (card) => {
    return new Promise((resolve) => {
      setDeviceStatus('scanning');
      setCurrentCard(card);
      setScanProgress(0);

      const duration = 2000; // 2秒掃描時間
      const steps = 20;
      const stepDuration = duration / steps;

      let currentStep = 0;
      const progressInterval = setInterval(() => {
        currentStep++;
        setScanProgress((currentStep / steps) * 100);

        if (currentStep >= steps) {
          clearInterval(progressInterval);
          showNotification(`RFID 掃描成功: ${card.name} (${card.uid})`, 'success');
          resolve();
        }
      }, stepDuration);
    });
  };

  // 模擬量測
  const simulateMeasurement = (card) => {
    return new Promise((resolve) => {
      setDeviceStatus('measuring');
      setMeasurementProgress(0);

      const duration = measurementDuration * 1000;
      const steps = 20;
      const stepDuration = duration / steps;

      let currentStep = 0;
      let latestData = null;

      const progressInterval = setInterval(() => {
        currentStep++;
        setMeasurementProgress((currentStep / steps) * 100);

        // 逐步生成數據
        if (currentStep % 5 === 0) {
          const data = generateRealtimeVitalSign(vitalSigns);
          data.user_uid = card.uid;
          latestData = data;
          setVitalSigns(data);
        }

        if (currentStep >= steps) {
          clearInterval(progressInterval);
          // 最終數據
          const finalData = generateRealtimeVitalSign(vitalSigns);
          finalData.user_uid = card.uid;
          latestData = finalData;
          setVitalSigns(finalData);
          showNotification('生理數據量測完成', 'success');
          resolve(latestData);  // 返回最終數據
        }
      }, stepDuration);
    });
  };

  // 模擬數據傳輸
  const simulateTransmission = async (card, measuredData) => {
    setDeviceStatus('transmitting');
    setTransmissionStatus('sending');

    try {
      // 使用傳入的測量數據，如果沒有則使用 state
      const dataSource = measuredData || vitalSigns;

      if (!dataSource) {
        throw new Error('沒有可用的測量數據');
      }

      // 準備數據 (使用台北時間 UTC+8)
      const dataToSend = {
        user_uid: card.uid,
        heart_rate: dataSource.hr,
        blood_pressure_systolic: dataSource.sys,
        blood_pressure_diastolic: dataSource.dia,
        body_temperature: dataSource.temp,
        spo2: dataSource.spo2,
        measured_at: getTaipeiTimeISO(),
      };

      // 傳輸到後端
      await api.createVitalSigns(dataToSend);

      setTransmissionStatus('success');
      showNotification('數據傳輸成功', 'success');

      // 等待一下讓用戶看到成功狀態
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      setTransmissionStatus('failed');
      showNotification('數據傳輸失敗: ' + error.message, 'error');
      throw error;
    }
  };

  // 手動掃描卡片
  const handleManualScan = async (card) => {
    if (deviceStatus !== 'idle') {
      showNotification('裝置忙碌中,請稍候', 'warning');
      return;
    }

    await simulateFullCycle(card);
  };

  // 添加自定義卡片
  const addCustomCard = () => {
    const uid = prompt('請輸入 UID:');
    const name = prompt('請輸入姓名:');

    if (uid && name) {
      setRfidCards([...rfidCards, { uid, name, active: false }]);
      showNotification('卡片已新增', 'success');
    }
  };

  // 刪除卡片
  const removeCard = (uid) => {
    setRfidCards(rfidCards.filter(card => card.uid !== uid));
    showNotification('卡片已移除', 'success');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 p-6">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      <div className="max-w-7xl mx-auto">
        {/* 標題 */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            IoT 裝置模擬器
          </h1>
          <p className="text-gray-400">模擬 RFID 讀卡機 + 生理參數量測裝置</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左側: 裝置控制 */}
          <div className="lg:col-span-1 space-y-6">
            {/* 裝置狀態 */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Radio className="w-6 h-6" />
                裝置狀態
              </h3>

              <div className="space-y-4">
                {/* 電源狀態 */}
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">電源</span>
                  <button
                    onClick={() => setIsRunning(!isRunning)}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      isRunning
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {isRunning ? (
                      <>
                        <StopCircle className="w-4 h-4 inline mr-2" />
                        關閉裝置
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-4 h-4 inline mr-2" />
                        啟動裝置
                      </>
                    )}
                  </button>
                </div>

                {/* 連線狀態 */}
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">網路連線</span>
                  <span className={`flex items-center gap-2 ${
                    isRunning ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {isRunning ? (
                      <>
                        <Wifi className="w-5 h-5" />
                        已連線
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-5 h-5" />
                        未連線
                      </>
                    )}
                  </span>
                </div>

                {/* 當前狀態 */}
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">當前狀態</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    deviceStatus === 'offline' ? 'bg-gray-600 text-gray-300' :
                    deviceStatus === 'idle' ? 'bg-blue-600 text-white' :
                    deviceStatus === 'scanning' ? 'bg-yellow-600 text-white' :
                    deviceStatus === 'measuring' ? 'bg-purple-600 text-white' :
                    'bg-green-600 text-white'
                  }`}>
                    {deviceStatus === 'offline' ? '離線' :
                     deviceStatus === 'idle' ? '待機' :
                     deviceStatus === 'scanning' ? '掃描中' :
                     deviceStatus === 'measuring' ? '量測中' :
                     '傳輸中'}
                  </span>
                </div>
              </div>
            </div>

            {/* 設定 */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Settings className="w-6 h-6" />
                設定
              </h3>

              <div className="space-y-4">
                {/* 自動模式 */}
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">自動模式</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoMode}
                      onChange={(e) => setAutoMode(e.target.checked)}
                      disabled={!isRunning}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* 掃描間隔 */}
                <div>
                  <label className="text-gray-400 text-sm block mb-2">
                    掃描間隔: {scanInterval} 秒
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="60"
                    value={scanInterval}
                    onChange={(e) => setScanInterval(parseInt(e.target.value))}
                    disabled={!isRunning || !autoMode}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* 量測時間 */}
                <div>
                  <label className="text-gray-400 text-sm block mb-2">
                    量測時間: {measurementDuration} 秒
                  </label>
                  <input
                    type="range"
                    min="3"
                    max="10"
                    value={measurementDuration}
                    onChange={(e) => setMeasurementDuration(parseInt(e.target.value))}
                    disabled={!isRunning}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 中間: 量測顯示 */}
          <div className="lg:col-span-1 space-y-6">
            {/* RFID 掃描區 */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold text-white mb-4">RFID 掃描</h3>

              {deviceStatus === 'scanning' && currentCard && (
                <div className="space-y-4">
                  <div className="text-center py-8">
                    <div className="w-24 h-24 mx-auto mb-4 bg-yellow-600 rounded-full flex items-center justify-center animate-pulse">
                      <Radio className="w-12 h-12 text-white" />
                    </div>
                    <p className="text-white font-medium mb-2">正在掃描...</p>
                    <p className="text-gray-400 text-sm">{currentCard.name}</p>
                  </div>

                  <div className="w-full bg-gray-700 rounded-full h-3">
                    <div
                      className="bg-yellow-500 h-3 rounded-full transition-all duration-100"
                      style={{ width: `${scanProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {deviceStatus !== 'scanning' && currentCard && (
                <div className="text-center py-6 bg-gray-700 rounded-lg">
                  <div className="text-white font-medium mb-1">{currentCard.name}</div>
                  <div className="text-gray-400 text-sm">{currentCard.uid}</div>
                </div>
              )}

              {!currentCard && (
                <div className="text-center py-12 text-gray-500">
                  <Radio className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>等待掃描 RFID 卡片</p>
                </div>
              )}
            </div>

            {/* 量測進度 */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Activity className="w-6 h-6" />
                生理參數量測
              </h3>

              {deviceStatus === 'measuring' && (
                <div className="space-y-4">
                  <div className="text-center py-4">
                    <div className="w-20 h-20 mx-auto mb-4 bg-purple-600 rounded-full flex items-center justify-center animate-pulse">
                      <Activity className="w-10 h-10 text-white" />
                    </div>
                    <p className="text-white font-medium">量測中...</p>
                  </div>

                  <div className="w-full bg-gray-700 rounded-full h-3">
                    <div
                      className="bg-purple-500 h-3 rounded-full transition-all duration-100"
                      style={{ width: `${measurementProgress}%` }}
                    ></div>
                  </div>

                  {/* 即時數據預覽 */}
                  {vitalSigns && (
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <div className="bg-gray-700 p-3 rounded-lg">
                        <div className="text-gray-400 text-xs">心率</div>
                        <div className="text-white text-xl font-bold">{vitalSigns.hr}</div>
                        <div className="text-gray-500 text-xs">bpm</div>
                      </div>
                      <div className="bg-gray-700 p-3 rounded-lg">
                        <div className="text-gray-400 text-xs">血壓</div>
                        <div className="text-white text-xl font-bold">
                          {vitalSigns.sys}/{vitalSigns.dia}
                        </div>
                        <div className="text-gray-500 text-xs">mmHg</div>
                      </div>
                      <div className="bg-gray-700 p-3 rounded-lg">
                        <div className="text-gray-400 text-xs">體溫</div>
                        <div className="text-white text-xl font-bold">{Number(vitalSigns.temp).toFixed(1)}</div>
                        <div className="text-gray-500 text-xs">°C</div>
                      </div>
                      <div className="bg-gray-700 p-3 rounded-lg">
                        <div className="text-gray-400 text-xs">血氧</div>
                        <div className="text-white text-xl font-bold">{vitalSigns.spo2}</div>
                        <div className="text-gray-500 text-xs">%</div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {deviceStatus !== 'measuring' && !vitalSigns && (
                <div className="text-center py-12 text-gray-500">
                  <Activity className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>等待開始量測</p>
                </div>
              )}

              {deviceStatus !== 'measuring' && vitalSigns && (
                <div className="space-y-3">
                  <div className="bg-gray-700 p-4 rounded-lg">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-gray-400 text-sm">心率</div>
                        <div className="text-white text-2xl font-bold">{vitalSigns.hr} <span className="text-sm text-gray-400">bpm</span></div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">血壓</div>
                        <div className="text-white text-2xl font-bold">{vitalSigns.sys}/{vitalSigns.dia} <span className="text-sm text-gray-400">mmHg</span></div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">體溫</div>
                        <div className="text-white text-2xl font-bold">{Number(vitalSigns.temp).toFixed(1)} <span className="text-sm text-gray-400">°C</span></div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-sm">血氧</div>
                        <div className="text-white text-2xl font-bold">{vitalSigns.spo2} <span className="text-sm text-gray-400">%</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 傳輸狀態 */}
            {deviceStatus === 'transmitting' && (
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Zap className="w-6 h-6" />
                  數據傳輸
                </h3>

                <div className="text-center py-8">
                  <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center ${
                    transmissionStatus === 'sending' ? 'bg-blue-600 animate-pulse' :
                    transmissionStatus === 'success' ? 'bg-green-600' :
                    'bg-red-600'
                  }`}>
                    <Zap className="w-10 h-10 text-white" />
                  </div>
                  <p className="text-white font-medium">
                    {transmissionStatus === 'sending' ? '傳輸中...' :
                     transmissionStatus === 'success' ? '傳輸成功!' :
                     '傳輸失敗'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 右側: RFID 卡片列表 */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">RFID 卡片</h3>
                <button
                  onClick={addCustomCard}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  + 新增卡片
                </button>
              </div>

              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {rfidCards.map((card) => (
                  <div
                    key={card.uid}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      currentCard?.uid === card.uid
                        ? 'border-blue-500 bg-blue-900 bg-opacity-30'
                        : 'border-gray-700 bg-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="text-white font-medium">{card.name}</div>
                        <div className="text-gray-400 text-sm">{card.uid}</div>
                      </div>
                      <button
                        onClick={() => removeCard(card.uid)}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        ✕
                      </button>
                    </div>

                    <button
                      onClick={() => handleManualScan(card)}
                      disabled={!isRunning || deviceStatus !== 'idle'}
                      className={`w-full px-3 py-2 rounded-lg font-medium transition-all ${
                        isRunning && deviceStatus === 'idle'
                          ? 'bg-blue-600 hover:bg-blue-700 text-white'
                          : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {deviceStatus === 'idle' ? '掃描此卡' : '裝置忙碌中'}
                    </button>
                  </div>
                ))}
              </div>

              {autoMode && isRunning && (
                <div className="mt-4 p-3 bg-blue-900 bg-opacity-30 border border-blue-700 rounded-lg">
                  <p className="text-blue-300 text-sm text-center">
                    🤖 自動模式已啟用<br />
                    系統將每 {scanInterval} 秒自動掃描卡片
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IoTSimulator;
