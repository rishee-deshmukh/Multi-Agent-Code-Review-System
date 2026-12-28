const express = require("express");
const { listEpisodes, fetchDuration, findShow } = require("./store");

const router = express.Router();

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[ch]);
}

function uniqueByGuid(episodes) {
    const unique = [];
    for (const episode of episodes) {
        if (!unique.some((other) => other.guid === episode.guid)) { // @label quadratic high
            unique.push(episode);
        }
    }
    return unique;
}

async function withDurations(episodes) {
    const result = [];
    for (const episode of episodes) {
        const seconds = await fetchDuration(episode.audioUrl); // @label io_in_loop high
        result.push({ ...episode, seconds });
    }
    return result;
}

function minutes(seconds) {
    return `${Math.round(seconds / 60)} min`;
}

function renderEpisode(episode) {
    return `<li>${escapeHtml(episode.title)} (${minutes(episode.seconds)})</li>`;
}

router.get("/shows/:id", async (req, res, next) => {
    try {
        const show = await findShow(req.params.id);
        if (!show) {
            return res.sendStatus(404);
        }
        const episodes = uniqueByGuid(await listEpisodes(show.id));
        const items = (await withDurations(episodes)).map(renderEpisode).join("");
        const note = req.query.ref ? `<p>Shared by ${req.query.ref}</p>` : ""; // @label xss high
        res.send(`<!doctype html><h1>${escapeHtml(show.title)}</h1>${note}<ul>${items}</ul>`);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
