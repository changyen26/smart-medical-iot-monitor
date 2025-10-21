// 生成模擬數據的工具函數

// 生成隨機數值
const randomInRange = (min, max, decimals = 0) => {
  const value = Math.random() * (max - min) + min;
  return decimals > 0 ? parseFloat(value.toFixed(decimals)) : Math.round(value);
};

// 生成指定天數的歷史生理數據
export const generateMockVitalSigns = (days = 30, uid = 'TEST001') => {
  const data = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    // 每天生成 3-5 筆數據
    const recordsPerDay = randomInRange(3, 5);

    for (let j = 0; j < recordsPerDay; j++) {
      const hour = randomInRange(8, 20);
      const minute = randomInRange(0, 59);
      date.setHours(hour, minute, 0, 0);

      data.push({
        vital_id: `mock_${i}_${j}`,
        user_uid: uid,
        hr: randomInRange(60, 100),
        sys: randomInRange(100, 140),
        dia: randomInRange(60, 90),
        temp: randomInRange(36.0, 37.5, 1),
        spo2: randomInRange(95, 100),
        respiratory_rate: randomInRange(12, 20),
        blood_glucose: randomInRange(70, 120),
        measured_at: date.toISOString(),
        created_at: date.toISOString(),
      });
    }
  }

  return data.sort((a, b) => new Date(b.measured_at) - new Date(a.measured_at));
};

// 生成24小時趨勢數據
export const generateTrendData = (type = 'hr') => {
  const data = [];
  const now = new Date();

  for (let i = 23; i >= 0; i--) {
    const date = new Date(now);
    date.setHours(date.getHours() - i, 0, 0, 0);

    let value;
    switch (type) {
      case 'hr':
        value = randomInRange(60, 100);
        break;
      case 'sys':
        value = randomInRange(100, 140);
        break;
      case 'dia':
        value = randomInRange(60, 90);
        break;
      case 'temp':
        value = randomInRange(36.0, 37.5, 1);
        break;
      case 'spo2':
        value = randomInRange(95, 100);
        break;
      default:
        value = randomInRange(60, 100);
    }

    data.push({
      time: date.toISOString(),
      label: `${date.getHours()}:00`,
      value: value,
    });
  }

  return data;
};

// 生成週趨勢數據
export const generateWeeklyTrendData = (type = 'hr') => {
  const data = [];
  const now = new Date();
  const days = ['日', '一', '二', '三', '四', '五', '六'];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    let value;
    switch (type) {
      case 'hr':
        value = randomInRange(60, 100);
        break;
      case 'sys':
        value = randomInRange(100, 140);
        break;
      case 'dia':
        value = randomInRange(60, 90);
        break;
      case 'temp':
        value = randomInRange(36.0, 37.5, 1);
        break;
      case 'spo2':
        value = randomInRange(95, 100);
        break;
      default:
        value = randomInRange(60, 100);
    }

    data.push({
      time: date.toISOString(),
      label: `週${days[date.getDay()]}`,
      value: value,
    });
  }

  return data;
};

// 生成月趨勢數據
export const generateMonthlyTrendData = (type = 'hr') => {
  const data = [];
  const now = new Date();

  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    let value;
    switch (type) {
      case 'hr':
        value = randomInRange(60, 100);
        break;
      case 'sys':
        value = randomInRange(100, 140);
        break;
      case 'dia':
        value = randomInRange(60, 90);
        break;
      case 'temp':
        value = randomInRange(36.0, 37.5, 1);
        break;
      case 'spo2':
        value = randomInRange(95, 100);
        break;
      default:
        value = randomInRange(60, 100);
    }

    data.push({
      time: date.toISOString(),
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      value: value,
    });
  }

  return data;
};

