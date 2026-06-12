import { db } from "./firebase.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const params = new URLSearchParams(window.location.search);
const category = params.get("type"); // URL থেকে টাইপ নেওয়া

document.getElementById("catTitle").innerText = category || "Category";

async function loadCategoryProducts() {
    const container = document.getElementById("categoryProductContainer");
    container.innerHTML = "<p style='color:white;'>Loading products...</p>";

    try {
        const q = query(collection(db, "products"), where("category", "==", category));
        const snap = await getDocs(q);

        container.innerHTML = "";
        
        if (snap.empty) {
            container.innerHTML = "<p style='color:#94A3B8; text-align:center;'>No products found in this category.</p>";
            return;
        }

        snap.forEach((doc) => {
            const data = doc.data();
            const card = document.createElement("div");
            card.className = "product-card";
            card.style.background = "linear-gradient(145deg, #111827, #0F172A)";
            card.style.padding = "10px";
            card.style.borderRadius = "16px";
            card.style.display = "flex";
            card.style.flexDirection = "column";

            card.innerHTML = `
                <img src="${data.imageUrl}" style="width:100%; height:100px; object-fit:cover; border-radius:12px;">
                <h3 style="font-size:13px; color:white; margin:8px 0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${data.title}</h3>
                <p style="color:#A855F7; font-weight:600; font-size:13px;">৳ ${data.price}</p>
            `;
            
            card.onclick = () => window.location.href = `product.html?id=${doc.id}`;
            container.appendChild(card);
        });
    } catch (error) {
        console.error("Error fetching category products:", error);
    }
}

loadCategoryProducts();