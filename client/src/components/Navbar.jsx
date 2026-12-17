import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Shield, Settings, LogOut, User } from 'lucide-react';

export default function Navbar() {
  const { actor, logout } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <header className="sticky top-0 z-40 border-b editorial-border bg-[#F7F5F0]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-3 group">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#C66A45]" />
          <span className="font-editorial text-2xl tracking-tight text-[#242424]">
            UNHEARD
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-[#77736C] md:flex">
          {isHome ? (
            <>
              <a href="#how-it-works" className="hover:text-[#242424] transition-colors">
                How It Works
              </a>
              <a href="#topics" className="hover:text-[#242424] transition-colors">
                Explore Topics
              </a>
              <a href="#about" className="hover:text-[#242424] transition-colors">
                About
              </a>
              <a href="#safety" className="hover:text-[#242424] transition-colors">
                Safety
              </a>
            </>
          ) : (
            <>
              <Link to="/" className="hover:text-[#242424] transition-colors">
                Home
              </Link>
              <Link to="/start" className="hover:text-[#242424] transition-colors">
                Random Match
              </Link>
              <Link to="/rooms" className="hover:text-[#242424] transition-colors">
                Private Rooms
              </Link>
              <Link to="/guidelines" className="hover:text-[#242424] transition-colors">
                Safety
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {actor?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded border editorial-border px-3 py-1.5 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] transition-colors"
            >
              <Shield className="h-3.5 w-3.5 text-[#C66A45]" />
              Admin
            </Link>
          )}

          {actor ? (
            <div className="flex items-center gap-2">
              <Link
                to="/settings"
                className="inline-flex items-center gap-2 rounded border editorial-border bg-white px-3 py-1.5 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] transition-colors"
                title="Settings & Identity"
              >
                <Settings className="h-3.5 w-3.5 text-[#77736C]" />
                <span className="max-w-[120px] truncate">{actor.displayName}</span>
              </Link>
              {actor.type === 'user' && (
                <button
                  onClick={logout}
                  className="inline-flex items-center justify-center rounded border editorial-border p-1.5 text-[#77736C] hover:text-[#242424] hover:bg-[#ECE8DF] transition-colors"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded border editorial-border px-3 py-1.5 text-xs font-medium text-[#242424] hover:bg-[#ECE8DF] transition-colors"
            >
              <User className="h-3.5 w-3.5 text-[#77736C]" />
              Sign In
            </Link>
          )}

          <Link
            to="/start"
            className="rounded bg-[#222321] px-4 py-2 text-xs font-medium text-white hover:bg-[#C66A45] transition-colors"
          >
            Start Talking
          </Link>
        </div>
      </div>
    </header>
  );
}
