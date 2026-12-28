const express = require("express");
const fs = require("fs/promises");
const path = require("path");

const router = express.Router();
const THEME_DIR = path.join(__dirname, "themes");

router.get("/theme", async (req, res) => {
    const theme = String(req.query.name || "default.css");
    try {
        const css = await fs.readFile(path.join(THEME_DIR, theme), "utf8"); // @label path_traversal high
        res.type("css").send(css);
    } catch {
        res.sendStatus(404);
    }
});

module.exports = router;
