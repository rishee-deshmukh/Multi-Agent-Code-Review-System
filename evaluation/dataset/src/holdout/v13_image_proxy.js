const express = require("express");

const router = express.Router();

router.get("/image", async (req, res) => {
    const src = String(req.query.src || "");
    if (!src) {
        return res.sendStatus(400);
    }
    try {
        const upstream = await fetch(src, { signal: AbortSignal.timeout(5000) }); // @label ssrf high
        const body = Buffer.from(await upstream.arrayBuffer());
        res.type("application/octet-stream").send(body);
    } catch {
        res.sendStatus(502);
    }
});

module.exports = router;
