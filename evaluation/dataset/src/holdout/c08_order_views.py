from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET

from .models import Order


@require_GET
@login_required
def order_detail(request, order_id):
    order = get_object_or_404(
        Order.objects.select_related("customer").prefetch_related("lines__product"),
        pk=order_id,
        customer__user=request.user,
    )
    lines = [{"product": line.product.name, "quantity": line.quantity} for line in order.lines.all()]
    return JsonResponse({"id": order.id, "customer": order.customer.name, "lines": lines})

# @note clean: ownership enforced in the query, related rows prefetched
