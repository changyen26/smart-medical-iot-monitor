const StatCard = ({ icon: Icon, label, value, change }) => {
  const isPositive = change?.startsWith('+');
  const isNeutral = change === '0.0%' || change === '0%';

  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-3xl font-bold text-gray-800 mb-1">{value}</div>
          <div className="text-sm text-gray-600">{label}</div>
        </div>
        {Icon && (
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Icon className="w-6 h-6 text-blue-600" />
          </div>
        )}
      </div>

      {change && (
        <div
          className={`mt-3 text-sm font-medium ${
            isNeutral
              ? 'text-gray-500'
              : isPositive
              ? 'text-green-600'
              : 'text-red-600'
          }`}
        >
          {change}
        </div>
      )}
    </div>
  );
};

export default StatCard;
