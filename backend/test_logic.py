from database import get_report_by_id, get_user_reports
from services.nlp_service import explain_medical_text

report = get_report_by_id(1, 1) or get_report_by_id(2, 1) or get_report_by_id(3, 1) 
if not report:
    print("NO REPORTS FOUND")
    exit(1)

try:
    ctx = report["patient_context"]
    all_reports = get_user_reports(1)
    current_ts = report["timestamp"]
    previous_reports = [r for r in all_reports if r["timestamp"] < current_ts]

    print("Executing explain_medical_text...")
    analysis = explain_medical_text(
        report["extracted_text"],
        ctx.get("symptoms", ""),
        ctx.get("current_complaint_history", "") + ". ",
        ctx.get("used_age"),
        ctx.get("used_gender"),
        previous_reports
    )
    print("SUCCESS")
except Exception as e:
    import traceback
    traceback.print_exc()

