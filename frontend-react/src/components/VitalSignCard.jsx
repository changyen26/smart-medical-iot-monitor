const VitalSignCard = ({ icon: Icon, label, value, unit, status = 'normal' }) => {
  const statusColors = {
    normal: 'bg-green-100 text-green-800',
    warning: 'bg-amber-100 text-amber-800',
    critical: 'bg-red-100 text-red-800',
  };

  const statusText = {
    normal: '正常',
    warning: '異常',
    critical: '危急',
  };

  return (
    <div className="card hover:scale-105 transition-transform">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-gray-600">
          <Icon className="w-5 h-5" />
          <span className="text-sm font-medium">{label}</span>
        </div>
        <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[status]}`}>
          {statusText[status]}
        </span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-bold text-gray-800">{value}</span>
        <span className="text-gray-500 text-lg">{unit}</span>
      </div>
    </div>
  );
};

export default VitalSignCard;
