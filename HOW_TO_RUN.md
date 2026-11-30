# 🚀 How to Run InfoMeds.AI

This document provides step-by-step terminal commands to start the entire application for your Final Year Project demonstration.

---

## 🏗️ 1. Start the Backend (API Server)

The backend handles the AI analysis, OCR, and the database.

1. **Open a New Terminal** (Terminal 1)
2. **Navigate to the Backend Folder**:
   ```bash
   cd backend
   ```
3. **Install Dependencies** (If not already installed):
   *(You only need to do this once)*
   ```bash
   pip install -r requirements.txt
   ```
4. **Start the Server**:
   ```bash
   python -m uvicorn main:app --reload
   ```
   **Success Message Output**: `INFO: Uvicorn running on http://127.0.0.1:8000`

---

## 💻 2. Start the Frontend (Web Application)

The frontend provides the user interface (Dashboard, Uploads, Chat).

1. **Open a SECOND New Terminal** (Terminal 2)
   *(Keep the Backend terminal running in the background!)*
2. **Navigate to the Frontend Folder**:
   ```bash
   cd frontend
   ```
3. **Install Dependencies** (If not already installed):
   *(You only need to do this once)*
   ```bash
   npm install
   ```
4. **Start the Development Server**:
   ```bash
   npm run dev
   ```
   **Success Message Output**: `Local: http://localhost:5173/`

5. **Open your Browser** and go to: `http://localhost:5173`

---

## 🧠 3. (Optional) Run Local Deep Learning Training

If you need to demonstrate the **Training Phase** of the BioBERT and LSTM models for your project evaluation, follow these steps. This process generates synthetic data simulating messy handwritten OCR noise.

1. **Open a Terminal** and ensure you are in the `backend` folder:
   ```bash
   cd backend
   ```
2. **Generate the Synthetic Medical Dataset**:
   ```bash
   venv\Scripts\python.exe scripts/generate_data.py
   ```
   *(This creates a dummy patient dataset `data/synthetic_medical_data.csv` populated with BIO-tags and simulated OCR spelling errors)*
3. **Run the AI Training Script** (Uses your RTX 4060 GPU):
   ```bash
   venv\Scripts\python.exe scripts/train.py
   ```
   *(This will download the base BioBERT model, fine-tune the multi-task heads on the synthetic data, and save `.pth` files in the `models/` directory)*

---

## 🧪 4. (Optional) Run Automated Backend Tests

To verify that the API endpoints are successfully extracting Entities and Dosages locally:

1. **Ensure the Backend Server is running** (See Step 1).
2. **Open a New Terminal** and navigate to the `backend` folder.
3. **Test the General Analysis Endpoint**:
   ```bash
   venv\Scripts\python.exe scripts/test_api.py
   ```
4. **Test the Custom Prescription Scanner Endpoint**:
   ```bash
   venv\Scripts\python.exe scripts/test_scanner_api.py
   ```
   *(These scripts will mock user registration, authenticate, send a generated image, and print the parsed JSON output to the console for verification.)*

---

### 🆘 Troubleshooting

-   **"ModuleNotFoundError" (Backend)**: Make sure you ran `pip install -r requirements.txt` inside the `backend` folder.
-   **"npm ERR! (Frontend)**: Make sure you ran `npm install` inside the `frontend` folder.
-   **"Error 429" (Cloud AI Rate Limit)**: If the Cloud AI tells you the quota is exceeded, just wait—the app will automatically switch back to the faster Rule-Based engine so your demo won't break.
