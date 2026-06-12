import { db } from "./firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ১. সার্চ ওভারলে ওপেন করার ফাংশন
window.openSearch = function() {
    const overlay = document.getElementById("searchOverlay");
    if (overlay) {
        overlay.style.display = "block";
        document.getElementById("searchInput").focus();
    }
};

// ২. সার্চ ওভারলে ক্লোজ করার ফাংশন
window.closeSearch = function() {
    const overlay = document.getElementById("searchOverlay");
    if (overlay) {
        overlay.style.display = "none";
        document.getElementById("searchInput").value = "";
        document.getElementById("searchResults").innerHTML = "";
    }
};

// ৩. সার্চ করার মেইন ফাংশন (Firebase থেকে ডাটা ফেচ করবে)
window.searchProducts = async function(query) {
    const resultsContainer = document.getElementById("searchResults");
    const searchQuery = query.toLowerCase();

    if (!searchQuery) {
        resultsContainer.innerHTML = "";
        return;
    }

    try {
        // ফায়ারবেস থেকে সব প্রোডাক্ট ফেচ করা
        const snap = await getDocs(collection(db, "products"));
        resultsContainer.innerHTML = ""; // আগের রেজাল্ট ক্লিয়ার করা

        let found = false;

        snap.forEach((docSnap) => {
            const data = docSnap.data();
            const title = data.title ? data.title.toLowerCase() : "";

            if (title.includes(searchQuery)) {
                found = true;
                
                // নতুন কার্ড এলিমেন্ট তৈরি
                const card = document.createElement("div");
                card.className = "product-card";
                card.style.background = "linear-gradient(145deg, #111827, #0F172A)";
                card.style.padding = "10px";
                card.style.borderRadius = "12px";
                card.style.cursor = "pointer";

                card.innerHTML = `
                    <img src="${data.imageUrl || ''}" style="width:100%; height:80px; object-fit:cover; border-radius:8px;">
                    <h3 style="font-size:12px; color:white; margin-top:8px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${data.title}</h3>
                    <div style="color:#A855F7; font-size:11px; margin-top:4px;">৳ ${data.price || 0}</div>
                `;

                // ক্লিক করলে প্রোডাক্ট পেজে যাবে
                card.onclick = () => {
                    window.location.href = `product.html?id=${docSnap.id}`;
                };

                resultsContainer.appendChild(card);
            }
        });

        if (!found) {
            resultsContainer.innerHTML = "<p style='color:#94A3B8; text-align:center; padding:20px;'>No products found!</p>";
        }

    } catch (err) {
        console.error("Search Error:", err);
        resultsContainer.innerHTML = "<p style='color:red; text-align:center;'>Error loading results.</p>";
    }
};