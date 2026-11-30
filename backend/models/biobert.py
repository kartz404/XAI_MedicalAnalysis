from transformers import AutoModelForSequenceClassification, AutoTokenizer
import torch

class BioBERTClassifier(torch.nn.Module):
    """
    BioBERT-based text classification model.
    Uses 'dmis-lab/biobert-v1.1' pre-trained weights.
    Categorizes medical text into [Normal, Anemia, Diabetes, Infection].
    """
    def __init__(self, num_labels=4):
        super(BioBERTClassifier, self).__init__()
        model_name = "dmis-lab/biobert-v1.1" 
        # Fallback to distilbert if biobert download fails or is too large
        try:
            self.bert = AutoModelForSequenceClassification.from_pretrained(model_name, num_labels=num_labels)
            self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        except:
            print(f"Warning: Could not load {model_name}. Falling back to 'distilbert-base-uncased'.")
            self.bert = AutoModelForSequenceClassification.from_pretrained("distilbert-base-uncased", num_labels=num_labels)
            self.tokenizer = AutoTokenizer.from_pretrained("distilbert-base-uncased")

    def forward(self, input_ids, attention_mask):
        return self.bert(input_ids=input_ids, attention_mask=attention_mask).logits

    def predict(self, text):
        inputs = self.tokenizer(text, return_tensors="pt", truncation=True, padding=True, max_length=128)
        with torch.no_grad():
            outputs = self.forward(inputs["input_ids"], inputs["attention_mask"])
        return torch.argmax(outputs, dim=1).item()
