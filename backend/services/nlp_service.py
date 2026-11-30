import re
import math
import json
import os
import torch
from transformers import AutoTokenizer
from services.llm_service import analyze_report_with_ai
from services.biobert_service import extract_medical_info
from models.hybrid_lab_classifier import HybridLabClassifier

# Global Hybrid Model Singleton
_HYBRID_MODEL = None
_HYBRID_TOKENIZER = None

def get_hybrid_model():
    global _HYBRID_MODEL, _HYBRID_TOKENIZER
    if _HYBRID_MODEL is None:
        try:
            print("Loading Hybrid Textual-Numerical Classifier...")
            model_path = os.path.join(os.path.dirname(__file__), "../models/saved/hybrid_lab_classifier.pth")
            _HYBRID_TOKENIZER = AutoTokenizer.from_pretrained("emilyalsentzer/Bio_ClinicalBERT")
            _HYBRID_MODEL = HybridLabClassifier(model_name="emilyalsentzer/Bio_ClinicalBERT")
            # Load trained weights if they exist, else run untrained (fallback)
            if os.path.exists(model_path):
                _HYBRID_MODEL.load_state_dict(torch.load(model_path, map_location=torch.device('cpu')))
            
            _HYBRID_MODEL.eval()
            print("Hybrid Classifier Loaded.")
        except Exception as e:
            print(f"Warning: Failed to load Hybrid Model: {e}")
            _HYBRID_MODEL = "FAILED"
            
    return _HYBRID_MODEL, _HYBRID_TOKENIZER

