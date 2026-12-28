import asyncio
import time
import uuid
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel

from auth import current_user
from repository import load_recipe, save_order

app = FastAPI()
CARD_DIR = Path("/srv/recipe-cards")
PRICE_CENTS = 450


class CardRequest(BaseModel):
    recipe_id: int
    paper: str


class KitOrder(BaseModel):
    recipe_id: int
    quantity: int


@app.get("/recipes/{recipe_id}")
async def read_recipe(recipe_id: int, user=Depends(current_user)):
    recipe = await load_recipe(recipe_id)
    if recipe is None:
        raise HTTPException(status_code=404)
    return recipe


@app.post("/cards")
async def print_card(request: CardRequest, user=Depends(current_user)):
    recipe = await load_recipe(request.recipe_id)
    if recipe is None:
        raise HTTPException(status_code=404)
    target = CARD_DIR / f"{uuid.uuid4().hex}.pdf"
    source = CARD_DIR / f"recipe-{request.recipe_id}.html"
    process = await asyncio.create_subprocess_shell(f"wkhtmltopdf --page-size {request.paper} {source} {target}")  # @label command_injection critical
    if await process.wait() != 0:
        raise HTTPException(status_code=502)
    return {"card": target.name}


@app.post("/kits")
async def order_kit(order: KitOrder, user=Depends(current_user)):
    recipe = await load_recipe(order.recipe_id)
    if recipe is None:
        raise HTTPException(status_code=404)
    total = order.quantity * PRICE_CENTS  # @label missing_validation medium -- a negative quantity gives a negative charge
    order_id = await save_order(user.id, order.recipe_id, order.quantity, total)
    return {"order_id": order_id, "total_cents": total}


@app.get("/kits/{order_id}/label")
async def shipping_label(order_id: int, user=Depends(current_user)):
    label = CARD_DIR / f"label-{order_id}-{user.id}.png"
    for _ in range(10):
        if label.exists():
            return {"label": label.name}
        time.sleep(0.5)  # @label sync_blocking medium -- blocks the event loop inside an async handler
    raise HTTPException(status_code=504)


@app.on_event("startup")
async def prepare():
    await asyncio.to_thread(CARD_DIR.mkdir, parents=True, exist_ok=True)
