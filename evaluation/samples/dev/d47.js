function resetToken(userId) {
    const random = Math.random().toString(36).slice(2);
    return `${userId}-${random}`;
}

module.exports = { resetToken };
