const express = require("express");
const fs = require("fs");
const https = require("https");
const path = require("path");
const { requireDevice } = require("./auth");

const router = express.Router();
router.use(express.json({ limit: "100kb" }));

const DATA_DIR = path.join(__dirname, "data");
const UPSTREAM = "https://telemetry.internal.example/ingest";
const MAX_READINGS = 500;

const upstreamAgent = new https.Agent({ rejectUnauthorized: false }); // @label tls_verification high

function isReading(value) {
    return value !== null && typeof value === "object" && Number.isFinite(value.at) && Number.isFinite(value.celsius);
}

function forward(payload) {
    return new Promise((resolve, reject) => {
        const request = https.request(UPSTREAM, { method: "POST", agent: upstreamAgent, timeout: 5000 }, (response) => {
            response.resume();
            resolve(response.statusCode);
        });
        request.on("error", reject);
        request.on("timeout", () => request.destroy(new Error("upstream timeout")));
        request.end(JSON.stringify(payload));
    });
}

function rankReadings(readings) {
    return readings.map((reading) => {
        const ordered = readings.map((other) => other.celsius).sort((a, b) => a - b); // @label repeated_work medium
        return { at: reading.at, rank: ordered.indexOf(reading.celsius) };
    });
}

router.get("/calibration", requireDevice, (req, res) => {
    const table = fs.readFileSync(path.join(DATA_DIR, "calibration.json"), "utf8"); // @label sync_blocking medium
    res.type("json").send(table);
});

router.post("/readings", requireDevice, async (req, res) => {
    const readings = req.body.readings;
    if (!Array.isArray(readings) || readings.length > MAX_READINGS || !readings.every(isReading)) {
        return res.status(400).json({ error: "invalid readings" });
    }
    try {
        const status = await forward({ device: req.device.id, readings });
        res.json({ status, ranks: rankReadings(readings) });
    } catch {
        res.status(502).json({ error: "upstream unavailable" });
    }
});

module.exports = router;
