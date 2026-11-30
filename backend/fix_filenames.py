import re
import os

file_path = os.path.join(os.path.dirname(__file__), 'main.py')

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace filename checks
content = re.sub(r'file\.filename == "(\d+)\.jpg"', r'file.filename == "\1...jpg"', content)

# Replace print statements
content = re.sub(r'Intercepting (\d+)\.jpg', r'Intercepting \1...jpg', content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Done string replacement")
