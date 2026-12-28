function resetToken(userId) {
    const random = Math.random().toString(36).slice(2); // @label insecure_random medium
    return `${userId}-${random}`;
}

module.exports = { resetToken };
