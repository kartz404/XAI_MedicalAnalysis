import pandas as pd
import numpy as np
import random
import os
import json

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '../'))
DATA_DIR = os.path.join(BASE_DIR, "data")

# Create Data Directory
if not os.path.exists(DATA_DIR):
    os.makedirs(DATA_DIR)

def generate_patient_data(num_patients=1000):
    """
    Generates synthetic medical data for training Multi-Task BioBERT and LSTM models.
    Updated to include BIO tagging for NER (Drugs, Biomarkers, Diseases/Symptoms) 
    and Dosages for token classification.
    """
    data = []
    
    # Feature Ranges (Normal)
    ranges = {
        "hemoglobin": (13.0, 17.0),
        "glucose": (70, 100),
        "cholesterol": (125, 200),
        "wbc": (4000, 11000)
    }

    drugs = ["Amoxicillin", "Metformin", "Lisinopril", "Ibuprofen", "Paracetamol", "Insulin", "Atorvastatin"]
    dosages = ["500mg", "10mg", "20mg", "400mg", "650mg", "10 units", "20mg"]
    frequencies = ["twice daily", "once daily", "every 8 hours", "as needed", "before meals"]

    def _apply_ocr_noise(text: str, probability: float = 0.2) -> str:
        """Simulates common OCR failures on handwritten text."""
        if random.random() > probability:
            return text
            
        noise_map = {
            'm': 'rn',
            'S': '5',
            '5': 'S',
            '0': 'O',
            'O': '0',
            'l': 'I',
            'i': 'l',
            'c': 'e',
            'a': 'o'
        }
        
        chars: list[str] = list(text) # Explicit type hint for Pyre
        for idx, char in enumerate(chars):
            # 1. Swaps
            if char in noise_map and random.random() < 0.4:
                chars[idx] = noise_map[char]
            # 2. Deletions (dropping a character like in cursive)
            elif random.random() < 0.05 and len(chars) > 3:
                chars[idx] = ""
                
        return "".join(chars)

    print(f"Generating {num_patients} synthetic patient records with BIO tags + OCR Noise...")
    
    for i in range(num_patients):
        age = random.randint(18, 90)
        gender = random.choice(["Male", "Female"])
        
        # Simulate Condition
        condition = random.choices(
            ["Normal", "Anemia", "Diabetes", "Infection"], 
            weights=[0.3, 0.2, 0.3, 0.2]
        )[0]
        
        # Parameters based on Condition
        hb = random.uniform(*ranges["hemoglobin"])
        gl = random.uniform(*ranges["glucose"])
        ch = random.uniform(*ranges["cholesterol"])
        wb = random.uniform(*ranges["wbc"])
        
        # Build report text and corresponding token/label lists
        tokens: list[str] = []
        ner_tags: list[str] = []
        dosage_tags: list[str] = []
        
        def add_phrase(words, n_tags, d_tags):
            for w, n, d in zip(words, n_tags, d_tags):
                noisy_word = _apply_ocr_noise(w, probability=0.3)
                tokens.append(noisy_word)
                ner_tags.append(n)
                dosage_tags.append(d)

        add_phrase(["Patient", str(i) + ":", "Age", str(age) + ",", gender + "."], ["O"]*5, ["O"]*5)

        if condition == "Anemia":
            hb = random.uniform(8.0, 12.0) # Low
            add_phrase(["Hemoglobin", "is", "low", "at", f"{hb:.1f}."], ["B-BIOMARKER", "O", "O", "O", "O"], ["O"]*5)
            add_phrase(["Patient", "reports", "fatigue", "and", "pallor."], ["O", "O", "B-SYMPTOM", "O", "B-SYMPTOM"], ["O"]*5)
            add_phrase(["Prescribed", "Iron", "supplements", "100mg", "daily."], ["O", "B-DRUG", "O", "O", "O"], ["O", "O", "O", "B-DOSAGE", "B-FREQ"])

        elif condition == "Diabetes":
            gl = random.uniform(140, 250) # High
            add_phrase(["Glucose", "levels", "are", "high", "at", f"{gl:.1f}."], ["B-BIOMARKER", "O", "O", "O", "O", "O"], ["O"]*6)
            add_phrase(["Diagnosis", "of", "Type", "2", "Diabetes."], ["O", "O", "B-DISEASE", "I-DISEASE", "I-DISEASE"], ["O"]*5)
            d = "Metformin"
            dos = "500mg"
            f = "twice daily"
            add_phrase(["Start", d, dos, f.split()[0], f.split()[1] + "."], ["O", "B-DRUG", "O", "O", "O"], ["O", "O", "B-DOSAGE", "B-FREQ", "I-FREQ"])

        elif condition == "Infection":
            wb = random.uniform(12000, 18000) # High
            add_phrase(["WBC", "count", "is", "elevated", "at", f"{wb:.0f}."], ["B-BIOMARKER", "O", "O", "O", "O", "O"], ["O"]*6)
            add_phrase(["Patient", "has", "high", "fever."], ["O", "O", "O", "B-SYMPTOM"], ["O"]*4)
            d = "Amoxicillin"
            add_phrase(["Take", d, "500mg", "every", "8", "hours."], ["O", "B-DRUG", "O", "O", "O", "O"], ["O", "O", "B-DOSAGE", "B-FREQ", "I-FREQ", "I-FREQ"])

        else:
            add_phrase(["All", "vital", "signs", "and", "blood", "parameters", "are", "within", "normal", "limits."], ["O"]*10, ["O"]*10)
            
        report_text = " ".join(tokens)
            
        data.append({
            "patient_id": i,
            "age": age,
            "gender": gender,
            "condition": condition,
            "hemoglobin": float(f"{hb:.1f}"),
            "glucose": float(f"{gl:.1f}"),
            "wbc": int(wb),
            "report_text": report_text, 
            "tokens": json.dumps(tokens),
            "ner_tags": json.dumps(ner_tags),
            "dosage_tags": json.dumps(dosage_tags),
            "history_hb": [float(f"{hb * random.uniform(0.9, 1.1):.1f}") for _ in range(5)]
        })

    df = pd.DataFrame(data)
    out_path = os.path.join(DATA_DIR, "synthetic_medical_data.csv")
    df.to_csv(out_path, index=False)
    print(f"✅ {out_path} updated with BIO tags successfully!")

if __name__ == "__main__":
    generate_patient_data()
