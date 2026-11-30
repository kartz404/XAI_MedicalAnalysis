import React, { useState, useEffect } from 'react'; // turbo
import { FileText, Calendar, ArrowRight, X, HeartPulse, Activity, ShieldCheck, GitMerge } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import '../styles/dashboard.css';

const ArchivePage = ({ token }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('reports'); // 'reports' or 'prescriptions'
    const [reports, setReports] = useState([]);
    const [prescriptions, setPrescriptions] = useState([]);
    const [mappedRecords, setMappedRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedReport, setSelectedReport] = useState(null);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [selectedMapped, setSelectedMapped] = useState(null);
    const [mappedDetailTab, setMappedDetailTab] = useState('overview');
    const [detailLoading, setDetailLoading] = useState(false);
    const [isGeneratingCorrelation, setIsGeneratingCorrelation] = useState(false);

    // Initial Tab Sync from URL
    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const tab = queryParams.get('tab');
        if (tab === 'prescriptions') {
            setActiveTab('prescriptions');
        } else if (tab === 'mapped') {
            setActiveTab('mapped');
        } else {
            setActiveTab('reports');
        }
    }, [location.search]);

    useEffect(() => {
        if (activeTab === 'reports') {
            fetchHistory();
        } else if (activeTab === 'mapped') {
            fetchMappedRecords();
        } else {
            fetchPrescriptions();
        }
    }, [token, activeTab]);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/history', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setReports(data);
            }
        } catch (error) {
            console.error("Failed to fetch history", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPrescriptions = async () => {
        setLoading(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/prescriptions', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setPrescriptions(data);
            }
        } catch (error) {
            console.error("Failed to fetch prescriptions", error);
        } finally {
            setLoading(false);
        }
    };

    const handleReportClick = async (reportId) => {
        setDetailLoading(true);
        setSelectedReport(null); // Clear previous
        try {
            // Fetch detailed re-analysis
            const response = await fetch(`http://127.0.0.1:8000/reports/${reportId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                // Backend database historically only saved 'analysis_summary' as text instead of 
                // the full structured analysis JSON payload. We gracefully handle this by 
                // mapping to the expected structure.
                if (!data.analysis && data.analysis_summary) {
                    data.analysis = {
                        diagnosis: "Historical Clinical Analysis",
                        summary: data.analysis_summary,
                        detailed_parameters: [],
                        treatment_plan: null
                    };
                }
                setSelectedReport(data);
            } else {
                alert("Failed to load report details.");
            }
        } catch (error) {
            console.error(error);
            alert("Error loading details.");
        } finally {
            setDetailLoading(false);
        }
    };

    const fetchMappedRecords = async () => {
        setLoading(true);
        try {
            const response = await fetch('http://127.0.0.1:8000/mapped-records', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setMappedRecords(data.records || []);
            }
        } catch (error) {
            console.error("Failed to fetch mapped records", error);
        } finally {
            setLoading(false);
        }
    };

    const closeModal = () => {
        setSelectedReport(null);
        setSelectedPrescription(null);
        setSelectedMapped(null);
        setMappedDetailTab('overview');
    };

    const generateCorrelation = async (map_id) => {
        setIsGeneratingCorrelation(true);
        try {
            const response = await fetch(`http://127.0.0.1:8000/mapped-records/${map_id}/generate-correlation`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setSelectedMapped(prev => ({ ...prev, correlation_notes: data.correlation_notes }));
                setMappedRecords(prev => prev.map(m => m.map_id === map_id ? { ...m, correlation_notes: data.correlation_notes } : m));
            } else {
                alert("Failed to generate correlation analysis.");
            }
        } catch (error) {
            console.error("AI Generation Error", error);
            alert("Error connecting to AI service.");
        } finally {
            setIsGeneratingCorrelation(false);
        }
    };

    return (
        <div className="dashboard-container">
            <div className="page-header">
                <h1 className="page-title">Medical Archive</h1>
                <p className="page-subtitle">Access your complete history of analyzed reports and prescriptions.</p>
            </div>

            {/* Tab Controls */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '30px' }}>
                <button 
                    type="button"
                    onClick={() => {
                        setActiveTab('reports');
                        navigate('/archive?tab=reports');
                    }}
                    style={{
                        padding: '10px 24px', borderRadius: '8px', fontWeight: 'bold', 
                        background: activeTab === 'reports' ? '#2dd4bf' : 'rgba(255,255,255,0.05)',
                        color: activeTab === 'reports' ? '#0f172a' : '#94a3b8',
                        border: 'none', cursor: 'pointer', transition: 'all 0.2s', position: 'relative', zIndex: 10
                    }}
                >
                    Lab Reports
                </button>
                <button 
                    type="button"
                    onClick={() => {
                        setActiveTab('prescriptions');
                        navigate('/archive?tab=prescriptions');
                    }}
                    style={{
                        padding: '10px 24px', borderRadius: '8px', fontWeight: 'bold', 
                        background: activeTab === 'prescriptions' ? '#2dd4bf' : 'rgba(255,255,255,0.05)',
                        color: activeTab === 'prescriptions' ? '#0f172a' : '#94a3b8',
                        border: 'none', cursor: 'pointer', transition: 'all 0.2s', position: 'relative', zIndex: 10
                    }}
                >
                    Prescriptions
                </button>
                <button 
                    type="button"
                    onClick={() => {
                        setActiveTab('mapped');
                        navigate('/archive?tab=mapped');
                    }}
                    style={{
                        padding: '10px 24px', borderRadius: '8px', fontWeight: 'bold', 
                        background: activeTab === 'mapped' ? '#2dd4bf' : 'rgba(255,255,255,0.05)',
                        color: activeTab === 'mapped' ? '#0f172a' : '#94a3b8',
                        border: 'none', cursor: 'pointer', transition: 'all 0.2s', position: 'relative', zIndex: 10
                    }}
                >
                    Correlated Records
                </button>
            </div>

            {loading ? (
                <div className="loading-screen" style={{ marginTop: '50px' }}>Loading Data...</div>
            ) : activeTab === 'reports' ? (
            <div className="archive-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                {reports.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', gridColumn: '1 / -1', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                        <FileText size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
                        <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', color: '#94a3b8' }}>No Reports Found</h3>
                        <p>Upload a medical report in the Analysis screen to see your history.</p>
                    </div>
                ) : reports.map((report) => (
                    <div
                        key={report.id}
                        className="stat-card hover-card"
                        onClick={() => handleReportClick(report.id)}
                        style={{ cursor: 'pointer', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                            <div className="icon-box" style={{ background: 'rgba(45, 212, 191, 0.1)', color: '#2dd4bf' }}>
                                <FileText size={24} />
                            </div>
                            <span style={{ fontSize: '0.85rem', color: '#94a3b8', background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: '4px' }}>
                                {new Date(report.timestamp).toLocaleDateString()}
                            </span>
                        </div>

                        <h3 style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {report.filename}
                        </h3>

                        <div style={{ fontSize: '0.9rem', color: '#94a3b8', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {/* Show a snippet of summary or diagnosis if available in list view logic, otherwise generic text */}
                            Click to view detailed analysis, parameters, and treatment plan.
                        </div>

                        <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', color: '#2dd4bf', fontSize: '0.9rem', fontWeight: '500' }}>
                        </div>
                    </div>
                ))
                }
            </div>
            ) : activeTab === 'prescriptions' ? (
            <div className="archive-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                {prescriptions.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', gridColumn: '1 / -1', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                        <FileText size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
                        <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', color: '#94a3b8' }}>No Prescriptions Found</h3>
                        <p>You haven't scanned any prescriptions yet. Once you do, they will automatically appear here!</p>
                    </div>
                ) : prescriptions.map((px) => (
                    <div
                        key={px.id}
                        className="stat-card hover-card"
                        onClick={() => setSelectedPrescription(px)}
                        style={{ cursor: 'pointer', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                            <div className="icon-box" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8' }}>
                                <FileText size={24} />
                            </div>
                            <span style={{ fontSize: '0.85rem', color: '#94a3b8', background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: '4px' }}>
                                {new Date(px.timestamp).toLocaleDateString()}
                            </span>
                        </div>

                        <h3 style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {px.filename}
                        </h3>
                        <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '12px' }}>
                            Dr. {px.doctor_name || "Unknown"} | {px.patient_name || "Unknown"}
                        </div>

                        <div style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {px.structured_data?.structured_prescriptions?.[0]?.drug || "Digital Translation Available"}
                        </div>
                    </div>
                ))
                }
            </div>
            ) : (
            <div className="archive-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                {mappedRecords.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', gridColumn: '1 / -1', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                        <GitMerge size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
                        <h3 style={{ fontSize: '1.2rem', marginBottom: '8px', color: '#94a3b8' }}>No Correlated Records</h3>
                        <p>Use the Clinical Map page to link reports and prescriptions.</p>
                    </div>
                ) : mappedRecords.map((mapped) => (
                    <div
                        key={mapped.map_id}
                        className="stat-card hover-card"
                        onClick={() => setSelectedMapped(mapped)}
                        style={{ cursor: 'pointer', border: '1px solid rgba(255,255,255,0.05)' }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                            <div className="icon-box" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                                <GitMerge size={24} />
                            </div>
                            <span style={{ fontSize: '0.85rem', color: '#94a3b8', background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: '4px' }}>
                                {new Date(mapped.map_timestamp).toLocaleDateString()}
                            </span>
                        </div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            Clinical Link #{mapped.map_id}
                        </h3>
                        <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '12px' }}>
                            {mapped.report_filename} <br/> ⟷ {mapped.rx_filename}
                        </div>
                    </div>
                ))}
            </div>
            )}

            {/* Detail Modal for Mapped Records */}
            {selectedMapped && (
                <div className="modal-overlay" style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.8)', zIndex: 1000,
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    padding: '20px'
                }}>
                    <div className="modal-content" style={{
                        background: '#1e293b', width: '100%', maxWidth: '1000px', maxHeight: '90vh',
                        borderRadius: '20px', overflowY: 'auto', position: 'relative',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)', border: '1px solid rgba(255,255,255,0.1)'
                    }}>
                        <button onClick={closeModal} style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', zIndex: 10 }}>
                            <X size={24} />
                        </button>
                        <div style={{ padding: '30px' }}>
                            <h3 style={{ color: '#10b981', textTransform: 'uppercase', fontSize: '1rem', letterSpacing: '1px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <GitMerge size={20} /> Correlated Clinical Analysis
                            </h3>
                            <div style={{ display: 'flex', gap: '20px', marginBottom: '25px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <button 
                                    onClick={() => setMappedDetailTab('overview')}
                                    style={{
                                        background: 'none', border: 'none', 
                                        color: mappedDetailTab === 'overview' ? '#10b981' : '#94a3b8',
                                        fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer',
                                        borderBottom: mappedDetailTab === 'overview' ? '2px solid #10b981' : '3px solid transparent',
                                        padding: '0 10px 10px 10px', transition: 'all 0.2s'
                                    }}
                                >
                                    Source Data
                                </button>
                                <button 
                                    onClick={() => setMappedDetailTab('analysis')}
                                    style={{
                                        background: 'none', border: 'none', 
                                        color: mappedDetailTab === 'analysis' ? '#10b981' : '#94a3b8',
                                        fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer',
                                        borderBottom: mappedDetailTab === 'analysis' ? '2px solid #10b981' : '3px solid transparent',
                                        padding: '0 10px 10px 10px', transition: 'all 0.2s'
                                    }}
                                >
                                    Combined Analysis
                                </button>
                            </div>

                            {mappedDetailTab === 'analysis' ? (
                                selectedMapped.correlation_notes && String(selectedMapped.correlation_notes).trim() !== '' && String(selectedMapped.correlation_notes).trim() !== 'null' && !String(selectedMapped.correlation_notes).includes('Linked for longitudinal analysis.') && !String(selectedMapped.correlation_notes).includes('processing heavy volumes.') ? (
                                    <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '12px', color: '#e2e8f0', fontSize: '1.05rem', lineHeight: '1.7', whiteSpace: 'pre-wrap', borderLeft: '4px solid #10b981' }}>
                                        {selectedMapped.correlation_notes}
                                    </div>
                                ) : (
                                    <div style={{ textAlign: 'center', padding: '40px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                                        <HeartPulse size={48} style={{ color: '#64748b', margin: '0 auto 20px', animation: isGeneratingCorrelation ? 'pulse 1.5s infinite' : 'none' }} />
                                        <h4 style={{ color: '#e2e8f0', fontSize: '1.2rem', marginBottom: '10px' }}>No Analysis Available</h4>
                                        <p style={{ color: '#94a3b8', marginBottom: '25px', maxWidth: '400px', margin: '0 auto 25px' }}>
                                            The automated clinical correlation was not generated for this map yet. Would you like InfoMeds AI to link the variables now?
                                        </p>
                                        <button 
                                            onClick={() => generateCorrelation(selectedMapped.map_id)}
                                            disabled={isGeneratingCorrelation}
                                            style={{
                                                background: isGeneratingCorrelation ? '#475569' : '#10b981',
                                                color: '#fff', padding: '12px 24px', borderRadius: '8px', 
                                                border: 'none', fontWeight: 'bold', fontSize: '1rem',
                                                cursor: isGeneratingCorrelation ? 'not-allowed' : 'pointer',
                                                display: 'flex', alignItems: 'center', gap: '10px', margin: '0 auto'
                                            }}
                                        >
                                            {isGeneratingCorrelation ? (
                                                <> <Activity size={18} className="spinner" /> AI is Analyzing... </>
                                            ) : (
                                                <> <GitMerge size={18} /> Generate Combined Analysis </>
                                            )}
                                        </button>
                                    </div>
                                )
                            ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
                                    {/* Left Side: Report Analysis Summary */}
                                    <div style={{ borderRight: '1px solid rgba(255,255,255,0.1)', paddingRight: '20px' }}>
                                        <h4 style={{ color: '#3b82f6', fontSize: '1.2rem', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Activity size={18} /> Report Findings
                                        </h4>
                                        <p style={{ color: '#e2e8f0', fontSize: '0.95rem', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                                            {typeof selectedMapped.analysis_summary === 'string' 
                                                ? selectedMapped.analysis_summary 
                                                : selectedMapped.analysis_summary?.summary || "No summary available."}
                                        </p>
                                    </div>
                                    
                                    {/* Right Side: Prescription Medications */}
                                    <div>
                                        <h4 style={{ color: '#10b981', fontSize: '1.2rem', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <ShieldCheck size={18} /> Prescribed Medications
                                        </h4>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            {(selectedMapped.structured_data?.structured_prescriptions || []).map((rx, idx) => (
                                                <div key={idx} style={{ background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px' }}>
                                                    <div style={{ color: '#10b981', fontWeight: 'bold', fontSize: '1.1rem' }}>{rx.drug}</div>
                                                    <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '4px' }}>
                                                        {rx.dosage} | {rx.frequency}
                                                    </div>
                                                    {rx.reason && <div style={{ color: '#cbd5e1', fontSize: '0.85rem', marginTop: '6px' }}>{rx.reason}</div>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal for Prescriptions */}
            {selectedPrescription && (
                <div className="modal-overlay" style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.8)', zIndex: 1000,
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    padding: '20px'
                }}>
                    <div className="modal-content" style={{
                        background: '#1e293b', width: '100%', maxWidth: '900px', maxHeight: '90vh',
                        borderRadius: '20px', overflowY: 'auto', position: 'relative',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)', border: '1px solid rgba(255,255,255,0.1)'
                    }}>
                        <button onClick={closeModal} style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', zIndex: 10 }}>
                            <X size={24} />
                        </button>
                        <div style={{ padding: '30px' }}>
                            <div className="result-section">
                                <h3 style={{ color: '#38bdf8', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px', marginBottom: '10px' }}>Historical Prescription</h3>
                                <div style={{ fontSize: '2rem', fontWeight: 'bold', lineHeight: '1.2', marginBottom: '20px' }}>
                                    {selectedPrescription.filename}
                                </div>
                                <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '30px' }}>
                                    Date: {new Date(selectedPrescription.timestamp).toLocaleDateString()} | Dr: {selectedPrescription.doctor_name}
                                </div>
                            </div>
                            
                            {selectedPrescription.structured_data?.medication_changes && (
                                <div style={{
                                    marginBottom: '30px',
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
                                            {selectedPrescription.doctor_name}
                                        </span>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '15px' }}>
                                        {/* Added Medications */}
                                        {selectedPrescription.structured_data.medication_changes.added?.length > 0 && (
                                            <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: '15px', borderRadius: '12px', borderLeft: '3px solid #10b981' }}>
                                                <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 'bold', textTransform: 'uppercase' }}>Added</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {selectedPrescription.structured_data.medication_changes.added.map((m, i) => (
                                                        <div key={i} style={{ color: 'white', fontSize: '0.9rem', marginBottom: '4px' }}>• {m.drug}</div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Removed Medications */}
                                        {selectedPrescription.structured_data.medication_changes.removed?.length > 0 && (
                                            <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: '15px', borderRadius: '12px', borderLeft: '3px solid #ef4444' }}>
                                                <span style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: 'bold', textTransform: 'uppercase' }}>Discontinued</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {selectedPrescription.structured_data.medication_changes.removed.map((m, i) => (
                                                        <div key={i} style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '4px', textDecoration: 'line-through' }}>• {m.drug}</div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Modified Medications */}
                                        {selectedPrescription.structured_data.medication_changes.modified?.length > 0 && (
                                            <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: '15px', borderRadius: '12px', borderLeft: '3px solid #fbbf24' }}>
                                                <span style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 'bold', textTransform: 'uppercase' }}>Dose Adjusted</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {selectedPrescription.structured_data.medication_changes.modified.map((m, i) => (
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
                                        {selectedPrescription.structured_data.medication_changes.unchanged?.length > 0 && (
                                            <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: '15px', borderRadius: '12px', borderLeft: '3px solid #64748b' }}>
                                                <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 'bold', textTransform: 'uppercase' }}>Continuing</span>
                                                <div style={{ marginTop: '10px' }}>
                                                    {selectedPrescription.structured_data.medication_changes.unchanged.map((m, i) => (
                                                        <div key={i} style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>• {m.drug}</div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="result-section">
                                <h3 className="section-title" style={{ fontSize: '1.2rem' }}>Translated Medications</h3>
                                <div style={{ display: 'grid', gap: '15px' }}>
                                    {(selectedPrescription.structured_data?.structured_prescriptions || []).map((rx, idx) => (
                                        <div key={idx} style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px' }}>
                                            <h4 style={{ fontSize: '1.3rem', color: '#10b981', marginBottom: '8px' }}>{rx.drug}</h4>
                                            <div style={{ fontSize: '1rem', color: '#e2e8f0', marginBottom: '8px' }}>
                                                <strong>Dosage:</strong> {rx.dosage} <br/>
                                                <strong>Frequency:</strong> {rx.frequency} {rx.instructions ? `(${rx.instructions})` : ''}
                                            </div>
                                            {rx.reason && <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}><em>Reason:</em> {rx.reason}</div>}
                                            {rx.patient_advice && <div style={{ marginTop: '8px', padding: '10px', background: 'rgba(244, 114, 182, 0.1)', borderLeft: '3px solid #f472b6', fontSize: '0.9rem', color: '#fbcfe8' }}>{rx.patient_advice}</div>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {selectedReport && (
                <div className="modal-overlay" style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.8)', zIndex: 1000,
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    padding: '20px'
                }}>
                    <div className="modal-content" style={{
                        background: '#1e293b', width: '100%', maxWidth: '900px', maxHeight: '90vh',
                        borderRadius: '20px', overflowY: 'auto', position: 'relative',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)', border: '1px solid rgba(255,255,255,0.1)'
                    }}>
                        <button
                            onClick={closeModal}
                            style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', zIndex: 10 }}
                        >
                            <X size={24} />
                        </button>

                        <div style={{ padding: '30px' }}>
                            <div className="result-section">
                                <h3 style={{ color: '#2dd4bf', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px', marginBottom: '10px' }}>Historical Report Analysis</h3>
                                <div style={{ fontSize: '2rem', fontWeight: 'bold', lineHeight: '1.2', marginBottom: '20px' }}>
                                    {selectedReport.analysis.diagnosis || "Medical Report Analysis"}
                                </div>
                                <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '30px' }}>
                                    Original Report Date: {new Date(selectedReport.timestamp).toLocaleDateString()}
                                </div>
                            </div>

                            {/* Clinical Summary */}
                            <div className="result-section">
                                <h3 className="section-title" style={{ fontSize: '1.2rem' }}>Clinical Summary</h3>
                                <p style={{ color: '#cbd5e1', lineHeight: '1.8', fontSize: '1.05rem', whiteSpace: 'pre-wrap' }}>
                                    {selectedReport.analysis.summary}
                                </p>
                            </div>

                            {/* Parameters Grid */}
                            {selectedReport.analysis.detailed_parameters && selectedReport.analysis.detailed_parameters.length > 0 && (
                                <div className="result-section">
                                    <h3 className="section-title" style={{ fontSize: '1.2rem', marginBottom: '20px' }}>
                                        <HeartPulse size={20} className="text-teal-400" /> Detailed Parameter Analysis
                                    </h3>
                                    <div className="analysis-grid">
                                        {selectedReport.analysis.detailed_parameters.map((param, idx) => (
                                            <div key={idx} className={`analysis-card status-${param.status.toLowerCase()}`}>
                                                <div className="param-header">
                                                    <span className="param-name">{param.name}</span>
                                                    <span className={`status-badge ${param.status.toLowerCase()}`}>{param.status}</span>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                                                    <span className="param-value">{param.value}</span>
                                                    <span className="param-unit">{param.unit}</span>
                                                </div>
                                                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                                                    Range: {param.range}
                                                </div>
                                                {param.function && (
                                                    <div style={{ margin: '12px 0', padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', fontSize: '0.85rem', color: '#94a3b8', borderLeft: '2px solid #5eead4' }}>
                                                        <strong style={{ color: '#5eead4', display: 'block', marginBottom: '2px', fontSize: '0.75rem', textTransform: 'uppercase' }}>What is this?</strong>
                                                        {param.function}
                                                    </div>
                                                )}
                                                <p className="param-explanation">
                                                    {param.explanation}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Treatment Plan */}
                            {selectedReport.analysis.treatment_plan && (
                                <div className="result-section">
                                    <h3 className="section-title" style={{ fontSize: '1.2rem' }}>Recommended Actions</h3>
                                    <ul className="treatment-list">
                                        {selectedReport.analysis.treatment_plan.map((item, idx) => (
                                            <li key={idx} className="treatment-item">
                                                <span className="treatment-icon">✓</span>
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ArchivePage;
