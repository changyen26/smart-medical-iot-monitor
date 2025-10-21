/**
 * 時間工具函數 - 統一使用台北時間 (UTC+8)
 */

/**
 * 將 UTC 時間字串轉換為台北時間並格式化顯示
 * @param {string} utcTimeString - UTC 時間字串
 * @param {object} options - toLocaleString 選項
 * @returns {string} 格式化的台北時間字串
 */
export const formatTaipeiTime = (utcTimeString, options = {}) => {
  if (!utcTimeString) return '--';

  const defaultOptions = {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  };

  const mergedOptions = { ...defaultOptions, ...options };

  try {
    const date = new Date(utcTimeString);
    return date.toLocaleString('zh-TW', mergedOptions);
  } catch (error) {
    console.error('時間格式化錯誤:', error);
    return '--';
  }
};

/**
 * 取得當前台北時間
 * @returns {Date} 台北時間的 Date 物件
 */
export const getTaipeiTime = () => {
  const now = new Date();
  // 轉換為台北時間 (UTC+8)
  const taipeiTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Taipei' }));
  return taipeiTime;
};

/**
 * 將台北時間轉換為 ISO 字串（用於送到後端）
 * @returns {string} ISO 格式的時間字串
 */
export const getTaipeiTimeISO = () => {
  const now = new Date();
  // 取得台北時間的時間戳
  const taipeiTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Taipei' }));
  return taipeiTime.toISOString();
};

/**
 * 格式化為簡短的台北時間顯示（用於圖表）
 * @param {string} utcTimeString - UTC 時間字串
 * @returns {string} 簡短格式的台北時間
 */
export const formatTaipeiTimeShort = (utcTimeString) => {
  return formatTaipeiTime(utcTimeString, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    year: undefined,
    second: undefined
  });
};

/**
 * 計算年齡（基於台北時間）
 * @param {string} birthDate - 出生日期字串
 * @returns {number|null} 年齡
 */
export const calculateAge = (birthDate) => {
  if (!birthDate) return null;

  const today = getTaipeiTime();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return age;
};
