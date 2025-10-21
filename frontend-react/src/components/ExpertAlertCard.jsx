import { AlertTriangle, Brain, Info, TrendingUp } from 'lucide-react';

const ExpertAlertCard = ({ alert, onResolve }) => {
  /**
   * 專家系統警報卡片
   *
   * Props:
   * - alert: 警報物件
   * - onResolve: 處理警報的回調函數
   */

  // 嚴重程度顏色映射
  const severityColors = {
    critical: 'bg-red-50 border-red-500 text-red-900',
    high: 'bg-orange-50 border-orange-500 text-orange-900',
    medium: 'bg-yellow-50 border-yellow-500 text-yellow-900',
    low: 'bg-blue-50 border-blue-500 text-blue-900'
  };

  const severityBadgeColors = {
    critical: 'bg-red-600 text-white',
    high: 'bg-orange-600 text-white',
    medium: 'bg-yellow-600 text-white',
    low: 'bg-blue-600 text-white'
  };

  const severityIcons = {
    critical: '🚨',
    high: '⚠️',
    medium: '⚡',
    low: 'ℹ️'
  };

  const severity = alert.severity || 'medium';
  const cardColor = severityColors[severity] || severityColors.medium;
  const badgeColor = severityBadgeColors[severity] || severityBadgeColors.medium;

  // 信心度顏色
  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-orange-600';
  };

  return (
    <div className={`${cardColor} border-l-4 rounded-lg p-4 mb-3 shadow-sm hover:shadow-md transition-shadow`}>
      {/* 標題列 */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{severityIcons[severity]}</span>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-lg">{alert.rule_name || alert.message}</h4>
              <span className={`${badgeColor} px-2 py-0.5 rounded text-xs font-medium uppercase`}>
                {severity}
              </span>
            </div>
            {alert.rule_id && (
              <span className="text-xs opacity-60">規則: {alert.rule_id}</span>
            )}
          </div>
        </div>

        {/* 信心度指示器 */}
        {alert.confidence && (
          <div className="flex items-center gap-1">
            <Brain className="w-4 h-4 opacity-60" />
            <span className={`text-sm font-medium ${getConfidenceColor(alert.confidence)}`}>
              {(alert.confidence * 100).toFixed(0)}%
            </span>
          </div>
        )}
      </div>

      {/* 警報訊息 */}
      <div className="mb-3">
        <p className="font-medium text-base mb-2">
          {alert.message}
        </p>

        {/* 數據快照 */}
        {alert.data_snapshot && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 p-2 bg-white bg-opacity-50 rounded">
            {alert.data_snapshot.hr && (
              <div className="text-xs">
                <span className="opacity-60">心率:</span>
                <span className="font-bold ml-1">{alert.data_snapshot.hr} bpm</span>
              </div>
            )}
            {alert.data_snapshot.sys && alert.data_snapshot.dia && (
              <div className="text-xs">
                <span className="opacity-60">血壓:</span>
                <span className="font-bold ml-1">{alert.data_snapshot.sys}/{alert.data_snapshot.dia} mmHg</span>
              </div>
            )}
            {alert.data_snapshot.temp && (
              <div className="text-xs">
                <span className="opacity-60">體溫:</span>
                <span className="font-bold ml-1">{alert.data_snapshot.temp} °C</span>
              </div>
            )}
            {alert.data_snapshot.spo2 && (
              <div className="text-xs">
                <span className="opacity-60">血氧:</span>
                <span className="font-bold ml-1">{alert.data_snapshot.spo2} %</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 醫學解釋 */}
      {alert.explanation && (
        <div className="mb-3 p-3 bg-white bg-opacity-50 rounded">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0 opacity-60" />
            <div>
              <p className="text-sm font-medium opacity-75 mb-1">醫學解釋</p>
              <p className="text-sm opacity-90">{alert.explanation}</p>
            </div>
          </div>
        </div>
      )}

      {/* 建議措施 */}
      {alert.recommendation && (
        <div className="mb-3 p-3 bg-white bg-opacity-50 rounded">
          <div className="flex items-start gap-2">
            <TrendingUp className="w-4 h-4 mt-0.5 flex-shrink-0 opacity-60" />
            <div>
              <p className="text-sm font-medium opacity-75 mb-1">建議措施</p>
              <p className="text-sm opacity-90 font-medium">{alert.recommendation}</p>
            </div>
          </div>
        </div>
      )}

      {/* 時間與處理按鈕 */}
      <div className="flex items-center justify-between text-xs opacity-60 mt-3 pt-3 border-t border-current border-opacity-20">
        <span>
          {alert.triggered_at
            ? `觸發時間: ${new Date(alert.triggered_at).toLocaleString('zh-TW')}`
            : alert.created_at
            ? `建立時間: ${new Date(alert.created_at).toLocaleString('zh-TW')}`
            : ''}
        </span>

        {onResolve && !alert.resolved && (
          <button
            onClick={() => onResolve(alert)}
            className="px-3 py-1 bg-white bg-opacity-80 hover:bg-opacity-100 rounded text-sm font-medium transition-all"
          >
            標記為已處理
          </button>
        )}

        {alert.resolved && (
          <span className="text-green-700 font-medium">
            ✓ 已處理
            {alert.resolved_by && ` (${alert.resolved_by})`}
          </span>
        )}
      </div>
    </div>
  );
};

export default ExpertAlertCard;
