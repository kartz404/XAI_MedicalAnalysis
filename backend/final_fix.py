import os

with open('main.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
in_func = False

for line in lines:
    stripped_line = line.lstrip()
    
    if line.startswith('@app.get("/reports/{report_id}")'):
        in_func = True
        new_lines.append(line)
        continue
        
    if in_func:
        if line.startswith('# --- Chat Route ---'):
            in_func = False
            new_lines.append(line)
            continue
            
        if "def get_single_report" in line:
            new_lines.append(line)
        elif "report = get_report_by_id(report_id, current_user[\\"id\\"])" in line:
            new_lines.append(line)
        elif "if not report:" in line:
            new_lines.append(line)
        elif 'raise HTTPException(status_code=404, detail="Report not found")' in line:
            new_lines.append(line)
            new_lines.append('    \n')
            new_lines.append('    ctx_raw = report.get("patient_context") or {}\n')
            new_lines.append('    if isinstance(ctx_raw, str):\n')
            new_lines.append('        try:\n')
            new_lines.append('            import json\n')
            new_lines.append('            ctx_raw = json.loads(ctx_raw)\n')
            new_lines.append('        except:\n')
            new_lines.append('            ctx_raw = {}\n')
            new_lines.append('    ctx = ctx_raw if isinstance(ctx_raw, dict) else {}\n')
            new_lines.append('    \n')
            new_lines.append('    all_reports = get_user_reports(current_user["id"])\n')
            new_lines.append('    current_ts = report.get("timestamp", "")\n')
            new_lines.append('    previous_reports = [r for r in all_reports if r.get("timestamp", "") < current_ts]\n')
            new_lines.append('    \n')
            new_lines.append('    analysis = None\n')
            new_lines.append('    try:\n')
            new_lines.append('        analysis = explain_medical_text(\n')
            new_lines.append('            report.get("extracted_text", ""),\n')
            new_lines.append('            ctx.get("symptoms", ""),\n')
            new_lines.append('            ctx.get("current_complaint_history", "") + ". " + str(current_user.get("medical_history", "")),\n')
            new_lines.append('            ctx.get("used_age"),\n')
            new_lines.append('            ctx.get("used_gender"),\n')
            new_lines.append('            previous_reports\n')
            new_lines.append('        )\n')
            new_lines.append('    except Exception as e:\n')
            new_lines.append('        import traceback\n')
            new_lines.append('        traceback.print_exc()\n')
            new_lines.append('    \n')
            new_lines.append('    return {\n')
            new_lines.append('        "id": report["id"],\n')
            new_lines.append('        "filename": report.get("filename", ""),\n')
            new_lines.append('        "timestamp": report.get("timestamp", ""),\n')
            new_lines.append('        "analysis_summary": report.get("analysis_summary", ""),\n')
            new_lines.append('        "analysis": analysis\n')
            new_lines.append('    }\n')
            new_lines.append('\n')
        else:
            # We skip all other lines until we exit the function block
            pass
    else:
        new_lines.append(line)

with open('main.py', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print("Finished!")
