import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo">
          Hire<span>Hub</span>
        </Link>
        <nav className="main-nav">
          <NavLink to="/" end>
            Find Jobs
          </NavLink>
          {user?.role === 'candidate' && (
            <>
              <NavLink to="/my-applications">My Applications</NavLink>
              <NavLink to="/saved">Saved Jobs</NavLink>
            </>
          )}
          {user?.role === 'employer' && (
            <>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <NavLink to="/post-job" className="btn btn-small btn-primary nav-cta">
                Post a Job
              </NavLink>
            </>
          )}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <span className="user-chip">
                {user.name} · {user.role}
              </span>
              <button className="btn btn-small btn-ghost" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-small btn-ghost">
                Login
              </Link>
              <Link to="/register" className="btn btn-small btn-primary">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
