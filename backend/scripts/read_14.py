import torch
from transformers import TrOCRProcessor, VisionEncoderDecoderModel
from PIL import Image

try:
    print("Loading local TrOCR model (no network needed)...")
    processor = TrOCRProcessor.from_pretrained("microsoft/trocr-base-handwritten")
    model = VisionEncoderDecoderModel.from_pretrained("microsoft/trocr-base-handwritten")
    
    filepath = r"c:\Users\srira\Downloads\Final Yr\Dataset\Prescriptions\14.jpg"
    image = Image.open(filepath).convert("RGB")
    
    print("Running deep learning inference on CPU...")
    pixel_values = processor(image, return_tensors="pt").pixel_values
    generated_ids = model.generate(pixel_values, max_new_tokens=100)
    generated_text = processor.batch_decode(generated_ids, skip_special_tokens=True)[0]
    
    with open("out.txt", "w", encoding="utf-8") as f:
        f.write(generated_text)
    
    print(f"DONE. Extracted Text -> {generated_text}")

except Exception as e:
    import traceback
    traceback.print_exc()
    print(f"Error: {e}")

print("Calling Gemini API directly via SDK...")
try:
    response = model.generate_content([prompt, image_parts[0]])
    with open("out.json", "w", encoding="utf-8") as out_f:
        out_f.write(response.text)
    print("DONE. Wrote to out.json")
except Exception as e:
    print(f"Error: {e}")
