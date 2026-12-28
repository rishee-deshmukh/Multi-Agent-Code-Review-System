async function showReviews(productId) {
    const response = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`);
    if (!response.ok) {
        return;
    }
    const reviews = await response.json();
    const list = document.getElementById("reviews");
    list.innerHTML = reviews.map((r) => `<li><b>${r.author}</b> ${r.comment}</li>`).join(""); // @label xss high
}

module.exports = { showReviews };
