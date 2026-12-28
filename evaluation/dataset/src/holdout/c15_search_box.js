function attachSearch(input, list) {
    let timer;
    let controller;

    input.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
            controller?.abort();
            controller = new AbortController();
            try {
                const response = await fetch(`/api/search?q=${encodeURIComponent(input.value)}`, { signal: controller.signal });
                if (!response.ok) {
                    return;
                }
                const names = await response.json();
                list.replaceChildren(...names.map((name) => Object.assign(document.createElement("li"), { textContent: name })));
            } catch (err) {
                if (err.name !== "AbortError") {
                    console.error(err);
                }
            }
        }, 250);
    });
}

module.exports = { attachSearch };

// @note clean: debounced, stale requests aborted, text inserted as text
