import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import AgeGateModal from './components/AgeGateModal.jsx';
import LandingPage from './pages/LandingPage.jsx';
import MatchmakingSetupPage from './pages/MatchmakingSetupPage.jsx';
import PrivateRoomsPage from './pages/PrivateRoomsPage.jsx';
import AudioRoomPage from './pages/AudioRoomPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import {
  ContactPage,
  GuidelinesPage,
  PrivacyPage,
  TermsPage,
} from './pages/InfoPages.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#242424]">
          <AgeGateModal />
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/start" element={<MatchmakingSetupPage />} />
              <Route path="/rooms" element={<PrivateRoomsPage />} />
              <Route path="/room/:roomId" element={<AudioRoomPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/guidelines" element={<GuidelinesPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/contact" element={<ContactPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
