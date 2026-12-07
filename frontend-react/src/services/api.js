import axios from 'axios';

// 智能檢測 API URL
const getApiBaseUrl = () => {
  // 優先使用環境變數
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // 根據當前域名自動選擇後端 URL
  const hostname = window.location.hostname;

  if (hostname === 'doctor.changyen.app') {
    return 'https://doctor-backend.changyen.app/api';
  } else if (hostname === 'doctor.zeabur.app') {
    return 'https://doctor-backend.zeabur.app/api';
  } else if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000/api';
  }

  // 預設值
  return 'http://localhost:5000/api';
};

const API_BASE_URL = getApiBaseUrl();

// API Base URL 已設定（開發環境可在瀏覽器 Network 面板查看）

// 創建 axios 實例
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 增加到 30 秒，適應 Zeabur 冷啟動
  headers: {
    'Content-Type': 'application/json',
  },
});

// 請求攔截器 - 添加 token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 響應攔截器 - 處理錯誤
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // 只有「帶了 token 卻被拒」才算登入過期；公開頁面的 401 交給呼叫端處理
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      // Token 過期或無效，清除本地存儲並重定向到登入頁
      localStorage.removeItem('token');
      localStorage.removeItem('currentUser');
      localStorage.removeItem('currentDoctor');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// API 服務
const api = {
  // 健康檢查
  healthCheck: () => apiClient.get('/health'),

  // 使用者相關
  rfidLogin: (uid) => apiClient.post('/rfid-login', { uid }),
  userLoginWithPassword: (studentId, password) =>
    apiClient.post('/user-login', { student_id: studentId, password: password }),
  getUser: (uid) => apiClient.get(`/users/${uid}`),
  getAllUsers: () => apiClient.get('/users'),
  createUser: (userData) => apiClient.post('/users', userData),
  updateUser: (uid, userData) => apiClient.put(`/users/${uid}`, userData),

  // 醫生相關
  doctorLogin: (username, password) =>
    apiClient.post('/token', { username, password }),
  registerDoctor: (doctorData) =>
    apiClient.post('/register-doctor', doctorData),

  // 生理數據
  getVitalSigns: (uid, limit = 30) =>
    apiClient.get(`/vital-signs/${uid}`, { params: { limit } }),
  createVitalSigns: (vitalData) =>
    apiClient.post('/vital-signs', vitalData),

  // 統計資料
  getStatistics: (uid) => apiClient.get(`/statistics/${uid}`),

  // 健康警報
  getAlerts: (uid) => apiClient.get(`/alerts/${uid}`),
  resolveAlert: (alertId, notes) =>
    apiClient.put(`/alerts/${alertId}/resolve`, { notes }),

  // 專家系統分析
  expertAnalysis: (uid, currentData) =>
    apiClient.post('/expert-analysis', {
      user_uid: uid,
      current_data: currentData
    }),

  // IoT 數據
  sendIoTData: (data) => apiClient.post('/iot/data', data),

  // IoT 裝置查詢卡片是否已註冊
  checkUid: (uid) => apiClient.get(`/check-uid/${uid}`),

  // ESP32 待註冊列表
  getPendingRegistrations: () => apiClient.get('/pending-registrations'),

  // Token 管理
  setToken: (token) => {
    localStorage.setItem('token', token);
  },

  getToken: () => {
    return localStorage.getItem('token');
  },

  clearToken: () => {
    localStorage.removeItem('token');
  },
};

export default api;
