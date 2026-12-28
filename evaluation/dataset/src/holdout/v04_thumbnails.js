const express = require("express");
const { exec } = require("child_process");
const { requireUser } = require("./auth");

const router = express.Router();
router.use(express.json());

router.post("/thumbnails", requireUser, (req, res) => {
    const source = req.body.source;
    if (!source) {
        return res.status(400).json({ error: "source is required" });
    }
    exec(`convert /srv/uploads/${source} -resize 200x200 /srv/thumbs/latest.png`, (err) => { // @label command_injection critical
        if (err) {
            return res.status(500).json({ error: "conversion failed" });
        }
        res.sendStatus(201);
    });
});

module.exports = router;
