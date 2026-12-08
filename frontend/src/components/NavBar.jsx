import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <Link to={isAuthenticated ? '/my-parcels' : '/login'} className="nav-brand">
        SwiftParcel
      </Link>

      <div className="nav-links">
        {isAuthenticated ? (
          <>
            <Link to="/book">Book Parcel</Link>
            <Link to="/my-parcels">My Parcels</Link>
            {user?.role === 'agent' && <Link to="/agent">Agent Panel</Link>}
            <span className="nav-user">
              {user?.name} ({user?.role})
            </span>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </div>
    </nav>
  );
}
