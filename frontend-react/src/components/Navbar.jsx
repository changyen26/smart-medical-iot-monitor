import { Heart, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Navbar = ({ title = 'MedIoT Dashboard', icon: Icon = Heart }) => {
  const { currentUser, currentDoctor, userType, logout } = useAuth();

  const displayName = userType === 'user'
    ? currentUser?.name
    : currentDoctor?.name || currentDoctor?.username;

  const avatarText = displayName
    ? displayName.charAt(0).toUpperCase()
    : userType === 'doctor' ? 'Dr' : 'U';

  return (
    <nav className="bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <Icon className="w-8 h-8 text-blue-600" />
            <h1 className="text-xl font-bold text-gray-800">{title}</h1>
          </div>

          {/* User Profile and Logout */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                {avatarText}
              </div>
              <div>
                <div className="font-medium text-gray-800">{displayName || '載入中...'}</div>
                <div className="text-sm text-gray-500">
                  {userType === 'user' ? '使用者' : '醫生'}
                </div>
              </div>
            </div>

            <button
              onClick={logout}
              className="btn btn-secondary"
            >
              <LogOut className="w-4 h-4" />
              登出
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
