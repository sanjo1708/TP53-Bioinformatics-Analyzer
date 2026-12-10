# TP53 Bio Analyzer

Aplikasi web minimalis berbasis FastAPI dan React untuk analisis sekuens TP53, pairwise alignment, MSA, konservasi residu, dan hasil BLAST.

## Menjalankan Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Dokumentasi API tersedia di `http://127.0.0.1:8000/docs`.

## Menjalankan Frontend

```bash
cd frontend
npm install
npm run dev
```

backend/tests/test_core.py (baru, jalankan dengan python -m pytest tests dari folder backend)