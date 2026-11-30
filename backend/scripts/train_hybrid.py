import os
import sys

# Ensure backend root is in the path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if backend_dir not in sys.path:
    sys.path.append(backend_dir)

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from transformers import AutoTokenizer
import random
import numpy as np

from services.nlp_service import REFERENCE_RANGES
from models.hybrid_lab_classifier import HybridLabClassifier

MODEL_NAME = "emilyalsentzer/Bio_ClinicalBERT"
SAVE_PATH = "models/saved/hybrid_lab_classifier.pth"

import pandas as pd

class CSVLabDataset(Dataset):
    def __init__(self, csv_file, tokenizer):
        self.tokenizer = tokenizer
        
        # Load the provided dataset
        print(f"Loading dataset from: {csv_file}")
        self.df = pd.read_csv(csv_file)
        
        # Map conditions to integer labels based on your provided mapping
        condition_to_label = {
            "Anemia": 0,         # Assuming Anemia generally relates to Critical/Borderline Low Hb
            "Normal": 2,         # 2 is Normal in your existing code layout
            "Diabetes": 4,       # Assuming Diabetes relates to Critical/Borderline High Glucose
            "Infection": 4       # Assuming Infection relates to Critical High WBC
        }
        
        # NOTE: Since the real dataset defines conditions rather than strict "Critical Low" strings,
        # we adapt the classifier to predict these 3 major conditions + Normal.
        # However, to avoid rewriting the entire `HybridLabClassifier` architecture (which expects 5 output classes),
        # we will map these 4 conditions into the 5 available slots.
        # Alternatively, we map them directly to 0=Anemia, 1=Normal, 2=Diabetes, 3=Infection.
        # To minimize architectural changes, let's keep the target size at 5 and map appropriately.
        # Let's use a new mapping that matches the dataset conceptually:
        self.label_map = {"Anemia": 0, "Normal": 1, "Diabetes": 2, "Infection": 3}
        
        self.samples = []
        for index, row in self.df.iterrows():
            # 1. Text Feature
            text = str(row['report_text'])
            
            # 2. Numerical Features [Z-Score Normalization]
            # Inference standardizes values using reference ranges.
            # Reference logic (approximate from nlp_service logic):
            # Hb: ~12-16
            hb_val = row['hemoglobin']
            hb_z = (hb_val - 14.0) / 4.0
            
            # Glucose: ~70-140
            gluc_val = row['glucose']
            gluc_z = (gluc_val - 105.0) / 70.0
            
            # WBC: ~4000-11000
            wbc_val = row['wbc']
            wbc_z = (wbc_val - 7500.0) / 7000.0
            
            # 3. Label
            condition = str(row['condition']).strip()
            label = self.label_map.get(condition, 1) # Default to Normal if unknown
            
            self.samples.append({
                "text": text,
                "numerical": [hb_z, gluc_z, wbc_z],
                "label": label
            })
            
        print(f"Successfully loaded {len(self.samples)} valid records.")

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        item = self.samples[idx]
        
        # Tokenize Text
        encoded = self.tokenizer(
            item["text"],
            padding="max_length",
            truncation=True,
            max_length=64, # Increased max_length since report_text represents full sentences now
            return_tensors="pt"
        )
        
        return {
            "input_ids": encoded["input_ids"].squeeze(0), # Remove batch dimension added by tokenizer
            "attention_mask": encoded["attention_mask"].squeeze(0),
            "numerical_features": torch.tensor(item["numerical"], dtype=torch.float32),
            "label": torch.tensor(item["label"], dtype=torch.long)
        }

def train():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training on: {device}")
    
    # 1. Initialize Tokenizer & Model
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
    model = HybridLabClassifier(model_name=MODEL_NAME)
    model.to(device)
    
    # 2. Prepare Data
    print("Loading Real Data from CSV...")
    csv_path = os.path.join(backend_dir, "data", "synthetic_medical_data.csv")
    
    full_dataset = CSVLabDataset(csv_file=csv_path, tokenizer=tokenizer)
    
    # Split 80% Train, 20% Validation
    train_size = int(0.8 * len(full_dataset))
    val_size = len(full_dataset) - train_size
    train_dataset, val_dataset = torch.utils.data.random_split(full_dataset, [train_size, val_size])
    
    train_loader = DataLoader(train_dataset, batch_size=32, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=32, shuffle=False)
    
    # 3. Setup Optimizer & Loss (Higher LR since BERT is frozen)
    optimizer = optim.AdamW(model.parameters(), lr=1e-3)
    criterion = nn.CrossEntropyLoss()
    
    epochs = 5
    print("Starting Training...")
    
    for epoch in range(epochs):
        model.train()
        total_loss = 0
        correct = 0
        total = 0
        
        for batch_idx, batch in enumerate(train_loader):
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            numerical_features = batch["numerical_features"].to(device)
            labels = batch["label"].to(device)
            
            optimizer.zero_grad()
            
            logits = model(input_ids, attention_mask, numerical_features)
            loss = criterion(logits, labels)
            
            loss.backward()
            optimizer.step()
            
            total_loss += loss.item()
            _, predicted = torch.max(logits, 1)
            total += labels.size(0)
            correct += (predicted == labels).sum().item()
            
            if batch_idx % 50 == 0:
                print(f"Epoch {epoch+1}/{epochs} | Batch {batch_idx}/{len(train_loader)} | Loss: {loss.item():.4f}")
                
        train_acc = 100 * correct / total
        print(f"Epoch {epoch+1} Complete | Avg Loss: {total_loss/len(train_loader):.4f} | Train Acc: {train_acc:.2f}%")
        
        # Validation
        model.eval()
        val_correct = 0
        val_total = 0
        with torch.no_grad():
            for batch in val_loader:
                input_ids = batch["input_ids"].to(device)
                attention_mask = batch["attention_mask"].to(device)
                numerical_features = batch["numerical_features"].to(device)
                labels = batch["label"].to(device)
                
                logits = model(input_ids, attention_mask, numerical_features)
                _, predicted = torch.max(logits, 1)
                val_total += labels.size(0)
                val_correct += (predicted == labels).sum().item()
                
        val_acc = 100 * val_correct / val_total
        print(f"Validation Acc: {val_acc:.2f}%")
        
    # 4. Save Model
    os.makedirs(os.path.dirname(SAVE_PATH), exist_ok=True)
    torch.save(model.state_dict(), SAVE_PATH)
    print(f"Model saved to {SAVE_PATH}")

if __name__ == "__main__":
    train()
