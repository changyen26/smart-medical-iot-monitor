import { useState, useEffect } from 'react';
import { Stethoscope, Users, Search, TrendingUp, History } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import Navbar from '../components/Navbar';
import Notification from '../components/Notification';
import Loader from '../components/Loader';
import TrendChart from '../components/TrendChart';
import { generateStatistics } from '../utils/mockData';
import { formatTaipeiTime, formatTaipeiTimeShort, calculateAge } from '../utils/timeUtils';

const DoctorDashboard = () => {
  const { currentDoctor } = useAuth();
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientHistory, setPatientHistory] = useState([]);
  const [patientStats, setPatientStats] = useState(null);
  const [patientAlerts, setPatientAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [trendPeriod, setTrendPeriod] = useState('7d');

  useEffect(() => {
    if (currentDoctor) {
      loadPatients();
    }
  }, [currentDoctor]);

  const loadPatients = async () => {
    setLoading(true);
    try {
      const response = await api.getAllUsers();
      setPatients(response.data || []);
    } catch (error) {
      console.error('載入病患列表失敗:', error);
      showNotification('載入病患列表失敗', 'error');
    } finally {
      setLoading(false);
    }
  };

  const viewPatientDetail = async (patient) => {
    try {
      setLoading(true);
      setSelectedPatient(patient);

      // 從後端獲取真實歷史數據
      const vitalResponse = await api.getVitalSigns(patient.uid, 30);
      const history = vitalResponse.data || [];
      setPatientHistory(history);

      // 計算統計
      const stats = generateStatistics(history);
      setPatientStats(stats);

      // 從後端獲取真實警報
      const alertResponse = await api.getAlerts(patient.uid);
      const alerts = alertResponse.data || [];
      setPatientAlerts(alerts);

      showNotification(`已載入 ${patient.name} 的健康數據`, 'success');
    } catch (error) {
      console.error('載入病患詳情失敗:', error);
      showNotification('載入病患詳情失敗', 'error');
    } finally {
      setLoading(false);
    }
  };

  const resolveAlert = async (alertId) => {
    const notes = window.prompt('請輸入處理備註:');
    if (notes !== null) {
      try {
        // 調用後端 API 更新警報狀態
        await api.resolveAlert(alertId, notes);

        // 更新前端狀態
        setPatientAlerts(prev =>
          prev.map(alert =>
            alert.alert_id === alertId
              ? { ...alert, resolved: 1, resolved_by: currentDoctor.username, resolution_notes: notes }
              : alert
          )
        );
        showNotification('警報已處理', 'success');
      } catch (error) {
        console.error('處理警報失敗:', error);
        showNotification('處理失敗: ' + error.message, 'error');
      }
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };


  const filteredPatients = patients.filter((patient) =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.uid.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && !selectedPatient) {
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

      <Navbar title="醫生管理系統" icon={Stethoscope} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左側: 病患列表 */}
          <div className="lg:col-span-1">
            <div className="card sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-500" />
                  病患列表
                </h3>
                <span className="text-sm text-gray-500">{patients.length} 人</span>
              </div>

              {/* 搜尋 */}
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="搜尋病患..."
                    className="input pl-10"
                  />
                </div>
              </div>

              {/* 病患列表 */}
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {filteredPatients.map((patient) => (
                  <button
                    key={patient.uid}
                    onClick={() => viewPatientDetail(patient)}
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                      selectedPatient?.uid === patient.uid
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-medium text-gray-800">{patient.name}</div>
                    <div className="text-sm text-gray-500 mt-1">
                      {patient.uid} • {calculateAge(patient.birth_date) || '--'}歲
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-xs text-gray-600">正常</span>
                    </div>
                  </button>
                ))}

                {filteredPatients.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">找不到符合的病患</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 右側: 病患詳情 */}
          <div className="lg:col-span-2">
            {selectedPatient ? (
              <div className="space-y-6">
                {/* 病患資訊卡片 */}
                <div className="card">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800 mb-2">
                        {selectedPatient.name}
                      </h2>
                      <div className="flex gap-4 text-sm text-gray-600">
                        <span>UID: {selectedPatient.uid}</span>
                        <span>年齡: {calculateAge(selectedPatient.birth_date) || '--'}歲</span>
                        <span>性別: {selectedPatient.gender === 'male' ? '男' : '女'}</span>
                      </div>
                    </div>
                    <span className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                      健康狀態良好
                    </span>
                  </div>

                  {/* 統計卡片 */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {patientStats?.avg_heart_rate || '--'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">平均心率 (bpm)</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {patientStats?.avg_blood_pressure || '--'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">平均血壓 (mmHg)</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        {patientStats?.avg_spo2 || '--'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">平均血氧 (%)</div>
                    </div>
                    <div className="text-center p-4 bg-amber-50 rounded-lg">
                      <div className="text-2xl font-bold text-amber-600">
                        {patientAlerts.filter(a => !a.resolved).length}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">待處理警報</div>
                    </div>
                  </div>
                </div>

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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div style={{ height: '250px' }}>
                      <TrendChart
                        data={patientHistory.map(v => ({
                          time: v.measured_at,
                          label: formatTaipeiTimeShort(v.measured_at),
                          value: v.hr
                        })).reverse()}
                        title="心率趨勢"
                        yAxisLabel="心率 (bpm)"
                        color="#ef4444"
                      />
                    </div>
                    <div style={{ height: '250px' }}>
                      <TrendChart
                        data={patientHistory.map(v => ({
                          time: v.measured_at,
                          label: formatTaipeiTimeShort(v.measured_at),
                          value: v.sys
                        })).reverse()}
                        title="血壓趨勢"
                        yAxisLabel="收縮壓 (mmHg)"
                        color="#3b82f6"
                      />
                    </div>
                  </div>
                </div>

                {/* 健康警報 */}
                <div className="card">
                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                        🚨
                      </span>
                      健康警報
                    </span>
                    <span className="text-sm text-gray-500">
                      {patientAlerts.filter(a => !a.resolved).length} 個待處理
                    </span>
                  </h3>

                  <div className="space-y-3">
                    {patientAlerts.filter(a => !a.resolved).length > 0 ? (
                      patientAlerts
                        .filter(a => !a.resolved)
                        .slice(0, 5)
                        .map((alert) => (
                          <div
                            key={alert.alert_id}
                            className={`p-4 rounded-lg border-2 ${
                              alert.severity === 'critical'
                                ? 'bg-red-50 border-red-200'
                                : alert.severity === 'high'
                                ? 'bg-amber-50 border-amber-200'
                                : 'bg-blue-50 border-blue-200'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span
                                    className={`px-2 py-1 rounded text-xs font-medium ${
                                      alert.severity === 'critical'
                                        ? 'bg-red-100 text-red-800'
                                        : alert.severity === 'high'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-blue-100 text-blue-800'
                                    }`}
                                  >
                                    {alert.severity === 'critical' ? '危急' : alert.severity === 'high' ? '高' : '中'}
                                  </span>
                                  <span className="text-sm font-medium text-gray-800">
                                    {alert.alert_type}
                                  </span>
                                </div>
                                <div className="text-gray-600 mb-2">{alert.message}</div>
                                <div className="text-xs text-gray-500">
                                  {formatTaipeiTime(alert.created_at)}
                                </div>
                              </div>
                              <button
                                onClick={() => resolveAlert(alert.alert_id)}
                                className="btn btn-primary ml-4"
                              >
                                處理
                              </button>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <p>✅ 暫無待處理警報</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 歷史記錄 */}
                <div className="card">
                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <History className="w-5 h-5 text-gray-500" />
                    量測歷史記錄
                  </h3>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">時間</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">心率</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">血壓</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">體溫</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">血氧</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {patientHistory.slice(0, 20).map((vital, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {formatTaipeiTime(vital.measured_at)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.hr} bpm
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.sys}/{vital.dia}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {Number(vital.temp).toFixed(1)}°C
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                              {vital.spo2}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="text-center py-16 text-gray-500">
                  <Users className="w-20 h-20 mx-auto mb-4 opacity-30" />
                  <h3 className="text-xl font-medium mb-2">請選擇病患</h3>
                  <p className="text-sm">從左側列表中選擇病患以查看詳細資訊</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;
