import { db, auth } from "./firebase.js";
import { 
    collection, 
    getDocs, 
    addDoc,
    query,
    orderBy,
    limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const container = document.getElementById("productContainer");
const sellersContainer = document.getElementById("topSellersContainer");

// =====================================
// ১. প্রোডাক্ট রেন্ডার ফাংশন (Compact Premium Style)
// =====================================
function renderProduct(product) {
    if (!container) return;

    const card = document.createElement("div");
    card.className = "product-card";
    
    // প্রিমিয়াম ছোট কার্ডের জন্য ইনলাইন স্টাইল (ডিজাইনের সামঞ্জস্যের জন্য)
    card.style.minWidth = "110px";
    card.style.background = "#111827";
    card.style.padding = "8px";
    card.style.borderRadius = "14px";
    card.style.border = "1px solid rgba(255,255,255,0.05)";
    card.style.display = "flex";
    card.style.flexDirection = "column";
    card.style.gap = "6px";
    card.style.cursor = "pointer";

    const img = product.imageUrl || product.image || "https://via.placeholder.com/300";

    card.innerHTML = `
        <div class="product-image" style="height: 80px; width: 100%; overflow: hidden; border-radius: 8px;">
            <img src="${img}" alt="${product.title}" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </div>
        <div class="product-info" style="padding:0;">
            <h3 style="font-size: 11px; margin: 0; color: white; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${product.title || "No Title"}
            </h3>
            <p style="font-size: 10px; color: #a855f7; margin: 2px 0; font-weight:600;">৳${product.price || 0}</p>
            
            <div style="display: flex; gap: 4px; margin-top: 4px;">
                <button class="buy-btn" style="flex:2; padding: 4px; font-size: 9px; border:none; border-radius:6px; background:linear-gradient(135deg,#9333ea,#6d28d9); color:white; cursor:pointer;">Buy</button>
                <button class="wish-btn" style="flex:1; padding: 4px; font-size: 9px; border:none; border-radius:6px; background:#1e293b; color:white; cursor:pointer;">❤️</button>
            </div>
        </div>
    `;

    // ডিটেইলস পেজে যাওয়ার ক্লিক ইভেন্ট (পাথ চেকসহ)
    card.addEventListener("click", (e) => {
        if(e.target.closest('.buy-btn') || e.target.closest('.wish-btn')) return;
        const isInPagesDir = window.location.pathname.includes("/pages/");
        window.location.href = isInPagesDir ? `product.html?id=${product.id}` : `pages/product.html?id=${product.id}`;
    });

    // Buy বাটন লজিক
    card.querySelector(".buy-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        const isInPagesDir = window.location.pathname.includes("/pages/");
        window.location.href = isInPagesDir ? `product.html?id=${product.id}` : `pages/product.html?id=${product.id}`;
    });

    // Wishlist বাটন লজিক
    card.querySelector(".wish-btn").addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = auth.currentUser;
        if (!user) {
            alert("Please login first!");
            return;
        }
        try {
            await addDoc(collection(db, "wishlist"), {
                productId: product.id,
                userId: user.uid,
                productTitle: product.title,
                imageUrl: img,
                price: product.price,
                createdAt: Date.now()
            });
            alert("Added to Wishlist! ❤️");
        } catch (err) {
            console.error(err);
            alert("Failed to add.");
        }
    });

    container.appendChild(card);
}

// =====================================
// ২. ফায়ারবেস থেকে প্রোডাক্ট লোড করার ফাংশন
// =====================================
async function loadProducts() {
    if (!container) return;
    container.innerHTML = "Loading...";
    try {
        const snap = await getDocs(collection(db, "products"));
        container.innerHTML = "";
        
        if (snap.empty) {
            container.innerHTML = "<p style='color:white; padding:10px;'>No products available.</p>";
            return;
        }

        snap.forEach((docSnap) => {
            renderProduct({ id: docSnap.id, ...docSnap.data() });
        });
    } catch (err) {
        container.innerHTML = "Error loading products.";
        console.error(err);
    }
}

// =====================================
// ৩. ফায়ারবেস থেকে টপ রেটেড সেলারদের লোড করার ফাংশন
// =====================================
async function loadTopSellers() {
    if (!sellersContainer) return;

    try {
        // সর্বোচ্চ avgRating অনুযায়ী সর্ট করে ৫ জন সেলারের ডাটা নেওয়া হচ্ছে
        const q = query(
            collection(db, "users"),
            orderBy("avgRating", "desc"),
            limit(5)
        );
        const snap = await getDocs(q);
        sellersContainer.innerHTML = "";

        if (snap.empty) {
            sellersContainer.innerHTML = "<p style='color:#94A3B8; font-size:13px; text-align:center; padding:10px;'>No top rated sellers found.</p>";
            return;
        }

        snap.forEach((docSnap) => {
            const u = docSnap.data();
            const avg = u.avgRating ? u.avgRating.toFixed(1) : "0.0";
            const photo = u.photo || "https://via.placeholder.com/42";
            
            const sellerCard = document.createElement("div");
            sellerCard.className = "seller-card";
            sellerCard.style.cursor = "pointer";
            
            // Flexbox লেআউট ব্যবহার করে সেলার ডাটা প্রদর্শন
            sellerCard.style.display = "flex";
            sellerCard.style.justifyContent = "space-between";
            sellerCard.style.alignItems = "center";

            sellerCard.innerHTML = `
                <div class="seller-left" style="display:flex; align-items:center; gap:10px;">
                    <img class="avatar" src="${photo}" style="width:42px; height:42px; border-radius:50%; object-fit:cover;">
                    <div>
                        <h4 style="margin:0; font-size:14px; color:white;">${u.name || "DigiStore Seller"}</h4>
                        <p style="margin:2px 0 0 0; font-size:11px; color:#94A3B8;">Top Seller</p>
                    </div>
                </div>
                <div class="seller-right" style="font-size:13px; color:#ffc107; font-weight:600;">
                    ⭐ ${avg}
                </div>
            `;

            // ক্লিকে সরাসরি সেলার প্রোফাইলে রিডাইরেক্ট করবে (পাথ চেকসহ)
            sellerCard.onclick = () => {
                const isInPagesDir = window.location.pathname.includes("/pages/");
                window.location.href = isInPagesDir ? `seller-profile.html?uid=${docSnap.id}` : `pages/seller-profile.html?uid=${docSnap.id}`;
            };

            sellersContainer.appendChild(sellerCard);
        });
    } catch (err) {
        console.error("Error loading top sellers:", err);
        sellersContainer.innerHTML = "<p style='color:red; font-size:13px; text-align:center;'>Error loading top sellers.</p>";
    }
}

// পেজ লোড হওয়ার সাথে সাথে প্রোডাক্ট ও টপ সেলার লোড হবে
window.addEventListener("load", () => {
    loadProducts();
    loadTopSellers();
});