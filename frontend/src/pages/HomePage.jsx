import React, { useState, useEffect } from 'react';
import { User, Activity, Calendar, ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../styles/dashboard.css'; // Import the new vanilla CSS

const HomePage = ({ token }) => {
    // 1. Instantly load from cache if available
    const [user, setUser] = useState(() => {
        const cached = localStorage.getItem('user_profile');
        if (!cached) return null;
        try {
            return JSON.parse(cached);
        } catch (e) {
            localStorage.removeItem('user_profile');
            return null;
        }
    });
    // Only show loading screen if we have no cache at all
    const [loading, setLoading] = useState(!localStorage.getItem('user_profile'));

    // 2. Background fetch to keep data fresh without blocking the UI
    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await fetch('http://127.0.0.1:8000/users/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    setUser(data);
                    // Update cache silently
                    localStorage.setItem('user_profile', JSON.stringify(data));
                }
            } catch (error) {
                console.error("Failed to fetch user data", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [token]);

    const firstName = user?.full_name ? user.full_name : (user?.username || 'User');

    if (loading) return <div className="loading-screen">Loading...</div>;

    return (
        <div className="dashboard-container">
            {/* Hero Section */}
            <div className="hero-banner">
                <div className="hero-content">
                    <div className="hero-tag">
                        <Sparkles size={14} />
                        <span>Deterministic Clinical Insights</span>
                    </div>

                    <h1 className="hero-title">
                        Welcome back,<br />
                        <span>{firstName}</span> 👋
                    </h1>

                    <p className="hero-description">
                        Your personal health timeline is active. Review your latest analytics or upload a new report to get started.
                    </p>

                    <div className="hero-actions">
                        <Link to="/analyze">
                            <button className="btn-primary">
                                Start New Analysis <ArrowRight size={20} />
                            </button>
                        </Link>
                        <Link to="/profile">
                            <button className="btn-secondary">
                                View Profile
                            </button>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">

                {/* Profile Card */}
                <Link to="/profile" style={{ textDecoration: 'none' }}>
                    <div className="stat-card hover-card" style={{ height: '100%', cursor: 'pointer' }}>
                        <div className="card-icon">
                            <User size={32} />
                        </div>
                        <div className="card-header">
                            <span className="card-label">Patient Profile</span>
                            <div className="card-value">{user?.full_name || "N/A"}</div>
                        </div>

                        <div className="profile-details">
                            <div className="profile-row">
                                <span>Age</span>
                                <span>{user?.age || "-"} years</span>
                            </div>
                            <div className="profile-row">
                                <span>Gender</span>
                                <span>{user?.gender || "-"}</span>
                            </div>
                        </div>
                    </div>
                </Link>

                {/* Archive Card */}
                <div className="stat-card">
                    <div className="card-icon" style={{ color: '#2dd4bf' }}>
                        <Calendar size={32} />
                    </div>
                    <div className="card-header">
                        <span className="card-label">History Management</span>
                        <div className="card-value">Missing Records?</div>
                    </div>
                    <p style={{ color: '#94a3b8', lineHeight: '1.6' }}>
                        Upload your old medical reports to build a comprehensive timeline.
                    </p>
                    <Link to="/archive">
                        <button className="btn-archive">
                            Go to Archive <ArrowRight size={18} />
                        </button>
                    </Link>
                </div>

                {/* Health Score Card */}
                <div className="stat-card">
                    <div className="card-icon" style={{ color: '#fbbf24' }}>
                        <Sparkles size={32} />
                    </div>
                    <div className="card-header">
                        <span className="card-label">Health Score</span>
                        <div className="card-value">
                            {user?.health_score !== undefined && user?.health_score !== null ? user.health_score : "N/A"}
                            <span style={{ fontSize: '1rem', color: '#64748b' }}> / 100</span>
                        </div>
                    </div>
                    <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                        Updates based on your latest analysis.
                    </p>
                    <div className="progress-container">
                        <div
                            className="progress-bar"
                            style={{
                                width: `${user?.health_score || 0}%`,
                                background: user?.health_score > 80 ? '#22c55e' : (user?.health_score > 50 ? '#f59e0b' : '#ef4444')
                            }}
                        ></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HomePage;
