# InfoMeds.AI - Explainable AI Healthcare Management System

## Project Overview
**InfoMeds.AI** is an advanced healthcare management platform designed to help patients understand their medical reports through Explainable AI (XAI). It processes simplified medical images (lab reports) using OCR, analyzes the parameters using NLP, and provides layman-friendly clinical summaries, educational insights, and longitudinal health tracking.

## Core Features

### 1. Intelligent Report Analysis (XAI)
-   **Input**: Users upload medical report images (JPG/PNG).
-   **Process**:
    -   **OCR**: Tesseract OCR engine extracts raw text from images.
    -   **NLP Analysis**: Rule-based algorithms identify key medical parameters (e.g., RBC, Hemoglobin, Glucose).
    -   **Classification**: Parameters are classified as **High**, **Low**, or **Normal** based on standard reference ranges.
    -   **Education**: Each parameter card explains *what* the biomarker is (e.g., "Neutrophils: Soldiers against bacteria").
-   **Output**: A clean, structured dashboard showing the diagnosis, a bulleted clinical summary, and a detailed grid of parameters.

### 2. Longitudinal History & Archiving
-   **Medical Archive**: Stores all uploaded reports securely.
-   **Trend Analysis**: When a new report is uploaded, the system automatically compares it against historical data to identify trends (e.g., "Hemoglobin has Improved (Rising) from 11.2 to 13.5").
-   **Recall**: Users can click on *any* past report in the Archive to view the full detailed analysis again (re-computed on demand).

### 3. Patient Dashboard & Health Score
-   **Personalized**: Displays user's name (Customizable in Profile).
-   **Health Score**: Real-time algorithm (0-100) that calculates health status based on the latest report findings (deducts points for abnormalities).
-   **Visuals**: Progress bars and color-coded indicators for immediate health visibility.

## Technical Architecture

### Frontend (User Interface)
-   **Framework**: React (Vite)
-   **Styling**: Hybrid approach using **Modern CSS** (Glassmorphism, Dark UI) + **Tailwind CSS** (Utility classes).
-   **Key Components**:
    -   `AnalysisPage`: Multi-step wizard for uploading and viewing results.
    -   `ArchivePage`: Grid view of history with detailed modal dialogs.
    -   `ProfilePage`: User data management.
    -   `Navbar`: Responsive navigation.

### Backend (API & Logic)
-   **Framework**: FastAPI (Python)
-   **Database**: SQLite (`healthcare.db`) for lightweight, local storage of users and reports.
-   **Authentication**: JWT (JSON Web Tokens) with `python-jose` and `passlib`.
-   **Services**:
    -   `ocr_service.py`: Image pre-processing and Text Extraction.
    -   `nlp_service.py`: The brain of the application. Contains medical dictionaries, reference ranges, and logic to generate "Human-Readable" narratives.

## Data Flow
1.  User Uploads Image -> Frontend sends to `POST /analyze`.
2.  Backend `extract_text_from_image()` -> `explain_medical_text()`.
3.  `explain_medical_text` check history -> Generates JSON response.
4.  Frontend renders the JSON into the "Analysis Result" view.
5.  Report is saved to `reports` table in SQLite.

## Future Roadmap (Planned)
-   **AI Chatbot**: A context-aware chat assistant (RAG) to answer specific questions about the report (e.g., "Is my sugar level dangerous?").
