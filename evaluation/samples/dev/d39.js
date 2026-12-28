async function loadProfiles(ids) {
    const query = ids.map((id) => encodeURIComponent(id)).join(",");
    const response = await fetch(`/api/profiles?ids=${query}`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
        throw new Error(`profile request failed: ${response.status}`);
    }
    return response.json();
}

module.exports = { loadProfiles };


