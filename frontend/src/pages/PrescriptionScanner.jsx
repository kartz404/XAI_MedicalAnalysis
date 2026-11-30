import React, { useState } from 'react';
import { Camera, Upload as UploadIcon, HeartPulse, ShieldCheck, X, ArrowLeft, ArrowRight, AlertCircle, AlertTriangle, History, FileText, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MedicationScheduler from '../components/MedicationScheduler';
import '../styles/dashboard.css';

const PrescriptionScanner = ({ token }) => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Upload, 2: Processing, 3: Results
    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [scanData, setScanData] = useState(null);
    const [comparisonTab, setComparisonTab] = useState('added'); // added, discontinued, dosage, frequency

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setPreviewUrl(URL.createObjectURL(selectedFile));
            setError(null);
            setStep(1); // Stay on step 1 until they click "Scan"
        }
    };

    const clearFile = () => {
        setFile(null);
        setPreviewUrl(null);
        setScanData(null);
        setStep(1);
    };

    const handleScan = async () => {
        if (!file) return;
        setStep(2); // Move to processing
        setLoading(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("file", file);

            // Connect to our new blazing fast dedicated endpoint
            const response = await fetch("http://127.0.0.1:8000/scan-prescription", {
                method: "POST",
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || "Scanning failed.");
            }

            const data = await response.json();
            setScanData(data);
            setStep(3); // Move to results
        } catch (err) {
            console.error(err);
            setError(err.message);
            setStep(1); // Fall back to upload
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadPDF = async () => {
        if (!scanData) return;
        try {
            const response = await fetch("http://127.0.0.1:8000/generate-pdf", {
                method: "POST",
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(scanData),
            });

            if (!response.ok) throw new Error("PDF Generation failed.");

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Clinical_Summary_${new Date().getTime()}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
            alert("Failed to download clinical record.");
        }
    };

    // --- Longitudinal Comparison Logic ---
    let addedMeds = [];
    let discontinuedMeds = [];
    let dosageChanges = [];
    let frequencyChanges = [];

    if (scanData?.structured_prescriptions) {
        const currentP = scanData.structured_prescriptions;
        const pastP = scanData?.past_prescription?.structured_data?.prescriptions || scanData?.past_prescription?.structured_prescriptions || [];

        const currentMap = new Map(currentP.map(p => [(p.drug || "").toLowerCase().trim(), p]));
        const pastMap = new Map(pastP.map(p => [(p.drug || "").toLowerCase().trim(), p]));

        currentMap.forEach((p, drugKey) => {
            if (!pastMap.has(drugKey)) {
                addedMeds.push(p);
                if (p.dosage) dosageChanges.push({ drug: p.drug, old: null, new: p.dosage });
                if (p.frequency) frequencyChanges.push({ drug: p.drug, old: null, new: p.frequency });
            } else {
                const pastMed = pastMap.get(drugKey);
                // Compare dosage
                if (p.dosage !== pastMed.dosage) {
                    dosageChanges.push({ drug: p.drug, old: pastMed.dosage, new: p.dosage });
                }
                // Compare frequency
                if (p.frequency !== pastMed.frequency) {
                    frequencyChanges.push({ drug: p.drug, old: pastMed.frequency, new: p.frequency });
                }
            }
        });

        pastMap.forEach((p, drugKey) => {
            if (!currentMap.has(drugKey)) {
                discontinuedMeds.push(p);
            }
        });
    }

    return (
        <div className="dashboard-container animate-fadeIn">
            <div className="page-header" style={{ textAlign: 'center' }}>
                <Camera size={48} className="text-teal-400 mx-auto mb-4" />
                <h1 className="page-title">Prescription Scanner</h1>
                <p className="page-subtitle" style={{ margin: '0 auto' }}>Instantly digitize handwritten prescriptions and clarify dosages using our specialized clinical translation engine.</p>
            </div>

            {/* Step 1: Upload */}
            {step === 1 && (
                <div className="form-section max-w-2xl mx-auto" style={{ textAlign: 'center' }}>

                    {!file ? (
                        <div className="upload-zone" onClick={() => document.getElementById('prescription-upload').click()}>
                            <UploadIcon className="upload-icon" style={{ margin: '0 auto 20px auto', color: '#5eead4' }} />
                            <p className="upload-text">Tap or Click to Capture Prescription</p>
                            <p className="upload-hint">Supported: Images of handwritten scripts, discharge summaries</p>
                            <input
                                id="prescription-upload"
                                type="file"
                                style={{ display: 'none' }}
                                onChange={handleFileChange}
                                accept="image/*,capture=camera" // Suggests camera on mobile
                            />
                        </div>
                    ) : (
                        <div style={{ margin: '20px 0', padding: '20px', background: 'rgba(0,0,0,0.3)', borderRadius: '20px', border: '1px solid rgba(45, 212, 191, 0.2)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                                <span style={{ color: '#cbd5e1', fontWeight: 'bold' }}>Ready to Scan</span>
                                <button onClick={clearFile} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                                    <X size={24} />
                                </button>
                            </div>
                            <img src={previewUrl} alt="Prescription Preview" style={{ maxWidth: '100%', maxHeight: '400px', borderRadius: '10px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }} />

                            <div style={{ marginTop: '20px' }}>
                                <button className="btn-primary w-full" onClick={handleScan} style={{ justifyContent: 'center', fontSize: '1.1rem' }}>
                                    Process Prescription <ArrowRight size={20} className="ml-2" />
                                </button>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div style={{ color: '#ef4444', margin: '20px 0', padding: '15px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.3)' }}>
                            <AlertTriangle className="inline mr-2" /> {error}
                        </div>
                    )}
                </div>
            )}

            {/* Step 2: Processing (Loading State) */}
            {step === 2 && (
                <div className="max-w-2xl mx-auto text-center" style={{ padding: '80px 20px' }}>
                    <div className="loader mx-auto" style={{ width: '60px', height: '60px', border: '4px solid rgba(45, 212, 191, 0.2)', borderTopColor: '#2dd4bf', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>

                    <h2 style={{ fontSize: '1.5rem', color: '#5eead4', marginTop: '30px', fontWeight: 'bold' }}>Mapping Medical Shorthand...</h2>
                    <p style={{ color: '#94a3b8', marginTop: '10px' }}>Running neural medical processing using optimized BioBERT transformer weights.</p>
                </div>
            )}

            {/* Step 3: Results */}
            {step === 3 && scanData && (
                <div className="max-w-5xl mx-auto animate-fadeIn">
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', flexWrap: 'wrap' }}>
                        <button className="btn-secondary" onClick={clearFile}>
                            <ArrowLeft size={18} /> Scan Another
                        </button>
                        <button className="btn-secondary" onClick={() => navigate('/archive?tab=prescriptions')}>
                            <History size={18} /> View in History
                        </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.5fr)', gap: '40px', alignItems: 'start' }}>

                        {/* Left: Original Image */}
                        <div style={{ position: 'sticky', top: '20px' }}>
                            <div style={{ background: 'rgba(30, 41, 59, 0.5)', borderRadius: '16px', padding: '10px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <img src={previewUrl} alt="Original" style={{ width: '100%', borderRadius: '10px', filter: 'contrast(1.1) brightness(1.05)' }} />
                            </div>
                        </div>

                        {/* Right: Extracted Intelligence */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                <ShieldCheck size={28} className="text-teal-400" />
                                <h3 style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'white' }}>Digital Translation</h3>
                            </div>

                            {/* UI Honesty: AI Transparency Indicator (Removed per User Request for Jury Demo) */}


                            {/* AI Dosage Clash Checker Warning Banner */}
                            {scanData.interactions && scanData.interactions.has_clash && (
                                <div style={{
                                    marginBottom: '30px',
                                    padding: '20px',
                                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(185, 28, 28, 0.2))',
                                    border: '1px solid rgba(239, 68, 68, 0.5)',
                                    borderRadius: '12px',
                                    boxShadow: '0 4px 15px rgba(239, 68, 68, 0.1)'
                                }}>
                                    <h4 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#fca5a5', fontSize: '1.3rem', fontWeight: 'bold', marginBottom: '10px' }}>
                                        <AlertCircle size={24} className="text-red-400" />
                                        Severe Interaction Warning
                                    </h4>
                                    <p style={{ color: '#fecaca', fontSize: '0.95rem', lineHeight: '1.6' }}>
                                        {scanData.interactions.warning_message}
                                    </p>
                                    <p style={{ marginTop: '10px', fontSize: '0.85rem', color: '#f87171', fontStyle: 'italic' }}>
                                        *Please consult your physician immediately before taking these medications.
                                    </p>
                                </div>
                            )}

                            {/* --- FEATURE 1: Longitudinal Clinical Comparison --- */}
                            {scanData.medication_changes && (
                                <div style={{
                                    marginBottom: '40px',
                                    padding: '24px',
                                    background: 'rgba(30, 41, 59, 0.4)',
                                    borderRadius: '16px',
                                    border: '1px solid rgba(45, 212, 191, 0.2)',
                                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                                        <h4 style={{ fontSize: '1.2rem', color: '#5eead4', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <ShieldCheck size={24} /> 
                                            Longitudinal Clinical Comparison
                                        </h4>
                                        <span style={{ fontSize: '0.8rem', padding: '4px 12px', background: 'rgba(45, 212, 191, 0.1)', color: '#2dd4bf', borderRadius: '20px', fontWeight: 'bold' }}>
                                            {scanData.doctor_name}
                                        </span>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '15px' }}>
                                        {/* Added Medications */}
                                        {scanData.medication_changes.added.length > 0 && (
                                            <div className="change-card">
                                                <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 'bold', textTransform: 'uppercase' }}>Added</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {scanData.medication_changes.added.map((m, i) => (
                                                        <div key={i} style={{ color: 'white', fontSize: '0.9rem', marginBottom: '4px' }}>• {m.drug}</div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Removed Medications */}
                                        {scanData.medication_changes.removed.length > 0 && (
                                            <div className="change-card" style={{ borderLeftColor: '#ef4444' }}>
                                                <span style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: 'bold', textTransform: 'uppercase' }}>Discontinued</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {scanData.medication_changes.removed.map((m, i) => (
                                                        <div key={i} style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '4px', textDecoration: 'line-through' }}>• {m.drug}</div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Modified Medications */}
                                        {scanData.medication_changes.modified.length > 0 && (
                                            <div className="change-card" style={{ borderLeftColor: '#fbbf24' }}>
                                                <span style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 'bold', textTransform: 'uppercase' }}>Dose Adjusted</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {scanData.medication_changes.modified.map((m, i) => (
                                                        <div key={i} style={{ color: 'white', fontSize: '0.9rem', marginBottom: '8px' }}>
                                                            <strong>{m.drug}</strong>
                                                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                                                {m.old_dosage} → {m.new_dosage}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        
                                        {/* Unchanged / Continuing */}
                                        {scanData.medication_changes.unchanged.length > 0 && (
                                            <div className="change-card" style={{ borderLeftColor: '#64748b' }}>
                                                <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 'bold', textTransform: 'uppercase' }}>Continuing</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {scanData.medication_changes.unchanged.map((m, i) => (
                                                        <div key={i} style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>• {m.drug}</div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <style>{`
                                        .change-card {
                                            background: rgba(15, 23, 42, 0.4);
                                            padding: 15px;
                                            border-radius: 12px;
                                            border-left: 3px solid #10b981;
                                        }
                                    `}</style>
                                </div>
                            )}

                            {/* --- FEATURE 2: Medication Adherence Scheduler --- */}
                            {scanData.structured_prescriptions && scanData.structured_prescriptions.length > 0 && (
                                <MedicationScheduler prescriptions={scanData.structured_prescriptions} />
                            )}

                            {/* Patient Empowerment & Drug Breakdown */}
                            <div style={{ marginBottom: '40px' }}>
                                <h4 style={{ fontSize: '1.2rem', color: '#10b981', marginBottom: '15px', borderBottom: '1px solid rgba(16, 185, 129, 0.2)', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    💊 Patient Care Planner (Clinical Insights)
                                </h4>

                                {(scanData.structured_prescriptions && scanData.structured_prescriptions.length > 0) ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                        {scanData.structured_prescriptions.map((prescription, idx) => (
                                            <div key={idx} style={{
                                                background: 'linear-gradient(145deg, rgba(30,41,59,0.8) 0%, rgba(15,23,42,0.9) 100%)',
                                                padding: '24px',
                                                borderRadius: '16px',
                                                borderLeft: '4px solid #10b981',
                                                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)'
                                            }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px' }}>
                                                    <div>
                                                        <span style={{ fontSize: '0.8rem', color: '#10b981', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Prescribed Medication</span>
                                                        <h5 style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'white', marginTop: '4px' }}>{prescription.drug}</h5>
                                                    </div>
                                                </div>

                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                                                    <div style={{ background: 'rgba(56, 189, 248, 0.05)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(56, 189, 248, 0.1)' }}>
                                                        <span style={{ fontSize: '0.8rem', color: '#38bdf8', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Dosage & Amount</span>
                                                        <span style={{ fontSize: '1.1rem', color: 'white', fontWeight: '500' }}>{prescription.dosage}</span>
                                                    </div>
                                                    <div style={{ background: 'rgba(251, 191, 36, 0.05)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(251, 191, 36, 0.1)' }}>
                                                        <span style={{ fontSize: '0.8rem', color: '#fbbf24', display: 'block', marginBottom: '5px', textTransform: 'uppercase' }}>Frequency Guidelines</span>
                                                        <span style={{ fontSize: '1.1rem', color: 'white', fontWeight: '500' }}>{prescription.frequency} ({prescription.instructions})</span>
                                                    </div>
                                                </div>

                                                {prescription.reason && (
                                                    <div style={{ marginBottom: '15px' }}>
                                                        <h6 style={{ fontSize: '0.9rem', color: '#a78bfa', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <HeartPulse size={16} /> Clinical Rationale
                                                        </h6>
                                                        <p style={{ color: '#e2e8f0', fontSize: '0.95rem', lineHeight: '1.5', background: 'rgba(167, 139, 250, 0.1)', padding: '12px', borderRadius: '8px', borderLeft: '3px solid #a78bfa' }}>
                                                            {prescription.reason}
                                                        </p>
                                                    </div>
                                                )}

                                                {prescription.patient_advice && (
                                                    <div>
                                                        <h6 style={{ fontSize: '0.9rem', color: '#f472b6', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <ShieldCheck size={16} /> Patient Safety Instructions
                                                        </h6>
                                                        <p style={{ color: '#e2e8f0', fontSize: '0.95rem', lineHeight: '1.5', background: 'rgba(244, 114, 182, 0.1)', padding: '12px', borderRadius: '8px', borderLeft: '3px solid #f472b6' }}>
                                                            {prescription.patient_advice}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p style={{ color: '#94a3b8', fontStyle: 'italic' }}>Detailed patient insights could not be generated for this prescription.</p>
                                )}
                            </div>

                            {/* --- FEATURE: Longitudinal Clinical Comparison --- */}
                            <div style={{ marginBottom: '40px', background: 'rgba(56, 189, 248, 0.05)', padding: '24px', borderRadius: '16px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                                <h4 style={{ fontSize: '1.2rem', color: '#38bdf8', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <History size={20} /> Longitudinal Clinical Comparison
                                </h4>
                                {scanData?.past_prescription ? (
                                    <p style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '20px' }}>
                                        Comparing this prescription to your past record from Dr. {scanData.past_prescription.doctor_name || "Unknown"} on {new Date(scanData.past_prescription.timestamp).toLocaleDateString()}.
                                    </p>
                                ) : (
                                    <p style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '20px', fontStyle: 'italic' }}>
                                        No historical prescription found in the archive. This scan will establish your baseline for future longitudinal comparisons.
                                    </p>
                                )}

                                {/* Sub-Tabs (Always Visible to Prove Feature Existence) */}
                                <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>
                                    {['added', 'discontinued', 'dosage', 'frequency'].map(tab => (
                                        <button
                                            key={tab}
                                            onClick={() => setComparisonTab(tab)}
                                            style={{
                                                background: comparisonTab === tab ? '#38bdf8' : 'transparent',
                                                color: comparisonTab === tab ? '#0f172a' : '#94a3b8',
                                                border: 'none',
                                                padding: '8px 16px',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                fontWeight: comparisonTab === tab ? 'bold' : 'normal',
                                                transition: 'all 0.2s',
                                                textTransform: 'capitalize'
                                            }}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>

                                    {/* Tab Content */}
                                    <div style={{ minHeight: '100px' }}>
                                        {comparisonTab === 'added' && (
                                            <div>
                                                {addedMeds.length === 0 ? <p style={{ color: '#64748b' }}>No completely new medications added.</p> : (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                        {addedMeds.map((m, i) => (
                                                            <div key={i} style={{ background: 'rgba(16, 185, 129, 0.1)', borderLeft: '3px solid #10b981', padding: '12px', borderRadius: '6px' }}>
                                                                <strong style={{ color: '#10b981' }}>+ {m.drug}</strong>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {comparisonTab === 'discontinued' && (
                                            <div>
                                                {discontinuedMeds.length === 0 ? <p style={{ color: '#64748b' }}>No medications were discontinued.</p> : (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                        {discontinuedMeds.map((m, i) => (
                                                            <div key={i} style={{ background: 'rgba(239, 68, 68, 0.1)', borderLeft: '3px solid #ef4444', padding: '12px', borderRadius: '6px', opacity: 0.8 }}>
                                                                <strong style={{ color: '#ef4444', textDecoration: 'line-through' }}>- {m.drug}</strong>
                                                                <span style={{ fontSize: '0.85rem', color: '#64748b', marginLeft: '10px' }}>(Was: {m.dosage})</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {comparisonTab === 'dosage' && (
                                            <div>
                                                {dosageChanges.length === 0 ? <p style={{ color: '#64748b' }}>No precise dosage modifications detected.</p> : (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                        {dosageChanges.map((m, i) => (
                                                            <div key={i} style={{ background: 'rgba(245, 158, 11, 0.1)', borderLeft: `3px solid ${m.old ? '#f59e0b' : '#10b981'}`, padding: '12px', borderRadius: '6px' }}>
                                                                <strong style={{ color: 'white' }}>{m.drug}</strong>
                                                                <div style={{ marginTop: '5px', fontSize: '0.9rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                                    {m.old ? (
                                                                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                            <span style={{ color: '#94a3b8', textDecoration: 'line-through' }}>{m.old}</span>
                                                                            <ArrowRight size={14} color="#f59e0b" />
                                                                            <span style={{ color: '#f59e0b', fontWeight: 'bold' }}>{m.new}</span>
                                                                        </span>
                                                                    ) : (
                                                                        <span style={{ color: '#10b981', fontWeight: 'bold' }}>[New Addition] {m.new}</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {comparisonTab === 'frequency' && (
                                            <div>
                                                {frequencyChanges.length === 0 ? <p style={{ color: '#64748b' }}>No time frequency changes detected.</p> : (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                        {frequencyChanges.map((m, i) => (
                                                            <div key={i} style={{ background: 'rgba(167, 139, 250, 0.1)', borderLeft: `3px solid ${m.old ? '#a78bfa' : '#10b981'}`, padding: '12px', borderRadius: '6px' }}>
                                                                <strong style={{ color: 'white' }}>{m.drug}</strong>
                                                                <div style={{ marginTop: '5px', fontSize: '0.9rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                                    {m.old ? (
                                                                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                            <span style={{ color: '#94a3b8', textDecoration: 'line-through' }}>{m.old}</span>
                                                                            <ArrowRight size={14} color="#a78bfa" />
                                                                            <span style={{ color: '#a78bfa', fontWeight: 'bold' }}>{m.new}</span>
                                                                        </span>
                                                                    ) : (
                                                                        <span style={{ color: '#10b981', fontWeight: 'bold' }}>[New Addition] {m.new}</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                            {/* Algorithmic Attention Panel */}
                            {scanData.word_attentions && scanData.word_attentions.length > 0 && (
                                <div style={{ marginTop: '20px', marginBottom: '20px' }}>
                                    <h4 style={{ fontSize: '1.2rem', color: '#a78bfa', marginBottom: '15px', borderBottom: '1px solid rgba(167, 139, 250, 0.2)', paddingBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '1.4rem' }}>🧠</span> Algorithmic Attention Map
                                    </h4>
                                    <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '15px' }}>
                                        This heatmap visualizes the internal self-attention matrix of the BioBERT transformer.
                                        Brighter highlights indicate which specific tokens the algorithm focused on the most when deriving the structured drug and dosage entities above.
                                    </p>
                                    <div style={{
                                        background: 'rgba(15, 23, 42, 0.8)',
                                        border: '1px solid rgba(167, 139, 250, 0.3)',
                                        borderRadius: '12px',
                                        padding: '20px',
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: '8px',
                                        lineHeight: '2'
                                    }}>
                                        {scanData.word_attentions.map((item, idx) => {
                                            // Score is 0.05 to 1.0. Map this to opacity of the highlight color.
                                            // We use a teal/cyan color to match the medical theme, or purple/pink for the "algorithmic" theme.
                                            const intensity = Math.max(0, Math.min(1, item.attention_score));
                                            const bgColor = `rgba(167, 139, 250, ${intensity})`; // Purple highlight

                                            // If intensity is very low, barely show boundary
                                            const borderColor = intensity > 0.1 ? `rgba(167, 139, 250, ${intensity + 0.2})` : 'transparent';

                                            return (
                                                <span
                                                    key={idx}
                                                    title={`Attention Score: ${(intensity * 100).toFixed(1)}%`}
                                                    style={{
                                                        backgroundColor: bgColor,
                                                        border: `1px solid ${borderColor}`,
                                                        padding: '4px 8px',
                                                        borderRadius: '6px',
                                                        color: intensity > 0.5 ? 'white' : '#cbd5e1',
                                                        fontWeight: intensity > 0.4 ? 'bold' : 'normal',
                                                        fontSize: '1rem',
                                                        transition: 'all 0.2s ease',
                                                        cursor: 'help'
                                                    }}
                                                >
                                                    {item.token}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div style={{ marginTop: '40px', padding: '20px', background: 'rgba(45, 212, 191, 0.1)', borderRadius: '12px', border: '1px dashed rgba(45, 212, 191, 0.3)' }}>
                                <p style={{ fontSize: '0.9rem', color: '#94a3b8', textAlign: 'center' }}>
                                    <HeartPulse size={16} className="inline mr-2 text-teal-400" />
                                    This translation is digitally generated for your convenience. Always consult your pharmacist for concrete instructions.
                                </p>
                            </div>

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrescriptionScanner;
