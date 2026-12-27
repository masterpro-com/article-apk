import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WelcomeVoice } from './components/WelcomeVoice';
import { ToastProvider } from './context/ToastContext';
import { MediaPlayerProvider } from './context/MediaPlayerContext';
import { GlobalMiniPlayer } from './components/GlobalMiniPlayer';
import { PermissionsPromptModal } from './components/PermissionsPromptModal';
import { InterstitialAdModal } from './components/InterstitialAdModal';
import { Layout } from './components/Layout';
import { LoadingState } from './components/UI';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { LearnPage } from './pages/LearnPage';
import { ArticleReaderPage } from './pages/ArticleReaderPage';
import { ChatsPage } from './pages/ChatsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { TeacherStudioPage } from './pages/TeacherStudioPage';
import { MiniAppPage } from './pages/MiniAppPage';
import { WheelPage } from './pages/WheelPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { SavedPage } from './pages/SavedPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AiChatPage } from './pages/AiChatPage';
import { WalletPage } from './pages/WalletPage';
import { TermsPage } from './pages/TermsPage';
import { GuidePage } from './pages/GuidePage';
import { MediaPage } from './pages/MediaPage';
import { MediaDetailPage } from './pages/MediaDetailPage';
import { BetaSpeakingTestPage } from './pages/BetaSpeakingTestPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { AboutPage } from './pages/AboutPage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { UserPageView } from './pages/UserPageView';
import { NotFoundPage } from './pages/NotFoundPage';
import { OAuthAuthorizePage } from './pages/OAuthAuthorizePage';
import { WebViewGuard } from './components/WebViewGuard';
import { SeoHead } from './components/SeoHead';
import { SelectionMenu } from './components/SelectionMenu';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div className="card" style={{ maxWidth: 460, textAlign: 'center', padding: '2rem' }}>
            <h2 style={{ marginBottom: '0.5rem' }}>Something went wrong</h2>
            <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>{this.state.message}</p>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload Page</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ProtectedRoute({ children, staffOnly = false }) {
  const { user, loading, isTvMode } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/auth" replace />;
  if (staffOnly && (isTvMode || !['teacher', 'moderator', 'admin', 'super_admin'].includes(user.role))) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function HandleOrNotFound() {
  const { handle } = useParams();
  if (handle && handle.startsWith('@') && handle.length > 1) {
    return <PublicProfilePage handleUsername={handle} />;
  }
  return <NotFoundPage />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MediaPlayerProvider>
        <BrowserRouter>
        <WelcomeVoice />
          <SeoHead /><WebViewGuard><ErrorBoundary>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/oauth/authorize" element={<OAuthAuthorizePage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/test/beta/speaking" element={<BetaSpeakingTestPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/miniapp" element={<MiniAppPage />} />
            <Route path="/u/:username" element={<PublicProfilePage />} />
            <Route path="/userpage/:username" element={<UserPageView />} />
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/media" element={<MediaPage />} />
              <Route path="/media/:id" element={<MediaDetailPage />} />
              <Route path="/reading" element={<LearnPage />} />
              <Route path="/reading/:slug" element={<ArticleReaderPage />} />
              <Route path="/wheel" element={<WheelPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/ai" element={<ProtectedRoute><AiChatPage /></ProtectedRoute>} />
              <Route path="/saved" element={<ProtectedRoute><SavedPage /></ProtectedRoute>} />
              <Route path="/wallet" element={<ProtectedRoute><WalletPage /></ProtectedRoute>} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/suhbat" element={<ProtectedRoute><ChatsPage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/studio" element={<ProtectedRoute staffOnly><TeacherStudioPage /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute staffOnly><AdminPage /></ProtectedRoute>} />
            </Route>
            <Route path="/:handle" element={<HandleOrNotFound />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <GlobalMiniPlayer />
          <PermissionsPromptModal />
          <InterstitialAdModal />
          <SelectionMenu /></ErrorBoundary></WebViewGuard>
        </BrowserRouter>
        </MediaPlayerProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
