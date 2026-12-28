import uuid
from pathlib import Path

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile

from auth import current_user

app = FastAPI()
UPLOAD_DIR = Path("/srv/attachments")
MAX_BYTES = 2 * 1024 * 1024
PDF_MAGIC = b"%PDF-"


@app.post("/attachments", status_code=201)
def upload_attachment(file: UploadFile = File(...), user=Depends(current_user)):
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="file too large")
    if not data.startswith(PDF_MAGIC):
        raise HTTPException(status_code=415, detail="PDF only")
    stored = f"{uuid.uuid4().hex}.pdf"
    (UPLOAD_DIR / stored).write_bytes(data)
    return {"name": stored}

# @note clean: bounded read, content check, server-chosen name; a sync handler runs in a thread pool
