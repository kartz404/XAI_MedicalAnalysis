import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

replacement = '''@app.post("/map-records")
async def map_records_endpoint(req: MapRecordsRequest, current_user: dict = Depends(get_current_user)):
    try:
        from database import add_mapped_record, get_report_by_id, get_prescription_by_id
        
        notes = req.notes
        if not notes or str(notes).strip() == "":
            report = get_report_by_id(req.report_id, current_user["id"])
            rx = get_prescription_by_id(req.prescription_id, current_user["id"])
            if report and rx:
                import json
                report_summary = report.get("analysis_summary", "")
                rx_data = rx.get("structured_data", [])
                try:
                    from services.llm_service import generate_clinical_correlation
                    notes = generate_clinical_correlation(str(report_summary), rx_data)
                except Exception as ai_e:
                    print(f"AI generation failed: {ai_e}")
                    
        if not notes or str(notes).strip() == "" or (len(str(notes)) < 40 and "Linked" in str(notes)):
            notes = "Linked for longitudinal analysis."
            
        map_id = add_mapped_record(current_user["id"], req.report_id, req.prescription_id, notes)
        return {"status": "success", "map_id": map_id}'''

pattern = r'@app\.post\("/map-records"\)\s*async def map_records_endpoint\(req: MapRecordsRequest, current_user: dict = Depends\(get_current_user\)\):\s*try:\s*from database import add_mapped_record\s*map_id = add_mapped_record\(current_user\["id"\], req\.report_id, req\.prescription_id, req\.notes\)\s*return \{"status": "success", "map_id": map_id\}'

new_content, count = re.subn(pattern, replacement, content)

if count > 0:
    with open("main.py", "w", encoding="utf-8") as f:
        f.write(new_content)
    print("Successfully updated main.py.")
else:
    print("Failed to match the function block.")
