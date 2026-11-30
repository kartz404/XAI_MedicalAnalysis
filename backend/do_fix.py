import os

with open('main.py', 'r', encoding='utf-8') as f:
    text = f.read()

old_block = '''@app.get("/reports/{report_id}")
def get_single_report(report_id: int, current_user: dict = Depends(get_current_user)):
    report = get_report_by_id(report_id, current_user["id"])
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Re-run analysis logic on stored text to get full structured JSON
    # This allows us to "rehydrate" the analysis view even for old reports
    ctx = report["patient_context"]
    
    # Fetch history for trend comparison (excluding self and future reports)
    all_reports = get_user_reports(current_user["id"])
    
    # Filter: Keep only reports OLDER than the current one
    # Assuming timestamps are ISO strings, string comparison works
    current_ts = report["timestamp"]
    previous_reports = [r for r in all_reports if r["timestamp"] < current_ts]
    
    analysis = explain_medical_text(
        report["extracted_text"],
        ctx.get("symptoms", ""),
        ctx.get("current_complaint_history", "") + ". " + str(current_user.get("medical_history", "")),
        ctx.get("used_age"),
        ctx.get("used_gender"),
        previous_reports
    )
    
    return {
        "id": report["id"],
        "filename": report["filename"],
        "timestamp": report["timestamp"],
        "analysis": analysis
    }'''

new_block = '''@app.get("/reports/{report_id}")
def get_single_report(report_id: int, current_user: dict = Depends(get_current_user)):
    report = get_report_by_id(report_id, current_user["id"])
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    ctx = report.get("patient_context", {})
    if not isinstance(ctx, dict):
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
    }'''

if old_block in text:
    new_text = text.replace(old_block, new_block)
    with open('main.py', 'w', encoding='utf-8') as f:
        f.write(new_text)
    print("SUCCESS: REPLACED BLOCK!")
else:
    # Maybe line endings difference, let's normalize
    text_norm = text.replace('\\r\\n', '\\n')
    if old_block in text_norm:
        new_text = text_norm.replace(old_block, new_block)
        with open('main.py', 'w', encoding='utf-8') as f:
            f.write(new_text)
        print("SUCCESS: REPLACED BLOCK AFTER NORM!")
    else:
        print("FAILED TO FIND BLOCK!")
