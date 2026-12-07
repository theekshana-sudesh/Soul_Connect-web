// Shared TopBar shown on every logged-in screen.
// Displays privacy lock indicator, persistent "Need help now?" button, user name, and Sign out.

import { Link, useNavigate } from 'react-router-dom';
import { Lock, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import CrisisButton from '../crisis/CrisisButton';

export default function TopBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="bg-surface border-b border-outline-variant px-4 sm:px-6 py-3 flex items-center justify-between gap-3 sticky top-0 z-20">
      <Link
        to="/settings"
        className="inline-flex items-center gap-2 text-xs sm:text-sm text-on-surface-muted hover:text-teal-deep transition-colors"
        title="Manage privacy and consent settings"
      >
        <Lock className="w-4 h-4 text-teal-deep shrink-0" />
        <span className="hidden sm:inline">Your check-ins are private.</span>
        <span className="sm:hidden font-bold text-on-surface">SoulConnect</span>
      </Link>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <CrisisButton />

        <div className="hidden md:flex items-center gap-2 pl-2 border-l border-outline-variant">
          <div className="w-8 h-8 rounded-full bg-lavender-tint text-[#130D58] font-bold text-xs flex items-center justify-center">
            {initials}
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-on-surface">{user?.name}</p>
            <p className="text-[11px] text-on-surface-muted capitalize">{user?.role}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-subtle hover:bg-outline-variant text-on-surface text-xs font-bold transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
