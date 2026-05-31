import React, { useContext } from 'react';
import { Outlet, Link, useLocation, useSearchParams } from 'react-router-dom';
import { Home, User, LogOut, Bell, Search } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { getSocket } from '../services/socket';

const MainLayout = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const [notifications, setNotifications] = React.useState([]);
  const [showNotifications, setShowNotifications] = React.useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [draftQ, setDraftQ] = React.useState(searchParams.get('q') || '');

  React.useEffect(() => {
    if (!user) return;
    const socket = getSocket();

    const handler = (data) => {
      if (!data) return;
      if (!data.receiverId) return;
      if (String(data.receiverId) !== String(user._id)) return;
      setNotifications((prev) => [data, ...prev]);
    };

    socket.on('receive_notification', handler);
    return () => socket.off('receive_notification', handler);
  }, [user]);

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  const applySearch = () => {
    const nextQ = draftQ.trim();
    const params = new URLSearchParams(searchParams);
    if (nextQ) params.set('q', nextQ);
    else params.delete('q');
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="flex h-screen bg-slate-900 text-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-800 border-r border-slate-700 hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 font-bold text-2xl text-blue-500 border-b border-slate-700">
          DevCircle
        </div>
        <nav className="flex-1 px-4 py-6 space-y-2">
          <Link 
            to="/" 
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition ${location.pathname === '/' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
          >
            <Home size={20} />
            <span>Feed</span>
          </Link>
          <Link 
            to="/profile" 
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition ${location.pathname.includes('/profile') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
          >
            <User size={20} />
            <span>Profile</span>
          </Link>
        </nav>
        <div className="p-4 border-t border-slate-700">
          <button 
            onClick={logout}
            className="flex items-center space-x-3 px-4 py-3 w-full text-slate-300 hover:bg-slate-700 rounded-lg transition text-left"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Navbar */}
        <header className="h-16 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-6">
          <div className="md:hidden font-bold text-xl text-blue-500">DevCircle</div>
          <div className="flex-1 max-w-xl hidden md:flex">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search..." 
                value={draftQ}
                onChange={(e) => setDraftQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applySearch();
                }}
                className="w-full bg-slate-700 text-slate-200 border-none rounded-full py-2 pl-10 pr-4 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <button 
                onClick={toggleNotifications}
                className="text-slate-300 hover:text-white transition relative"
              >
                <Bell size={20} />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                    {notifications.length}
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-72 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="p-3 border-b border-slate-700 bg-slate-900/50">
                    <h3 className="font-semibold text-sm">Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-slate-400">No new notifications</div>
                    ) : (
                      notifications.map((notif, idx) => (
                        <div key={idx} className="p-3 border-b border-slate-700/50 text-sm hover:bg-slate-700 transition cursor-pointer">
                          {notif.message}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link to="/profile" className="flex items-center space-x-2 cursor-pointer group">
              <img 
                src={user?.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg"} 
                alt="Avatar" 
                className="w-8 h-8 rounded-full border border-slate-600 group-hover:border-blue-500 transition"
              />
              <span className="font-medium hidden sm:block group-hover:text-blue-400 transition">{user?.username}</span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-900">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default MainLayout;
