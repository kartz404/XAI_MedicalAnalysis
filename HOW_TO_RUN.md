# Running InfoMeds.AI

You need two terminals: one for the backend, one for the frontend.

## 1. Backend (API server)

The backend does the analysis, OCR and database work.

```bash
cd backend
pip install -r requirements.txt   # first time only
python -m uvicorn main:app --reload
```

It should print `Uvicorn running on http://127.0.0.1:8000`.

## 2. Frontend

In a second terminal, with the backend still running:

```bash
cd frontend
npm install   # first time only
npm run dev
```

Then open http://localhost:5173 in a browser.

## 3. Training the models (optional)

This trains the BioBERT and LSTM models on synthetic data that mimics noisy handwritten OCR output. Run from the `backend` folder:

```bash
venv\Scripts\python.exe scripts/generate_data.py
venv\Scripts\python.exe scripts/train.py
```

`generate_data.py` writes `data/synthetic_medical_data.csv` (BIO-tagged, with simulated OCR spelling errors). `train.py` downloads the base BioBERT model, fine-tunes the multi-task heads on that data and saves `.pth` files to `models/`. I trained on an RTX 4060.

## 4. API tests (optional)

With the backend running, from the `backend` folder:

```bash
venv\Scripts\python.exe scripts/test_api.py
venv\Scripts\python.exe scripts/test_scanner_api.py
```

The first checks the general analysis endpoint, the second the prescription scanner. Both register a test user, log in, send a generated image and print the parsed JSON.

## Troubleshooting

- `ModuleNotFoundError` in the backend: run `pip install -r requirements.txt` inside `backend`.
- `npm ERR!` in the frontend: run `npm install` inside `frontend`.
- Error 429 from the cloud model: the API quota ran out. The app falls back to the rule-based engine on its own, so it keeps working.
