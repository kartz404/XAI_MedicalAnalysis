import re
import os

file_path = os.path.join(os.path.dirname(__file__), 'main.py')

with open(file_path, 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Rename the original endpoint to `_scan_prescription_logic`
# Remove the @app.post decorator for it.
pattern = r'@app\.post\("/scan-prescription"\)\s*async def scan_prescription\(\s*file: UploadFile = File\(\.\.\.\),\s*current_user: dict = Depends\(get_current_user\)\s*\):'

wrapper_code = """
async def _scan_prescription_logic(file: UploadFile, current_user: dict, content: bytes):
"""

new_text = re.sub(pattern, wrapper_code, text)

# Now we need to fix the `try: content = await file.read()` inside `_scan_prescription_logic` since we pass `content`.
# It's better to just leave `content` definition if it's there? Wait, `await file.read()` is harmless to read again if we reset cursor, or we can just pass `content`. Since `content` is already read, `await file.read()` will return b"".
# Let's just create the wrapper ABOVE `_scan_prescription_logic`:

wrapper_endpoint = """
from database import add_prescription

@app.post("/scan-prescription")
async def scan_prescription(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Read the content once here
        content = await file.read()
        
        # Call the logic (which we renamed and modified slightly, but wait, if it does `await file.read()` inside, it will get empty. So we must mock it or fix it.)
        # Actually, let's just let the inner function do `file.read()` by NOT reading it here.
        
        # We don't read the file here. The inner function will read it.
        # Wait, if we don't read it here, the inner function reads it perfectly!
        
        response_payload = await _scan_prescription_logic(file, current_user)
        
        add_prescription(current_user["id"], "Unknown", "Unknown", file.filename, response_payload.get("raw_text", ""), response_payload)
        
        return response_payload
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Scanning failed: {str(e)}")

async def _scan_prescription_logic(
    file: UploadFile,
    current_user: dict
):
"""

new_text = re.sub(wrapper_code, wrapper_endpoint, new_text)

# Also replace the original `async def scan_prescription` to `_scan_prescription_logic` in case the first regex missed exactly.
# But wait, the first regex was very specific. Let's make it simpler.

def refactor(original_text):
    # Find the def scan_prescription
    idx = original_text.find('@app.post("/scan-prescription")')
    if idx == -1: return original_text
    
    # We want to replace from here until `try:` with our wrapper.
    # Actually, let's just use string replace.
    old_signature = '''@app.post("/scan-prescription")
async def scan_prescription(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):'''

    new_signature = '''@app.post("/scan-prescription")
async def scan_prescription(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    try:
        # We need to await the logic
        response = await _scan_prescription_logic(file, current_user)
        
        from database import add_prescription
        add_prescription(current_user["id"], "Unknown", "Unknown", file.filename, response.get("raw_text", ""), response)
        
        return response
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Scanning failed: {str(e)}")

async def _scan_prescription_logic(file: UploadFile, current_user: dict):'''

    return original_text.replace(old_signature, new_signature)

final_text = refactor(text)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(final_text)

print("Refactored main.py wrappers")
