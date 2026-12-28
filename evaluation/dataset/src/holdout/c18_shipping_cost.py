from bisect import bisect_left
from decimal import Decimal

WEIGHT_LIMITS_KG = (1, 5, 10, 20)
PRICES = (Decimal("4.50"), Decimal("7.00"), Decimal("11.25"), Decimal("18.00"))


def shipping_cost(weight_kg: float) -> Decimal:
    """Price for a parcel, by the first weight band that fits it."""
    if not 0 < weight_kg <= WEIGHT_LIMITS_KG[-1]:
        raise ValueError("weight out of range")
    return PRICES[bisect_left(WEIGHT_LIMITS_KG, weight_kg)]

# @note clean
