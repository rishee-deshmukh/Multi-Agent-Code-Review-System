const express = require("express");
const { Pool } = require("pg");
const { requireUser } = require("./auth");

const router = express.Router();
const pool = new Pool();
const PAGE_SIZE = 50;

router.get("/tickets", requireUser, async (req, res, next) => {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    try {
        const result = await pool.query(
            "SELECT id, subject, status FROM tickets WHERE requester_id = $1 ORDER BY id DESC LIMIT $2 OFFSET $3",
            [req.user.id, PAGE_SIZE, (page - 1) * PAGE_SIZE]
        );
        res.json(result.rows);
    } catch (err) {
        next(err);
    }
});

module.exports = router;

// @note clean: bound parameters, ownership filter, bounded page size
