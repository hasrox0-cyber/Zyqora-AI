import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { ZyqoraLogo } from './ZyqoraLogo';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Features', to: '/#features' },
    { label: 'AI Tools', to: '/#tools' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'About', to: '/about' },
    ...(!user ? [{ label: 'Login', to: '/login' }] : []),
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-[#03030A]/80 backdrop-blur-xl border-b border-white/10'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <Link to="/" className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9FF] rounded-lg">
          <ZyqoraLogo size={32} animated />
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]" aria-label="Main navigation">
          {navItems.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/' && !location.hash
                : location.pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-white group ${
                  active ? 'text-white' : ''
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 bottom-0 h-[2px] bg-gradient-to-r from-[#A855F7] to-[#00D9FF] transition-all duration-200 ${
                    active ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={user ? '/dashboard' : '/signup'}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 transition-all shadow-[0_0_24px_rgba(168,85,247,0.3)] whitespace-nowrap shrink-0"
          >
            {user ? 'Open Dashboard' : 'Get Started'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-lg border border-white/10 bg-[#080817]/80 text-white hover:border-white/25 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#080817]/95 backdrop-blur-xl border-b border-white/10 px-4 py-5 space-y-3">
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="block py-2 text-base font-medium text-[#A1A1AA] hover:text-white transition-colors"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to={user ? '/dashboard' : '/signup'}
            className="block w-full text-center py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] text-white text-sm font-medium"
          >
            {user ? 'Open Dashboard' : 'Get Started'}
          </Link>
        </div>
      )}
    </header>
  );
}
