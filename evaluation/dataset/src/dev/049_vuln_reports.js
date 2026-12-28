const express = require("express");
const fs = require("fs");

const app = express();

app.get("/reports/summary", (req, res) => {
    const summary = fs.readFileSync("data/summary.json", "utf8"); // @label sync_blocking medium
    res.type("json").send(summary);
});

app.listen(3000);
