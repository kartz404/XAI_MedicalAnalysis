import os
import sqlite3
from datetime import timedelta, datetime
from jose import jwt
import urllib.request
import json
import sys

# Change to the backend directory
os.chdir(os.path.dirname(__file__))
sys.path.append(os.getcwd())

from services.auth_service import SECRET_KEY, ALGORITHM

def create_mock_token(username: str):
    expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode = {"sub": username, "exp": expire}
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def run_test():
    conn = sqlite3.connect("patient_history.db")
    c = conn.cursor()
    c.execute("SELECT username FROM users LIMIT 1")
    row = c.fetchone()
    if not row:
        print("No user found")
        return
    
    token = create_mock_token(row[0])
    print(f"Testing with user: {row[0]}")
    
    req = urllib.request.Request("http://127.0.0.1:8000/prescriptions", method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    
    try:
        resp = urllib.request.urlopen(req)
        body = resp.read().decode('utf-8')
        print("SUCCESS HTTP 200")
        print(body[:200]) # Print beginning of response
    except urllib.error.HTTPError as e:
        print(f"HTTP ERROR: {e.code} - {e.reason}")
        print(e.read().decode('utf-8'))
    except Exception as e:
        print("OTHER ERROR:", e)

if __name__ == "__main__":
    run_test()
