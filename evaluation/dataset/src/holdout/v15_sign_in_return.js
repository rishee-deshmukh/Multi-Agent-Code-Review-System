const express = require("express");
const { authenticate } = require("./auth");

const router = express.Router();
router.use(express.urlencoded({ extended: false }));

router.post("/sign-in", async (req, res, next) => {
    try {
        const user = await authenticate(req.body.email, req.body.password);
        if (!user) {
            return res.status(401).send("Wrong email or password");
        }
        req.session.userId = user.id;
        res.redirect(req.query.next || "/home"); // @label open_redirect medium
    } catch (err) {
        next(err);
    }
});

module.exports = router;