// 生成統計數據
export const generateStatistics = (vitalSigns) => {
  if (!vitalSigns || vitalSigns.length === 0) {
    return {
      avg_heart_rate: null,
      avg_blood_pressure: null,
      avg_temperature: null,
      avg_spo2: null,
      total_measurements: 0,
      alerts_count: 0,
    };
  }

  const hr = vitalSigns.map(v => v.hr).filter(v => v);
  const sys = vitalSigns.map(v => v.sys).filter(v => v);
  const dia = vitalSigns.map(v => v.dia).filter(v => v);
  const temp = vitalSigns.map(v => v.temp).filter(v => v);
  const spo2 = vitalSigns.map(v => v.spo2).filter(v => v);

  const avg = (arr) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  return {
    avg_heart_rate: Math.round(avg(hr)),
    avg_blood_pressure: `${Math.round(avg(sys))}/${Math.round(avg(dia))}`,
    avg_temperature: avg(temp).toFixed(1),
    avg_spo2: Math.round(avg(spo2)),
    total_measurements: vitalSigns.length,
    alerts_count: randomInRange(0, 3),
  };
};

// 生成健康警報
export const generateMockAlerts = (uid = 'TEST001', count = 5) => {
  const alertTypes = [
    { type: 'heart_rate', message: '心率異常', severity: 'high' },
    { type: 'blood_pressure', message: '血壓偏高', severity: 'medium' },
    { type: 'temperature', message: '體溫異常', severity: 'high' },
    { type: 'spo2', message: '血氧濃度偏低', severity: 'critical' },
    { type: 'activity', message: '活動量不足', severity: 'low' },
  ];

  const alerts = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - randomInRange(0, 7));
    date.setHours(randomInRange(8, 20), randomInRange(0, 59), 0, 0);

    const alertType = alertTypes[randomInRange(0, alertTypes.length - 1)];

    alerts.push({
      alert_id: `mock_alert_${i}`,
      user_uid: uid,
      alert_type: alertType.type,
      severity: alertType.severity,
      message: alertType.message,
      threshold_exceeded: randomInRange(100, 150),
      resolved: i > 2, // 前幾個未處理
      resolved_at: i > 2 ? date.toISOString() : null,
      resolved_by: i > 2 ? 'doctor1' : null,
      resolution_notes: i > 2 ? '已處理，持續觀察' : null,
      created_at: date.toISOString(),
    });
  }

  return alerts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};

// 模擬即時 IoT 數據更新
export const generateRealtimeVitalSign = (previousData = null) => {
  if (previousData) {
    // 基於前一筆數據產生合理的變化
    return {
      hr: Math.max(60, Math.min(100, previousData.hr + randomInRange(-5, 5))),
      sys: Math.max(90, Math.min(140, previousData.sys + randomInRange(-3, 3))),
      dia: Math.max(60, Math.min(90, previousData.dia + randomInRange(-2, 2))),
      temp: Math.max(36.0, Math.min(37.5, previousData.temp + randomInRange(-0.2, 0.2, 1))),
      spo2: Math.max(95, Math.min(100, previousData.spo2 + randomInRange(-1, 1))),
      respiratory_rate: Math.max(12, Math.min(20, (previousData.respiratory_rate || 16) + randomInRange(-1, 1))),
      measured_at: new Date().toISOString(),
    };
  }

  // 產生新的隨機數據
  return {
    hr: randomInRange(60, 100),
    sys: randomInRange(100, 140),
    dia: randomInRange(60, 90),
    temp: randomInRange(36.0, 37.5, 1),
    spo2: randomInRange(95, 100),
    respiratory_rate: randomInRange(12, 20),
    measured_at: new Date().toISOString(),
  };
};

// 生成圖表配置
export const getChartConfig = (type = 'line') => {
  const baseConfig = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
      },
      tooltip: {
        enabled: true,
      },
    },
  };

  if (type === 'line') {
    return {
      ...baseConfig,
      scales: {
        y: {
          beginAtZero: false,
        },
      },
    };
  }

  return baseConfig;
};
