function renderComments(list, comments) {
    const fragment = document.createDocumentFragment();
    for (const comment of comments) {
        const item = document.createElement("li");
        item.textContent = `${comment.author}: ${comment.body}`;
        fragment.appendChild(item);
    }
    list.replaceChildren(fragment);
}

module.exports = { renderComments };

// @note hard negative: user text reaches the DOM through textContent only, one reflow
