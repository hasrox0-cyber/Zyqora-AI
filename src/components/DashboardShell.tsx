import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquarePlus,
  MessageSquare,
  Compass,
  PenTool,
  Code2,
  Sparkles,
  Image as ImageIcon,
  Globe,
  Layers,
  BookOpen,
  Mail,
  Lightbulb,
  FileSearch,
  History,
  Star,
  Settings,
  CreditCard,
  User,
  ShieldAlert,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { ZyqoraLogo } from './ZyqoraLogo';
import { useAuth } from '../context/AuthContext';

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  headerRight,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, subscription, isAdmin, logout } = useAuth();

  const sections = [
    {
      heading: 'Workspace',
      items: [
        { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
        { label: 'New Chat', to: '/chat', icon: MessageSquarePlus },
        { label: 'AI Assistant', to: '/chat?mode=assistant', icon: MessageSquare },
        { label: 'Explore AI', to: '/explore', icon: Compass },
      ],
    },
    {
      heading: 'AI Studios',
      items: [
        { label: 'AI Writer', to: '/writer', icon: PenTool },
        { label: 'AI Coding', to: '/coding', icon: Code2 },
        { label: 'AI Research', to: '/research', icon: Sparkles },
        { label: 'Image Studio', to: '/image-generator', icon: ImageIcon },
        { label: 'AI Translator', to: '/translator', icon: Globe },
        { label: 'AI Summarizer', to: '/summarizer', icon: Layers },
        { label: 'AI Study', to: '/study', icon: BookOpen },
        { label: 'Email Writer', to: '/email-writer', icon: Mail },
        { label: 'Idea Generator', to: '/idea-generator', icon: Lightbulb },
      ],
    },
    {
      heading: 'Knowledge & Memory',
      items: [
        { label: 'Document Intelligence', to: '/files', icon: FileSearch },
        { label: 'Conversation History', to: '/history', icon: History },
        { label: 'Favorites', to: '/favorites', icon: Star },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Profile', to: '/profile', icon: User },
        { label: 'Settings', to: '/settings', icon: Settings },
        { label: 'Subscription', to: '/subscription', icon: CreditCard },
        ...(isAdmin ? [{ label: 'Admin Console', to: '/admin', icon: ShieldAlert }] : []),
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#060612] border-r border-white/10">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <ZyqoraLogo size={28} />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-[#A1A1AA] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Workspace Navigation">
        {sections.map((section) => (
          <div key={section.heading} className="space-y-1">
            <div className="px-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500 mb-1.5">
              {section.heading}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const baseRoute = item.to.split('?')[0];
              const active =
                location.pathname === baseRoute ||
                (baseRoute === '/chat' && location.pathname.startsWith('/chat/'));
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-[#4C1D95]/35 text-white border border-[#A855F7]/40'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#00D9FF]' : 'text-zinc-400'}`} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#A1A1AA] truncate max-w-[140px]">
            {profile?.displayName || user?.email}
          </span>
          <span className="font-mono text-[#00D9FF] uppercase">
            {subscription?.plan || 'free'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-white/10 hover:border-white/25 text-xs text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#03030A] text-white flex relative z-10">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[270px] h-full relative z-10">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-black/60 backdrop-blur-sm"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 border-b border-white/10 bg-[#03030A]/80 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden p-2 rounded-lg border border-white/10 bg-[#080817] text-white cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#A1A1AA] truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerRight}
            <Link
              to="/profile"
              aria-label="User profile"
              className="w-8 h-8 rounded-full border border-white/15 bg-[#080817] flex items-center justify-center text-xs font-semibold text-[#00D9FF] hover:border-[#00D9FF] transition-colors"
            >
              {(profile?.displayName || user?.email || 'Z').slice(0, 1).toUpperCase()}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
