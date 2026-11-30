import os
import torch
import numpy as np
from models.lstm import MedicalLSTM

# Global LSTM Model Singleton
_LSTM_MODEL = None
_DEVICE = torch.device('cpu') # Use CPU for quick inference on small sequences

def get_lstm_model():
    global _LSTM_MODEL
    if _LSTM_MODEL is None:
        try:
            print("Loading LSTM Temporal Deep Learning Model...")
            model_path = os.path.join(os.path.dirname(__file__), "../models/saved/medical_lstm.pth")
            
            # The model is defined to take a sequence of 5 (or any length, but batch_first=True)
            # Input size = 1 (just the numeric value of the biomarker)
            _LSTM_MODEL = MedicalLSTM(input_size=1, hidden_size=64, num_layers=2, output_size=1).to(_DEVICE)
            
            # Load trained weights if they exist
            if os.path.exists(model_path):
                _LSTM_MODEL.load_state_dict(torch.load(model_path, map_location=_DEVICE))
                print("LSTM weights loaded successfully.")
            else:
                print("Notice: No saved LSTM weights found. Running with initialized weights for demonstration.")
                
            _LSTM_MODEL.eval()
        except Exception as e:
            print(f"Warning: Failed to load LSTM Model: {e}")
            _LSTM_MODEL = "FAILED"
            
    return _LSTM_MODEL

def predict_health_trend(parameter_name: str, past_values: list[float], current_value: float) -> dict | None:
    """
    Given a list of past values (oldest to newest) and the current value, 
    predicts the next likely value using the LSTM and formats a friendly trend message.
    Requires at least 3 historical points (including current) to make a meaningful prediction.
    """
    model = get_lstm_model()
    if model is None or model == "FAILED":
        return None
        
    # Combine past and current into one sequence
    sequence = past_values + [current_value]
    
    if len(sequence) < 3:
        return None # Not enough longitudinal data to predict
        
    # Take up to the last 5 readings for the sequence window
    if len(sequence) > 5:
        sequence = sequence[-5:]
        
    try:
        # Standardize Data (Min-Max scaling to 0-1)
        # Deep learning models prefer scaled data. We calculate min/max of the sequence.
        seq_min = min(sequence)
        seq_max = max(sequence)
        
        # Prevent division by zero if all values are identical
        if seq_max == seq_min:
            # If values have been totally flat, prediction is the same flat value
            predicted_value = sequence[-1]
        else:
            scaled_sequence = [(x - seq_min) / (seq_max - seq_min) for x in sequence]
            
            # Pad sequence to length 5 by repeating the earliest value if needed
            while len(scaled_sequence) < 5:
                scaled_sequence.insert(0, scaled_sequence[0])
                
            # Convert to PyTorch Tensor: Shape (Batch=1, SeqLen=5, Features=1)
            tensor_input = torch.tensor([[[x] for x in scaled_sequence]], dtype=torch.float32).to(_DEVICE)
            
            # Run Inference
            with torch.no_grad():
                predicted_scaled = model(tensor_input).item()
                
            # Inverse Scale
            predicted_value = (predicted_scaled * (seq_max - seq_min)) + seq_min
            
            # Simple bounds safety check (prevent wildly out of bound untrained predictions in demo)
            if predicted_value < 0: predicted_value = 0.0 # Most bios markers can't be negative
            if predicted_value > seq_max * 2: predicted_value = seq_max * 1.5 # Cap explosive gradients
            
        # Determine Trend
        delta = predicted_value - current_value
        percent_change = (delta / current_value) * 100 if current_value != 0 else 0
        
        trend = "Stable"
        if percent_change > 5:
            trend = "Increasing"
        elif percent_change < -5:
            trend = "Decreasing"
            
        return {
            "parameter": parameter_name,
            "predicted_next_value": round(predicted_value, 2),
            "trend": trend,
            "percent_change": round(percent_change, 1)
        }
        
    except Exception as e:
        print(f"LSTM Prediction Error for {parameter_name}: {e}")
        return None
