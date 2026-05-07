# SWS.AI Full Stack Upload App

This project contains a backend Express API and a frontend React + Vite app for PDF file uploads, per-file progress, bulk upload notifications, and a persistent notification center.

## Folder Structure

- `backend/` - Express server, SQLite storage, file uploads, notifications API, SSE stream
- `frontend/` - React app, upload UI, notification panel, document list

## Setup

1. Open two terminals.
2. In terminal 1:
   ```bash
   cd backend
   npm install
   npm start
   ```
3. In terminal 2:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Usage

- Open the frontend URL shown by Vite (default `http://localhost:5173`).
- Upload one or more PDF files using the drag-and-drop area or file chooser.
- If more than 3 files are uploaded at once, a banner appears and the completion notification is delivered via SSE.
- View notifications in the header badge or on the notifications page.
- Download uploaded PDFs from the document list.

## Notes

- Uploaded files are stored in `backend/uploads`.
- Notifications are persisted in `backend/data.db`.
- The backend runs on port `4000` and the frontend on port `5173`.
