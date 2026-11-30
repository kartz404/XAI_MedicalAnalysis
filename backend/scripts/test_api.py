import requests
import io
from PIL import Image, ImageDraw

API_URL = "http://127.0.0.1:8000"

def run_test():
    import sys
    sys.path.append('.')
    from database import init_db
    init_db()

    print("1. Creating a synthetic report image for OCR...")
    img = Image.new('RGB', (600, 200), color=(255, 255, 255))
    d = ImageDraw.Draw(img)
    # Give some large simple text for EasyOCR
    d.text((20,20), "Patient has a high fever.", fill=(0,0,0))
    d.text((20,50), "Take Amoxicillin 500mg twice daily.", fill=(0,0,0))
    d.text((20,80), "Hemoglobin is 11.2", fill=(0,0,0))
    
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format='PNG')
    img_byte_arr.seek(0)

    import uuid
    unique_user = f"testuser_{uuid.uuid4().hex[:8]}"
    
    # Also drop existing db file if it happens to be corrupt from manual tests
    import os
    if os.path.exists("patient_history.db"):
         pass # Let init_db handle it.

    print(f"2. Registering a test user: {unique_user}...")
    register_data = {
        "username": unique_user,
        "email": f"{unique_user}@test.com",
        "password": "password123",
        "phone_number": "1234567890"
    }
    r_reg = requests.post(f"{API_URL}/register", json=register_data)
    if r_reg.status_code != 201:
        print(f"Failed to register user: {r_reg.status_code} {r_reg.text}")
        return

    print("3. Logging in to get token...")
    login_data = {
        "username": unique_user,
        "password": "password123"
    }
    # OAuth2PasswordRequestForm expects form data (x-www-form-urlencoded), so use `data=` not `json=`
    r = requests.post(f"{API_URL}/token", data=login_data)
    
    if r.status_code != 200:
        print("Failed to get token:", r.status_code, r.text)
        return
        
    token = r.json().get("access_token")
    if not token:
        print("Token missing from response:", r.json())
        return

    print("4. Sending the image to /analyze API...")
    headers = {"Authorization": f"Bearer {token}"}
    files = {"file": ("report.png", img_byte_arr, "image/png")}
    data = {
        "symptoms": "Feeling hot",
        "history": "None",
        "age": "30",
        "gender": "male"
    }

    resp = requests.post(f"{API_URL}/analyze", headers=headers, files=files, data=data)
    
    if resp.status_code == 200:
        print("\n✅ API Call Successful!")
        result = resp.json()
        
        # Display extracted outputs
        import json
        print(json.dumps(result, indent=2))
        print("\n--- OCR Extracted Text ---")
        print(result.get("extracted_text"))
        
        # Display BioBERT output
        biobert_results = result.get("analysis", {}).get("analysis", {}).get("biobert_extractions", {})
        print("\n--- BioBERT Extractions ---")
        print(f"Entities: {biobert_results.get('entities')}")
        print(f"Dosages: {biobert_results.get('dosages')}")
        
        print("\n--- Verification Complete ---")
    else:
        print("Failed:", resp.status_code, resp.text)

if __name__ == "__main__":
    run_test()
