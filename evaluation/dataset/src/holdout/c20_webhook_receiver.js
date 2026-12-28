const express = require("express");
const crypto = require("crypto");
const { recordEvent } = require("./store");

const router = express.Router();
const SECRET = process.env.WEBHOOK_SECRET;
const TOLERANCE_SECONDS = 300;

if (!SECRET) {
    throw new Error("WEBHOOK_SECRET is not set");
}

function signatureMatches(timestamp, body, given) {
    const expected = crypto.createHmac("sha256", SECRET).update(`${timestamp}.`).update(body).digest();
    const received = Buffer.from(String(given), "hex");
    return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

router.post("/hooks/payments", express.raw({ type: "application/json", limit: "100kb" }), async (req, res, next) => {
    const timestamp = Number(req.get("x-timestamp"));
    if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > TOLERANCE_SECONDS) {
        return res.sendStatus(400);
    }
    if (!Buffer.isBuffer(req.body) || !signatureMatches(req.get("x-timestamp"), req.body, req.get("x-signature"))) {
        return res.sendStatus(401);
    }
    let event;
    try {
        event = JSON.parse(req.body.toString("utf8"));
    } catch {
        return res.sendStatus(400);
    }
    try {
        await recordEvent(event.id, event.type);
        res.sendStatus(204);
    } catch (err) {
        next(err);
    }
});

module.exports = router;

// @note clean: signed with timestamp window, constant-time compare, size limit, secret from environment
