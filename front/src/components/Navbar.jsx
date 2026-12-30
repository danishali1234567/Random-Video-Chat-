
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Video, User, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useState } from "react";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/login");
  };

  return (
    <nav className="navbar">

      <Link to="/" className="nav-logo">
        <span className="logo-icon">
          <Video size={23} />
        </span>

        Random<span>Meet</span>
      </Link>

      <button
        className="mobile-menu"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <div className={`nav-links ${menuOpen ? "active" : ""}`}>

        <NavLink to="/" onClick={() => setMenuOpen(false)}>
          Home
        </NavLink>

        {user ? (
          <>
            <NavLink to="/chat" onClick={() => setMenuOpen(false)}>
              Video Chat
            </NavLink>

            <NavLink to="/profile" onClick={() => setMenuOpen(false)}>
              <User size={16} /> Profile
            </NavLink>

            {user.role === "admin" && (
              <NavLink to="/admin" onClick={() => setMenuOpen(false)}>
                Admin
              </NavLink>
            )}

            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={16} /> Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" onClick={() => setMenuOpen(false)}>
              Login
            </Link>

            <Link
              to="/register"
              className="nav-register"
              onClick={() => setMenuOpen(false)}
            >
              Get Started
            </Link>
          </>
        )}

      </div>

    </nav>
  );
}

export default Navbar;
