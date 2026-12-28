const { Client } = require("pg");

const DB_PASSWORD = "nP4#vQ9sLd2!xe7"; // @label hardcoded_credentials high

async function issueKey(accountId) {
    const client = new Client({ host: "db.internal", user: "keys", password: DB_PASSWORD });
    await client.connect();
    try {
        const key = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); // @label insecure_random medium
        await client.query("INSERT INTO api_keys (account_id, key) VALUES ($1, $2)", [accountId, key]);
        return key;
    } finally {
        await client.end();
    }
}

module.exports = { issueKey };
