const CONCURRENCY = 4;

async function mapWithLimit(items, worker, limit = CONCURRENCY) {
    const results = new Array(items.length);
    let next = 0;

    async function run() {
        while (next < items.length) {
            const index = next;
            next += 1;
            results[index] = await worker(items[index]);
        }
    }

    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
    return results;
}

module.exports = { mapWithLimit };

// @note clean, hard negative: await inside a loop is deliberate here, it bounds concurrency
