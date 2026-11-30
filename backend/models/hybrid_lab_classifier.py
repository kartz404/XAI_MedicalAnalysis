import torch
import torch.nn as nn
from transformers import AutoModel, AutoConfig

class HybridLabClassifier(nn.Module):
    def __init__(self, model_name="emilyalsentzer/Bio_ClinicalBERT"):
        super(HybridLabClassifier, self).__init__()
        
        # 1. Text Encoder (ClinicalBERT)
        self.config = AutoConfig.from_pretrained(model_name)
        self.bert = AutoModel.from_pretrained(model_name, config=self.config)
        
        # Freeze BERT parameters so the Numerical MLP can learn first
        for param in self.bert.parameters():
            param.requires_grad = False
        
        # 2. Numerical Encoder (MLP)
        # Input: [value, min_ref, max_ref]
        self.num_encoder = nn.Sequential(
            nn.Linear(3, 32),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(32, 64),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(64, 128),
            nn.ReLU()
        )
        
        # 3. Fusion Layer & Classification Head
        # Text embedding (768) + Numerical embedding (128) = 896
        self.classifier = nn.Sequential(
            nn.Linear(self.config.hidden_size + 128, 256),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(256, 64),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(64, 5) # 5 Classes: 0: Crit Low, 1: Border Low, 2: Normal, 3: Border High, 4: Crit High
        )

    def forward(self, input_ids, attention_mask, numerical_features):
        """
        Forward pass for the Hybrid Lab Classifier.
        
        Args:
            input_ids (torch.Tensor): Tokenized parameter name (e.g., "Hemoglobin")
            attention_mask (torch.Tensor): Attention mask for the tokens
            numerical_features (torch.Tensor): Shape (batch_size, 3) -> [value, min_ref, max_ref]
        
        Returns:
            torch.Tensor: Logits for the 5 classes (batch_size, 5)
        """
        # A. Process Text
        bert_outputs = self.bert(
            input_ids=input_ids,
            attention_mask=attention_mask
        )
        # Use the CLS token representation [batch, 0, hidden_size]
        text_embedding = bert_outputs.last_hidden_state[:, 0, :]
        
        # B. Process Numbers
        num_embedding = self.num_encoder(numerical_features)
        
        # C. Feature Fusion
        fused_embedding = torch.cat((text_embedding, num_embedding), dim=1)
        
        # D. Classification
        logits = self.classifier(fused_embedding)
        
        return logits
