# BriefReady
Vague request in, clear brief out.

**Live app:** https://briefready-react-app-vjj8.bolt.host
**Backend API:** https://briefready-bmu6.onrender.com/docs

CodeOfDuty Hackathon · Team TechTitan (solo) · Monika G

## Problem
Client requests often miss pages, content, deadlines or a definition of done.

## Features
- Labels points as Confirmed, Unclear or Missing
- Quote check: no matching quote, no "Confirmed"
- Click a card to highlight its quote
- Editable brief and questions, with copy buttons
- Deliverables checklist

## Tech
React, FastAPI, Gemini API, Render, Bolt

## Run locally
Backend (PowerShell):
```
cd backend
pip install -r requirements.txt
$env:GEMINI_API_KEY="your-key"
python -m uvicorn main:app --reload
```
Frontend:
```
cd Frontend
npm install
npm run dev
```
The frontend calls the deployed backend.

## Limitations
- A matching quote does not guarantee correct interpretation, so review before sending
- The free server may be slow on the first request
- Text goes to a third-party AI, so remove personal details

## AI disclosure
Bolt (frontend), Claude (planning and code help), Gemini (request analysis).

## Round 3 plan
1. Update the brief from the client's reply
2. Detect contradictory requirements
3. Save briefs in a database with change history
