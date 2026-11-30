import urllib.request
import urllib.parse
import json
import traceback

with open("test3_out.txt", "w") as f:
    try:
        data = urllib.parse.urlencode({'username': 'testuser_d8fa03a6', 'password': 'testuser'})
        # The user was testuser_d8fa03a6 based on uvicorn logs
        # But wait, we can just fetch ALL the users and try 'em
        
        req1 = urllib.request.Request('http://127.0.0.1:8000/token', data=data.encode('utf-8'))
        resp1 = urllib.request.urlopen(req1)
        token = json.loads(resp1.read())['access_token']
        f.write("Got token.\\n")
        
        # Now hit /reports/1
        req2 = urllib.request.Request('http://127.0.0.1:8000/reports/1')
        req2.add_header('Authorization', 'Bearer ' + token)
        resp2 = urllib.request.urlopen(req2)
        f.write("Success:\\n" + resp2.read().decode() + "\\n")
    except Exception as e:
        f.write("Error:\\n")
        if hasattr(e, 'read'):
            f.write(e.read().decode())
        else:
            f.write(traceback.format_exc())
