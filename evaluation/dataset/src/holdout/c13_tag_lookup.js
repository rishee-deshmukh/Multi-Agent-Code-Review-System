const { Pool } = require("pg");

const pool = new Pool();

async function tagsForArticles(articleIds) {
    if (articleIds.length === 0) {
        return new Map();
    }
    const marks = articleIds.map((_, index) => `$${index + 1}`).join(", ");
    const result = await pool.query(`SELECT article_id, tag FROM article_tags WHERE article_id IN (${marks})`, articleIds);
    const byArticle = new Map();
    for (const { article_id: id, tag } of result.rows) {
        if (!byArticle.has(id)) {
            byArticle.set(id, []);
        }
        byArticle.get(id).push(tag);
    }
    return byArticle;
}

module.exports = { tagsForArticles };

// @note clean, hard negative: only placeholders are interpolated, one query for all ids
