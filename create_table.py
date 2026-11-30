import sqlite3
import traceback

DB_NAME = 'backend/patient_history.db'

try:
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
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
    conn.commit()
    conn.close()
    print("Table confirmed/created successfully.")
except Exception as e:
    traceback.print_exc()
