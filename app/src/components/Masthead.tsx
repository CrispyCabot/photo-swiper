import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider.js';
import { useNetwork } from '../offline/network.js';

export function Masthead() {
  const { status } = useAuth();
  const { online, offlineMode } = useNetwork();

  return (
    <header className="masthead">
      <Link className="masthead__brand" to="/">
        Photo Swiper
      </Link>
      {(!online || offlineMode) && <span className="pill">{offlineMode ? 'Offline mode' : 'Offline'}</span>}
      <span className="masthead__spacer" />
      {status === 'signed-in' ? (
        <nav className="masthead__nav">
          <Link to="/batch">Batch</Link>
          <Link to="/settings">Settings</Link>
        </nav>
      ) : (
        status === 'signed-out' && <Link to="/sign-in">Sign in</Link>
      )}
    </header>
  );
}
