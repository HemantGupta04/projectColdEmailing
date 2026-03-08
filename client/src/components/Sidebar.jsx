import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Bot,
  History,
  Settings,
  LogOut,
  Mail,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/ai-agent', label: 'AI Agent', icon: Bot },
  { path: '/history', label: 'History', icon: History },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl bg-dark-800 border border-dark-600 text-dark-200 hover:text-white transition-colors"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-screen z-40 flex flex-col
        bg-dark-900/95 backdrop-blur-xl border-r border-dark-700/50
        transition-all duration-300 ease-in-out
        ${collapsed ? 'w-20' : 'w-64'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-6 border-b border-dark-700/50">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center flex-shrink-0 shadow-lg shadow-accent-500/20">
            <Mail size={20} className="text-white" />
          </div>
          {!collapsed && (
            <div className="animate-fade-in">
              <h1 className="text-lg font-bold bg-gradient-to-r from-white to-dark-200 bg-clip-text text-transparent">
                ColdReach
              </h1>
              <p className="text-[10px] text-dark-400 uppercase tracking-wider">AI Email Platform</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <NavLink
                key={path}
                to={path}
                onClick={() => setMobileOpen(false)}
                className={`
                  group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200
                  ${isActive
                    ? 'bg-accent-500/10 text-accent-400 border border-accent-500/20 shadow-sm shadow-accent-500/5'
                    : 'text-dark-300 hover:text-dark-100 hover:bg-dark-800/50'
                  }
                `}
              >
                <Icon size={20} className={`flex-shrink-0 ${isActive ? 'text-accent-400' : 'text-dark-400 group-hover:text-dark-200'}`} />
                {!collapsed && <span className="text-sm font-medium">{label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Collapse toggle (desktop) */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center justify-center py-3 mx-3 mb-2 rounded-xl text-dark-400 hover:text-dark-200 hover:bg-dark-800/50 transition-all"
        >
          <Menu size={18} />
        </button>

        {/* User */}
        {user && (
          <div className="px-3 pb-4 border-t border-dark-700/50 pt-4">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent-400 to-purple-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0 animate-fade-in">
                  <p className="text-sm font-medium text-dark-100 truncate">{user.name}</p>
                  <p className="text-xs text-dark-400 truncate">{user.email}</p>
                </div>
              )}
            </div>
            <button
              onClick={logout}
              className="mt-2 w-full flex items-center gap-3 px-3 py-2 rounded-xl text-dark-400 hover:text-red-400 hover:bg-red-500/5 transition-all duration-200"
            >
              <LogOut size={18} className="flex-shrink-0" />
              {!collapsed && <span className="text-sm">Logout</span>}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
