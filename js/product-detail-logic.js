import { db, auth } from "./firebase.js";
import { doc, getDoc, updateDoc, arrayUnion, addDoc, collection, query, where, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const container = document.getElementById("productContainer");
const pId = new URLSearchParams(window.location.search).get("id");

let currentUser = null;
onAuthStateChanged(auth, (user) => { currentUser = user; });

async function init() {
    if (!pId) return;
    const snap = await getDoc(doc(db, "products", pId));
    if (!snap.exists()) return;
    const p = snap.data();
    
    // সেলারের প্রোফাইল পিকচার এবং নাম ফেচ করা
    let sellerName = p.sellerName || "DigiStore Seller";
    let sellerPhoto = "https://via.placeholder.com/40"; // ডিফল্ট ছবি

    try {
        const userSnap = await getDoc(doc(db, "users", p.uid));
        if (userSnap.exists()) {
            const userData = userSnap.data();
            sellerName = userData.name || sellerName;
            sellerPhoto = userData.photo || sellerPhoto; // ফায়ারবেসের ছবি লোড হবে
        }
    } catch (e) { console.error("Error loading seller info:", e); }
    
    window.currentProduct = { id: pId, ...p };
    const isOwner = currentUser && currentUser.uid === p.uid;

    container.innerHTML = `
        <div class="product-view">
            <img src="${p.imageUrl}" class="main-img" style="width:100%; height:300px; object-fit:cover; display:block;">
            <div class="product-body" style="padding:20px;">
                <h1 style="color:white; font-size:24px; margin:0;">${p.title}</h1>
                <p style="color: #A855F7; font-size: 22px; font-weight:700; margin:10px 0;">৳${p.price}</p>
                <p style="color: #94A3B8; margin-bottom: 20px;">${p.description}</p>
                
                <!-- সেলার প্রোফাইল বক্স (ছবিসহ) -->
                <div class="seller-box" onclick="window.location.href='seller-profile.html?uid=${p.uid}'" style="display:flex; align-items:center; gap:12px; padding:15px; background:#1a1a2a; border-radius:12px; cursor:pointer; border:1px solid rgba(255,255,255,0.05);">
                    <img src="${sellerPhoto}" style="width:40px; height:40px; border-radius:50%; object-fit:cover;">
                    <div><h4 style="color:white; margin:0;">${sellerName}</h4><p style="font-size:11px; color:#94A3B8; margin:0;">View Profile</p></div>
                </div>

                <div style="margin: 15px 0;">
                    <p style="color:white; font-size:12px; margin-bottom:5px;">Rate this product:</p>
                    <select id="ratingSelect" style="background:#111827; color:white; padding:5px; border-radius:5px;">
                        <option value="5">⭐⭐⭐⭐⭐</option><option value="4">⭐⭐⭐⭐</option>
                    </select>
                    <button onclick="submitRating('${pId}')" style="background:#A855F7; border:none; padding:5px 10px; color:white; border-radius:5px; cursor:pointer;">Submit</button>
                </div>

                <div class="action-btns" style="display:flex; gap:10px; margin-top:20px;">
                    ${isOwner ? 
                        `<button class="buy-main-btn" style="flex:1; padding:15px; background:#3B82F6; color:white; border:none; border-radius:12px; cursor:pointer;" onclick="location.href='my-products.html'">Edit Product</button>` 
                        : 
                        `<button class="buy-main-btn" style="flex:2; padding:15px; background:linear-gradient(145deg, #7C3AED, #9333EA); color:white; border:none; border-radius:12px; cursor:pointer;" onclick="buyNow()">Buy Now</button>
                         <button class="btn-cart" style="flex:1; background:#1E293B; color:white; border:none; border-radius:12px; cursor:pointer;" onclick="addToCart({id:'${pId}', title:'${p.title}', price:${p.price}, imageUrl:'${p.imageUrl}'})">🛒</button>
                         <button class="btn-wish" style="flex:1; background:#1E293B; border:none; border-radius:12px; color:#ff4d4d; cursor:pointer;" onclick="addToWishlist('${pId}', '${p.title}', '${p.imageUrl}', ${p.price})">❤️</button>`
                    }
                </div>
            </div>
        </div>
    `;
    loadRelated(p.category);
}

// কেনা এবং ব্যালেন্স কাটার লজিক (সেলার ব্যালেন্স ইনস্ট্যান্ট ক্রেডিটিং ফিচারসহ)
window.buyNow = async () => {
    if (!currentUser) return alert("Please login first!");

    const p = window.currentProduct;
    const userRef = doc(db, "users", currentUser.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return alert("User data not found!");
    
    const balance = Number(userSnap.data().balance || 0);
    const price = Number(p.price);

    if (balance < price) {
        alert("Insufficient balance! Please deposit.");
        return;
    }

    // ১. বায়ারের অ্যাকাউন্ট থেকে টাকা কাটা
    await updateDoc(userRef, { balance: balance - price });

    // ২. বিক্রেতার (Seller) অ্যাকাউন্টে সরাসরি ব্যালেন্স যোগ করা
    try {
        const sellerRef = doc(db, "users", p.uid);
        const sellerSnap = await getDoc(sellerRef);
        if (sellerSnap.exists()) {
            const sellerCurrentBalance = Number(sellerSnap.data().balance || 0);
            await updateDoc(sellerRef, { balance: sellerCurrentBalance + price });
        } else {
            console.warn("Seller profile not initialized in users collection.");
        }
    } catch (err) {
        console.error("Error crediting seller account: ", err);
    }

    // ৩. অর্ডার ডকুমেন্ট সেভ করা
    await addDoc(collection(db, "orders"), {
        productId: p.id,
        productTitle: p.title,
        price: price,
        buyerId: currentUser.uid,
        sellerId: p.uid,
        imageUrl: p.imageUrl || p.image || "", 
        fileUrl: p.fileUrl || "",             
        status: "completed",
        createdAt: serverTimestamp()
    });

    alert("Purchase Successful!");
    window.location.href = "orders.html";
};

// রেটিং সাবমিট লজিক
window.submitRating = async (id) => {
    const val = Number(document.getElementById("ratingSelect").value);
    await updateDoc(doc(db, "products", id), { ratings: arrayUnion(val) });
    alert("Rating Submitted!");
    location.reload();
};

// কার্ট লজিক
window.addToCart = (p) => {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart.push(p);
    localStorage.setItem("cart", JSON.stringify(cart));
    alert("Added to Cart!");
};

// উইশলিস্ট লজিক
window.addToWishlist = async (id, title, img, price) => {
    if (!currentUser) return alert("Please Login!");
    await addDoc(collection(db, "wishlist"), { productId: id, productTitle: title, imageUrl: img, price: price, userId: currentUser.uid });
    alert("Added to Wishlist!");
};

// রিলেটেড প্রোডাক্ট লজিক
async function loadRelated(cat) {
    const relatedContainer = document.getElementById("relatedContainer");
    if(!relatedContainer) return;
    const q = query(collection(db, "products"), where("category", "==", cat));
    const snap = await getDocs(q);
    relatedContainer.innerHTML = "";
    snap.forEach(docSnap => {
        if(docSnap.id === pId) return;
        const p = docSnap.data();
        relatedContainer.innerHTML += `
            <div class="product-card" onclick="window.location.href='product.html?id=${docSnap.id}'" style="background:#111827; padding:10px; border-radius:15px; cursor:pointer;">
                <img src="${p.imageUrl}" style="height:100px; width:100%; object-fit:cover; border-radius:10px;">
                <h3 style="font-size:12px; color:white; padding:5px;">${p.title}</h3>
            </div>
        `;
    });
}

init();