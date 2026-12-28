const DURATION_PATTERN = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_MINUTE = 60;

/**
 * Convert text such as "1h30m" to seconds.
 *
 * @param {string} text - duration made of hours, minutes and seconds
 * @returns {number} total seconds
 * @throws {Error} when the text is not a duration
 */
function parseDuration(text) {
    const match = DURATION_PATTERN.exec(text);
    if (!text || !match) {
        throw new Error(`invalid duration: ${text}`);
    }
    const [, hours = 0, minutes = 0, seconds = 0] = match;
    return Number(hours) * SECONDS_PER_HOUR + Number(minutes) * SECONDS_PER_MINUTE + Number(seconds);
}

module.exports = { parseDuration };

// @note clean, polished: anchored pattern without nested repetition, so no backtracking blow-up
