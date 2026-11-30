import requests
import json

# To test this we just need a valid token. Since I don't have one, I'll login first.
# Oh wait, the user is already logged in. I'll mock the token generation.

def test():
    # Register/Login
    requests.post('http://127.0.0.1:8000/register', json={
        "username": "testuser_age",
        "password": "testpassword",
        "email": "test@test.com",
        "phone_number": "12345"
    })
    
    resp = requests.post('http://127.0.0.1:8000/token', data={
        "username": "testuser_age",
        "password": "testpassword"
    })
    token = resp.json().get("access_token")
    
    # Try the exact payload sent by ProfilePage.jsx
    payload = {
        "full_name": "Test User",
        "age": 26,
        "gender": "Male",
        "medical_history": "",
        "allergies": ""
    }
    
    r = requests.put('http://127.0.0.1:8000/users/profile', headers={
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }, json=payload)
    
    print("STATUS:", r.status_code)
    print("RESPONSE:", r.text)

if __name__ == '__main__':
    test()
