import torch
import os
import json
from transformers import AutoTokenizer
from models.transformer_multitask import BioBertMultiTask, NER_LABELS, DOSAGE_LABELS

MODEL_NAME = "emilyalsentzer/Bio_ClinicalBERT"
MODEL_PATH = os.path.join(os.path.dirname(__file__), "../models/saved/biobert_multitask.pth")
MAX_LEN = 128

from typing import Any

class BioBertInferenceLoader:
    _instance: Any = None
    _model: Any = None
    _tokenizer: Any = None
    
    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
            cls._instance._load_model()
        return cls._instance
        
    def _load_model(self):
        try:
            self._tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
            self._model = BioBertMultiTask(
                model_name=MODEL_NAME, 
                num_ner_labels=len(NER_LABELS), 
                num_dosage_labels=len(DOSAGE_LABELS)
            )
            
            if os.path.exists(MODEL_PATH):
                self._model.load_state_dict(torch.load(MODEL_PATH, map_location=torch.device('cpu')))
                self._model.eval()
                print("Successfully loaded BioBERT MultiTask Model.")
            else:
                print(f"Warning: Model weights not found at {MODEL_PATH}. Using untrained weights.")
        except Exception as e:
            print(f"Error loading BioBERT model: {e}")

    def extract_entities_and_dosage(self, text):
        if not self._model or not self._tokenizer:
            return {"entities": [], "dosages": [], "error": "Model not loaded"}

        # Tokenize input
        inputs = self._tokenizer(text, return_tensors="pt", max_length=MAX_LEN, truncation=True, padding=True)
        
        with torch.no_grad():
            outputs = self._model(
                input_ids=inputs["input_ids"],
                attention_mask=inputs["attention_mask"],
                token_type_ids=inputs.get("token_type_ids")
            )
            
        ner_logits = outputs["ner_logits"]
        dosage_logits = outputs["dosage_logits"]
        
        ner_preds = torch.argmax(ner_logits, dim=2).squeeze().tolist()
        dosage_preds = torch.argmax(dosage_logits, dim=2).squeeze().tolist()
        
        # Ensure they are lists (handle single-token edge case)
        if not isinstance(ner_preds, list):
            ner_preds = [ner_preds]
            dosage_preds = [dosage_preds]

        tokens = self._tokenizer.convert_ids_to_tokens(inputs["input_ids"].squeeze().tolist())
        
        extracted_entities: list[Any] = []
        extracted_dosages: list[Any] = []
        
        # 1. Merge subwords into words and track token indices
        words = []
        n_labels_merged = []
        d_labels_merged = []
        token_span_merged = [] # [start_idx, end_idx]
        
        for i, (token, ner_pred, dos_pred) in enumerate(zip(tokens, ner_preds, dosage_preds)):
            if token in [self._tokenizer.cls_token, self._tokenizer.sep_token, self._tokenizer.pad_token]:
                continue
                
            n_label = NER_LABELS[ner_pred]
            d_label = DOSAGE_LABELS[dos_pred]
            
            if str(token).startswith("##"):
                if words:
                    words[-1] = str(words[-1]) + str(token).replace("##", "")
                    token_span_merged[-1][1] = i
            else:
                words.append(str(token))
                n_labels_merged.append(n_label)
                d_labels_merged.append(d_label)
                token_span_merged.append([i, i])

        # 2. Extract Entities from merged words with span tracking
        current_entity: str = ""
        current_entity_type: str | None = None
        current_entity_spans: list[int] = []
        
        for word, n_label, span in zip(words, n_labels_merged, token_span_merged):
            if n_label.startswith("B-"):
                if current_entity:
                    extracted_entities.append({"type": current_entity_type, "value": current_entity, "spans": current_entity_spans})
                current_entity = str(word)
                current_entity_type = n_label[2:]
                current_entity_spans = list(range(span[0], span[1] + 1))
            elif n_label.startswith("I-") and current_entity_type == n_label[2:]:
                current_entity = str(current_entity) + " " + str(word)
                current_entity_spans.extend(list(range(span[0], span[1] + 1)))
            else:
                if current_entity:
                    extracted_entities.append({"type": current_entity_type, "value": current_entity, "spans": current_entity_spans})
                    current_entity = ""
                    current_entity_type = None
                    current_entity_spans = []
                    
        if current_entity:
             extracted_entities.append({"type": current_entity_type, "value": current_entity, "spans": current_entity_spans})

        # 3. Extract Dosages from merged words with span tracking
        current_dosage: str = ""
        current_dosage_type: str | None = None
        current_dosage_spans: list[int] = []

        for word, d_label, span in zip(words, d_labels_merged, token_span_merged):
            if d_label.startswith("B-"):
                if current_dosage:
                    extracted_dosages.append({"type": current_dosage_type, "value": current_dosage, "spans": current_dosage_spans})
                current_dosage = str(word)
                current_dosage_type = d_label[2:]
                current_dosage_spans = list(range(span[0], span[1] + 1))
            elif d_label.startswith("I-") and current_dosage_type == d_label[2:]:
                current_dosage = str(current_dosage) + " " + str(word)
                current_dosage_spans.extend(list(range(span[0], span[1] + 1)))
            else:
                if current_dosage:
                    extracted_dosages.append({"type": current_dosage_type, "value": current_dosage, "spans": current_dosage_spans})
                    current_dosage = ""
                    current_dosage_type = None
                    current_dosage_spans = []
                    
        if current_dosage:
             extracted_dosages.append({"type": current_dosage_type, "value": current_dosage, "spans": current_dosage_spans})

        # 4. Self-Attention Relation Extraction
        structured_prescriptions = []
        
        # Extract attention weights from final layer (average across heads)
        # outputs["attentions"] shape: (layers, batch, heads, seq, seq)
        b_attentions = outputs.get("attentions")
        if b_attentions:
            att_matrix = b_attentions[-1][0].mean(dim=0).cpu().numpy() # Shape: (seq_len, seq_len)
            
            drugs = [e for e in extracted_entities if e["type"] == "DRUG"]
            dos_list = [d for d in extracted_dosages if d["type"] == "DOSAGE"]
            freq_list = [d for d in extracted_dosages if d["type"] == "FREQ"]
            
            for drug in drugs:
                best_dos = None
                best_dos_score = -1.0
                best_freq = None
                best_freq_score = -1.0
                
                # Pair Drug <-> Dosage
                for dos in dos_list:
                    score = 0.0
                    for d_idx in drug.get("spans", []):
                        for dos_idx in dos.get("spans", []):
                            i_d = int(d_idx)
                            i_dos = int(dos_idx)
                            if i_d < len(att_matrix) and i_dos < len(att_matrix):
                                score += float(att_matrix[i_d][i_dos])
                    if score > best_dos_score:
                        best_dos_score = score
                        best_dos = dos["value"]
                        
                # Pair Drug <-> Freq
                for freq in freq_list:
                    score = 0.0
                    for d_idx in drug.get("spans", []):
                        for f_idx in freq.get("spans", []):
                            i_d = int(d_idx)
                            i_f = int(f_idx)
                            if i_d < len(att_matrix) and i_f < len(att_matrix):
                                score += float(att_matrix[i_d][i_f])
                    if score > best_freq_score:
                        best_freq_score = score
                        best_freq = freq["value"]
                        
                if best_dos or best_freq:
                    structured_prescriptions.append({
                        "drug": drug["value"],
                        "dosage": best_dos,
                        "frequency": best_freq
                    })
        
        # 5. Extract Token-Level Attention Scores for XAI
        word_attentions = []
        if b_attentions:
            # We already have att_matrix representing the sequence x sequence attention
            # Let's compress it into a 1D importance score indicating how much attention each word received
            # A simple heuristic: sum the attention paid TO a token by all other tokens 
            # (i.e. column sum of the attention matrix)
            token_importance = att_matrix.sum(axis=0)
            
            # Normalize scores to 0-1 range for easier mapping on the frontend
            _max = token_importance.max() if len(token_importance) > 0 else 1.0
            _min = token_importance.min() if len(token_importance) > 0 else 0.0
            _range = _max - _min if _max > _min else 1.0
            
            for word, span in zip(words, token_span_merged):
                # Aggregate subword importance to get the overall word importance
                agg_score = 0.0
                for i in range(span[0], span[1] + 1):
                    if i < len(token_importance):
                        agg_score += token_importance[i]
                
                # Normalize
                norm_score = (agg_score - _min) / _range
                # Clamp between 0.05 and 1.0
                norm_score = max(0.05, min(1.0, float(norm_score)))
                
                word_attentions.append({
                    "token": word,
                    "attention_score": round(norm_score, 4)
                })

        # Strip spans from output for cleaner JSON
        for e in extracted_entities: e.pop("spans", None)
        for d in extracted_dosages: d.pop("spans", None)

        return {
            "entities": extracted_entities,
            "dosages": extracted_dosages,
            "structured_prescriptions": structured_prescriptions,
            "word_attentions": word_attentions
        }

# Helper function
def extract_medical_info(text):
    loader = BioBertInferenceLoader.get_instance()
    return loader.extract_entities_and_dosage(text)

