import React from 'react';
import { Link } from 'react-router-dom';
import { ZyqoraLogo } from './ZyqoraLogo';

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#03030A]/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          <div className="md:col-span-2 space-y-4">
            <ZyqoraLogo size={32} />
            <p className="text-sm text-[#A1A1AA] max-w-sm leading-relaxed">
              Beyond imagination. Intelligence without limits. A unified artificial intelligence ecosystem for reasoning, writing, software architecture, and document analysis.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
              <li><Link to="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
              <li><Link to="/chat" className="hover:text-white transition-colors">AI Assistant</Link></li>
              <li><Link to="/files" className="hover:text-white transition-colors">Document Intelligence</Link></li>
              <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">AI Studios</h3>
            <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
              <li><Link to="/writer" className="hover:text-white transition-colors">AI Writer</Link></li>
              <li><Link to="/coding" className="hover:text-white transition-colors">AI Coding</Link></li>
              <li><Link to="/research" className="hover:text-white transition-colors">AI Research</Link></li>
              <li><Link to="/translator" className="hover:text-white transition-colors">AI Translator</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Company & Legal</h3>
            <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
              <li><Link to="/about" className="hover:text-white transition-colors">About</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              <li><Link to="/support" className="hover:text-white transition-colors">Support</Link></li>
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A1A1AA]">
          <p>© {new Date().getFullYear()} ZYQORA AI. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
            <span aria-hidden="true">·</span>
            <Link to="/support" className="hover:text-white transition-colors">Help Center</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
