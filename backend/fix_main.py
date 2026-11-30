import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

replacement = '''@app.get("/reports/{report_id}")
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
        # Fallback will be handled by the frontend safely if we provide analysis_summary
    
    return {
        "id": report["id"],
        "filename": report.get("filename", ""),
        "timestamp": report.get("timestamp", ""),
        "analysis_summary": report.get("analysis_summary", ""),
        "analysis": analysis
    }'''

pattern = r'@app\.get\("/reports/\{report_id\}"\)\ndef get_single_report\(report_id: int, current_user: dict = Depends\(get_current_user\)\):.*?return \{\s*"id": report\["id"\],\s*"filename": report\["filename"\],\s*"timestamp": report\["timestamp"\],\s*"analysis": analysis\s*\}'

new_content, count = re.subn(pattern, replacement, content, flags=re.DOTALL)

if count > 0:
    with open("main.py", "w", encoding="utf-8") as f:
        f.write(new_content)
    print("Fixed it!")
else:
    print("Failed to replace!")
