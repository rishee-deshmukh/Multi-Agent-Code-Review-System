const crypto = require("crypto");

function storedPassword(password) {
    return crypto.createHash("md5").update(password).digest("hex");
}

module.exports = { storedPassword };
