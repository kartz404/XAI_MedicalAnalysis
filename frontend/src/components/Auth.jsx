import React, { useState } from 'react';
import { User, Lock, ArrowRight, Activity, Sparkles, ShieldCheck, Mail, Phone } from 'lucide-react';
import '../styles/dashboard.css';

const Auth = ({ onLogin }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isLogin) {
                // LOGIN
                const formData = new FormData();
                formData.append('username', username);
                formData.append('password', password);

                const response = await fetch('http://127.0.0.1:8000/token', {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) throw new Error('Invalid credentials');
                const data = await response.json();

                // --- Pre-fetch Profile for Instant Autofill Navigation ---
                try {
                    const profileRes = await fetch('http://127.0.0.1:8000/users/me', {
                        headers: { 'Authorization': `Bearer ${data.access_token}` }
                    });
                    if (profileRes.ok) {
                        const profileData = await profileRes.json();
                        localStorage.setItem('user_profile', JSON.stringify(profileData));
                    }
                } catch (e) {
                    console.error("Failed to pre-fetch profile", e);
                }

                onLogin(data.access_token);
            } else {
                // REGISTER
                const response = await fetch('http://127.0.0.1:8000/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username,
                        password,
                        email,
                        phone_number: phoneNumber
                    }),
                });

                if (!response.ok) {
                    const errData = await response.json();
                    throw new Error(errData.detail || 'Registration failed');
                }
                alert('Account created! Please login.');
                setIsLogin(true);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-wrapper">

                {/* Left Side: Hero */}
                <div className="auth-hero">
                    <div className="auth-badge">
                        <Sparkles size={16} />
                        <span>Computational Healthcare v2.0</span>
                    </div>

                    <h1 className="auth-title">
                        Medical<br />
                        Translation<br />
                        <span className="auth-gradient">Reimagined.</span>
                    </h1>

                    <p className="auth-description">
                        Experience the future of diagnostics. InfoMeds transforms complex medical reports into clear, actionable health insights.
                    </p>

                    <div className="auth-stats">
                        <div className="stat-item">
                            <span className="stat-value">Hi-Res</span>
                            <span className="stat-label">Analysis</span>
                        </div>
                        <div className="stat-item">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span className="stat-value">24/7</span>
                                <ShieldCheck size={24} color="#34d399" />
                            </div>
                            <span className="stat-label">Secure</span>
                        </div>
                    </div>
                </div>

                {/* Right Side: Login Card */}
                <div className="auth-card">
                    <div className="auth-blob"></div>

                    <div className="auth-header">
                        <div className="auth-icon-box">
                            <Activity size={32} color="white" />
                        </div>
                        <h2 className="auth-card-title">
                            {isLogin ? 'Welcome Back' : 'Join the Future'}
                        </h2>
                        <p className="auth-card-subtitle">
                            {isLogin ? 'Securely access your patient portal' : 'Start your intelligent health journey'}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="auth-input-group">
                            <input
                                type="text"
                                className="auth-input"
                                placeholder="Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />
                            <User size={20} className="auth-input-icon" />
                        </div>

                        {!isLogin && (
                            <>
                                <div className="auth-input-group">
                                    <input
                                        type="email"
                                        className="auth-input"
                                        placeholder="Email Address"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                    <Mail size={20} className="auth-input-icon" />
                                </div>

                                <div className="auth-input-group">
                                    <input
                                        type="tel"
                                        className="auth-input"
                                        placeholder="Contact Number"
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                        required
                                    />
                                    <Phone size={20} className="auth-input-icon" />
                                </div>
                            </>
                        )}

                        <div className="auth-input-group">
                            <input
                                type="password"
                                className="auth-input"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <Lock size={20} className="auth-input-icon" />
                        </div>

                        {error && (
                            <div className="auth-error">
                                <Activity size={16} /> {error}
                            </div>
                        )}

                        <button className="auth-btn" disabled={loading}>
                            {loading ? 'Processing...' : (
                                <>
                                    {isLogin ? 'Sign In' : 'Create Account'}
                                    <ArrowRight size={20} />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="auth-footer">
                        {isLogin ? "Don't have an account?" : "Already have an account?"}
                        <button
                            onClick={() => setIsLogin(!isLogin)}
                            className="auth-link-btn"
                        >
                            {isLogin ? 'Sign Up' : 'Log In'}
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Auth;
