import os

with open('debug_out.txt', 'w') as out_f:
    out_f.write("Starting script\\n")
    try:
        with open('main.py', 'r', encoding='utf-8') as f:
            lines = f.readlines()
        
        out_f.write(f"Read {len(lines)} lines from main.py\\n")

        start_idx = -1
        for i, line in enumerate(lines):
            # Using strip() to be safe against leading spaces or weird chars
            if line.strip().startswith('@app.get("/reports/{report_id}")'):
                start_idx = i
                break

        out_f.write(f"start_idx = {start_idx}\\n")

        end_idx = -1
        if start_idx != -1:
            for i in range(start_idx + 1, len(lines)):
                if line.strip().startswith('# --- Chat Route ---'):
                    pass # We want the actual line from lines[i]
                if lines[i].strip().startswith('# --- Chat Route ---'):
                    end_idx = i
                    break
        
        out_f.write(f"end_idx = {end_idx}\\n")

        if start_idx != -1 and end_idx != -1:
            replacement = """@app.get("/reports/{report_id}")
def get_single_report(report_id: int, current_user: dict = Depends(get_current_user)):
    report = get_report_by_id(report_id, current_user["id"])
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    ctx_raw = report.get("patient_context") or {}
    if isinstance(ctx_raw, str):
        try:
            import json
            ctx_raw = json.loads(ctx_raw)
        except:
            ctx_raw = {}
    ctx = ctx_raw if isinstance(ctx_raw, dict) else {}
    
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
            out_f.write("Replacing block...\\n")
            del lines[start_idx:end_idx]
            lines.insert(start_idx, replacement)
            
            with open('main.py', 'w', encoding='utf-8') as f:
                f.writelines(lines)
                
            out_f.write("Successfully wrote main.py directly!\\n")
        else:
            out_f.write(f"Could not find indices: start={start_idx}, end={end_idx}\\n")
    except Exception as e:
        import traceback
        out_f.write(f"Error: {e}\\n{traceback.format_exc()}\\n")
