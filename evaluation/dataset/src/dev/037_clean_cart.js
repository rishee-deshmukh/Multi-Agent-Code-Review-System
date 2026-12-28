const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function formatCart(items) {
    const total = items.reduce((sum, item) => sum + item.cents * item.qty, 0);
    const lines = items.map((item) => `${item.qty} x ${item.name}: ${formatter.format((item.cents * item.qty) / 100)}`);
    return { lines, total: formatter.format(total / 100) };
}

module.exports = { formatCart };

// @note clean, plain style: integer cents, formatter built once
