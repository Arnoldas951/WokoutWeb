import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Navbar() {
  const { isAuthenticated, username, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    // Awaited so the refresh token is revoked server side before we navigate;
    // logout() swallows network errors and clears local state regardless.
    await logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        Workout Logger
      </Link>
      <div className="navbar-links">
        {isAuthenticated ? (
          <>
            <Link to="/workouts">Workouts</Link>
            <span className="navbar-username">{username}</span>
            <button type="button" className="link-button" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
