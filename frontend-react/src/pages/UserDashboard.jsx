import { useState, useEffect } from 'react';
import { Heart, Activity, Thermometer, Droplet, Wind, LayoutDashboard, FileText, AlertTriangle, User as UserIcon, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import VitalSignCard from '../components/VitalSignCard';
import StatCard from '../components/StatCard';
import Notification from '../components/Notification';
import Loader from '../components/Loader';
import TrendChart from '../components/TrendChart';
import ExpertAlertCard from '../components/ExpertAlertCard';
import {
  generateTrendData,
  generateWeeklyTrendData,
  generateMonthlyTrendData,
  generateStatistics
} from '../utils/mockData';
import { formatTaipeiTime, formatTaipeiTimeShort } from '../utils/timeUtils';

const UserDashboard = () => {
  const { currentUser } = useAuth();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [vitalSigns, setVitalSigns] = useState(null);
  const [allVitalSigns, setAllVitalSigns] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notification, setNotification] = useState(null);
  const [trendPeriod, setTrendPeriod] = useState('24h'); // 24h, 7d, 30d
  const [selectedVitalType, setSelectedVitalType] = useState('hr');
  const [changePercentages, setChangePercentages] = useState({
    hr: null,
    bp: null,
    spo2: null,
    temp: null
  });
  const [lastDataId, setLastDataId] = useState(null);

  // 生理參數頁面的狀態
  const [vitalsPeriod, setVitalsPeriod] = useState('24h'); // 24h, 7d, 30d, all
  const [vitalsStats, setVitalsStats] = useState({});

  // 個人資料編輯狀態
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    gender: 'male',
    birth_date: '',
    phone: '',
    email: '',
    emergency_contact: '',
    medical_history: '',
    allergies: ''
  });

  const sidebarItems = [
    { id: 'dashboard', label: '儀表板', icon: LayoutDashboard },
    { id: 'vitals', label: '生理參數', icon: Activity },
    { id: 'history', label: '歷史記錄', icon: FileText },
    { id: 'alerts', label: '健康警報', icon: AlertTriangle },
    { id: 'profile', label: '個人資料', icon: UserIcon },
  ];

  useEffect(() => {
    if (currentUser) {
      loadDashboardData(true); // 首次載入

      // 初始化個人資料表單
      setProfileForm({
        name: currentUser.name || '',
        gender: currentUser.gender || 'male',
        birth_date: currentUser.birth_date || '',
        phone: currentUser.phone || '',
        email: currentUser.email || '',
        emergency_contact: currentUser.emergency_contact || '',
        medical_history: currentUser.medical_history || '',
        allergies: currentUser.allergies || ''
      });

      // 每3秒檢查是否有新數據
      const checkInterval = setInterval(async () => {
        try {
          const response = await api.getVitalSigns(currentUser.uid, 1);
          if (response.data && response.data.length > 0) {
            const latestData = response.data[0];
            const latestId = latestData.vital_id;

            // 如果發現新數據（ID 不同），立即刷新
            if (lastDataId !== null && latestId !== lastDataId) {
              console.log('🔄 檢測到新數據，自動刷新...', { old: lastDataId, new: latestId });
              loadDashboardData(false);
            }
          }
        } catch (error) {
          // 靜默處理錯誤，不影響使用者體驗
          console.error('檢查新數據時發生錯誤:', error);
        }
      }, 3000); // 每3秒檢查一次

      return () => {
        clearInterval(checkInterval);
      };
    }
  }, [currentUser, lastDataId]);

  const loadDashboardData = async (isInitialLoad = true) => {
    if (isInitialLoad) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      // 從後端獲取生理數據
      const vitalResponse = await api.getVitalSigns(currentUser.uid, 30);
      if (vitalResponse.data && vitalResponse.data.length > 0) {
        const latestData = vitalResponse.data[0];
        setVitalSigns(latestData); // 最新一筆
        setAllVitalSigns(vitalResponse.data); // 所有數據

        // 更新最新數據 ID，用於檢測新數據
        if (latestData.vital_id) {
          setLastDataId(latestData.vital_id);
        }

        // 計算統計資料
        const stats = generateStatistics(vitalResponse.data);
        setStatistics(stats);

        // 計算變化百分比（比較最近7天和之前7天）
        const changes = calculateChanges(vitalResponse.data);
        setChangePercentages(changes);
      } else {
        // 沒有數據時清空顯示
        setVitalSigns(null);
        setAllVitalSigns([]);
        setStatistics(null);
        setChangePercentages({ hr: null, bp: null, spo2: null, temp: null });
      }

      // 從後端獲取警報
      const alertResponse = await api.getAlerts(currentUser.uid);
      if (alertResponse.data) {
        setAlerts(alertResponse.data);
      } else {
        setAlerts([]);
      }

    } catch (error) {
      console.error('載入數據失敗:', error);
      if (isInitialLoad) {
        showNotification('載入數據失敗: ' + error.message, 'error');
      }
    } finally {
      if (isInitialLoad) {
        setLoading(false);
      } else {
        setIsRefreshing(false);
      }
    }
  };

  const calculateChanges = (data) => {
    if (!data || data.length < 2) {
      return { hr: null, bp: null, spo2: null, temp: null };
    }

    // 將數據按時間排序（最新在前）
    const sorted = [...data].sort((a, b) => new Date(b.measured_at) - new Date(a.measured_at));

    // 計算最近一半和前一半的平均值
    const mid = Math.floor(sorted.length / 2);
    const recent = sorted.slice(0, mid);
    const previous = sorted.slice(mid);

    const avg = (arr, key) => {
      const values = arr.map(v => v[key]).filter(v => v != null && !isNaN(v));
      return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    };

    const calcChange = (recentAvg, prevAvg) => {
      if (prevAvg === 0) return null;
      const change = ((recentAvg - prevAvg) / prevAvg) * 100;
      return change.toFixed(1);
    };

    const recentHr = avg(recent, 'hr');
    const prevHr = avg(previous, 'hr');

    const recentSys = avg(recent, 'sys');
    const prevSys = avg(previous, 'sys');

    const recentSpo2 = avg(recent, 'spo2');
    const prevSpo2 = avg(previous, 'spo2');

    const recentTemp = avg(recent, 'temp');
    const prevTemp = avg(previous, 'temp');

    return {
      hr: calcChange(recentHr, prevHr),
      bp: calcChange(recentSys, prevSys),
      spo2: calcChange(recentSpo2, prevSpo2),
      temp: calcChange(recentTemp, prevTemp)
    };
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const handleProfileChange = (e) => {
    setProfileForm({
      ...profileForm,
      [e.target.name]: e.target.value
    });
  };

  const handleEditProfile = () => {
    setIsEditingProfile(true);
  };

  const handleCancelEdit = () => {
    setIsEditingProfile(false);
    // 重置表單為當前使用者資料
    setProfileForm({
      name: currentUser.name || '',
      gender: currentUser.gender || 'male',
      birth_date: currentUser.birth_date || '',
      phone: currentUser.phone || '',
      email: currentUser.email || '',
      emergency_contact: currentUser.emergency_contact || '',
      medical_history: currentUser.medical_history || '',
      allergies: currentUser.allergies || ''
    });
  };

  const handleSaveProfile = async () => {
    try {
      // 更新使用者資料
      await api.updateUser(currentUser.uid, profileForm);

      // 更新本地 currentUser (需要更新 AuthContext)
      const updatedUser = { ...currentUser, ...profileForm };
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));

      showNotification('個人資料更新成功！', 'success');
      setIsEditingProfile(false);

      // 重新載入頁面以更新資料
      window.location.reload();
    } catch (error) {
      showNotification('更新失敗: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  const getVitalStatus = (value, normalRange) => {
    if (!value || !normalRange) return 'normal';
    const [min, max] = normalRange;

    if (value < min * 0.7 || value > max * 1.3) {
      return 'critical';
    } else if (value < min || value > max) {
      return 'warning';
    }
    return 'normal';
  };

  const getTrendData = () => {
    // 如果有真實數據，使用真實數據
    if (allVitalSigns && allVitalSigns.length > 0) {
      return allVitalSigns.map(vital => ({
        time: vital.measured_at,
        label: formatTaipeiTimeShort(vital.measured_at),
        value: vital[selectedVitalType] || 0
      })).reverse(); // 時間順序
    }

    // 沒有真實數據時返回空陣列
    return [];
  };

  const vitalTypeConfig = {
    hr: { label: '心率', unit: 'bpm', color: '#ef4444', normalRange: [60, 100] },
    sys: { label: '收縮壓', unit: 'mmHg', color: '#f59e0b', normalRange: [90, 140] },
    dia: { label: '舒張壓', unit: 'mmHg', color: '#10b981', normalRange: [60, 90] },
    temp: { label: '體溫', unit: '°C', color: '#8b5cf6', normalRange: [36.0, 37.5] },
    spo2: { label: '血氧', unit: '%', color: '#3b82f6', normalRange: [95, 100] },
  };

  // 根據時間段過濾數據
  const getFilteredVitals = () => {
    if (!allVitalSigns || allVitalSigns.length === 0) return [];

    const now = new Date();
    let cutoffTime;

    switch (vitalsPeriod) {
      case '24h':
        cutoffTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        cutoffTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        cutoffTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'all':
      default:
        return allVitalSigns;
    }

    return allVitalSigns.filter(vital => new Date(vital.measured_at) >= cutoffTime);
  };

  // 計算特定參數的統計資料
  const calculateVitalStats = (vitalKey) => {
    const filteredData = getFilteredVitals();
    if (filteredData.length === 0) return null;

    const values = filteredData.map(v => v[vitalKey]).filter(v => v != null && !isNaN(v));
    if (values.length === 0) return null;

    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const max = Math.max(...values);
    const min = Math.min(...values);

    // 計算標準差
    const squareDiffs = values.map(value => Math.pow(value - avg, 2));
    const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
    const stdDev = Math.sqrt(avgSquareDiff);

    // 計算正常值百分比
    const config = vitalTypeConfig[vitalKey];
    const normalRange = config.normalRange;
    const normalCount = values.filter(v => v >= normalRange[0] && v <= normalRange[1]).length;
    const normalPercentage = (normalCount / values.length) * 100;

    return {
      avg: vitalKey === 'temp' ? avg.toFixed(1) : Math.round(avg),
      max: vitalKey === 'temp' ? max.toFixed(1) : Math.round(max),
      min: vitalKey === 'temp' ? min.toFixed(1) : Math.round(min),
      stdDev: stdDev.toFixed(1),
      count: values.length,
      normalPercentage: normalPercentage.toFixed(1)
    };
  };

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      <Navbar title="MedIoT Dashboard" icon={Heart} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-6">
          <Sidebar
            items={sidebarItems}
            activeItem={activeSection}
            onItemClick={setActiveSection}
          />

          <main className="flex-1 fade-in">
            {/* 儀表板 */}
            {activeSection === 'dashboard' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">
                    健康監控儀表板
                  </h2>
                  <p className="text-gray-600">即時監控您的健康數據</p>
                </div>

                {/* 即時生理參數 */}
                <div className="card">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                      <Heart className="w-5 h-5 text-red-500 animate-heartbeat" />
                      即時生理參數
                    </h3>
                    <span className="flex items-center gap-2 text-sm text-green-600">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-breathe"></span>
                      {isRefreshing ? '更新中...' : 'IoT 裝置連線中'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="fade-in stagger-1">
                      <VitalSignCard
                        icon={Heart}
                        label="心率 (HR)"
                        value={vitalSigns?.hr || '--'}
                        unit="bpm"
                        status={getVitalStatus(vitalSigns?.hr, [60, 100])}
                      />
                    </div>
                    <div className="fade-in stagger-2">
                      <VitalSignCard
                        icon={Droplet}
                        label="收縮壓 (SYS)"
                        value={vitalSigns?.sys || '--'}
                        unit="mmHg"
                        status={getVitalStatus(vitalSigns?.sys, [90, 140])}
                      />
                    </div>
                    <div className="fade-in stagger-3">
                      <VitalSignCard
                        icon={Droplet}
                        label="舒張壓 (DIA)"
                        value={vitalSigns?.dia || '--'}
                        unit="mmHg"
                        status={getVitalStatus(vitalSigns?.dia, [60, 90])}
                      />
                    </div>
                    <div className="fade-in stagger-4">
                      <VitalSignCard
                        icon={Wind}
                        label="血氧 (SpO2)"
                        value={vitalSigns?.spo2 || '--'}
                        unit="%"
                        status={getVitalStatus(vitalSigns?.spo2, [95, 100])}
                      />
                    </div>
                    <div className="fade-in stagger-5">
                      <VitalSignCard
                        icon={Thermometer}
                        label="體溫 (Temp)"
                        value={vitalSigns?.temp ? Number(vitalSigns.temp).toFixed(1) : '--'}
                        unit="°C"
                        status={getVitalStatus(vitalSigns?.temp, [36.0, 37.5])}
                      />
                    </div>
                  </div>
                </div>

                {/* 趨勢圖表與警報 */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 趨勢圖表 */}
                  <div className="card">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-blue-500" />
                        健康趨勢
                      </h3>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setTrendPeriod('24h')}
                          className={`px-3 py-1 text-sm rounded ${
                            trendPeriod === '24h'
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          24小時
                        </button>
                        <button
                          onClick={() => setTrendPeriod('7d')}
                          className={`px-3 py-1 text-sm rounded ${
                            trendPeriod === '7d'
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          7天
                        </button>
                        <button
                          onClick={() => setTrendPeriod('30d')}
                          className={`px-3 py-1 text-sm rounded ${
                            trendPeriod === '30d'
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          30天
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-2 mb-4">
                      {Object.entries(vitalTypeConfig).map(([key, config]) => (
                        <button
                          key={key}
                          onClick={() => setSelectedVitalType(key)}
                          className={`px-3 py-1 text-xs rounded ${
                            selectedVitalType === key
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {config.label}
                        </button>
                      ))}
                    </div>

                    <div style={{ height: '300px' }}>
                      {getTrendData().length > 0 ? (
                        <TrendChart
                          data={getTrendData()}
                          yAxisLabel={vitalTypeConfig[selectedVitalType].label}
                          color={vitalTypeConfig[selectedVitalType].color}
                        />
                      ) : (
                        <div className="h-full flex items-center justify-center text-gray-400">
                          <div className="text-center">
                            <TrendingUp className="w-16 h-16 mx-auto mb-2 opacity-30" />
                            <p>暫無數據</p>
                            <p className="text-sm mt-1">請使用 IoT 模擬器產生數據</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 健康警報 */}
                  <div className="card">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-500" />
                      健康警報
                    </h3>

                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {alerts.filter(a => !a.resolved).length > 0 ? (
                        alerts
                          .filter(a => !a.resolved)
                          .slice(0, 5)
                          .map((alert) => (
                            <div
                              key={alert.alert_id}
                              className={`p-3 rounded-lg ${
                                alert.severity === 'critical'
                                  ? 'bg-red-50 border border-red-200'
                                  : alert.severity === 'high'
                                  ? 'bg-amber-50 border border-amber-200'
                                  : 'bg-blue-50 border border-blue-200'
                              }`}
                            >
                              <div className="font-medium text-gray-800">
                                {alert.alert_type}
                              </div>
                              <div className="text-sm text-gray-600 mt-1">
                                {alert.message}
                              </div>
                              <div className="text-xs text-gray-500 mt-2">
                                {formatTaipeiTime(alert.created_at)}
                              </div>
                            </div>
                          ))
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                          <p>暫無健康警報</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 健康統計 */}
                <div className="card">
                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-green-500" />
                    健康統計 (近30天)
                  </h3>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <StatCard
                      icon={Heart}
                      label="平均心率"
                      value={statistics?.avg_heart_rate ? `${statistics.avg_heart_rate} bpm` : '-- bpm'}
                      change={changePercentages.hr ? `${changePercentages.hr > 0 ? '+' : ''}${changePercentages.hr}%` : '--'}
                    />
                    <StatCard
                      icon={Droplet}
                      label="平均血壓"
                      value={statistics?.avg_blood_pressure || '-- / --'}
                      change={changePercentages.bp ? `${changePercentages.bp > 0 ? '+' : ''}${changePercentages.bp}%` : '--'}
                    />
                    <StatCard
                      icon={Wind}
                      label="平均血氧"
                      value={statistics?.avg_spo2 ? `${statistics.avg_spo2}%` : '--%'}
                      change={changePercentages.spo2 ? `${changePercentages.spo2 > 0 ? '+' : ''}${changePercentages.spo2}%` : '--'}
                    />
                    <StatCard
                      icon={Thermometer}
                      label="平均體溫"
                      value={statistics?.avg_temperature ? `${statistics.avg_temperature} °C` : '-- °C'}
                      change={changePercentages.temp ? `${changePercentages.temp > 0 ? '+' : ''}${changePercentages.temp}%` : '--'}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 生理參數 */}
            {activeSection === 'vitals' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">生理參數詳情</h2>
                    <p className="text-gray-600">查看各項生理參數的詳細資訊與統計分析</p>
                  </div>

                  {/* 時間區間選擇 */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setVitalsPeriod('24h')}
                      className={`px-4 py-2 text-sm rounded ${
                        vitalsPeriod === '24h'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      24小時
                    </button>
                    <button
                      onClick={() => setVitalsPeriod('7d')}
                      className={`px-4 py-2 text-sm rounded ${
                        vitalsPeriod === '7d'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      7天
                    </button>
                    <button
                      onClick={() => setVitalsPeriod('30d')}
                      className={`px-4 py-2 text-sm rounded ${
                        vitalsPeriod === '30d'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      30天
                    </button>
                    <button
                      onClick={() => setVitalsPeriod('all')}
                      className={`px-4 py-2 text-sm rounded ${
                        vitalsPeriod === 'all'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      全部
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {Object.entries(vitalTypeConfig).map(([key, config]) => {
                    const stats = calculateVitalStats(key);
                    const filteredData = getFilteredVitals();

                    return (
                      <div key={key} className="card">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-bold text-gray-800 text-lg">{config.label}</h4>
                          <span className="text-sm text-gray-500">
                            {filteredData.length} 筆數據
                          </span>
                        </div>

                        {/* 當前值 */}
                        <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                          <div className="text-sm text-gray-600 mb-1">目前數值</div>
                          <div className="text-4xl font-bold text-gray-800">
                            {vitalSigns?.[key]
                              ? (key === 'temp' ? Number(vitalSigns[key]).toFixed(1) : vitalSigns[key])
                              : '--'}
                            <span className="text-lg text-gray-500 ml-2">{config.unit}</span>
                          </div>
                        </div>

                        {/* 統計資訊 */}
                        {stats && (
                          <div className="grid grid-cols-3 gap-3 mb-4">
                            <div className="text-center p-3 bg-blue-50 rounded">
                              <div className="text-xs text-gray-600 mb-1">平均</div>
                              <div className="text-lg font-bold text-blue-600">
                                {stats.avg} <span className="text-xs">{config.unit}</span>
                              </div>
                            </div>
                            <div className="text-center p-3 bg-red-50 rounded">
                              <div className="text-xs text-gray-600 mb-1">最高</div>
                              <div className="text-lg font-bold text-red-600">
                                {stats.max} <span className="text-xs">{config.unit}</span>
                              </div>
                            </div>
                            <div className="text-center p-3 bg-green-50 rounded">
                              <div className="text-xs text-gray-600 mb-1">最低</div>
                              <div className="text-lg font-bold text-green-600">
                                {stats.min} <span className="text-xs">{config.unit}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 進階統計 */}
                        {stats && (
                          <div className="mb-4 p-3 bg-purple-50 rounded-lg border border-purple-200">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div>
                                <span className="text-gray-600">標準差:</span>
                                <span className="ml-2 font-medium text-purple-700">
                                  {stats.stdDev} {config.unit}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-600">正常率:</span>
                                <span className="ml-2 font-medium text-purple-700">
                                  {stats.normalPercentage}%
                                </span>
                              </div>
                            </div>
                            <div className="mt-2 text-xs text-gray-500">
                              正常範圍: {config.normalRange[0]} - {config.normalRange[1]} {config.unit}
                            </div>
                          </div>
                        )}

                        {/* 趨勢圖表 */}
                        <div style={{ height: '200px' }}>
                          {filteredData.length > 0 ? (
                            <TrendChart
                              data={filteredData.map(vital => ({
                                time: vital.measured_at,
                                label: formatTaipeiTimeShort(vital.measured_at),
                                value: vital[key] || 0
                              })).reverse()}
                              yAxisLabel={config.label}
                              color={config.color}
                            />
                          ) : (
                            <div className="h-full flex items-center justify-center text-gray-300">
                              <p className="text-sm">暫無數據</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 歷史記錄 */}
            {activeSection === 'history' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">歷史記錄</h2>
                  <p className="text-gray-600">查看過去的健康數據記錄</p>
                </div>

                <div className="card">
                  {allVitalSigns.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">時間</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">心率</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">血壓</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">體溫</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">血氧</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {allVitalSigns.slice(0, 50).map((vital, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatTaipeiTime(vital.measured_at)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {vital.hr} bpm
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {vital.sys}/{vital.dia} mmHg
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {Number(vital.temp).toFixed(1)} °C
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {vital.spo2}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-400">
                      <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
                      <p className="text-lg font-medium">暫無歷史記錄</p>
                      <p className="text-sm mt-2">請使用 IoT 模擬器產生測量數據</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 警報管理 - 使用專家系統警報卡片 */}
            {activeSection === 'alerts' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-7 h-7 text-amber-600" />
                      健康警報管理
                    </h2>
                    <p className="text-gray-600">由專家系統智能分析的健康預警</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-gray-800">
                      {alerts.filter(a => !a.resolved).length}
                    </div>
                    <div className="text-sm text-gray-500">待處理警報</div>
                  </div>
                </div>

                <div className="card">
                  <div className="space-y-4">
                    {alerts.length > 0 ? (
                      alerts.map((alert) => (
                        <ExpertAlertCard
                          key={alert.alert_id}
                          alert={alert}
                          onResolve={null}  // 使用者端不提供處理功能
                        />
                      ))
                    ) : (
                      <div className="text-center py-12 text-gray-500">
                        <AlertTriangle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <p className="text-lg font-medium">暫無健康警報</p>
                        <p className="text-sm mt-2">系統持續監控中，一切正常 ✓</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 警報說明 */}
                <div className="card bg-blue-50 border border-blue-200">
                  <h3 className="font-bold text-blue-900 mb-2">ℹ️ 警報說明</h3>
                  <div className="text-sm text-blue-800 space-y-1">
                    <p>• <strong>專家系統分析</strong>: 所有警報由醫療專家系統根據多參數綜合分析產生</p>
                    <p>• <strong>信心度</strong>: 顯示系統對此警報的確信程度，考慮歷史數據與趨勢</p>
                    <p>• <strong>建議措施</strong>: 根據醫學知識庫提供的個人化健康建議</p>
                    <p>• <strong>嚴重程度</strong>: 🚨 Critical (緊急) | ⚠️ High (高) | ⚡ Medium (中) | ℹ️ Low (低)</p>
                  </div>
                </div>
              </div>
            )}

            {/* 個人資料 */}
            {activeSection === 'profile' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">個人資料</h2>
                    <p className="text-gray-600">查看和編輯您的個人資訊</p>
                  </div>
                  {!isEditingProfile && (
                    <button
                      onClick={handleEditProfile}
                      className="btn btn-primary"
                    >
                      <UserIcon className="w-4 h-4 mr-2" />
                      編輯資料
                    </button>
                  )}
                </div>

                <div className="card">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="label">姓名 *</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          name="name"
                          value={profileForm.name}
                          onChange={handleProfileChange}
                          className="input"
                          required
                        />
                      ) : (
                        <p className="text-lg text-gray-800">{currentUser.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="label">UID / RFID</label>
                      <p className="text-lg text-gray-800 bg-gray-100 p-2 rounded">{currentUser.uid}</p>
                      <p className="text-xs text-gray-500 mt-1">UID 無法修改</p>
                    </div>
                    <div>
                      <label className="label">性別</label>
                      {isEditingProfile ? (
                        <select
                          name="gender"
                          value={profileForm.gender}
                          onChange={handleProfileChange}
                          className="input"
                        >
                          <option value="male">男</option>
                          <option value="female">女</option>
                        </select>
                      ) : (
                        <p className="text-lg text-gray-800">
                          {currentUser.gender === 'male' ? '男' : currentUser.gender === 'female' ? '女' : '未設定'}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="label">生日</label>
                      {isEditingProfile ? (
                        <input
                          type="date"
                          name="birth_date"
                          value={profileForm.birth_date}
                          onChange={handleProfileChange}
                          className="input"
                        />
                      ) : (
                        <p className="text-lg text-gray-800">{currentUser.birth_date || '未設定'}</p>
                      )}
                    </div>
                    <div>
                      <label className="label">電話</label>
                      {isEditingProfile ? (
                        <input
                          type="tel"
                          name="phone"
                          value={profileForm.phone}
                          onChange={handleProfileChange}
                          placeholder="0912-345-678"
                          className="input"
                        />
                      ) : (
                        <p className="text-lg text-gray-800">{currentUser.phone || '未設定'}</p>
                      )}
                    </div>
                    <div>
                      <label className="label">Email</label>
                      {isEditingProfile ? (
                        <input
                          type="email"
                          name="email"
                          value={profileForm.email}
                          onChange={handleProfileChange}
                          placeholder="example@email.com"
                          className="input"
                        />
                      ) : (
                        <p className="text-lg text-gray-800">{currentUser.email || '未設定'}</p>
                      )}
                    </div>
                    <div className="md:col-span-2">
                      <label className="label">緊急聯絡人</label>
                      {isEditingProfile ? (
                        <input
                          type="text"
                          name="emergency_contact"
                          value={profileForm.emergency_contact}
                          onChange={handleProfileChange}
                          placeholder="姓名 / 電話"
                          className="input"
                        />
                      ) : (
                        <p className="text-lg text-gray-800">{currentUser.emergency_contact || '未設定'}</p>
                      )}
                    </div>
                    <div className="md:col-span-2">
                      <label className="label">病史</label>
                      {isEditingProfile ? (
                        <textarea
                          name="medical_history"
                          value={profileForm.medical_history}
                          onChange={handleProfileChange}
                          placeholder="請填寫相關病史..."
                          className="input"
                          rows={3}
                        />
                      ) : (
                        <p className="text-lg text-gray-800">{currentUser.medical_history || '無'}</p>
                      )}
                    </div>
                    <div className="md:col-span-2">
                      <label className="label">過敏史</label>
                      {isEditingProfile ? (
                        <textarea
                          name="allergies"
                          value={profileForm.allergies}
                          onChange={handleProfileChange}
                          placeholder="請填寫過敏史..."
                          className="input"
                          rows={2}
                        />
                      ) : (
                        <p className="text-lg text-gray-800">{currentUser.allergies || '無'}</p>
                      )}
                    </div>
                  </div>

                  {/* 編輯模式按鈕 */}
                  {isEditingProfile && (
                    <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
                      <button
                        onClick={handleCancelEdit}
                        className="btn btn-secondary flex-1"
                      >
                        取消
                      </button>
                      <button
                        onClick={handleSaveProfile}
                        className="btn btn-primary flex-1"
                      >
                        儲存變更
                      </button>
                    </div>
                  )}
                </div>

                {/* 健康摘要 */}
                <div className="card">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">健康摘要</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {statistics?.total_measurements || '--'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">總測量次數</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {allVitalSigns.length > 0 ? alerts.filter(a => a.resolved).length : '--'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">已處理警報</div>
                    </div>
                    <div className="text-center p-4 bg-amber-50 rounded-lg">
                      <div className="text-2xl font-bold text-amber-600">
                        {allVitalSigns.length > 0 ? alerts.filter(a => !a.resolved).length : '--'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">待處理警報</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        {allVitalSigns.length > 0 ? '30' : '--'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">監測天數</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
