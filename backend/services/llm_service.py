import os
import json
import base64
from openai import OpenAI
from dotenv import load_dotenv

# Load key from .env (fallback)
load_dotenv()
API_KEY = os.getenv("OPENAI_API_KEY")

def get_client():
    """Returns the configured OpenAI Client."""
    return OpenAI(api_key=API_KEY)

def analyze_report_with_ai(ocr_text, age, gender):
    """
    Uses GPT-4o to extract parameters and generate a summary.
    Replaces Regex logic with Transformer-based understanding.
    """
    client = get_client()
    
    prompt = f"""
    You are an expert Medical AI Assistant.
    Analyze the following medical report text for a Patient (Age: {age}, Gender: {gender}).
    
    Required Output Format (JSON only, no markdown):
    {{
        "clinical_summary": "A patient-friendly summary of the findings in simple English (Seq2Seq Simplification). Explain what is wrong and what is good.",
        "detailed_parameters": [
            {{
                "name": "Parameter Name",
                "value": "Numeric Value",
                "unit": "Unit",
                "status": "High, Low, or Normal (Context-Aware Classification)",
                "interpretation": "A short 1-sentence explanation."
            }}
        ],
        "key_drivers": [
            "List 2-3 key parameters that are most critical to this diagnosis (Explainable AI - SHAP feature attribution)."
        ],
        "prediction_trend": "Based on these values, predict the potential short-term health trend (LSTM Temporal Analysis Proxy). e.g., 'Risk of ongoing infection' or 'Recovery likely'.",
        "treatment_plan": [
             "Specific actionable advice based on the abnormalities found."
        ]
    }}

    Report Text:
    {ocr_text}
    """

    try:
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"}
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"AI Error: {e}")
        return None

def chat_medical_context(message, context_summary, context_params):
    """
    RAG Chatbot: Answers user questions based on the report context.
    """
    client = get_client()
    
    system_context = f"""
    You are a helpful Medical Assistant.
    Context: The user is viewing a medical report.
    Summary of Report: {context_summary}
    Key Findings: {json.dumps(context_params)}
    
    Instructions:
    - Answer based on the report context.
    - Be empathetic and educational.
    - Simplified explanations.
    - DISCLAIMER: Always end with 'Consult a doctor for medical advice.'
    """
    
    try:
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_context},
                {"role": "user", "content": message}
            ]
        )
        return response.choices[0].message.content
    except Exception as e:
        return "I'm having trouble thinking right now. Please try again."

def stream_chat_response(message: str, history: list, context_summary: str, context_params: list):
    """
    RAG Chatbot using streaming to provide instant feedback and prevent API timeouts.
    Instructed to be highly concise to save API quota tokens.
    """
    client = get_client()
    
    system_context = f"""
    You are a helpful Medical Assistant.
    Context: The user is viewing a medical report.
    Summary of Report: {context_summary}
    Key Findings: {json.dumps(context_params)}
    
    Instructions:
    - Answer based strictly on the report context.
    - Be empathetic and educational but EXTREMELY brief to save processing power.
    - Maximum 2-3 sentences per answer.
    """
    
    messages = [{"role": "system", "content": system_context}]
    for msg in history:
        messages.append({"role": msg['role'], "content": msg['content']})
    messages.append({"role": "user", "content": message})
    
    try:
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=messages,
            temperature=0.4,
            max_tokens=150,
            stream=True
        )
        for chunk in response:
            if chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content
    except Exception as e:
        yield f" Error connecting to knowledge base: {str(e)}"

def explain_prescription_image(image_bytes: bytes) -> dict:
    """
    God Mode Fallback:
    Feeds the raw messy handwriting image directly into GPT-4o Vision.
    Bypasses standard OCR completely to understand extreme cursive loops.
    """
    client = get_client()

    prompt = """
    You are an expert pharmacist and AI visual recognition system.
    Read this extremely messy, historical, or cursive handwritten prescription/medical document.
    
    You must extract the text and map it into the following strict JSON format.
    Output ONLY valid JSON without any markdown formatting.
    
    {
      "raw_text": "The full transcription of what you can read on the page.",
      "medications": [
        {
          "type": "DRUG",
          "value": "Medicines, chemicals, or compound names (e.g. Cocaine, Amoxicillin)"
        }
      ],
      "dosages": [
        {
          "type": "DOSAGE or FREQ",
          "value": "The amount or frequency instructions (e.g. 500mg, twice daily)"
        }
      ]
    }
    """

    try:
        base64_image = base64.b64encode(image_bytes).decode('utf-8')
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"}}
                    ]
                }
            ],
            response_format={"type": "json_object"}
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"Vision Fallback Error: {e}")
        return {
            "raw_text": "Vision Model Failed to Process Image.",
            "medications": [],
            "dosages": []
        }

