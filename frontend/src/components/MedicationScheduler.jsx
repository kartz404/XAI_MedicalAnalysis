import React from 'react';
import { Clock, Sun, Moon, Sunrise, Coffee, Zap } from 'lucide-react';

const MedicationScheduler = ({ prescriptions }) => {
    if (!prescriptions || prescriptions.length === 0) return null;

    // Helper: Parse clinical frequency into time slots
    const getSchedule = (rx) => {
        const freq = (rx.frequency || '').toLowerCase();
        const slots = [];
        
        // Logical mapping for Jury Demo / Clinical Context
        if (freq.includes('once daily') || freq.includes('od') || freq.includes('1-0-0')) {
            slots.push({ time: '08:00', label: 'Morning', icon: <Sunrise size={18} /> });
        } else if (freq.includes('twice daily') || freq.includes('bd') || freq.includes('1-0-1')) {
            slots.push({ time: '08:00', label: 'Morning', icon: <Sunrise size={18} /> });
            slots.push({ time: '20:00', label: 'Night', icon: <Moon size={18} /> });
        } else if (freq.includes('three times') || freq.includes('tds') || freq.includes('1-1-1')) {
            slots.push({ time: '08:00', label: 'Morning', icon: <Sunrise size={18} /> });
            slots.push({ time: '14:00', label: 'Afternoon', icon: <Sun size={18} /> });
            slots.push({ time: '20:00', label: 'Night', icon: <Moon size={18} /> });
        } else if (freq.includes('sos') || freq.includes('as needed')) {
            slots.push({ time: 'Flexible', label: 'As Needed', icon: <Zap size={18} />, color: '#fbbf24' });
        } else {
            // Default fallback
            slots.push({ time: '09:00', label: 'Standard Dose', icon: <Clock size={18} /> });
        }
        
        return slots;
    };

    // Aggregate schedule: Time Slot -> List of Meds
    const masterSchedule = {
        '08:00': { label: 'Morning', icon: <Sunrise size={24} />, meds: [], color: '#38bdf8' },
        '14:00': { label: 'Afternoon', icon: <Sun size={24} />, meds: [], color: '#fbbf24' },
        '20:00': { label: 'Night', icon: <Moon size={24} />, meds: [], color: '#818cf8' },
        'Flexible': { label: 'As Needed', icon: <Zap size={24} />, meds: [], color: '#f472b6' }
    };

    prescriptions.forEach(rx => {
        const slots = getSchedule(rx);
        slots.forEach(slot => {
            const key = slot.time === 'Flexible' ? 'Flexible' : slot.time;
            if (masterSchedule[key]) {
                masterSchedule[key].meds.push(rx);
            }
        });
    });

    return (
        <div className="scheduler-container" style={{
            marginTop: '40px',
            padding: '30px',
            background: 'rgba(15, 23, 42, 0.4)',
            borderRadius: '24px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
        }}>
            <h3 style={{ fontSize: '1.4rem', color: 'white', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Clock className="text-teal-400" /> Daily Patient Care Timeline
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {Object.keys(masterSchedule).map(timeKey => {
                    const slot = masterSchedule[timeKey];
                    if (slot.meds.length === 0) return null;

                    return (
                        <div key={timeKey} style={{ display: 'flex', gap: '20px' }}>
                            {/* Time Pillar */}
                            <div style={{
                                width: '100px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '16px',
                                    background: `${slot.color}20`,
                                    color: slot.color,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: `1px solid ${slot.color}40`,
                                    boxShadow: `0 0 15px ${slot.color}15`
                                }}>
                                    {slot.icon}
                                </div>
                                <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#94a3b8' }}>{timeKey}</span>
                                <div style={{ flex: 1, width: '2px', background: 'rgba(255,255,255,0.05)', marginTop: '8px', minHeight: '20px' }}></div>
                            </div>

                            {/* Medications in this slot */}
                            <div style={{ flex: 1, paddingBottom: '20px' }}>
                                <div style={{ color: slot.color, fontWeight: 'bold', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
                                    {slot.label} Intake
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {slot.meds.map((rx, i) => (
                                        <div key={i} style={{
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            padding: '16px',
                                            borderRadius: '16px',
                                            border: '1px solid rgba(255, 255, 255, 0.05)',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center'
                                        }}>
                                            <div>
                                                <div style={{ fontWeight: 'bold', color: 'white', fontSize: '1.1rem' }}>{rx.drug}</div>
                                                <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{rx.dosage} — {rx.instructions || 'Standard Instructions'}</div>
                                            </div>
                                            <div style={{
                                                padding: '6px 12px',
                                                background: 'rgba(45, 212, 191, 0.1)',
                                                borderRadius: '8px',
                                                color: '#2dd4bf',
                                                fontSize: '0.85rem',
                                                fontWeight: 'bold'
                                            }}>
                                                Confirm Intake
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: '12px', fontSize: '0.85rem', color: '#7dd3fc', textAlign: 'center' }}>
                *This schedule is generated based on standard medical timing. Follow clinical advice for specific intervals.
            </div>
        </div>
    );
};

export default MedicationScheduler;
