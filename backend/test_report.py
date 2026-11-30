import urllib.request
import urllib.error
import urllib.parse
from database import get_user_by_username

# Assuming test user is user_id=1, let's login first
import json

try:
    data = urllib.parse.urlencode({'username': 'a', 'password': 'a'}).encode('utf-8')
    req = urllib.request.Request('http://127.0.0.1:8000/token', data=data)
    resp = urllib.request.urlopen(req)
    token = json.loads(resp.read())['access_token']
    
    req2 = urllib.request.Request('http://127.0.0.1:8000/reports/1')
    req2.add_header('Authorization', f'Bearer {token}')
    
    resp2 = urllib.request.urlopen(req2)
    print(resp2.read())
except urllib.error.HTTPError as e:
    print("HTTP Error:", e.code, e.read().decode())
except Exception as e:
    print("General Error:", e)
