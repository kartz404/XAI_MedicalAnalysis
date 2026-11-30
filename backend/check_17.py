import os
import sys

dataset_dir = r"c:\Users\srira\Downloads\Final Yr\Dataset\Prescriptions"
files = [f for f in os.listdir(dataset_dir) if f.startswith('17')]
print("Files starting with 17:", files)
