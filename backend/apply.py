import sys

with open("main.py", "r", encoding="utf-8") as f:
    lines = f.readlines()

new_lines = []
skip = False

for line in lines:
    if line.startswith('@app.get("/reports/{report_id}")'):
        skip = True
        new_lines.extend([
            '@app.get("/reports/{report_id}")\n',
            'def get_single_report(report_id: int, current_user: dict = Depends(get_current_user)):\n',
            '    report = get_report_by_id(report_id, current_user["id"])\n',
            '    if not report:\n',
            '        raise HTTPException(status_code=404, detail="Report not found")\n',
            '    \n',
            '    ctx_raw = report.get("patient_context", {})\n',
            '    ctx = ctx_raw if isinstance(ctx_raw, dict) else {}\n',
            '    if not ctx and isinstance(ctx_raw, str):\n',
            '        try:\n',
            '            import json\n',
            '            ctx = json.loads(ctx_raw)\n',
            '        except:\n',
            '            ctx = {}\n',
            '    \n',
            '    all_reports = get_user_reports(current_user["id"])\n',
            '    current_ts = report["timestamp"]\n',
            '    previous_reports = [r for r in all_reports if r["timestamp"] < current_ts]\n',
            '    \n',
            '    try:\n',
            '        analysis = explain_medical_text(\n',
            '            report["extracted_text"],\n',
            '            ctx.get("symptoms", ""),\n',
            '            ctx.get("current_complaint_history", "") + ". " + str(current_user.get("medical_history", "")),\n',
            '            ctx.get("used_age"),\n',
            '            ctx.get("used_gender"),\n',
            '            previous_reports\n',
            '        )\n',
            '    except Exception as e:\n',
            '        import traceback\n',
            '        traceback.print_exc()\n',
            '        analysis = None\n',
            '    \n',
            '    return {\n',
            '        "id": report["id"],\n',
            '        "filename": report["filename"],\n',
            '        "timestamp": report["timestamp"],\n',
            '        "analysis_summary": report.get("analysis_summary", ""),\n',
            '        "analysis": analysis\n',
            '    }\n'
        ])
        continue
    
    if skip:
        if line.startswith('# --- Chat Route ---'):
            skip = False
            new_lines.append(line)
        continue
        
    new_lines.append(line)

with open("main.py", "w", encoding="utf-8") as f:
    f.writelines(new_lines)
print("Finished overriding main.py")
