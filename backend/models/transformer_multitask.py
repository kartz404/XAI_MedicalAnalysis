import torch
import torch.nn as nn
from transformers import AutoModel, AutoConfig

class BioBertMultiTask(nn.Module):
    """
    Multi-Task Transformer Model based on BioBERT.
    Handles:
    1. Medical Entity Recognition (NER)
    2. Dosage Interpretation
    """
    def __init__(self, model_name="emilyalsentzer/Bio_ClinicalBERT", num_ner_labels=7, num_dosage_labels=3):
        super(BioBertMultiTask, self).__init__()
        
        # Load pre-trained BERT encoder (force eager attention to allow output_attentions=True)
        self.config = AutoConfig.from_pretrained(model_name)
        self.bert = AutoModel.from_pretrained(model_name, config=self.config, attn_implementation="eager")
        
        # Dropout layer for regularization
        self.dropout = nn.Dropout(self.config.hidden_dropout_prob)
        
        # Task 1 Head: Medical Entity Extraction (Token Classification)
        # Typically BIO tags: B-DRUG, I-DRUG, B-DISEASE, I-DISEASE, B-SYMPTOM, I-SYMPTOM, O
        self.ner_classifier = nn.Linear(self.config.hidden_size, num_ner_labels)
        
        # Task 2 Head: Dosage Interpretation (Token Classification)
        # Typically BIO tags: B-DOSAGE, I-DOSAGE, O
        self.dosage_classifier = nn.Linear(self.config.hidden_size, num_dosage_labels)
        
    def forward(self, input_ids, attention_mask=None, token_type_ids=None, ner_labels=None, dosage_labels=None):
        # Pass inputs through the shared encoder, requesting self-attention matrices
        outputs = self.bert(
            input_ids=input_ids,
            attention_mask=attention_mask,
            token_type_ids=token_type_ids,
            output_attentions=True
        )
        
        # Extract the sequence output (hidden states for each token)
        sequence_output = outputs.last_hidden_state
        sequence_output = self.dropout(sequence_output)
        
        # Pass through task-specific heads
        ner_logits = self.ner_classifier(sequence_output)
        dosage_logits = self.dosage_classifier(sequence_output)
        
        loss = None
        if ner_labels is not None and dosage_labels is not None:
            # We are calculating loss for training
            loss_fct = nn.CrossEntropyLoss()
            
            # Only calculate loss on active tokens (where attention_mask is 1)
            active_loss = attention_mask.view(-1) == 1
            
            # NER Loss
            active_ner_logits = ner_logits.view(-1, self.ner_classifier.out_features)[active_loss]
            active_ner_labels = ner_labels.view(-1)[active_loss]
            ner_loss = loss_fct(active_ner_logits, active_ner_labels)
            
            # Dosage Loss
            active_dosage_logits = dosage_logits.view(-1, self.dosage_classifier.out_features)[active_loss]
            active_dosage_labels = dosage_labels.view(-1)[active_loss]
            dosage_loss = loss_fct(active_dosage_logits, active_dosage_labels)
            
            # Combined Loss (equal weighting for now)
            loss = ner_loss + dosage_loss
            
        return {
            "loss": loss,
            "ner_logits": ner_logits,
            "dosage_logits": dosage_logits,
            "attentions": outputs.attentions
        }

# Label Definitions (for encoding/decoding)
NER_LABELS = ["O", "B-DRUG", "I-DRUG", "B-DISEASE", "I-DISEASE", "B-SYMPTOM", "I-SYMPTOM", "B-BIOMARKER", "I-BIOMARKER"]
DOSAGE_LABELS = ["O", "B-DOSAGE", "I-DOSAGE", "B-FREQ", "I-FREQ"]

NER_LABEL_MAP = {label: i for i, label in enumerate(NER_LABELS)}
DOSAGE_LABEL_MAP = {label: i for i, label in enumerate(DOSAGE_LABELS)}
