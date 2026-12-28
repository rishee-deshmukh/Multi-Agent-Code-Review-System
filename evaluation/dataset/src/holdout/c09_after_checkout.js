const express = require("express");

const router = express.Router();
const DESTINATIONS = new Map([
    ["orders", "/account/orders"],
    ["shop", "/shop"],
    ["home", "/"],
]);

router.get("/checkout/done", (req, res) => {
    const target = DESTINATIONS.get(String(req.query.next)) || "/account/orders";
    res.redirect(target);
});

module.exports = router;

// @note clean: redirect target comes from a fixed map
