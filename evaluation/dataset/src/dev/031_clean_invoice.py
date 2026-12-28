from decimal import ROUND_HALF_UP, Decimal


def line_total(quantity, unit_price):
    return Decimal(unit_price) * quantity


def invoice_total(lines, tax_rate):
    subtotal = sum((line_total(qty, price) for qty, price in lines), Decimal("0"))
    return (subtotal * (1 + Decimal(tax_rate))).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

# @note clean, plain style: money arithmetic in Decimal, one pass over the lines
