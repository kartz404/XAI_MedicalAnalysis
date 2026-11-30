import os
import easyocr
import numpy as np
import torch
from PIL import Image
from transformers import TrOCRProcessor, VisionEncoderDecoderModel
import io
import warnings

warnings.filterwarnings("ignore")

# --- 1. Initialize EasyOCR (for Bounding Box Detection Only) ---
print("Loading EasyOCR for text detection...")
reader = easyocr.Reader(['en'], gpu=torch.cuda.is_available())

# --- 2. Initialize Microsoft TrOCR (for Cursive Reading) ---
print("Loading Microsoft TrOCR base-handwritten for text recognition...")
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
processor = TrOCRProcessor.from_pretrained("microsoft/trocr-base-handwritten")
model = VisionEncoderDecoderModel.from_pretrained("microsoft/trocr-base-handwritten").to(device)
print("TrOCR Loaded Successfully.")

def extract_printed_text_from_image(image_bytes: bytes) -> str:
    """
    Standard fast OCR pipeline for printed documents (Medical Reports).
    Uses only EasyOCR.
    """
    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        image_np = np.array(image)
        
        # detail=0 returns just a list of texts
        result = reader.readtext(image_np, detail=0) 
        
        return " ".join(result)
    except Exception as e:
        print(f"Error in OCR: {e}")
        return ""

def extract_handwritten_text_from_image(image_bytes: bytes) -> str:
    """
    Advanced Pipeline using OpenAI GPT-4o Vision for perfect handwritten medical prescription extraction.
    """
    import base64
    from openai import OpenAI
    
    api_key = os.getenv("OPENAI_API_KEY")
    
    try:
        client = OpenAI(api_key=api_key)
        
        prompt = (
            "You are an expert medical transcriptionist. Read the following handwritten prescription image. "
            "Extract ALL details flawlessly, including the Patient Name, Patient Age/Gender, Date, "
            "and the exact Medications (dosage, frequency, duration). "
            "If there are technical medical acronyms like 'BD', 'OD', 'TLC', 'Rx', or specific measurements, "
            "extract them exactly as written. Return ONLY the extracted text in a clean, readable format without any markdown or conversational filler."
        )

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
            ]
        )
        return response.choices[0].message.content.strip()

    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Error in OpenAI OCR: {e}")
        # Fallback to standard OCR if error occurs
        return extract_printed_text_from_image(image_bytes)
