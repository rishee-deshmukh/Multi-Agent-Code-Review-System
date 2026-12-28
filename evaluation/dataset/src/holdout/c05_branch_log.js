const express = require("express");
const { execFile } = require("child_process");
const { requireUser } = require("./auth");

const router = express.Router();
const BRANCH = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,100}$/;
const REPOSITORY = "/srv/repos/main.git";

router.get("/log", requireUser, (req, res) => {
    const branch = String(req.query.branch || "main");
    if (!BRANCH.test(branch)) {
        return res.status(400).json({ error: "invalid branch" });
    }
    const args = ["-C", REPOSITORY, "log", "--oneline", "-n", "20", branch, "--"];
    execFile("git", args, { timeout: 5000 }, (err, stdout) => {
        if (err) {
            return res.status(404).json({ error: "branch not found" });
        }
        res.json({ commits: stdout.trim().split("\n") });
    });
});

module.exports = router;

// @note clean: execFile without shell, name cannot start with "-", "--" ends revisions
