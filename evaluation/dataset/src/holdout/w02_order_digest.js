const express = require("express");
const { Pool } = require("pg");
const nodemailer = require("nodemailer");
const { requireStaff } = require("./auth");

const router = express.Router();
router.use(express.json());

const pool = new Pool();
const SMTP_PASSWORD = "Tm8!cR2wPq5&hz"; // @label hardcoded_credentials high

const mailer = nodemailer.createTransport({
    host: "smtp.internal.example",
    port: 465,
    secure: true,
    auth: { user: "digest", pass: SMTP_PASSWORD },
});

function formatMoney(cents) {
    return `$${(cents / 100).toFixed(2)}`;
}

function startOfDay(value) {
    const day = new Date(value);
    day.setHours(0, 0, 0, 0);
    return day;
}

async function ordersSince(since) {
    const result = await pool.query(
        "SELECT id, customer_id, total_cents FROM orders WHERE created_at >= $1 ORDER BY id",
        [since]
    );
    return result.rows;
}

async function attachItems(orders) {
    for (const order of orders) {
        const items = await pool.query("SELECT sku, quantity FROM order_items WHERE order_id = $1", [order.id]); // @label io_in_loop high
        order.items = items.rows;
    }
    return orders;
}

function attachCustomers(orders, customers) {
    return orders.map((order) => ({
        ...order,
        customer: customers.find((customer) => customer.id === order.customer_id), // @label quadratic high
    }));
}

function renderLine(order) {
    const name = order.customer ? order.customer.name : "unknown";
    return `#${order.id} ${name}: ${formatMoney(order.total_cents)} (${order.items.length} lines)`;
}

router.post("/digest", requireStaff, async (req, res, next) => {
    try {
        const since = startOfDay(req.body.since || Date.now());
        if (Number.isNaN(since.getTime())) {
            return res.status(400).json({ error: "since must be a date" });
        }
        const orders = await attachItems(await ordersSince(since));
        const ids = orders.map((order) => order.customer_id);
        const customers = await pool.query("SELECT id, name FROM customers WHERE id = ANY($1)", [ids]);
        const lines = attachCustomers(orders, customers.rows).map(renderLine);
        await mailer.sendMail({
            from: "digest@example.org",
            to: req.user.email,
            subject: `Orders since ${since.toDateString()}`,
            text: lines.join("\n"),
        });
        res.json({ sent: lines.length });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
