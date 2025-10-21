"""
醫療預警專家系統 (Medical Expert System)
基於規則的前向推理引擎

特色:
- 多參數綜合分析
- 歷史趨勢判斷
- 個人化風險評估
- 詳細解釋機制
"""

from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple, Any
import statistics

# 台北時區 (UTC+8)
TAIPEI_TZ = timezone(timedelta(hours=8))

def log_with_time(message):
    """輸出帶有台北時間戳記的 LOG"""
    timestamp = datetime.now(TAIPEI_TZ).strftime('%Y-%m-%d %H:%M:%S')
    print(f"[{timestamp}] {message}")

class MedicalExpertSystem:
    """醫療預警專家系統"""

    def __init__(self):
        """初始化專家系統"""
        self.knowledge_base = self._load_knowledge_base()
        self.risk_factors = {}

    def _load_knowledge_base(self) -> List[Dict]:
        """
        載入醫療知識庫 (規則庫)

        每條規則包含:
        - id: 規則編號
        - name: 規則名稱
        - conditions: 觸發條件 (函數)
        - severity: 嚴重程度 (low/medium/high/critical)
        - alert_type: 警報類型
        - message_template: 訊息模板
        - recommendation: 建議措施
        - explanation: 解釋說明
        """

        rules = [
            # ========== 心率相關規則 ==========
            {
                'id': 'HR001',
                'name': '靜息心率過高',
                'conditions': lambda data: data['current']['hr'] > 100,
                'severity': lambda data: 'critical' if data['current']['hr'] > 120 else 'high',
                'alert_type': 'heart_rate_high',
                'message_template': '心率過高: {hr} bpm (正常範圍: 60-100 bpm)',
                'recommendation': '建議立即休息，若持續高於120 bpm請儘速就醫',
                'explanation': '靜息狀態下心率持續過高可能表示心臟負荷過重或存在心律不整'
            },
            {
                'id': 'HR002',
                'name': '靜息心率過低',
                'conditions': lambda data: data['current']['hr'] < 60 and data['current']['hr'] > 40,
                'severity': 'medium',
                'alert_type': 'heart_rate_low',
                'message_template': '心率偏低: {hr} bpm (正常範圍: 60-100 bpm)',
                'recommendation': '若無不適症狀可持續觀察，建議記錄其他相關症狀',
                'explanation': '非運動員靜息心率過低可能與心臟傳導問題或藥物影響有關'
            },
            {
                'id': 'HR003',
                'name': '嚴重心動過緩',
                'conditions': lambda data: data['current']['hr'] <= 40,
                'severity': 'critical',
                'alert_type': 'heart_rate_critical_low',
                'message_template': '心率嚴重過低: {hr} bpm - 需緊急處理',
                'recommendation': '⚠️ 建議立即就醫，可能需要緊急醫療介入',
                'explanation': '心率低於40 bpm屬於嚴重心動過緩，可能導致腦部供血不足'
            },
            {
                'id': 'HR004',
                'name': '心率快速上升',
                'conditions': lambda data: (
                    'history_trend' in data and
                    'hr_avg' in data['history_trend'] and
                    data['current']['hr'] - data['history_trend']['hr_avg'] > 20
                ),
                'severity': 'high',
                'alert_type': 'heart_rate_rapid_increase',
                'message_template': '心率急劇上升: 從平均 {hr_avg:.0f} 上升至 {hr} bpm',
                'recommendation': '建議檢查是否有劇烈活動、緊張焦慮或其他誘發因素',
                'explanation': '心率短時間內大幅上升可能與情緒、藥物或心臟問題有關'
            },

            # ========== 血壓相關規則 ==========
            {
                'id': 'BP001',
                'name': '高血壓第一期',
                'conditions': lambda data: (
                    130 <= data['current']['sys'] < 140 or
                    80 <= data['current']['dia'] < 90
                ),
                'severity': 'medium',
                'alert_type': 'hypertension_stage1',
                'message_template': '血壓偏高: {sys}/{dia} mmHg (正常: <120/80)',
                'recommendation': '建議調整生活作息，減少鹽分攝取，定期監測血壓',
                'explanation': '血壓持續在此範圍屬於高血壓前期，需注意飲食與運動'
            },
            {
                'id': 'BP002',
                'name': '高血壓第二期',
                'conditions': lambda data: (
                    data['current']['sys'] >= 140 or
                    data['current']['dia'] >= 90
                ),
                'severity': 'high',
                'alert_type': 'hypertension_stage2',
                'message_template': '高血壓: {sys}/{dia} mmHg (正常: <120/80)',
                'recommendation': '建議儘速就醫評估，可能需要藥物治療',
                'explanation': '血壓持續高於140/90屬於高血壓，會增加心血管疾病風險'
            },
            {
                'id': 'BP003',
                'name': '高血壓危象',
                'conditions': lambda data: (
                    data['current']['sys'] >= 180 or
                    data['current']['dia'] >= 120
                ),
                'severity': 'critical',
                'alert_type': 'hypertensive_crisis',
                'message_template': '高血壓危象: {sys}/{dia} mmHg - 需緊急處理',
                'recommendation': '⚠️ 立即就醫！可能導致中風或心臟病發作',
                'explanation': '血壓極度升高屬於醫療緊急情況，可能造成器官損傷'
            },
            {
                'id': 'BP004',
                'name': '低血壓',
                'conditions': lambda data: (
                    data['current']['sys'] < 90 or
                    data['current']['dia'] < 60
                ),
                'severity': 'medium',
                'alert_type': 'hypotension',
                'message_template': '血壓偏低: {sys}/{dia} mmHg',
                'recommendation': '建議補充水分，避免突然站立，注意頭暈症狀',
                'explanation': '低血壓可能導致器官供血不足，特別是腦部'
            },

            # ========== 體溫相關規則 ==========
            {
                'id': 'TEMP001',
                'name': '輕度發燒',
                'conditions': lambda data: 37.5 <= data['current']['temp'] < 38.0,
                'severity': 'low',
                'alert_type': 'fever_mild',
                'message_template': '體溫偏高: {temp}°C (正常: 36.0-37.5°C)',
                'recommendation': '建議多休息、補充水分，持續監測體溫變化',
                'explanation': '體溫輕微升高可能是感染初期或環境因素影響'
            },
            {
                'id': 'TEMP002',
                'name': '中度發燒',
                'conditions': lambda data: 38.0 <= data['current']['temp'] < 39.0,
                'severity': 'medium',
                'alert_type': 'fever_moderate',
                'message_template': '發燒: {temp}°C (正常: 36.0-37.5°C)',
                'recommendation': '建議就醫評估，可考慮使用退燒藥，多喝水',
                'explanation': '中度發燒通常表示身體正在對抗感染'
            },
            {
                'id': 'TEMP003',
                'name': '高燒',
                'conditions': lambda data: data['current']['temp'] >= 39.0,
                'severity': 'high',
                'alert_type': 'fever_high',
                'message_template': '高燒: {temp}°C - 需要醫療處置',
                'recommendation': '建議立即就醫，高燒可能導致併發症',
                'explanation': '體溫超過39°C屬於高燒，需要密切監控並接受治療'
            },
            {
                'id': 'TEMP004',
                'name': '體溫過低',
                'conditions': lambda data: data['current']['temp'] < 36.0,
                'severity': 'medium',
                'alert_type': 'hypothermia',
                'message_template': '體溫過低: {temp}°C (正常: 36.0-37.5°C)',
                'recommendation': '注意保暖，若持續過低請就醫檢查',
                'explanation': '體溫過低可能與環境、代謝或循環問題有關'
            },

            # ========== 血氧相關規則 ==========
            {
                'id': 'SPO2001',
                'name': '血氧輕度不足',
                'conditions': lambda data: 90 <= data['current']['spo2'] < 95,
                'severity': 'medium',
                'alert_type': 'hypoxemia_mild',
                'message_template': '血氧濃度偏低: {spo2}% (正常: ≥95%)',
                'recommendation': '建議深呼吸，保持良好通風，若持續低於94%請就醫',
                'explanation': '血氧濃度低於95%表示血液攜氧能力不足'
            },
            {
                'id': 'SPO2002',
                'name': '血氧嚴重不足',
                'conditions': lambda data: data['current']['spo2'] < 90,
                'severity': 'critical',
                'alert_type': 'hypoxemia_severe',
                'message_template': '血氧濃度嚴重不足: {spo2}% - 需緊急處理',
                'recommendation': '⚠️ 立即就醫！可能需要氧氣治療',
                'explanation': '血氧低於90%屬於嚴重缺氧，可能危及生命'
            },

            # ========== 綜合規則 (多參數) ==========
            {
                'id': 'COMBO001',
                'name': '心血管高風險組合',
                'conditions': lambda data: (
                    data['current']['hr'] > 100 and
                    data['current']['sys'] >= 140
                ),
                'severity': 'high',
                'alert_type': 'cardiovascular_risk',
                'message_template': '心血管風險警告: 心率 {hr} bpm + 血壓 {sys}/{dia} mmHg',
                'recommendation': '心率與血壓同時異常，建議儘速就醫進行心血管檢查',
                'explanation': '心率過快合併高血壓會增加心臟負荷，提高心血管事件風險'
            },
            {
                'id': 'COMBO002',
                'name': '感染徵兆組合',
                'conditions': lambda data: (
                    data['current']['temp'] >= 38.0 and
                    data['current']['hr'] > 100
                ),
                'severity': 'high',
                'alert_type': 'infection_suspected',
                'message_template': '可能感染: 發燒 {temp}°C + 心率 {hr} bpm',
                'recommendation': '發燒合併心跳加速可能表示感染，建議就醫檢查',
                'explanation': '體溫升高時心率通常會相應增加，這是身體對感染的反應'
            },
            {
                'id': 'COMBO003',
                'name': '低血壓性休克風險',
                'conditions': lambda data: (
                    data['current']['sys'] < 90 and
                    data['current']['hr'] > 100
                ),
                'severity': 'critical',
                'alert_type': 'shock_risk',
                'message_template': '休克風險: 低血壓 {sys}/{dia} mmHg + 心率過快 {hr} bpm',
                'recommendation': '⚠️ 可能出現休克徵兆，立即就醫！',
                'explanation': '低血壓合併心跳加速可能是循環衰竭的徵兆'
            },

            # ========== 趨勢分析規則 ==========
            {
                'id': 'TREND001',
                'name': '血壓持續上升趨勢',
                'conditions': lambda data: (
                    'history_trend' in data and
                    'sys_avg' in data['history_trend'] and
                    'sys_increasing' in data['history_trend'] and
                    data['current']['sys'] > data['history_trend']['sys_avg'] + 15 and
                    data['history_trend']['sys_increasing']
                ),
                'severity': 'medium',
                'alert_type': 'bp_increasing_trend',
                'message_template': '血壓持續上升: 目前 {sys}/{dia} mmHg (近期平均: {sys_avg:.0f}/{dia_avg:.0f})',
                'recommendation': '血壓呈現上升趨勢，建議增加監測頻率並諮詢醫師',
                'explanation': '血壓的持續上升趨勢比單次高值更需要關注'
            },
            {
                'id': 'TREND002',
                'name': '心率變異度過大',
                'conditions': lambda data: (
                    'history_variability' in data and
                    'hr_std' in data['history_variability'] and
                    data['history_variability']['hr_std'] > 15
                ),
                'severity': 'medium',
                'alert_type': 'hr_high_variability',
                'message_template': '心率波動過大: 標準差 {hr_std:.1f} (建議<15)',
                'recommendation': '心率波動異常，建議評估是否有心律不整',
                'explanation': '心率變異過大可能表示自律神經失調或心律不整'
            },
        ]

        return rules

    def analyze(self, current_data: Dict, history_data: List[Dict] = None,
                user_profile: Dict = None) -> List[Dict]:
        """
        分析生理數據並產生警報

        Args:
            current_data: 當前生理數據 {'hr', 'sys', 'dia', 'temp', 'spo2'}
            history_data: 歷史數據列表
            user_profile: 使用者資料 (年齡、性別、病史等)

        Returns:
            警報列表，每個警報包含:
            - rule_id: 觸發的規則ID
            - alert_type: 警報類型
            - severity: 嚴重程度
            - message: 警報訊息
            - recommendation: 建議措施
            - explanation: 解釋說明
            - triggered_at: 觸發時間
            - confidence: 信心度 (0-1)
        """

        alerts = []

        # 準備分析數據
        analysis_data = {
            'current': current_data,
            'user_profile': user_profile or {}
        }

        # 計算歷史趨勢
        if history_data and len(history_data) > 0:
            analysis_data['history_trend'] = self._calculate_trends(history_data)
            analysis_data['history_variability'] = self._calculate_variability(history_data)

        # 執行規則推理 (前向推理)
        for rule in self.knowledge_base:
            try:
                # 檢查規則條件是否滿足
                if rule['conditions'](analysis_data):
                    # 計算嚴重程度
                    severity = rule['severity']
                    if callable(severity):
                        severity = severity(analysis_data)

                    # 格式化訊息
                    message = rule['message_template'].format(
                        **current_data,
                        **analysis_data.get('history_trend', {}),
                        **analysis_data.get('history_variability', {})
                    )

                    # 計算信心度 (基於數據完整性和歷史一致性)
                    confidence = self._calculate_confidence(
                        current_data,
                        history_data,
                        rule
                    )

                    # 建立警報
                    alert = {
                        'rule_id': rule['id'],
                        'rule_name': rule['name'],
                        'alert_type': rule['alert_type'],
                        'severity': severity,
                        'message': message,
                        'recommendation': rule['recommendation'],
                        'explanation': rule['explanation'],
                        'triggered_at': datetime.now().isoformat(),
                        'confidence': confidence,
                        'data_snapshot': current_data.copy()
                    }

                    alerts.append(alert)

            except Exception as e:
                # 規則執行錯誤，記錄但不中斷
                log_with_time(f"規則 {rule['id']} 執行錯誤: {e}")
                continue

        # 按嚴重程度排序
        severity_order = {'critical': 0, 'high': 1, 'medium': 2, 'low': 3}
        alerts.sort(key=lambda x: severity_order.get(x['severity'], 4))

        return alerts

    def _calculate_trends(self, history_data: List[Dict]) -> Dict:
        """計算歷史趨勢"""
        if not history_data or len(history_data) < 3:
            return {}

        # 取最近的數據
        recent = history_data[:10] if len(history_data) >= 10 else history_data

        # 計算平均值
        hr_values = [d['hr'] for d in recent if d.get('hr')]
        sys_values = [d['sys'] for d in recent if d.get('sys')]
        dia_values = [d['dia'] for d in recent if d.get('dia')]
        temp_values = [d['temp'] for d in recent if d.get('temp')]
        spo2_values = [d['spo2'] for d in recent if d.get('spo2')]

        trends = {}

        if hr_values:
            trends['hr_avg'] = statistics.mean(hr_values)
            trends['hr_increasing'] = self._is_increasing_trend(hr_values)

        if sys_values:
            trends['sys_avg'] = statistics.mean(sys_values)
            trends['sys_increasing'] = self._is_increasing_trend(sys_values)

        if dia_values:
            trends['dia_avg'] = statistics.mean(dia_values)

        if temp_values:
            trends['temp_avg'] = statistics.mean(temp_values)

        if spo2_values:
            trends['spo2_avg'] = statistics.mean(spo2_values)

        return trends

    def _calculate_variability(self, history_data: List[Dict]) -> Dict:
        """計算數據變異度"""
        if not history_data or len(history_data) < 3:
            return {}

        recent = history_data[:10] if len(history_data) >= 10 else history_data

        hr_values = [d['hr'] for d in recent if d.get('hr')]
        sys_values = [d['sys'] for d in recent if d.get('sys')]

        variability = {}

        if len(hr_values) >= 3:
            variability['hr_std'] = statistics.stdev(hr_values)

        if len(sys_values) >= 3:
            variability['sys_std'] = statistics.stdev(sys_values)

        return variability

    def _is_increasing_trend(self, values: List[float]) -> bool:
        """判斷是否為上升趨勢"""
        if len(values) < 3:
            return False

        # 簡單線性迴歸判斷
        n = len(values)
        x = list(range(n))

        # 計算斜率
        x_mean = statistics.mean(x)
        y_mean = statistics.mean(values)

        numerator = sum((x[i] - x_mean) * (values[i] - y_mean) for i in range(n))
        denominator = sum((x[i] - x_mean) ** 2 for i in range(n))

        if denominator == 0:
            return False

        slope = numerator / denominator

        # 斜率大於0.5表示明顯上升趨勢
        return slope > 0.5

    def _calculate_confidence(self, current_data: Dict,
                            history_data: List[Dict],
                            rule: Dict) -> float:
        """
        計算警報的信心度

        考慮因素:
        1. 數據完整性 (所有必要參數是否存在)
        2. 歷史一致性 (是否與歷史趨勢一致)
        3. 異常程度 (偏離正常範圍的程度)
        """

        confidence = 0.5  # 基礎信心度

        # 1. 數據完整性 (+0.2)
        required_fields = ['hr', 'sys', 'dia', 'temp', 'spo2']
        completeness = sum(1 for f in required_fields if current_data.get(f) is not None) / len(required_fields)
        confidence += completeness * 0.2

        # 2. 歷史一致性 (+0.2)
        if history_data and len(history_data) >= 3:
            confidence += 0.2

        # 3. 嚴重程度加成 (+0.1)
        severity = rule.get('severity')
        if callable(severity):
            try:
                severity = severity({'current': current_data})
            except:
                severity = 'medium'

        if severity == 'critical':
            confidence += 0.1

        return min(confidence, 1.0)

    def explain_alert(self, alert: Dict) -> str:
        """
        產生警報的詳細解釋

        Args:
            alert: 警報物件

        Returns:
            詳細的解釋文字
        """

        explanation = f"""
=== 警報詳細說明 ===

【警報類型】{alert['rule_name']} (規則: {alert['rule_id']})
【嚴重程度】{alert['severity'].upper()}
【信心度】{alert['confidence']:.1%}

【偵測到的異常】
{alert['message']}

【醫學解釋】
{alert['explanation']}

【建議措施】
{alert['recommendation']}

【數據快照】
- 心率: {alert['data_snapshot'].get('hr', 'N/A')} bpm
- 血壓: {alert['data_snapshot'].get('sys', 'N/A')}/{alert['data_snapshot'].get('dia', 'N/A')} mmHg
- 體溫: {alert['data_snapshot'].get('temp', 'N/A')} °C
- 血氧: {alert['data_snapshot'].get('spo2', 'N/A')} %

【觸發時間】{alert['triggered_at']}

===================
"""
        return explanation


