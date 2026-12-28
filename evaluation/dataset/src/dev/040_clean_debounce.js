/**
 * Delay calls to a function until input has been quiet for a while.
 *
 * @param {Function} fn - function to call
 * @param {number} waitMs - quiet period in milliseconds
 * @returns {Function} debounced function with a cancel() method
 */
function debounce(fn, waitMs) {
    let timer;

    function debounced(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), waitMs);
    }

    debounced.cancel = () => clearTimeout(timer);
    return debounced;
}

module.exports = { debounce };

// @note clean, polished: one pending timer, cancellable
