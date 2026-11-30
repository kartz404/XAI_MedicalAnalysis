import os

try:
    with open('main.py', 'r', encoding='utf-8') as f:
        lines = f.readlines()

    # Find the start index
    start_idx = -1
    for i, line in enumerate(lines):
        if line.startswith('@app.get("/reports/{report_id}")'):
            start_idx = i
            break

    # Find the end index
    end_idx = -1
    if start_idx != -1:
        for i in range(start_idx + 1, len(lines)):
            if lines[i].startswith('# --- Chat Route ---'):
                end_idx = i
                break

    if start_idx != -1 and end_idx != -1:
        print(f"Found block from {start_idx} to {end_idx}")
        
        replacement = """@app.get("/reports/{report_id}")
def get_single_report(report_id: int, current_user: dict = Depends(get_current_user)):
    report = get_report_by_id(report_id, current_user["id"])
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    ctx_raw = report.get("patient_context", {})
    ctx = ctx_raw if isinstance(ctx_raw, dict) else {}
    if not ctx and isinstance(ctx_raw, str):
        try:
            import json
            ctx = json.loads(ctx_raw)
        except:
            ctx = {}
    
    all_reports = get_user_reports(current_user["id"])
    current_ts = report.get("timestamp", "")
    previous_reports = [r for r in all_reports if r.get("timestamp", "") < current_ts]
    
    analysis = None
    try:
        analysis = explain_medical_text(
            report.get("extracted_text", ""),
            ctx.get("symptoms", ""),
            ctx.get("current_complaint_history", "") + ". " + str(current_user.get("medical_history", "")),
            ctx.get("used_age"),
            ctx.get("used_gender"),
            previous_reports
        )
    except Exception as e:
        import traceback
        traceback.print_exc()

    return {
        "id": report["id"],
        "filename": report.get("filename", ""),
        "timestamp": report.get("timestamp", ""),
        "analysis_summary": report.get("analysis_summary", ""),
        "analysis": analysis
    }

"""
        # Delete old lines and insert new string
        del lines[start_idx:end_idx]
        lines.insert(start_idx, replacement)
        
        with open('main.py', 'w', encoding='utf-8') as f:
            f.writelines(lines)
            
        print("Successfully patched main.py using index insertion.")
    else:
        print(f"Could not find indices: start={start_idx}, end={end_idx}")
except Exception as e:
    print(f"Error: {e}")