# 1. Reference Ranges (Standard Human Defaults)
REFERENCE_RANGES = {
    # --- CBC ---
    "hemoglobin": {
        "function": "Carries oxygen from your lungs to the rest of your body.",
        "unit": "g/dL",
        "male": (13.5, 17.5),
        "female": (12.0, 15.5),
        "generic": (12.0, 17.0),
        "low_msg": "Low hemoglobin levels. This is called Anemia and can cause tiredness.",
        "high_msg": "High red blood cell count. Drink more water; could be due to dehydration."
    },
    "rbc": {
        "function": "Cells that transport oxygen. High or low counts affect energy levels.",
        "unit": "mil/uL",
        "generic": (4.5, 5.9),
        "low_msg": "Low red blood cell count. Your body might not be getting enough oxygen.",
        "high_msg": "High red blood cell count."
    },
    "wbc": {
        "function": "Your body's defense army against infections.",
        "unit": "/cumm",
        "male": (4500, 11000), 
        "female": (4500, 11000),
        "generic": (4000, 11000),
        "low_msg": "Low white blood cell count. This happens often with viral fevers like Flu or Typhoid.",
        "high_msg": "High white blood cell count. Your body is likely fighting a bacterial infection."
    },
    "platelet": {
        "function": "Helps your blood clot to stop bleeding.",
        "unit": "lakh/cumm", 
        "generic": (150000, 450000),
        "low_msg": "Low platelet count. Watch out for bleeding gums or rashes. Common in viral fevers.",
        "high_msg": "High platelet count. Usually due to inflammation."
    },
    "neutrophil": { 
        "function": "The main soldiers that fight bacteria and fungi.",
        "generic": (40, 70), "unit": "%", "high_msg": "High neutrophils. Indicates a bacterial infection.", "low_msg": "Low neutrophils. Count is below normal range." 
    },
    "lymphocyte": { 
        "function": "White blood cells that fight viruses and make antibodies.",
        "generic": (20, 40), "unit": "%", "high_msg": "High lymphocytes. Indicates a viral infection.", "low_msg": "Low lymphocytes. Count is below normal range." 
    },
    "monocyte": {
        "function": "Cleanup crew that removes dead cells and fights chronic infections.",
        "generic": (2, 8), "unit": "%", "high_msg": "High monocytes. Can be seen in chronic infections.", "low_msg": "Low monocytes."
    },
    "eosinophil": { 
        "function": "Specialized cells that fight parasites and trigger allergies.",
        "generic": (1, 6), "unit": "%", "high_msg": "High eosinophils. This suggests an **Allergy** or parasitic infection.", "low_msg": "" 
    },
    "basophil": {
        "function": "Releases histamine during allergic reactions.",
        "generic": (0, 1), "unit": "%", "high_msg": "Associated with allergies.", "low_msg": ""
    },
    "mcv": { "function": "Average size of your red blood cells.", "generic": (80, 100), "unit": "fL", "high_msg": "High MCV (Macrocytosis). Could indicate B12/Folate deficiency.", "low_msg": "Low MCV (Microcytosis). Often seen in Iron Deficiency Anemia." },
    "mch": { "function": "Average amount of hemoglobin in each red blood cell.", "generic": (27, 31), "unit": "pg", "high_msg": "High MCH.", "low_msg": "Low MCH." },
    "mchc": { "function": "Concentration of hemoglobin in red blood cells.", "generic": (32, 36), "unit": "g/dL", "high_msg": "High MCHC.", "low_msg": "Low MCHC." },
    
    # --- Diabetes ---
    "glucose": { "function": "Blood sugar level.", "generic": (70, 140), "unit": "mg/dL", "high_msg": "High blood sugar.", "low_msg": "Low blood sugar." },
    "hba1c": { "function": "Average blood sugar over past 3 months.", "generic": (4.0, 5.6), "unit": "%", "high_msg": "Indicates Prediabetes or Diabetes.", "low_msg": "" },

    # --- Lipid Profile ---
    "cholesterol": { "function": "Fat in your blood.", "generic": (0, 200), "unit": "mg/dL", "high_msg": "High cholesterol. Increases heart risk.", "low_msg": "" },
    "triglyceride": { "function": "Fat in your blood used for energy.", "generic": (0, 150), "unit": "mg/dL", "high_msg": "High triglycerides.", "low_msg": "" },
    "hdl": { "function": "Good cholesterol.", "generic": (40, 100), "unit": "mg/dL", "low_msg": "Low HDL (Good Cholesterol). Increase exercise.", "high_msg": "" },
    "ldl": { "function": "Bad cholesterol.", "generic": (0, 100), "unit": "mg/dL", "high_msg": "High LDL (Bad Cholesterol). Consider diet changes.", "low_msg": "" },

    # --- Liver ---
    "bilirubin": { "function": "Waste product from breakdown of red blood cells.", "generic": (0.1, 1.2), "unit": "mg/dL", "high_msg": "High Bilirubin. Ensures liver function check.", "low_msg": "" },
    "sgot": { "function": "Liver enzyme (AST).", "generic": (5, 40), "unit": "U/L", "high_msg": "High SGOT. Can indicate liver inflammation.", "low_msg": "" },
    "sgpt": { "function": "Liver enzyme (ALT).", "generic": (7, 56), "unit": "U/L", "high_msg": "High SGPT. Can indicate liver damage.", "low_msg": "" },
}

CONTEXT_RULES = [
    {
        "user_keywords": ["fever", "chills"],
        "report_keywords": ["wbc"],
        "insight": "Elevated WBC with fever typically confirms an infection."
    },
    {
        "user_keywords": ["tired", "fatigue", "pale"],
        "report_keywords": ["hemoglobin", "rbc"],
        "insight": "Low Hemoglobin combined with fatigue is a classic sign of Anemia."
    }
]

MEDICAL_TERMS = {
    "leukocytosis": "High White Blood Cell count (fighting infection)",
    "leukopenia": "Low White Blood Cell count",
    "anemia": "Low Hemoglobin/RBC (low oxygen transport)",
    "thrombocytopenia": "Low Platelet count (bleeding risk)",
    "hyperglycemia": "High Blood Sugar",
    "hypoglycemia": "Low Blood Sugar"
}

SYNONYM_MAP = {
    "white blood cell count": "wbc",
    "tlc": "wbc",
    "total leukocyte count": "wbc",
    "plt": "platelet",
    "platelets": "platelet",
    "thrombocytes": "platelet",
    "hgb": "hemoglobin",
    "hb": "hemoglobin",
    "hemo": "hemoglobin",
    "erythrocytes": "rbc",
    "red blood cell count": "rbc"
}

