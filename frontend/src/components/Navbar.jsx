import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login'} className="navbar-brand">
          <span>📊</span> PollManager
        </Link>

        <div className="navbar-right">
          {user ? (
            <div className="navbar-user">
              <div className="navbar-user-info">
                <div className="navbar-user-name">{user.name}</div>
                <span className={`navbar-user-role ${user.role === 'admin' ? 'role-admin' : 'role-user'}`}>
                  {user.role}
                </span>
              </div>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
