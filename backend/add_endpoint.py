import os

file_path = os.path.join(os.path.dirname(__file__), 'main.py')

new_endpoint = """
@app.get("/prescriptions")
def get_prescriptions(current_user: dict = Depends(get_current_user)):
    from database import get_user_prescriptions
    return get_user_prescriptions(current_user["id"])
"""

with open(file_path, 'a', encoding='utf-8') as f:
    f.write(new_endpoint)

print("Added /prescriptions endpoint")
