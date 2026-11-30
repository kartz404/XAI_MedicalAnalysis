import sys
import json
import os

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '../'))
sys.path.append(BASE_DIR)

from services.biobert_service import extract_medical_info

def run_tests():
    print("Loading retrained robust BioBERT model...")
    
    test_cases = [
        {
            "description": "Perfect Digital Text (Baseline)",
            "text": "The patient is prescribed Amoxicillin 500mg taking it twice daily for the infection. Hemoglobin is 14.5."
        },
        {
            "description": "Messy Handwritten OCR - Case 1 (Character Swaps)",
            "text": "The patient is prescribed Arnoxicillin S00mg taking it twice daily for the infection. Hernoglobin is 14.5." 
            # Arnoxicillin instead of Amoxicillin, S00mg instead of 500mg, Hernoglobin instead of Hemoglobin
        },
        {
            "description": "Messy Handwritten OCR - Case 2 (Dropped Characters)",
            "text": "Take Ibuprofn 40mg evry 8 hours."
            # Ibuprofn instead of Ibuprofen, 40mg instead of 400mg, evry instead of every
        },
        {
             "description": "Severe Noise",
             "text": "Start Metforrnin l0mg once daiIy"
        }
    ]

    for i, case in enumerate(test_cases):
        print(f"\n--- Test Case {i+1}: {case['description']} ---")
        print(f"Input Text: \"{case['text']}\"")
        
        results = extract_medical_info(case['text'])
        
        print("\nExtracted Output:")
        print(json.dumps(results, indent=2))
        
if __name__ == "__main__":
    run_tests()