def analyze_parameter(param_key: str, value: float, gender: str | None = "generic") -> dict | None:
    """Evaluates a value using the Hybrid Textual-Numerical Deep Learning Classifier."""
    
    # Resolve base key for reference bounds
    lookup_key = param_key.lower().strip()
    if lookup_key in SYNONYM_MAP:
        lookup_key = SYNONYM_MAP[lookup_key]
        
    info = REFERENCE_RANGES.get(lookup_key)
    if not info: return None

    # Determine range based on gender
    low, high = info.get("generic", (0.0, 0.0))
    if gender and gender.lower() in ["male", "m"] and "male" in info:
        low, high = info["male"]
    elif gender and gender.lower() in ["female", "f"] and "female" in info:
        low, high = info["female"]
    
    status = "Normal"
    explanation = "Within normal range."
    
    # Run Deep Learning Classification
    model, tokenizer = get_hybrid_model()
    
    if model and model != "FAILED":
        try:
            # 1. Prepare Text Tensor
            encoded = tokenizer(
                param_key,
                padding="max_length",
                truncation=True,
                max_length=16,
                return_tensors="pt"
            )
            
            # 2. Prepare Numerical Tensor (with Z-Score Standardization)
            mean_ref = (float(high) + float(low)) / 2.0
            range_ref = float(high) - float(low)
            if range_ref <= 0: range_ref = 1.0
            
            z_val = (float(value) - mean_ref) / range_ref
            z_min = (float(low) - mean_ref) / range_ref
            z_max = (float(high) - mean_ref) / range_ref
            
            num_tensor = torch.tensor([[z_val, z_min, z_max]], dtype=torch.float32)
            
            # 3. Model Inference (No Gradients)
            with torch.no_grad():
                logits = model(encoded["input_ids"], encoded["attention_mask"], num_tensor)
                predicted_class = torch.argmax(logits, dim=1).item()
                
            # 4. Map back to Clinical Status (0: Critical Low, 1: Borderline Low, 2: Normal, 3: Borderline High, 4: Critical High)
            if predicted_class == 0:
                status = "Critical Low"
                explanation = info.get("low_msg", "Critically below normal limits.")
            elif predicted_class == 1:
                status = "Borderline Low"
                explanation = "Slightly below normal limits."
            elif predicted_class == 3:
                status = "Borderline High"
                explanation = "Slightly above normal limits."
            elif predicted_class == 4:
                status = "Critical High"
                explanation = info.get("high_msg", "Critically above normal limits.")
        except Exception as e:
            print(f"Hybrid ML Error: {e}")
            pass # Fallthrough if failed
            
    # Legacy Rule Based Fallback (ONLY if model strictly failed to load/run)
    if model == "FAILED" or model is None:
       if float(value) < float(low):
           status = "Critical Low"
           explanation = info.get("low_msg", "Below normal limits.")
       elif float(value) > float(high):
           status = "Critical High"
           explanation = info.get("high_msg", "Above normal limits.")
        
    return {
        "name": param_key.title(), # e.g. "Hemoglobin"
        "value": value,
        "unit": info.get("unit", ""),
        "range": f"{low}-{high}",
        "status": status,
        "explanation": explanation,
        "function": info.get("function", "Bio-marker.") # Educational context
    }

