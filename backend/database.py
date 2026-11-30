import sqlite3
import json
from datetime import datetime

DB_NAME = "patient_history.db"

def init_db():
    """Initialize the database with the reports table."""
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT,
            age INTEGER,
            gender TEXT,
            medical_history TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Reports table now needs user_id
    c.execute('''
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            filename TEXT,
            extracted_text TEXT,
            analysis_summary TEXT,
            patient_context TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    ''')
    
    # Prescriptions table
    c.execute('''
        CREATE TABLE IF NOT EXISTS prescriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            doctor_name TEXT,
            filename TEXT,
            raw_text TEXT,
            structured_data TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    ''')
    
    # Clinical Mappings table
    c.execute('''
        CREATE TABLE IF NOT EXISTS mapped_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            report_id INTEGER,
            prescription_id INTEGER,
            correlation_notes TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(report_id) REFERENCES reports(id),
            FOREIGN KEY(prescription_id) REFERENCES prescriptions(id)
        )
    ''')

    # Migrations for existing tables
    try:
        c.execute("ALTER TABLE users ADD COLUMN email TEXT")
    except sqlite3.OperationalError:
        pass # Column likely exists
        
    try:
        c.execute("ALTER TABLE users ADD COLUMN phone_number TEXT")
    except sqlite3.OperationalError:
        pass

    conn.commit()
    conn.close()

# --- User Management ---
def create_user(username, password_hash, email, phone_number):
    try:
        conn = sqlite3.connect(DB_NAME)
        c = conn.cursor()
        c.execute('INSERT INTO users (username, password_hash, email, phone_number) VALUES (?, ?, ?, ?)', 
                  (username, password_hash, email, phone_number))
        conn.commit()
        conn.close()
        return True
    except sqlite3.IntegrityError:
        return False

def get_user_by_username(username):
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute('SELECT * FROM users WHERE username = ?', (username,))
    user = c.fetchone()
    conn.close()
    if user:
        return dict(user)
    return None

def update_user_profile(username, full_name, age, gender, medical_history):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''
        UPDATE users 
        SET full_name = ?, age = ?, gender = ?, medical_history = ?
        WHERE username = ?
    ''', (full_name, age, gender, medical_history, username))
    conn.commit()
    conn.close()

# --- Report Management ---
def add_report(user_id, filename, extracted_text, analysis_summary, patient_context, custom_timestamp=None):
    """Save a new report linked to a user. Accepts optional custom_timestamp for historical data backfilling."""
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    
    timestamp = custom_timestamp if custom_timestamp else datetime.now().isoformat()
    
    c.execute('''
        INSERT INTO reports (user_id, filename, extracted_text, analysis_summary, patient_context, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (user_id, filename, extracted_text, analysis_summary, json.dumps(patient_context), timestamp))
    conn.commit()
    conn.close()

def get_user_reports(user_id):
    """Retrieve all reports for a specific user."""
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute('SELECT * FROM reports WHERE user_id = ? ORDER BY timestamp DESC', (user_id,))
    rows = c.fetchall()
    conn.close()
    
    reports = []
    for row in rows:
        reports.append({
            "id": row["id"],
            "filename": row["filename"],
            "extracted_text": row["extracted_text"],
            "analysis_summary": row["analysis_summary"],
            "patient_context": json.loads(row["patient_context"]),
            "timestamp": row["timestamp"]
        })
    return reports

def get_report_by_id(report_id, user_id):
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute('SELECT * FROM reports WHERE id = ? AND user_id = ?', (report_id, user_id))
    row = c.fetchone()
    conn.close()
    
    if row:
        return {
            "id": row["id"],
            "filename": row["filename"],
            "extracted_text": row["extracted_text"],
            "analysis_summary": row["analysis_summary"],
            "patient_context": json.loads(row["patient_context"]),
            "timestamp": row["timestamp"]
        }
    return None

# --- Prescription Management ---

def add_prescription(user_id, doctor_name, filename, raw_text, structured_data):
    """Save a prescription with doctor info for archival and comparison."""
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''
        INSERT INTO prescriptions (user_id, doctor_name, filename, raw_text, structured_data)
        VALUES (?, ?, ?, ?, ?)
    ''', (user_id, doctor_name, filename, raw_text, json.dumps(structured_data)))
    conn.commit()
    conn.close()

def get_user_prescriptions(user_id):
    """Retrieve all saved prescriptions for a user."""
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute('SELECT * FROM prescriptions WHERE user_id = ? ORDER BY timestamp DESC', (user_id,))
    rows = c.fetchall()
    conn.close()
    
    prescriptions = []
    for row in rows:
        prescriptions.append({
            "id": row["id"],
            "doctor_name": row["doctor_name"],
            "filename": row["filename"],
            "raw_text": row["raw_text"],
            "structured_data": json.loads(row["structured_data"]),
            "timestamp": row["timestamp"]
        })
    return prescriptions

def get_latest_prescription_by_doctor(user_id, doctor_name):
    """Find the most recent prescription from a specific doctor for common comparison."""
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute('''
        SELECT * FROM prescriptions 
        WHERE user_id = ? AND doctor_name = ? 
        ORDER BY timestamp DESC LIMIT 1
    ''', (user_id, doctor_name))
    row = c.fetchone()
    conn.close()
    
    if row:
        res = dict(row)
        res["structured_data"] = json.loads(res["structured_data"])
        return res
    return None

# --- Clinical Mappings ---
def add_mapped_record(user_id, report_id, prescription_id, correlation_notes=""):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''
        INSERT INTO mapped_records (user_id, report_id, prescription_id, correlation_notes)
        VALUES (?, ?, ?, ?)
    ''', (user_id, report_id, prescription_id, correlation_notes))
    conn.commit()
    map_id = c.lastrowid
    conn.close()
    return map_id

def get_mapped_records(user_id):
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    # We join with reports and prescriptions to return the full payload
    c.execute('''
        SELECT m.id as map_id, m.timestamp as map_timestamp, m.correlation_notes,
               r.id as report_id, r.filename as report_filename, r.analysis_summary, r.timestamp as report_timestamp,
               p.id as rx_id, p.filename as rx_filename, p.doctor_name, p.structured_data, p.timestamp as rx_timestamp
        FROM mapped_records m
        JOIN reports r ON m.report_id = r.id
        JOIN prescriptions p ON m.prescription_id = p.id
        WHERE m.user_id = ?
        ORDER BY m.timestamp DESC
    ''', (user_id,))
    rows = c.fetchall()
    conn.close()
    
    result = []
    for row in rows:
        item = dict(row)
        if item.get("structured_data"):
            try:
                item["structured_data"] = json.loads(item["structured_data"])
            except:
                pass
        if item.get("analysis_summary"):
            try:
                item["analysis_summary"] = json.loads(item["analysis_summary"])
            except:
                pass
        result.append(item)
    return result

def update_mapped_record_notes(map_id, correlation_notes, user_id):
    """Updates the AI-generated correlation notes for a specific mapped record."""
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''
        UPDATE mapped_records
        SET correlation_notes = ?
        WHERE id = ? AND user_id = ?
    ''', (correlation_notes, map_id, user_id))
    conn.commit()
    conn.close()
