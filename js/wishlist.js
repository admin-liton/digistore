import { db, auth } from "./firebase.js";
import { collection, query, where, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const wishlistContainer = document.getElementById("wishlistContainer");

onAuthStateChanged(auth, (user) => {
    if (user) {
        loadWishlist(user.uid);
    } else {
        wishlistContainer.innerHTML = "<p style='text-align:center; color:white;'>Please login to see your wishlist.</p>";
    }
});

async function loadWishlist(uid) {
    wishlistContainer.innerHTML = "<p style='text-align:center; color:white;'>Loading...</p>";

    try {
        const q = query(collection(db, "wishlist"), where("userId", "==", uid));
        const snap = await getDocs(q);

        if (snap.empty) {
            wishlistContainer.innerHTML = "<p style='text-align:center; color:white;'>Your wishlist is empty.</p>";
            return;
        }

        wishlistContainer.innerHTML = "";
        snap.forEach((docSnap) => {
            const data = docSnap.data();
            const card = document.createElement("div");
            card.className = "product-card";
            card.style.background = "linear-gradient(145deg, #111827, #0F172A)";
            card.style.padding = "10px";
            card.style.borderRadius = "16px";
            card.style.display = "flex";
            card.style.flexDirection = "column";

            card.innerHTML = `
                <img src="${data.imageUrl}" style="width:100%; height:100px; border-radius:12px; object-fit:cover; cursor:pointer;">
                <h3 style="font-size:13px; margin:8px 0; color:white; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${data.productTitle}</h3>
                <div style="color:#A855F7; font-weight:600; font-size:13px; margin-bottom:10px;">৳ ${data.price}</div>
                
                <div style="display: flex; gap: 6px; margin-top: auto;">
                    <button class="buy-btn" style="flex: 2; padding: 6px; background: linear-gradient(145deg, #7C3AED, #9333EA); color: white; border: none; border-radius: 8px; font-size: 11px; cursor: pointer;">Buy</button>
                    <button class="remove-btn" style="flex: 1; padding: 6px; background: #EF4444; color: white; border: none; border-radius: 8px; font-size: 11px; cursor: pointer;">✕</button>
                </div>
            `;

            // প্রোডাক্ট ডিটেইলে যাওয়া
            card.querySelector("img").onclick = () => window.location.href = `product.html?id=${data.productId}`;

            // Buy বাটন ক্লিক (আপনার মেইন buyProduct ফাংশন কল হবে)
            card.querySelector(".buy-btn").onclick = () => {
                alert("Proceeding to checkout for: " + data.productTitle);
                window.location.href = `product.html?id=${data.productId}`;
            };

            // উইশলিস্ট থেকে সরানো
            card.querySelector(".remove-btn").onclick = async () => {
                await deleteDoc(doc(db, "wishlist", docSnap.id));
                alert("Removed from wishlist!");
                loadWishlist(uid); // রিফ্রেশ করা
            };

            wishlistContainer.appendChild(card);
        });
    } catch (error) {
        console.error("Error loading wishlist:", error);
    }
}