const VitalSignCard = ({ icon: Icon, label, value, unit, status = 'normal' }) => {
  const statusColors = {
    normal: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    critical: 'bg-red-50 text-red-700 border-red-200',
  };

  const statusText = {
    normal: '正常',
    warning: '注意',
    critical: '警告',
  };

  const iconColors = {
    normal: 'text-emerald-600',
    warning: 'text-amber-600',
    critical: 'text-red-600',
  };

  return (
    <div className="card hover:shadow-md transition-all duration-200 group">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-gray-500">
          <Icon className={`w-4 h-4 transition-colors ${iconColors[status]}`} />
          <span className="text-xs font-medium">{label}</span>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[status]} ${status === 'critical' ? 'animate-pulse' : ''}`}>
          {statusText[status]}
        </span>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="text-3xl font-bold text-gray-900 count-up">{value}</span>
        <span className="text-gray-400 text-sm font-medium">{unit}</span>
      </div>
    </div>
  );
};

export default VitalSignCard;
