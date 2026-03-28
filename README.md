# nLSQL Webapp

Natural Language to SQL agent for the Instacart dataset, built with FastAPI + Next.js.

## Setup

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:3000
API docs: http://localhost:8000/docs
