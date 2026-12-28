from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.responses import FileResponse

from auth import current_user

app = FastAPI()
STATEMENT_ROOT = Path("/srv/statements").resolve()


@app.get("/statements/{filename}")
def download_statement(filename: str, user=Depends(current_user)):
    folder = STATEMENT_ROOT / str(int(user.id))
    target = (folder / filename).resolve()
    if not target.is_relative_to(folder) or not target.is_file():
        raise HTTPException(status_code=404)
    return FileResponse(target, filename=target.name)

# @note clean: resolved path must stay inside the caller's own folder
