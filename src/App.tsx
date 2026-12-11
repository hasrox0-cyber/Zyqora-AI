import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { CinematicIntro } from './components/CinematicIntro';
import { GoogleAnalyticsTracker } from './components/GoogleAnalyticsTracker';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import {
  AboutPage,
  ContactPage,
  PricingPage,
  PrivacyPage,
  SupportPage,
  TermsPage,
} from './pages/PublicPages';
import {
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
  VerifyEmailPage,
} from './pages/AuthPages';
import { DashboardOverview } from './pages/DashboardOverview';
import { ChatPage } from './pages/ChatPage';
import { AIToolStudio, ExplorePage } from './pages/AIToolStudio';
import { ImageStudioPage } from './pages/ImageStudioPage';
import { DocumentIntelligencePage } from './pages/DocumentIntelligencePage';
import { LibraryPage } from './pages/LibraryPages';
import { ProfilePage, SettingsPage, SubscriptionPage } from './pages/AccountPages';
import { AdminPage } from './pages/AdminPage';

function ScrollToHash() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function AppShell() {
  const { preferences } = useAuth();
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    if (window.location.pathname !== '/') return false;
    try {
      if (sessionStorage.getItem('zyqora_intro_seen') === '1') return false;
    } catch {
      return false;
    }
    return true;
  });

  const handleIntroComplete = () => {
    try {
      sessionStorage.setItem('zyqora_intro_seen', '1');
    } catch {
      // ignore storage failure
    }
    setShowIntro(false);
  };

  return (
    <>
      <AmbientBackdrop intensity={preferences?.animationIntensity || 'full'} />
      <GoogleAnalyticsTracker />
      {showIntro && <CinematicIntro onComplete={handleIntroComplete} />}
      <ScrollToHash />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

        {/* Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Protected AI Workspace Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardOverview /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
        <Route path="/chat/:id" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
        <Route path="/explore" element={<ProtectedRoute><ExplorePage /></ProtectedRoute>} />

        <Route path="/writer" element={<ProtectedRoute><AIToolStudio toolKey="writer" /></ProtectedRoute>} />
        <Route path="/coding" element={<ProtectedRoute><AIToolStudio toolKey="coding" /></ProtectedRoute>} />
        <Route path="/research" element={<ProtectedRoute><AIToolStudio toolKey="research" /></ProtectedRoute>} />
        <Route path="/translator" element={<ProtectedRoute><AIToolStudio toolKey="translator" /></ProtectedRoute>} />
        <Route path="/summarizer" element={<ProtectedRoute><AIToolStudio toolKey="summarizer" /></ProtectedRoute>} />
        <Route path="/study" element={<ProtectedRoute><AIToolStudio toolKey="study" /></ProtectedRoute>} />
        <Route path="/email-writer" element={<ProtectedRoute><AIToolStudio toolKey="email" /></ProtectedRoute>} />
        <Route path="/idea-generator" element={<ProtectedRoute><AIToolStudio toolKey="ideas" /></ProtectedRoute>} />
        <Route path="/image-generator" element={<ProtectedRoute><ImageStudioPage /></ProtectedRoute>} />

        <Route path="/files" element={<ProtectedRoute><DocumentIntelligencePage /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><LibraryPage favoritesOnly={false} /></ProtectedRoute>} />
        <Route path="/favorites" element={<ProtectedRoute><LibraryPage favoritesOnly={true} /></ProtectedRoute>} />

        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/subscription" element={<ProtectedRoute><SubscriptionPage /></ProtectedRoute>} />
        <Route path="/billing" element={<ProtectedRoute><SubscriptionPage /></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
