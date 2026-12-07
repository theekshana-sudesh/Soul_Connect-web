// Responsive navigation: left sidebar on desktop (lg+) and fixed bottom bar on mobile.

import { NavLink } from 'react-router-dom';
import {
  Home,
  ClipboardCheck,
  TrendingUp,
  Calendar,
  Users,
  BookOpen,
  Shield,
  LayoutDashboard,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function getNavItems(role) {
  if (role === 'student') {
    return [
      { to: '/student', label: 'Home', icon: Home },
      { to: '/assessment', label: 'Self Check-in', icon: ClipboardCheck },
      { to: '/results', label: 'Mood Trends', icon: TrendingUp },
      { to: '/appointments', label: 'Book Counsellor', icon: Calendar },
      { to: '/community', label: 'Community', icon: Users },
      { to: '/resources', label: 'Resources', icon: BookOpen },
      { to: '/settings', label: 'Privacy', icon: Shield },
    ];
  }

  if (role === 'counsellor') {
    return [
      { to: '/counsellor', label: 'Counsellor Desk', icon: LayoutDashboard },
      { to: '/resources', label: 'Resources', icon: BookOpen },
      { to: '/settings', label: 'Privacy', icon: Shield },
    ];
  }

  // moderator or admin
  return [
    { to: '/admin', label: role === 'moderator' ? 'Moderation' : 'Admin Panel', icon: LayoutDashboard },
    { to: '/resources', label: 'Resources', icon: BookOpen },
    { to: '/settings', label: 'Privacy', icon: Shield },
  ];
}

export default function Sidebar() {
  const { user } = useAuth();
  const items = getNavItems(user?.role);

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-surface-card border-r border-outline-variant min-h-screen p-5 justify-between">
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-lg bg-soft-teal text-[#00201C] flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-lg text-on-surface block leading-none">
                SoulConnect
              </span>
              <span className="text-xs text-on-surface-muted capitalize">{user?.role} space</span>
            </div>
          </div>

          <nav className="flex flex-col gap-1.5" aria-label="Main navigation">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                      isActive
                        ? 'bg-teal-tint text-[#00201C]'
                        : 'text-on-surface hover:bg-surface-subtle'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-lg bg-surface p-3.5 border border-outline-variant flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-teal-deep shrink-0 mt-0.5" />
            <p className="text-xs text-on-surface-muted leading-relaxed">
              Your check-ins and sensitive notes are private and encrypted.
            </p>
          </div>
          <NavLink
            to="/team"
            className={({ isActive }) =>
              `text-xs font-bold px-2 py-1 rounded-md transition-colors ${
                isActive ? 'text-teal-deep underline' : 'text-on-surface-muted hover:text-teal-deep'
              }`
            }
          >
            Project Team (SE2204)
          </NavLink>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-card border-t border-outline-variant px-2 py-1.5 flex items-center justify-around"
        aria-label="Mobile navigation"
      >
        {items.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 rounded-md text-[11px] font-semibold ${
                  isActive ? 'text-teal-deep bg-teal-tint/60' : 'text-on-surface-muted'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
