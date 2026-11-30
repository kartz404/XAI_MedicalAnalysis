import React from 'react';
import { Home, User, LogOut, Activity, Sparkles, FolderClock, Camera, GitMerge } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import '../styles/dashboard.css';

const Navbar = ({ onLogout }) => {
    const location = useLocation();
    const isActive = (path) => location.pathname.startsWith(path);

    return (
        <div className="navbar-container">
            <nav className="navbar">
                {/* Brand */}
                <Link to="/" className="nav-brand">
                    <div className="brand-icon-box">
                        <Activity size={20} className="text-white" />
                    </div>
                    <span className="nav-brand-text">
                        InfoMeds<span>.AI</span>
                    </span>
                </Link>

                {/* Desktop Links */}
                <div className="nav-links-container">
                    <NavItem
                        to="/"
                        icon={<Home size={18} />}
                        label="Dashboard"
                        active={location.pathname === '/'}
                    />
                    <NavItem
                        to="/analyze"
                        icon={<Sparkles size={18} />}
                        label="Analysis"
                        active={isActive('/analyze')}
                    />
                    <NavItem
                        to="/prescription-scanner"
                        icon={<Camera size={18} />}
                        label="Prescription Scanner"
                        active={isActive('/prescription-scanner')}
                    />
                    <NavItem
                        to="/archive"
                        icon={<FolderClock size={18} />}
                        label="Archive"
                        active={isActive('/archive')}
                    />
                    <NavItem
                        to="/map-records"
                        icon={<GitMerge size={18} />}
                        label="Clinical Map"
                        active={isActive('/map-records')}
                    />
                    <NavItem
                        to="/profile"
                        icon={<User size={18} />}
                        label="Profile"
                        active={isActive('/profile')}
                    />
                </div>

                {/* Logout */}
                <button onClick={onLogout} className="logout-btn">
                    <LogOut size={18} />
                    <span>Sign Out</span>
                </button>
            </nav>

            {/* Mobile Nav */}
            <div className="mobile-nav-wrapper">
                <div className="mobile-nav">
                    <NavItem
                        to="/analyze"
                        icon={<Sparkles size={18} />}
                        label="Analysis"
                        active={isActive('/analyze')}
                    />
                    <NavItem
                        to="/prescription-scanner"
                        icon={<Camera size={18} />}
                        label="Prescription Scanner"
                        active={isActive('/prescription-scanner')}
                    />
                    <NavItem
                        to="/profile"
                        icon={<User size={18} />}
                        label="Profile"
                        active={isActive('/profile')}
                    />
                </div>
            </div>
        </div>
    );
};

const NavItem = ({ to, icon, label, active }) => (
    <Link to={to} className={`nav-link ${active ? 'active' : ''}`}>
        {icon}
        <span>{label}</span>
    </Link>
);

export default Navbar;
