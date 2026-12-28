const express = require("express");
const { Pool } = require("pg");
const { requireStaff } = require("./auth");

const router = express.Router();
const pool = new Pool();

router.get("/appointments", requireStaff, async (req, res, next) => {
    const doctor = String(req.query.doctor || "");
    try {
        const result = await pool.query(`SELECT id, starts_at, room FROM appointments WHERE doctor = '${doctor}' ORDER BY starts_at LIMIT 200`); // @label sql_injection critical
        res.json(result.rows);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
