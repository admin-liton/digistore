import { db, auth } from "./firebase.js";
import {
    doc,
    getDoc,
    getDocs,
    addDoc,
    collection,
    updateDoc,
    query,
    limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const container = document.getElementById("productContainer");
const relatedContainer = document.getElementById("relatedContainer");

function getId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}

// =========================
// 1. LOAD MAIN PRODUCT
// =========================
async function loadProduct() {
    try {
        const id = getId();
        if (!id) {
            container.innerHTML = `<h2 style="color:white;text-align:center;padding:40px;">Product not found</h2>`;
            return;
        }

        const ref = doc(db, "products", id);
        const snap = await getDoc(ref);

        if (!snap.exists()) {
            container.innerHTML = `<h2 style="color:white;text-align:center;padding:40px;">Product not found</h2>`;
            return;
        }

        const data = snap.data();
        window.currentProduct = { id, ...data };

        container.innerHTML = `
            <div class="product-view">
                <img src="${data.imageUrl || 'https://via.placeholder.com/500'}" alt="${data.title}">
                <div class="product-body">
                    <h1 class="product-title">${data.title || "No Title"}</h1>
                    <p class="product-desc">${data.description || "No description available."}</p>
                    <div class="product-price">৳ ${data.price || 0}</div>
                    <button class="buy-main-btn" onclick="buyNow()">Buy Now</button>
                </div>
            </div>
        `;

        // মেইন প্রোডাক্ট লোড হওয়ার পর রিলেটেড প্রোডাক্ট লোড করবে
        loadRelatedProducts(id);

    } catch (err) {
        console.error(err);
        container.innerHTML = `<h2 style="color:red; text-align:center; padding:20px;">Failed to load product</h2>`;
    }
}

// =========================
// 2. LOAD RELATED PRODUCTS
// =========================
async function loadRelatedProducts(currentId) {
    if (!relatedContainer) return;

    try {
        const q = query(collection(db, "products"), limit(4));
        const snap = await getDocs(q);

        relatedContainer.innerHTML = "";

        snap.forEach((docSnap) => {
            if (docSnap.id === currentId) return; // বর্তমান প্রোডাক্ট বাদ দেওয়া

            const data = docSnap.data();
            const card = document.createElement("div");
            card.className = "product-card";
            card.style.background = "linear-gradient(145deg, #111827, #0F172A)";
            card.style.borderRadius = "18px";
            card.style.padding = "9px";
            card.style.cursor = "pointer";

            card.innerHTML = `
                <img src="${data.imageUrl || ''}" style="width:100%; height:100px; border-radius:14px; object-fit:cover;">
                <h3 style="font-size:13px; margin:8px 0; color:white; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${data.title}</h3>
                <div style="color:#A855F7; font-weight:600; font-size:12px;">৳ ${data.price}</div>
            `;

            card.onclick = () => {
                window.location.href = `product.html?id=${docSnap.id}`;
            };

            relatedContainer.appendChild(card);
        });
    } catch (err) {
        console.error("Error loading related:", err);
    }
}

// =========================
// 3. BUY FUNCTION
// =========================
window.buyNow = async function () {
    const user = auth.currentUser;
    if (!user) {
        alert("Please login first");
        return;
    }

    const p = window.currentProduct;
    if (!p) {
        alert("Product missing");
        return;
    }

    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        alert("User not found");
        return;
    }

    const balance = Number(userSnap.data().balance || 0);
    const price = Number(p.price || 0);

    if (balance < price) {
        alert("Insufficient balance");
        return;
    }

    await updateDoc(userRef, { balance: balance - price });

    await addDoc(collection(db, "orders"), {
        productId: p.id,
        buyerId: user.uid,
        sellerId: p.uid || "",
        productTitle: p.title || "",
        imageUrl: p.imageUrl || "",
        fileUrl: p.fileUrl || "",
        price: price,
        status: "paid",
        createdAt: Date.now()
    });

    alert("Purchase successful!");
    window.location.href = "orders.html";
};

// INITIALIZE
loadProduct();