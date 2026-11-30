import os
import json
import base64
import time
from pathlib import Path
from dotenv import load_dotenv

# We MUST use the latest genai package
from google import genai
from google.genai import types

# Load API key
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise ValueError("GEMINI_API_KEY not found in environment variables.")

# Initialize the new SDK client
client = genai.Client(api_key=api_key)

# Paths
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PRESCRIPTIONS_DIR = os.path.join(BASE_DIR, 'Dataset', 'Prescriptions')
OUTPUT_FILE = os.path.join(PRESCRIPTIONS_DIR, 'metadata.jsonl')

def encode_image(image_path):
    with open(image_path, "rb") as image_file:
        return base64.b64encode(image_file.read()).decode('utf-8')

def generate_transcription(image_path):
    """Uses Gemini 2.0 Flash to bootstrap the true text for the TrOCR dataset."""
    try:
        mime_type = "image/jpeg"
        if image_path.lower().endswith('.png'):
            mime_type = "image/png"
            
        image_bytes = Path(image_path).read_bytes()
            
        print(f"Requesting transcription for {os.path.basename(image_path)}...")
        
        # Using the new genai SDK syntax
        response = client.models.generate_content(
            model='gemini-2.0-flash',
            contents=[
                types.Part.from_bytes(
                   data=image_bytes,
                   mime_type=mime_type,
                ),
                # A very strict prompt to get ONLY the raw string of what is written, no formatting, no conversational text.
                "You are an expert handwriting transcription AI. Read the text in this image precisely. Return ONLY the raw extracted text. Do not add markdown, do not format it into JSON, do not add introductory text. Transcribe it exactly as written."
            ]
        )
        
        # Clean up any accidental markdown or newlines
        text = response.text.strip()
        # Remove any surrounding quotes if Gemini added them
        if text.startswith('"') and text.endswith('"'):
            text = text[1:-1]
            
        return text
    
    except Exception as e:
        error_msg = str(e)
        if 'RESOURCE_EXHAUSTED' in error_msg:
            # Try to grab the exact retry time
            import re
            match = re.search(r'Please retry in ([\d\.]+)s', error_msg)
            if match:
                wait_time = float(match.group(1))
                print(f"Rate limit hit. Need to wait for {wait_time:.1f} seconds.")
                return {"status": "RATE_LIMIT", "wait": wait_time}
            return {"status": "RATE_LIMIT", "wait": 60}
            
        print(f"Error processing {image_path}: {e}")
        return {"status": "ERROR"}

def main():
    if not os.path.exists(PRESCRIPTIONS_DIR):
        print(f"Directory not found: {PRESCRIPTIONS_DIR}")
        return

    # To avoid API rate limits, we'll process them in small batches with delays.
    # In a real scenario you might process all 129, but for this demo script we'll do the first 25.
    image_files = [f for f in os.listdir(PRESCRIPTIONS_DIR) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
    
    # Sort them so it's deterministic (e.g. 1.jpg, 2.jpg)
    try:
        image_files.sort(key=lambda x: int(os.path.splitext(x)[0]))
    except ValueError:
        image_files.sort()
        
    print(f"Found {len(image_files)} images in {PRESCRIPTIONS_DIR}")
    
    # Process only a subset for speed, or all if desired
    process_limit = 30 
    images_to_process = image_files[:process_limit]
    
    print(f"Generating ground truth for the first {len(images_to_process)} images to bootstrap TrOCR training...")
    
    results = []
    for idx, filename in enumerate(images_to_process):
        image_path = os.path.join(PRESCRIPTIONS_DIR, filename)
        
        success = False
        while not success:
            transcription = generate_transcription(image_path)
            
            if isinstance(transcription, dict):
                if transcription.get("status") == "RATE_LIMIT":
                    wait_time = transcription.get("wait", 60)
                    print(f"[{idx+1}/{len(images_to_process)}] Hit API limit. Sleeping for {wait_time:.1f}s before retrying {filename}...")
                    time.sleep(wait_time + 2)
                else:
                    print(f"[{idx+1}/{len(images_to_process)}] Failed: {filename}.")
                    success = True # Give up on this one and move to next
            elif transcription:
                # HuggingFace ImageFolder format requires 'file_name' and 'text'
                results.append({
                    "file_name": filename,
                    "text": transcription
                })
                print(f"[{idx+1}/{len(images_to_process)}] Success: {filename} -> '{transcription[:30]}...'")
                success = True
                
                # Hard delay to stay within 15 Request Per Minute (RPM) free tier
                time.sleep(4)
            else:
                success = True

    # Save to metrics.jsonl
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        for entry in results:
            f.write(json.dumps(entry) + '\n')
            
    print(f"\nDone! Saved {len(results)} transcriptions to {OUTPUT_FILE}")
    print("This metadata.jsonl file can now be loaded directly by HuggingFace datasets.")

if __name__ == "__main__":
    main()
