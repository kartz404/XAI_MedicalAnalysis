import urllib.request
import json
try:
    req = urllib.request.Request("http://127.0.0.1:8000/prescriptions", method="GET")
    resp = urllib.request.urlopen(req)
    print("SUCCESS", resp.read())
except Exception as e:
    print("ERROR:", e)
