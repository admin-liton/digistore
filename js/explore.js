import { db } from "./firebase.js";
import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const container = document.getElementById("productContainer");

let allProducts = [];

// =========================
// 🚀 LOAD PRODUCTS
// =========================
async function loadProducts() {

    try {
        if (!container) return; // কন্টেইনার না পেলে এরর এড়াতে

        container.innerHTML = "Loading...";

        const snap = await getDocs(collection(db, "products"));

        container.innerHTML = "";

        snap.forEach((docSnap) => {

            const data = docSnap.data();

            const product = {
                id: docSnap.id,
                ...data
            };

            allProducts.push(product);

            renderProduct(product);
        });

        console.log("🔥 Products Loaded:", allProducts.length);

    } catch (error) {

        console.error("❌ Firestore Error:", error);
        
        if (container) {
            container.innerHTML = "Failed to load products";
        }
    }
}

// =========================
// 🎯 RENDER PRODUCT
// =========================
function renderProduct(product) {

    const card = document.createElement("div");
    card.className = "product-card";

    const img = product.imageUrl || product.image || "https://via.placeholder.com/300";

    card.innerHTML = `
        <div class="product-image">
            <img src="${img}" style="width:100%; border-radius:14px; margin-bottom:9px;" />
        </div>

        <div class="product-info">
            <h3>${product.title || "No Title"}</h3>

            <div class="price" style="color:#A855F7; font-weight:600; margin-top:5px;">
                $${product.price || 0}
            </div>
        </div>

        <button class="buy-btn" style="margin-top:10px; padding:5px 10px; background:#7C3AED; color:white; border:none; border-radius:8px; cursor:pointer;">
            Buy Now
        </button>
    `;

    // OPEN PRODUCT PAGE (card click) - FIXED PATH ISSUE
    card.addEventListener("click", () => {
        // চেক করবে ইউজার বর্তমানে pages ফোল্ডারে আছে কিনা
        const isInPagesDir = window.location.pathname.includes("/pages/");
        const targetUrl = isInPagesDir ? `../product.html?id=${product.id}` : `product.html?id=${product.id}`;
        
        window.location.href = targetUrl;
    });

    // BUY BUTTON (prevent card click)
    card.querySelector(".buy-btn").addEventListener("click", (e) => {
        e.stopPropagation();

        alert("Buy clicked for: " + (product.title || "No Title"));
    });

    container.appendChild(card);
}

// =========================
// INIT
// =========================
window.addEventListener("load", loadProducts);