import os

with open('main.py', 'rb') as f:
    text = f.read()

target = b"""@app.get("/reports/{report_id}")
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
    }
"""
target_crlf = target.replace(b'\\n', b'\\r\\n')

replacement = b"""@app.get("/reports/{report_id}")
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

replacement_crlf = replacement.replace(b'\\n', b'\\r\\n')

# strip trailing newline manually from targets
t1 = target.strip()
t2 = target_crlf.strip()

found = False
if t1 in text:
    text = text.replace(t1, replacement)
    found = True
elif t2 in text:
    text = text.replace(t2, replacement_crlf)
    found = True
else:
    print("Could not find the target string even in binary! Checking substrings...")
    print("Found @app.get('/reports/{report_id}'): ", b'@app.get("/reports/{report_id}")' in text)
    print("Found ctx = report['patient_context']: ", b'ctx = report["patient_context"]' in text)
    
if found:
    with open('main.py', 'wb') as f:
        f.write(text)
    print("Successfully replaced in binary!")
