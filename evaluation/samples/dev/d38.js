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


