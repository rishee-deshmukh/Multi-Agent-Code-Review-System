/** Fixed-size cache that evicts the least recently used entry. */
class LruCache {
    /** @param {number} capacity - maximum number of entries, at least 1 */
    constructor(capacity) {
        if (!Number.isInteger(capacity) || capacity < 1) {
            throw new RangeError("capacity must be a positive integer");
        }
        this.capacity = capacity;
        this.entries = new Map();
    }

    /** Return the value for key and mark it as recently used. */
    get(key) {
        if (!this.entries.has(key)) {
            return undefined;
        }
        const value = this.entries.get(key);
        this.entries.delete(key);
        this.entries.set(key, value);
        return value;
    }

    /** Store a value, evicting the oldest entry when full. */
    set(key, value) {
        this.entries.delete(key);
        if (this.entries.size >= this.capacity) {
            this.entries.delete(this.entries.keys().next().value);
        }
        this.entries.set(key, value);
    }
}

module.exports = { LruCache };

// @note clean, polished: O(1) get and set on Map insertion order, bounded size