def explain_medical_text(text, symptoms, history, age, gender, previous_reports, use_ai=True):
    """
    Main entry point for report analysis.
    HYBRID APPROACH: 
    1. Try Cloud Context AI (Transformer) for deep understanding (if use_ai=True).
    2. Fallback to Regex if LLM fails or use_ai=False.
    """
    # 0. BIOBERT LOCAL MULTI-TASK EXTRACTION
    biobert_results = {}
    if use_ai:
        print("Running Local BioBERT Multi-Task Extraction...")
        biobert_results = extract_medical_info(text)
        print(f"Extracted Entities: {biobert_results.get('entities')}")
        print(f"Extracted Dosages: {biobert_results.get('dosages')}")

    # 1. Try Deep Learning Synthesis
    if use_ai:
        print("Attempting Deep Learning Context Analysis...")
        ai_result = analyze_report_with_ai(text, age, gender)
        
        if ai_result and "detailed_parameters" in ai_result:
            print("Advanced Deep Learning Module Analysis Successful!")
            
            # Merge BioBERT extractions into the final response payload for the frontend
            ai_result["biobert_extractions"] = biobert_results
            
            # Ensure fallback consistency
            if "diagnosis" not in ai_result:
                 ai_result["diagnosis"] = "AI Analysis Complete"
            if "treatment_plan" not in ai_result:
                 ai_result["treatment_plan"] = ["Consult Doctor"]

            return {
                "summary": ai_result.get("clinical_summary", ""),
                "highlights": [],
                "detailed_parameters": ai_result.get("detailed_parameters", []),
                "analysis": ai_result, # Full object
                "comparative_analysis": perform_comparison_ai(ai_result, previous_reports)
            }
    else:
        print("Skipping AI (Optimization mode). Using Regex.")

    # 2. Fallback to Rule-Based Regex
    print("Deep Learning Module Failed/Unavailable. Falling back to Rule-Based Regex.")
    regex_res = explain_medical_text_regex(text, symptoms, history, age, gender, previous_reports)
    
    # regex_res doesn't have an 'analysis' wrapper by default, so we wrap it to ensure API format matches the deep learning model's shape
    return {
        "summary": regex_res.get("summary", ""),
        "highlights": regex_res.get("highlights", []),
        "detailed_parameters": regex_res.get("detailed_parameters", []),
        "analysis": {
            "biobert_extractions": biobert_results,
            "diagnosis": "Regex Analysis Complete",
            "treatment_plan": ["Consult Doctor"]
        },
        "comparative_analysis": regex_res.get("comparative_analysis", {})
    }

def perform_comparison_ai(current_analysis, previous_reports):
    """Deep Learning Enhanced Comparison using LSTM for temporal trend prediction."""
    if not previous_reports:
        return {"has_history": False}
        
    try:
        from services.lstm_service import predict_health_trend
        
        # 1. Extract historical values for the detailed parameters
        detailed_parameters = current_analysis.get("detailed_parameters", [])
        if not detailed_parameters:
            return {"has_history": True, "comparison_text": "History available, but no specific parameters to track in current report."}

        predictions = []
        trend_visuals = []

        for current_param in detailed_parameters:
            key_name = current_param["name"].lower()
            current_val = current_param["value"]
            past_values = []
            
            # Reports are typically ordered newest to oldest, reverse them to oldest -> newest for temporal sequence
            historical_reports = sorted(previous_reports, key=lambda x: x.get('timestamp', ''), reverse=False)
            
            for report in historical_reports:
                past_text = report.get('extracted_text', '').lower()
                # Same regex abstraction used in the Regex fallback
                pattern = rf"\b{key_name}\b\D{{0,20}}\b(\d+(\.\d+)?)\b"
                past_match = re.search(pattern, past_text)
                if past_match:
                    try:
                        val = float(past_match.group(1))
                        past_values.append(val)
                    except:
                        pass
                        
            # Use LSTM to predict trend if we have enough historical data points
            if len(past_values) > 0:
                prediction = predict_health_trend(key_name, past_values, current_val)
                if prediction:
                    predictions.append(prediction)
                    
                    # Create a friendly narrative
                    t = prediction['trend']
                    dir_icon = "⬆️" if t == "Increasing" else "⬇️" if t == "Decreasing" else "➡️"
                    trend_visuals.append({
                        "parameter": prediction["parameter"].title(),
                        "prediction": prediction["predicted_next_value"],
                        "trend": t,
                        "change": prediction["percent_change"],
                        "icon": dir_icon
                    })

        if not trend_visuals:
            return {"has_history": True, "comparison_text": "Not enough longitudinal data points yet to run Deep Learning Predictions. Keep uploading reports!"}
            
        # Compile final response
        comparison_text = "LSTM Temporal Model Prediction Results:\n"
        for tv in trend_visuals:
            comparison_text += f"• **{tv['parameter']}**: Projected to be {tv['prediction']} ({tv['icon']} {tv['trend']} by {abs(tv['change'])}%)\n"
            
        return {
            "has_history": True, 
            "comparison_text": comparison_text,
            "temporal_visuals": trend_visuals
        }
    except Exception as e:
        print(f"Comparison AI Error: {e}")
        return {"has_history": True, "comparison_text": "History available."}

