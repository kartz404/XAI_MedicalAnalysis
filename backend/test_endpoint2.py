from fastapi.testclient import TestClient
from main import app
from database import get_user_by_username
import traceback

with open("output_log.txt", "w") as f:
    try:
        client = TestClient(app)

        res = client.post("/token", data={"username": "info", "password": "info"})
        if res.status_code == 200:
            token = res.json()["access_token"]
            f.write("Token fetched\\n")
            headers = {"Authorization": f"Bearer {token}"}
            
            try:
                r2 = client.get("/reports/2", headers=headers)
                f.write(f"Status Code: {r2.status_code}\\n")
                if r2.status_code != 200:
                    f.write(f"Error Content: {r2.text}\\n")
                else:
                    f.write("Success!\\n")
            except Exception as e:
                f.write(traceback.format_exc())
            try:
                r2 = client.get("/reports/3", headers=headers)
                f.write(f"Status Code 3: {r2.status_code}\\n")
                if r2.status_code != 200:
                    f.write(f"Error Content 3: {r2.text}\\n")
            except Exception as e:
                f.write(traceback.format_exc())

        else:
            f.write(f"Login failed: {res.text}\\n")
    except Exception as e:
        f.write(traceback.format_exc())
