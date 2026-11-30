with open("main.py", "r", encoding="utf-8") as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    if line.startswith('@app.post("/map-records")'):
        skip = True
        new_lines.append('@app.post("/map-records")\n')
        new_lines.append('async def map_records_endpoint(req: MapRecordsRequest, current_user: dict = Depends(get_current_user)):\n')
        new_lines.append('    try:\n')
        new_lines.append('        from database import add_mapped_record, get_report_by_id, get_prescription_by_id\n')
        new_lines.append('        notes = req.notes\n')
        new_lines.append('        if not notes or str(notes).strip() == "":\n')
        new_lines.append('            report = get_report_by_id(req.report_id, current_user["id"])\n')
        new_lines.append('            rx = get_prescription_by_id(req.prescription_id, current_user["id"])\n')
        new_lines.append('            if report and rx:\n')
        new_lines.append('                report_summary = report.get("analysis_summary", "")\n')
        new_lines.append('                rx_data = rx.get("structured_data", [])\n')
        new_lines.append('                try:\n')
        new_lines.append('                    from services.llm_service import generate_clinical_correlation\n')
        new_lines.append('                    notes = generate_clinical_correlation(str(report_summary), rx_data)\n')
        new_lines.append('                except:\n')
        new_lines.append('                    pass\n')
        new_lines.append('        if not notes or str(notes).strip() == "" or "Linked" in str(notes):\n')
        new_lines.append('            notes = "Linked for longitudinal analysis."\n')
        new_lines.append('        map_id = add_mapped_record(current_user["id"], req.report_id, req.prescription_id, notes)\n')
        new_lines.append('        return {"status": "success", "map_id": map_id}\n')
        continue
        
    if skip:
        if line.startswith('    except Exception'):
            skip = False
            new_lines.append(line)
        continue
        
    new_lines.append(line)

with open("main.py", "w", encoding="utf-8") as f:
    f.writelines(new_lines)
print("Updated main.py successfully!")
