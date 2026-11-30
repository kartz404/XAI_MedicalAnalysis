import React, { useState, useEffect } from 'react';
import { User, Calendar, Heart, Activity, Save, Loader2 } from 'lucide-react';
import Input from './ui/Input';
import Button from './ui/Button';
import Select from './ui/Select';
import Textarea from './ui/Textarea';

const Profile = ({ token, onSave }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        age: '',
        gender: '',
        medical_history: ''
    });

    // --- History Upload Logic ---
    const [historyFile, setHistoryFile] = useState(null);
    const [historyDate, setHistoryDate] = useState(new Date().toISOString().split('T')[0]);
    const [uploadingHistory, setUploadingHistory] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await fetch('http://127.0.0.1:8000/users/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    setFormData({
                        full_name: data.full_name || '',
                        age: data.age || '',
                        gender: data.gender || '',
                        medical_history: data.medical_history || ''
                    });
                }
            } catch (error) {
                console.error("Failed to fetch profile", error);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [token]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await fetch('http://127.0.0.1:8000/users/me', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });
            onSave();
        } catch (error) {
            console.error("Failed to update profile", error);
        } finally {
            setSaving(false);
        }
    };

    const handleHistoryUpload = async () => {
        if (!historyFile) return;
        setUploadingHistory(true);

        try {
            const uploadData = new FormData();
            uploadData.append("file", historyFile);
            uploadData.append("symptoms", "Archive Upload");
            uploadData.append("history", "Archive Upload");
            uploadData.append("report_date", historyDate);
            // Age/Gender from profile state
            uploadData.append("age", formData.age);
            uploadData.append("gender", formData.gender);

            const response = await fetch("http://127.0.0.1:8000/analyze", {
                method: "POST",
                headers: { 'Authorization': `Bearer ${token}` },
                body: uploadData,
            });

            if (response.ok) {
                alert("Report archived successfully!");
                setHistoryFile(null);
                // Here you could trigger a re-fetch of history list if you had one
            } else {
                alert("Failed to archive report.");
            }
        } catch (error) {
            console.error(error);
            alert("Error uploading report");
        } finally {
            setUploadingHistory(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center text-slate-400">
                <Loader2 className="animate-spin text-sky-500 mr-2" />
                Loading profile...
            </div>
        );
    }

    return (
        <div className="premium-glass max-w-2xl mx-auto p-8 md:p-12 rounded-[2rem] border border-white/10 shadow-2xl">
            {/* Header */}
            <div className="flex items-center gap-6 mb-10 border-b border-white/5 pb-8">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-lg shadow-pink-500/20 text-white">
                    <User size={40} />
                </div>
                <div>
                    <h2 className="text-3xl font-bold text-white">My Profile</h2>
                    <p className="text-slate-400">Manage your personal health information</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">

                <Input
                    label="Full Name"
                    icon={User}
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="Enter your full name"
                />

                <div className="grid grid-cols-2 gap-6">
                    <Input
                        label="Age"
                        type="number"
                        icon={Calendar}
                        value={formData.age}
                        onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                        placeholder="Years"
                    />
                    <Select
                        label="Gender"
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    >
                        <option value="">Select Gender...</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                    </Select>
                </div>

                <Textarea
                    label="Medical History"
                    icon={Heart}
                    value={formData.medical_history}
                    onChange={(e) => setFormData({ ...formData, medical_history: e.target.value })}
                    placeholder="Describe any existing conditions, allergies, or past surgeries..."
                    rows="4"
                />

                <div className="pt-4 border-t border-white/5 mt-8">
                    <Button type="submit" className="w-full mb-8" disabled={saving}>
                        {saving ? (
                            <span className="flex items-center gap-2">
                                <Loader2 className="animate-spin" size={18} /> Saving...
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Save size={18} /> Save Profile
                            </span>
                        )}
                    </Button>
                </div>
            </form>

            {/* NEW: Medical History & Past Uploads Section */}
            <div className="mt-12 pt-10 border-t border-white/10">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Activity className="text-teal-400" size={20} /> Medical Archive
                    </h3>
                </div>

                <div className="bg-black/20 rounded-2xl p-6 border border-white/5 space-y-4">
                    <p className="text-slate-400 text-sm">
                        Upload past medical records to build your health timeline.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-slate-500 mb-1 block">Report Date</label>
                            <input
                                type="date"
                                value={historyDate}
                                onChange={(e) => setHistoryDate(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white text-sm outline-none focus:border-sky-500"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-slate-500 mb-1 block">Select File</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setHistoryFile(e.target.files[0])}
                                className="w-full bg-white/5 border border-white/10 rounded-lg p-1.5 text-slate-300 text-sm file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-sky-500/20 file:text-sky-400 hover:file:bg-sky-500/30"
                            />
                        </div>
                    </div>

                    {historyFile && (
                        <Button
                            onClick={handleHistoryUpload}
                            disabled={uploadingHistory}
                            className="w-full mt-2"
                            variant="secondary"
                        >
                            {uploadingHistory ? (
                                <span className="flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Archiving...</span>
                            ) : (
                                "Upload to Archive"
                            )}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;
