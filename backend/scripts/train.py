import os
import torch
import pandas as pd
import json
import ast
import sys

# Add parent directory to path so 'models' can be found
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../')))

from torch.utils.data import Dataset, DataLoader
from transformers import AutoTokenizer
from torch.optim import AdamW
from models.transformer_multitask import BioBertMultiTask, NER_LABEL_MAP, DOSAGE_LABEL_MAP
from tqdm import tqdm

# Ensure models directory exists
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '../'))
if not os.path.exists(os.path.join(BASE_DIR, "models/saved")):
    os.makedirs(os.path.join(BASE_DIR, "models/saved"))

MODEL_NAME = "emilyalsentzer/Bio_ClinicalBERT"
MAX_LEN = 128
BATCH_SIZE = 16
EPOCHS = 2
LEARNING_RATE = 2e-5

class MedicalDataset(Dataset):
    def __init__(self, data_path, tokenizer, max_len):
        df = pd.read_csv(data_path)
        # Handle cases where it might be parsed as string
        self.tokens = [json.loads(t) if isinstance(t, str) else t for t in df.tokens.values]
        self.ner_tags = [json.loads(t) if isinstance(t, str) else t for t in df.ner_tags.values]
        self.dosage_tags = [json.loads(t) if isinstance(t, str) else t for t in df.dosage_tags.values]
        self.tokenizer = tokenizer
        self.max_len = max_len

    def __len__(self):
        return len(self.tokens)

    def __getitem__(self, idx):
        words = self.tokens[idx]
        n_tags = self.ner_tags[idx]
        d_tags = self.dosage_tags[idx]
        
        # Tokenize subwords and align labels
        word_ids = []
        input_ids = []
        attention_mask = []
        aligned_ner_labels = []
        aligned_dosage_labels = []

        # Add CLS token
        input_ids.append(self.tokenizer.cls_token_id)
        attention_mask.append(1)
        aligned_ner_labels.append(-100) # Ignore in loss
        aligned_dosage_labels.append(-100)

        for word, n_tag, d_tag in zip(words, n_tags, d_tags):
            word_tokens = self.tokenizer.tokenize(word)
            if len(word_tokens) == 0:
                 continue
                 
            # Add input ids
            token_ids = self.tokenizer.convert_tokens_to_ids(word_tokens)
            input_ids.extend(token_ids)
            attention_mask.extend([1] * len(token_ids))
            
            # Align labels (only label first subword, ignore others)
            n_label_idx = NER_LABEL_MAP.get(n_tag, NER_LABEL_MAP["O"])
            d_label_idx = DOSAGE_LABEL_MAP.get(d_tag, DOSAGE_LABEL_MAP["O"])
            
            aligned_ner_labels.extend([n_label_idx] + [-100] * (len(token_ids) - 1))
            aligned_dosage_labels.extend([d_label_idx] + [-100] * (len(token_ids) - 1))

        # Add SEP token
        input_ids.append(self.tokenizer.sep_token_id)
        attention_mask.append(1)
        aligned_ner_labels.append(-100)
        aligned_dosage_labels.append(-100)
        
        # Pad sequences
        padding_length = self.max_len - len(input_ids)
        if padding_length > 0:
             input_ids = input_ids + ([self.tokenizer.pad_token_id] * padding_length)
             attention_mask = attention_mask + ([0] * padding_length)
             aligned_ner_labels = aligned_ner_labels + ([-100] * padding_length)
             aligned_dosage_labels = aligned_dosage_labels + ([-100] * padding_length)
        else:
             # Truncate
             input_ids = input_ids[:self.max_len]  # type: ignore
             attention_mask = attention_mask[:self.max_len]  # type: ignore
             aligned_ner_labels = aligned_ner_labels[:self.max_len]  # type: ignore
             aligned_dosage_labels = aligned_dosage_labels[:self.max_len]  # type: ignore

        return {
            "input_ids": torch.tensor(input_ids, dtype=torch.long),
            "attention_mask": torch.tensor(attention_mask, dtype=torch.long),
            "ner_labels": torch.tensor(aligned_ner_labels, dtype=torch.long),
            "dosage_labels": torch.tensor(aligned_dosage_labels, dtype=torch.long)
        }

def train():
    # PyTorch CUDA wheels are strictly tied to Python versions.
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training on: {device}")

    # Load Tokenizer & Model
    print("Loading Tokenizer and Model...")
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
    
    model = BioBertMultiTask(
        model_name=MODEL_NAME, 
        num_ner_labels=len(NER_LABEL_MAP), 
        num_dosage_labels=len(DOSAGE_LABEL_MAP)
    )
    model.to(device)

    # Prepare Data
    data_path = os.path.join(BASE_DIR, "data", "synthetic_medical_data.csv")
    if not os.path.exists(data_path):
        print(f"Dataset not found at {data_path}. Run generate_data.py first.")
        return

    dataset = MedicalDataset(data_path, tokenizer, MAX_LEN)
    # Simple split (using first 800 for train for demo)
    train_size = int(0.8 * len(dataset))
    train_dataset = torch.utils.data.Subset(dataset, range(0, train_size))
    
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)

    optimizer = AdamW(model.parameters(), lr=LEARNING_RATE)

    # Training Loop
    print("Starting Training Loop...")
    for epoch in range(EPOCHS):
        model.train()
        total_loss = 0
        
        loop = tqdm(train_loader, leave=True)
        for batch in loop:
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            ner_labels = batch["ner_labels"].to(device)
            dosage_labels = batch["dosage_labels"].to(device)

            optimizer.zero_grad()

            outputs = model(
                input_ids=input_ids, 
                attention_mask=attention_mask, 
                ner_labels=ner_labels, 
                dosage_labels=dosage_labels
            )
            
            loss = outputs["loss"]
            total_loss += loss.item()

            loss.backward()
            optimizer.step()
            
            loop.set_description(f"Epoch {epoch+1}/{EPOCHS}")
            loop.set_postfix(loss=loss.item())

        avg_loss = total_loss / len(train_loader)
        print(f"Epoch {epoch+1} completed. Average Loss: {avg_loss:.4f}")

    # Save Model
    save_path = os.path.join(BASE_DIR, "models", "saved", "biobert_multitask.pth")
    torch.save(model.state_dict(), save_path)
    print(f"✅ Model saved successfully to {save_path}")

if __name__ == "__main__":
    train()
