const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const OPTIONS = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

async function hashPassword(password) {
    const salt = crypto.randomBytes(SALT_BYTES);
    const key = await scrypt(password, salt, KEY_BYTES, OPTIONS);
    return { salt, key };
}

async function verifyPassword(password, record) {
    const key = await scrypt(password, record.salt, KEY_BYTES, OPTIONS);
    return crypto.timingSafeEqual(key, record.key);
}

module.exports = { hashPassword, verifyPassword };

// @note clean: async scrypt with strong cost, random salt, constant-time compare
