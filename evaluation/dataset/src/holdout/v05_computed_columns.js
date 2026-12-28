const express = require("express");
const { requireUser } = require("./auth");
const { loadRows } = require("./store");

const router = express.Router();
router.use(express.json());

router.post("/reports/:id/column", requireUser, async (req, res, next) => {
    try {
        const rows = await loadRows(req.params.id, req.user.id);
        const compute = new Function("row", `return ${req.body.formula};`); // @label code_injection critical
        res.json(rows.map((row) => ({ ...row, computed: compute(row) })));
    } catch (err) {
        next(err);
    }
});

module.exports = router;
