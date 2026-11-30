import React, { useState, useEffect } from 'react';
import { User, FileText, Upload as UploadIcon, Calendar, Save, AlertCircle, CheckCircle } from 'lucide-react';
import '../styles/dashboard.css';

const ProfilePage = ({ token }) => {
    // 1. Instantly load Profile from Cache
    const [profile, setProfile] = useState(() => {
        const cached = localStorage.getItem('user_profile');
        if (cached) {
            try {
                const data = JSON.parse(cached);
                return {
                    full_name: data.full_name || '',
                    age: data.age || '',
                    gender: data.gender || '',
                    medical_history: data.medical_history || '',
                    allergies: data.allergies || ''
                };
            } catch (e) {
                localStorage.removeItem('user_profile');
            }
        }
        return {
            full_name: '',
            age: '',
            gender: '',
            medical_history: '',
            allergies: ''
        };
    });

    // Historical Upload State
    const [historyDate, setHistoryDate] = useState('');
    const [historyFile, setHistoryFile] = useState(null);
    const [historyStatus, setHistoryStatus] = useState(null); // 'uploading', 'success', 'error'

    // Loading State (Only block if cache is empty)
    const [loading, setLoading] = useState(!localStorage.getItem('user_profile'));
    const [saving, setSaving] = useState(false);

    // History Data
    const [reports, setReports] = useState([]);

    const fetchHistory = async () => {
        try {
            const res = await fetch('http://127.0.0.1:8000/history', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setReports(data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await fetch('http://127.0.0.1:8000/users/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    // Keep the cache fresh for the next navigation
                    localStorage.setItem('user_profile', JSON.stringify(data));

                    setProfile({
                        full_name: data.full_name || '',
                        age: data.age || '',
                        gender: data.gender || '',
                        medical_history: data.medical_history || '',
                        allergies: data.allergies || ''
                    });
                }
            } catch (error) {
                console.error("Failed to fetch profile", error);
            } finally {
                setLoading(false);
            }
        };
        // 2. Background fetch to keep data fresh across tabs
        fetchProfile();
        fetchHistory();
    }, [token]);

    const handleChange = (e) => {
        setProfile({ ...profile, [e.target.name]: e.target.value });
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/users/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...profile,
                    age: profile.age ? parseInt(profile.age, 10) : null
                })
            });

            if (response.ok) {
                // Update local cache dynamically so sister pages reflect changes instantly
                try {
                    const cached = localStorage.getItem('user_profile');
                    if (cached) {
                        const parsed = JSON.parse(cached);
                        const updated = { ...parsed, ...profile, age: profile.age ? parseInt(profile.age, 10) : null };
                        localStorage.setItem('user_profile', JSON.stringify(updated));
                    }
                } catch (e) {}
                alert("Profile Updated Successfully!");
            } else {
                const errData = await response.json();
                alert(`Error saving profile: ${errData.detail || response.statusText}`);
                console.error("Backend validation error:", errData);
            }
        } catch (error) {
            console.error("Failed to update profile", error);
        } finally {
            setSaving(false);
        }
    };

    const handleHistoryUpload = async () => {
        if (!historyFile || !historyDate) return;
        setHistoryStatus('uploading');

        const formData = new FormData();
        formData.append('file', historyFile);
        formData.append('report_date', historyDate); // Backend expects string YYYY-MM-DD

        try {
            // We use the same analyze endpoint, but the custom date flags it as history
            const response = await fetch(`http://127.0.0.1:8000/analyze?report_date=${historyDate}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (response.ok) {
                setHistoryStatus('success');
                setHistoryFile(null);
                setHistoryDate('');
                fetchHistory(); // Refresh list
                setTimeout(() => setHistoryStatus(null), 3000);
            } else {
                setHistoryStatus('error');
            }
        } catch (e) {
            console.error(e);
            setHistoryStatus('error');
        }
    };

    if (loading) return <div className="loading-screen">Loading Profile...</div>;

    return (
        <div className="dashboard-container">
            <div className="page-header">
                <h1 className="page-title">My Profile</h1>
                <p className="page-subtitle">Manage your personal information and medical archive.</p>
            </div>

            <div className="stats-grid" style={{ gridTemplateColumns: 'minmax(400px, 2fr) minmax(300px, 1fr)' }}>

                {/* Personal Information Form */}
                <div className="form-section">
                    <div className="section-title">
                        <User size={24} className="text-sky-400" />
                        Personal Information
                    </div>

                    <div className="input-group">
                        <label className="input-label">Full Name</label>
                        <input
                            type="text"
                            name="full_name"
                            value={profile.full_name || ''}
                            onChange={handleChange}
                            className="input-field"
                            placeholder="e.g. John Doe"
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Age</label>
                        <input
                            type="number"
                            name="age"
                            value={profile.age}
                            onChange={handleChange}
                            className="input-field"
                            placeholder="e.g. 25"
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Gender</label>
                        <select
                            name="gender"
                            value={profile.gender}
                            onChange={handleChange}
                            className="select-field"
                        >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Medical History</label>
                        <textarea
                            name="medical_history"
                            value={profile.medical_history}
                            onChange={handleChange}
                            className="textarea-field"
                            placeholder="List any known conditions (Diabetes, Hypertension...)"
                        />
                    </div>

                    <div className="form-actions">
                        <button className="btn-primary" onClick={handleSave} disabled={saving}>
                            {saving ? 'Saving...' : 'Save Changes'} <Save size={18} />
                        </button>
                    </div>
                </div>

                {/* Medical Archive Section */}
                <div className="stat-card" style={{ height: 'fit-content' }}>
                    <div className="section-title">
                        <Calendar size={24} className="text-teal-400" />
                        Medical Archive
                    </div>
                    <p style={{ color: '#94a3b8', marginBottom: '24px' }}>
                        Upload past reports here. Select the original date of the report to maintain an accurate timeline.
                    </p>

                    <div className="input-group">
                        <label className="input-label">Report Date</label>
                        <input
                            type="date"
                            value={historyDate}
                            onChange={(e) => setHistoryDate(e.target.value)}
                            className="input-field"
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Upload File</label>
                        <input
                            type="file"
                            onChange={(e) => setHistoryFile(e.target.files[0])}
                            className="input-field"
                            style={{ padding: '10px' }}
                        />
                    </div>

                    <button
                        className="btn-archive"
                        onClick={handleHistoryUpload}
                        disabled={!historyFile || !historyDate || historyStatus === 'uploading'}
                    >
                        {historyStatus === 'uploading' ? 'Archiving...' : 'Upload to Archive'} <UploadIcon size={18} />
                    </button>

                    {historyStatus === 'success' && (
                        <div style={{ marginTop: '16px', color: '#2dd4bf', display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <CheckCircle size={16} /> Archived successfully!
                        </div>
                    )}

                    {/* Archive List */}
                    <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                        <h4 style={{ color: 'white', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <FileText size={16} /> Archived Reports
                        </h4>
                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                            {reports.length === 0 ? (
                                <p style={{ color: '#64748b', fontSize: '0.9rem', fontStyle: 'italic' }}>No reports archived yet.</p>
                            ) : (
                                reports.map((report) => (
                                    <div key={report.id} style={{
                                        background: 'rgba(255,255,255,0.02)',
                                        border: '1px solid rgba(255,255,255,0.05)',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        marginBottom: '10px',
                                        fontSize: '0.9rem'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', marginBottom: '4px' }}>
                                            <span>{new Date(report.timestamp).toLocaleDateString()}</span>
                                            <span style={{ color: '#2dd4bf' }}>Analyzed</span>
                                        </div>
                                        <div style={{ color: 'white', fontWeight: '500', truncate: true }}>
                                            {report.filename}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
