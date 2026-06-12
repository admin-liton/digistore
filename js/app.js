window.openMenu = function () {
    document.getElementById("sidebar")?.classList.add("active");
    document.getElementById("overlay")?.classList.add("active");
};

window.closeMenu = function () {
    document.getElementById("sidebar")?.classList.remove("active");
    document.getElementById("overlay")?.classList.remove("active");
};

// প্রিভিউ ওপেন করার ফাংশন
window.openPreview = function(product) {
    const previewContainer = document.getElementById("previewContainer");
    const overlay = document.getElementById("previewOverlay");

    previewContainer.innerHTML = `
        <img src="${product.imageUrl}" style="width:100%; height:200px; border-radius:15px; object-fit:cover;">
        <h2 style="color:white; margin:15px 0 5px;">${product.title}</h2>
        <p style="color:#94A3B8; font-size:13px;">${product.description || 'No description'}</p>
        <div style="color:#A855F7; font-weight:700; margin:15px 0;">৳ ${product.price}</div>
        <button onclick="window.location.href='product.html?id=${product.id}'" style="width:100%; padding:12px; background:#7C3AED; color:white; border:none; border-radius:10px;">View Full Details</button>
    `;

    overlay.style.display = "flex";
};

// বন্ধ করার ফাংশন
window.closePreview = function() {
    document.getElementById("previewOverlay").style.display = "none";
};