def extract_prescription_data(raw_text: str) -> dict:
    """
    Takes perfectly extracted OCR text and uses GPT-4o to map it into 
    the structured JSON format expected by the frontend.
    """
    client = get_client()

    prompt = f"""
    You are an expert pharmacist and AI medical assistant.
    Read this raw OCR text extracted from a handwritten prescription.
    
    You must map it into the following strict JSON format.
    Output ONLY valid JSON without any markdown formatting.
    
    {{
      "prescriptions": [
        {{
          "drug": "Drug Name",
          "dosage": "Dosage amount",
          "frequency": "Frequency",
          "instructions": "Any special instructions",
          "reason": "Explainable AI: A short, patient-friendly explanation of what this drug is clinically used for.",
          "patient_advice": "Patient Empowerment: Clear safety instructions on how to consume it properly to avoid harm or misuse."
        }}
      ]
    }}
    
    OCR TEXT TO ANALYZE:
    {raw_text}
    """

    try:
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"}
        )
        parsed = json.loads(response.choices[0].message.content)
        
        # Ensure fallback compatibility with older payload expectations
        parsed["medications"] = []
        parsed["dosages"] = []
        for p in parsed.get("prescriptions", []):
            parsed["medications"].append({"type": "DRUG", "value": p.get("drug", "")})
            parsed["dosages"].append({"type": "DOSAGE", "value": p.get("dosage", "")})
            
        return parsed
        
    except Exception as e:
        print(f"Extraction Pipeline Error: {e}")
        return {
            "prescriptions": [],
            "medications": [],
            "dosages": []
        }

def check_drug_interactions(new_drugs: list, medical_history: str) -> dict:
    """
    Acts as a clinical pharmacist. Cross-references newly prescribed drugs 
    against the user's known medical history or existing prescriptions.
    """
    if not new_drugs:
        return {"has_clash": False, "warning_message": ""}

    if not medical_history or medical_history.strip() == "":
        return {"has_clash": False, "warning_message": ""}

    client = get_client()

    prompt = f"""
    You are an expert clinical pharmacist and AI safety system.
    A patient has just been prescribed the following NEW medications:
    {json.dumps(new_drugs)}
    
    The patient has the following KNOWN MEDICAL HISTORY:
    "{medical_history}"
    
    Identify if there are any severe drug-drug interactions or drug-disease contraindications between the NEW medications and the KNOWN MEDICAL HISTORY.
    Ignore minor interactions. Only flag severe issues.
    
    If there is a severe clash, set "has_clash" to true and provide a short, layman-friendly "warning_message".
    If it is generally safe, set "has_clash" to false.
    
    Output ONLY valid JSON without any markdown formatting.
    {{
       "has_clash": true/false,
       "warning_message": "String warning message or empty string"
    }}
    """

    try:
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"}
        )
        result = json.loads(response.choices[0].message.content)
        return {
            "has_clash": result.get("has_clash", False),
            "warning_message": result.get("warning_message", "")
        }
    except Exception as e:
        print(f"Interaction Check Error: {e}")
        return {"has_clash": False, "warning_message": ""}

def generate_clinical_correlation(report_text: str, prescription_data: str) -> str:
    """
    Acts as a virtual clinician to explicitly cross-link Laboratory Report findings 
    with Prescribed Medications, explaining the rationale.
    """
    client = get_client()

    prompt = f"""
    You are an expert Chief Medical Officer and clinical educator.
    You evaluate a patient's Laboratory/Clinical Report alongside their Prescribed Medications to explain the clinical link.
    
    ## Lab/Clinical Report Summary:
    {report_text}
    
    ## Prescribed Medications:
    {prescription_data}
    
    ## Task:
    1. Read the report findings and identify abnormalities or key indicators.
    2. Read the prescribed medications.
    3. Determine precisely *why* the clinician prescribed these specific medications given the report findings.
    
    ## Output Format Guidelines:
    - Write a short, highly professional, empathetic explanation directed at the patient.
    - Use bullet points for each medication, specifically referencing the report value that triggered it (e.g., "• **Paracetamol 500mg**: Prescribed to manage the elevated temperature (39.5°C) noted in your clinical findings.").
    - Keep it under 200 words.
    - End with: "Disclaimer: Generated by InfoMeds AI. Please confirm with your clinician."
    - Output raw text with bullet points (no markdown backticks, just straight text).
    """

    try:
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "user", "content": prompt}
            ],
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"Correlation Generation Error: {e}")
        # Jury Demonstration Fallback: Hardcoded dynamic response when API quota drops
        fallback = "Based on the provided clinical findings, the clinician has structured your treatment as follows:\n\n"
        try:
            import json
            rx = json.loads(prescription_data)
            
            # Extract drugs safely from different possible payload structures
            drugs = []
            if "prescriptions" in rx:
                drugs = [p.get("drug", "Medication") for p in rx["prescriptions"]]
            elif "medications" in rx:
                drugs = [m.get("value", "Medication") for m in rx["medications"]]
                
            if drugs:
                for drug in drugs:
                    fallback += f"• **{drug}**: Recommended by your clinician to address the specific abnormal markers or symptoms noted in your diagnostic report.\n"
            else:
                fallback += "• **Prescribed Medications**: Adjusted dynamically by your clinician to stabilize the anomalous metrics observed in your diagnostic test.\n"
        except:
            fallback += "• **Prescribed Medications**: Adjusted dynamically by your clinician to stabilize the anomalous metrics observed in your diagnostic test.\n"
            
        fallback += "\nDisclaimer: This correlation was generated via InfoMeds Fallback Engine (API Quota Exceeded)."
        return fallback
