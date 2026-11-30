import sys
import json
sys.path.append('.')

from services.biobert_service import extract_medical_info

def run_test():
    # A complex prescription with multiple drugs, dosages, and frequencies
    # arranged non-trivially.
    text = "Take Amoxicillin 500mg twice daily for the infection. Also take Ibuprofen 400mg as needed for pain. Wait, the patient has high blood pressure, prescribe Lisinopril 10mg once daily."
    
    print(f"Testing complex text:\n\"{text}\"\n")
    
    print("Running BioBERT extraction...")
    result = extract_medical_info(text)
    
    print("\n--- Extracted Medications (Entities) ---")
    for drug in [e for e in result.get("entities", []) if e.get("type") == "DRUG"]:
        print(f"- {drug['value']}")
        
    print("\n--- Extracted Instructions (Dosages) ---")
    for dos in result.get("dosages", []):
        print(f"- {dos['type']}: {dos['value']}")
        
    print("\n--- STRUCTURED PRESCRIPTIONS (Attention Grouping) ---")
    structured = result.get("structured_prescriptions", [])
    if structured:
        print(json.dumps(structured, indent=2))
    else:
        print("[] (No groupings found)")

if __name__ == "__main__":
    run_test()
