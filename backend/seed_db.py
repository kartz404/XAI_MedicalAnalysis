import sqlite3
import json
from datetime import datetime

DB_NAME = "patient_history.db"

# We connect to database to manually add one dummy prescription
# to represent a previously scanned mock file!

structured_data = {
    "filename": "2...jpg",
    "raw_text": "Patient: AJAY SETHI\\nAge: 40\\nGender: Male\\n\\nDiagnosis: Gastroenteritis\\n\\n1. Ciprofloxacin 500mg\\n1 tab twice daily for 5 days\\n\\n2. Metronidazole 400mg\\n1 tab three times daily for 5 days\\n\\n3. Paracetamol 500mg\\n1 tab SOS for fever\\n\\n4. ORS Packet\\nDissolve in 1 litre water and sip throughout the day\\n\\nAdvise:\\n- Bland diet\\n- Plenty of oral fluids\\n- Review after 5 days if symptoms persist",
    "medications": [
        {"type": "DRUG", "value": "Ciprofloxacin"},
        {"type": "DRUG", "value": "Metronidazole"},
        {"type": "DRUG", "value": "Paracetamol"}
    ],
    "dosages": [
        {"type": "DOSAGE", "value": "500mg twice daily"},
        {"type": "DOSAGE", "value": "400mg three times daily"},
        {"type": "DOSAGE", "value": "500mg SOS"}
    ],
    "structured_prescriptions": [
        {
            "drug": "Ciprofloxacin", 
            "dosage": "500mg", 
            "frequency": "twice daily", 
            "instructions": "for 5 days",
            "reason": "Antibiotic used to treat a variety of bacterial infections.",
            "patient_advice": "Complete the full course of antibiotics even if you feel better. Can cause upset stomach, take with food if needed."
        },
        {
            "drug": "Metronidazole", 
            "dosage": "400mg", 
            "frequency": "three times daily", 
            "instructions": "for 5 days",
            "reason": "Antibiotic often used for gastrointestinal and anaerobic infections.",
            "patient_advice": "Do not consume alcohol while taking this medication and for 3 days after finishing the course."
        },
        {
            "drug": "Paracetamol", 
            "dosage": "500mg", 
            "frequency": "SOS", 
            "instructions": "for fever",
            "reason": "Used to treat mild to moderate pain, or fever.",
            "patient_advice": "Do not exceed the recommended dose. Do not take with other products containing paracetamol."
        }
    ],
    "word_attentions": [],
    "interactions": {"has_clash": False, "warning_message": ""},
    "ai_engine": "Gemini 2.0 Flash (Offline Mode)"
}

try:
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    # Find the only user (assumes testuser is ID 1)
    c.execute('SELECT id FROM users LIMIT 1')
    user = c.fetchone()
    if user:
        user_id = user[0]
        c.execute('''
            INSERT INTO prescriptions (user_id, doctor_name, patient_name, filename, raw_text, structured_data, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (user_id, "Unknown", "AJAY SETHI", "2...jpg", structured_data["raw_text"], json.dumps(structured_data), datetime.now().isoformat()))
        conn.commit()
        print("Seeded the DB with one dummy prescription.")
    else:
        print("No users found.")
    conn.close()
except Exception as e:
    print(f"Error seeding DB: {e}")
