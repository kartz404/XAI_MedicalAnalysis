import sys
import json
sys.path.append('.')

from services.nlp_service import analyze_parameter

def test_inference():
    tests = [
        # Param | Value | Gender | Expected
        ("Hemoglobin", 6.5, "female", "Critical Low"),
        ("Hemoglobin", 11.5, "female", "Borderline Low"),
        ("Hemoglobin", 14.0, "female", "Normal"),
        ("Hemoglobin", 16.5, "female", "Borderline High"),
        ("Hemoglobin", 20.0, "male", "Critical High"),
        ("wbc", 1500, "generic", "Critical Low"),
        ("WBC", 6000, "generic", "Normal"),
        ("White Blood Cell Count", 12000, "generic", "Borderline High"),
        ("Platelets", 30000, "generic", "Critical Low"),
        ("platelet", 250000, "generic", "Normal"),
        ("PLT", 600000, "generic", "Critical High"),
    ]
    
    print("--- HYBRID MODEL INFERENCE TEST ---")
    
    for (param, val, gen, expected) in tests:
        res = analyze_parameter(param, val, gen)
        if res:
            pred = res['status']
            match = "✅ Match" if pred == expected else f"❌ MISMATCH (Expected {expected})"
            print(f"[{param}] Value: {val} | Prediction: {pred:6s} | {match} | {res['explanation']}")
        else:
            print(f"FAILED TO ANALYZE: {param}")

if __name__ == "__main__":
    test_inference()
