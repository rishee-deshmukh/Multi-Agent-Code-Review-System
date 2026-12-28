const crypto = require("crypto");

function sealNote(text, key) {
    const cipher = crypto.createCipheriv("aes-128-ecb", key, null); // @label weak_crypto medium
    return Buffer.concat([cipher.update(text, "utf8"), cipher.final()]).toString("base64");
}

module.exports = { sealNote };
