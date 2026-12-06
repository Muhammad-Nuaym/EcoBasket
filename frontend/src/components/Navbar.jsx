import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Leaf,
  ShoppingCart,
  Scale,
  User,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Package,
  Search,
  ChevronDown,
  Truck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCompare } from '../context/CompareContext';
import { productAPI } from '../services/api';
import BrandLogo from './BrandLogo';

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const { compareIds } = useCompare();
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);

  useEffect(() => {
    productAPI
      .getCategories()
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setShopOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShopOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMenuOpen(false);
    if (q) {
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  const isShopActive = location.pathname === '/shop';

  return (
    <>
      {/* Top Deep Forest Green Announcement Bar */}
      <div className="announcement-bar">
        <div className="container announcement-inner">
          <div className="announcement-item">
            <Truck size={14} aria-hidden="true" />
            <span>Free Shipping on Orders Above ₹999 | Shop Sustainably</span>
          </div>
          <div className="announcement-right">
            <span className="announcement-item">
              <Leaf size={13} aria-hidden="true" /> Go Green
            </span>
            <span className="announcement-item">
              <Sparkles size={13} aria-hidden="true" /> Transparent 100-Pt Eco Score
            </span>
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation Bar */}
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" onClick={() => setMenuOpen(false)} aria-label="EcoBasket Home">
            <BrandLogo variant="primary" size="md" showTagline={false} />
          </Link>

          <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Home
            </NavLink>

            <div className="nav-dropdown-wrap" ref={dropdownRef}>
              <button
                type="button"
                className={`nav-link ${isShopActive ? 'active' : ''}`}
                onClick={() => setShopOpen((prev) => !prev)}
                aria-expanded={shopOpen}
                aria-haspopup="true"
              >
                Shop{' '}
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  style={{
                    transform: shopOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.18s ease',
                  }}
                />
              </button>

              {shopOpen && (
                <div className="nav-dropdown-menu" role="menu">
                  <Link
                    to="/shop"
                    className="nav-dropdown-item"
                    style={{ fontWeight: 700, color: 'var(--color-forest)' }}
                  >
                    <span>All Sustainable Products</span>
                    <span>&rarr;</span>
                  </Link>
                  <div className="nav-dropdown-divider" />
                  {categories.map((cat) => (
                    <Link
                      key={cat.name}
                      to={`/shop?category=${encodeURIComponent(cat.name)}`}
                      className="nav-dropdown-item"
                    >
                      <span>{cat.name}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
                        {cat.count}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <NavLink
              to="/compare"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Scale size={15} aria-hidden="true" />
              Compare
              {compareIds.length > 0 && (
                <span className="count-pill tabular-nums">{compareIds.length}</span>
              )}
            </NavLink>

            <NavLink
              to={isAuthenticated ? '/orders' : '/login'}
              className={({ isActive }) => `nav-link ${isActive && isAuthenticated ? 'active' : ''}`}
            >
              <Package size={15} aria-hidden="true" />
              Track Order
            </NavLink>

            <NavLink
              to="/about"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              About
            </NavLink>

            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <ShieldCheck size={15} aria-hidden="true" />
                Admin
              </NavLink>
            )}

            {/* Mobile Drawer Search & Auth */}
            <div className="mobile-auth-links">
              <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.45rem', width: '100%' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search sustainable products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" aria-label="Search">
                  <Search size={15} />
                </button>
              </form>

              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/profile"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <User size={16} aria-hidden="true" /> Profile ({user?.name?.split(' ')[0]})
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn btn-outline btn-sm"
                    style={{ width: '100%' }}
                  >
                    <LogOut size={15} aria-hidden="true" /> Logout
                  </button>
                </>
              ) : (
                <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                  <Link to="/login" className="btn btn-outline btn-sm" style={{ flex: 1 }}>
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Desktop Search Bar */}
          <form className="nav-search-form" onSubmit={handleSearchSubmit}>
            <Search size={15} className="nav-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="nav-search-input"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search sustainable products"
            />
          </form>

          {/* Right Action Controls */}
          <div className="nav-actions">
            <div className="desktop-auth-actions">
              {isAuthenticated ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Link to="/profile" className="icon-btn" title={user?.email}>
                    <User size={15} aria-hidden="true" />
                    <span style={{ maxWidth: '82px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {user?.name?.split(' ')[0]}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn btn-outline btn-sm btn-pill"
                    title="Logout"
                    aria-label="Logout"
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              ) : (
                <Link to="/login" className="icon-btn">
                  <User size={15} aria-hidden="true" />
                  <span>Login</span>
                </Link>
              )}
            </div>

            <Link to="/cart" className="icon-btn" aria-label="Shopping Cart">
              <ShoppingCart size={16} aria-hidden="true" />
              <span className="hide-mobile">Cart</span>
              <span className="count-pill tabular-nums">{cart.itemCount || 0}</span>
            </Link>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
};

export default Navbar;
