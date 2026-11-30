from fastapi.testclient import TestClient
from main import app
from database import get_user_by_username

client = TestClient(app)

res = client.post("/token", data={"username": "a", "password": "a"})
if res.status_code == 200:
    token = res.json()["access_token"]
    print("Token fetched")
    headers = {"Authorization": f"Bearer {token}"}
    
    # Try fetching a report
    try:
        r2 = client.get("/reports/1", headers=headers)
        print("Status Code:", r2.status_code)
        
        if r2.status_code != 200:
            print("Error Content:", r2.text)
        else:
            print("Success!")
    except Exception as e:
        import traceback
        traceback.print_exc()
else:
    print("Login failed:", res.text)
    
    # Try with another dev user 'info'
    res = client.post("/token", data={"username": "info", "password": "info"})
    if res.status_code == 200:
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        try:
            r2 = client.get("/reports/1", headers=headers)
            print("Status Code:", r2.status_code)
            if r2.status_code != 200:
                print("Error Content:", r2.text)
            else:
                print("Success!")
        except Exception as e:
            import traceback
            traceback.print_exc()
