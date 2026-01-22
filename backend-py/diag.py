import os
import sys

print(f"Python ver: {sys.version}")
print(f"CWD: {os.getcwd()}")
try:
    import fastapi
    print("FastAPI ok")
except Exception as e:
    print(f"FastAPI error: {e}")

try:
    import tinydb
    print("TinyDB ok")
except Exception as e:
    print(f"TinyDB error: {e}")

base_dir = os.path.dirname(os.path.abspath(__file__))
data_dir = os.path.join(base_dir, 'data')
print(f"Target data dir: {data_dir}")
if not os.path.exists(data_dir):
    try:
        os.makedirs(data_dir)
        print("Created data dir")
    except Exception as e:
        print(f"Failed to create data dir: {e}")
else:
    print("Data dir already exists")