# ========== 工具函數 ==========

def test_expert_system():
    """測試專家系統"""

    print("="*60)
    print("醫療預警專家系統 - 測試")
    print("="*60)

    expert = MedicalExpertSystem()

    # 測試案例 1: 高血壓 + 心跳過快
    print("\n【測試案例 1】高血壓合併心跳過快")
    current = {
        'hr': 110,
        'sys': 155,
        'dia': 95,
        'temp': 36.8,
        'spo2': 97
    }

    alerts = expert.analyze(current)
    print(f"觸發 {len(alerts)} 個警報:")
    for alert in alerts:
        print(f"  - [{alert['severity'].upper()}] {alert['message']}")

    # 測試案例 2: 血氧過低
    print("\n【測試案例 2】血氧嚴重不足")
    current = {
        'hr': 85,
        'sys': 120,
        'dia': 78,
        'temp': 36.5,
        'spo2': 88
    }

    alerts = expert.analyze(current)
    print(f"觸發 {len(alerts)} 個警報:")
    for alert in alerts:
        print(f"  - [{alert['severity'].upper()}] {alert['message']}")
        if alert['severity'] == 'critical':
            print(expert.explain_alert(alert))

    # 測試案例 3: 正常數值
    print("\n【測試案例 3】正常數值")
    current = {
        'hr': 72,
        'sys': 118,
        'dia': 76,
        'temp': 36.6,
        'spo2': 98
    }

    alerts = expert.analyze(current)
    print(f"觸發 {len(alerts)} 個警報")

    print("\n" + "="*60)
    print("測試完成")
    print("="*60)


if __name__ == '__main__':
    test_expert_system()