def explain_medical_text_regex(text: str, symptoms: str, history: str, age: str | None = None, gender: str | None = None, previous_reports: list | None = None) -> dict:
    """
    Legacy Regex-Based Analysis.
    """
    text_lower = text.lower()
    combined_user_context = (symptoms + " " + history).lower()
    
    detailed_parameters = []
    insights = []
    highlights = []
    
    # A. Parameter Extraction
    for param_key in REFERENCE_RANGES.keys():
        pattern = rf"\b{param_key}\b\D{{0,20}}\b(\d+(\.\d+)?)\b"
        match = re.search(pattern, text_lower)
        
        if match:
            try:
                val = float(match.group(1))
                if param_key == "platelet" and val < 1000:
                    val = val * 100000 
                
                analysis = analyze_parameter(param_key, val, gender or "generic")
                if analysis:
                    detailed_parameters.append(analysis)
                    highlights.append(param_key)
            except:
                continue

    # B. Insights
    for rule in CONTEXT_RULES:
        user_match = any(k in combined_user_context for k in rule["user_keywords"])
        report_match = any(k in text_lower for k in rule["report_keywords"])
        if user_match and report_match:
            insights.append(f"> 💡 **Insight**: {rule['insight']}")

    # C. Longitudinal
    history_insights = []
    if previous_reports and detailed_parameters:
        for current_param in detailed_parameters: 
            key_name = current_param["name"].lower()
            current_val = current_param["value"]
            for report in previous_reports:
                past_text = report.get('extracted_text', '').lower()
                pattern = rf"\b{key_name}\b\D{{0,20}}\b(\d+(\.\d+)?)\b"
                past_match = re.search(pattern, past_text)
                if past_match:
                    try:
                        past_val = float(past_match.group(1))
                        if key_name == "platelet" and past_val < 1000: past_val * 100000
                        
                        delta = current_val - past_val
                        percent_change = (delta / past_val) * 100 if past_val != 0 else 0
                        
                        trend_desc = "Stable"
                        if abs(percent_change) > 5:
                            if current_param["status"] == "High":
                                if delta < 0: trend_desc = "Improved (Decreasing)"
                                else: trend_desc = "Worsened (Rising)"
                            elif current_param["status"] == "Low":
                                if delta > 0: trend_desc = "Improved (Rising)"
                                else: trend_desc = "Worsened (Dropping)"
                            else:
                                if delta > 0: trend_desc = "Increasing"
                                else: trend_desc = "Decreasing"

                        history_insights.append(f"{key_name.title()} has {trend_desc} from {past_val} to {current_val}.")
                        break # Only most recent
                    except: pass

    # D. Summary Construction
    parts = []
    abnormal_findings = []
    if detailed_parameters:
        for p in detailed_parameters:
            if p["status"] != "Normal":
                abnormal_findings.append(f"• {p['name']}: {p['explanation']}")
    
    if abnormal_findings:
        parts.append("Key Findings:")
        parts.append("\n".join(abnormal_findings))
    else:
        parts.append("All analyzed parameters are within normal range.")

    if history_insights:
        parts.append("\nHistory Trends:")
        parts.append("\n".join([f"• {h}" for h in history_insights]))

    if insights:
        clean_insights = [re.sub(r'[#*`>]', '', i).strip() for i in insights]
        parts.append("\nMedical Context:")
        parts.append("\n".join([f"• {i}" for i in clean_insights]))

    summary = "\n".join(parts)
    
    treatment_plan = []
    if not abnormal_findings:
        treatment_plan.append("Maintain healthy lifestyle.")
    else:
        treatment_plan.append("Consult Physician.")
        param_names = [p['name'].lower() for p in detailed_parameters if p['status'] != 'Normal']
        if "hemoglobin" in param_names: treatment_plan.append("Check Iron/B12.")
        if "glucose" in param_names: treatment_plan.append("Monitor diet.")

    return {
        "summary": summary,
        "highlights": highlights,
        "detailed_parameters": detailed_parameters, 
        "analysis": { 
            "diagnosis": "Abnormal Findings" if abnormal_findings else "Normal",
            "summary": summary,
            "treatment_plan": treatment_plan,
            "detailed_parameters": detailed_parameters
        },
        "comparative_analysis": {
            "has_history": bool(history_insights),
            "comparison_text": "\n".join(history_insights) if history_insights else ""
        }
    }
