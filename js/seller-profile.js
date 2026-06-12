import { db, auth } from "./firebase.js";
import { 
    doc, 
    getDoc, 
    updateDoc, 
    arrayUnion, 
    collection, 
    query, 
    where, 
    getDocs 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const params = new URLSearchParams(window.location.search);
const sellerUid = params.get("uid");

const sellerAvatar = document.getElementById("sellerAvatar");
const sellerName = document.getElementById("sellerName");
const sellerEmail = document.getElementById("sellerEmail");
const avgSellerRating = document.getElementById("avgSellerRating");
const sellerProductsContainer = document.getElementById("sellerProducts");
const submitRatingBtn = document.getElementById("submitSellerRatingBtn");

let currentUser = null;

// লগইন করা ইউজার ট্র্যাক করা
onAuthStateChanged(auth, (user) => {
    currentUser = user;
});

// =====================================
// ১. সেলার প্রোফাইল এবং রেটিং লোড করা
// =====================================
async function loadSellerProfile() {
    if (!sellerUid) {
        sellerName.innerText = "No Seller Found";
        return;
    }

    try {
        const userDocRef = doc(db, "users", sellerUid);
        const userSnap = await getDoc(userDocRef);

        if (userSnap.exists()) {
            const u = userSnap.data();
            
            // নাম ও ইমেইল সেট করা
            sellerName.innerText = u.name || "Unknown Seller";
            sellerEmail.innerText = u.email || "";

            // প্রোফাইল ছবি সেট করা (ছবি না থাকলে ডিফল্ট ইমেজ)
            if (u.photo) {
                sellerAvatar.src = u.photo;
            } else {
                sellerAvatar.src = "https://via.placeholder.com/100";
            }

            // গড় রেটিং হিসাব করা
            const ratings = u.ratings || [];
            const avgRating = ratings.length > 0 
                ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) 
                : "0.0";
            
            avgSellerRating.innerHTML = `⭐ ${avgRating} (${ratings.length} reviews)`;
        } else {
            sellerName.innerText = "Seller profile not found.";
        }
    } catch (error) {
        console.error("Error loading seller profile:", error);
    }
}

// =====================================
// ২. বায়ার কর্তৃক সেলারকে রেটিং দেওয়া
// =====================================
if (submitRatingBtn) {
    submitRatingBtn.addEventListener("click", async () => {
        if (!currentUser) {
            alert("Please login first to rate this seller!");
            return;
        }

        if (currentUser.uid === sellerUid) {
            alert("You cannot rate your own profile!");
            return;
        }

        const ratingVal = Number(document.getElementById("sellerRatingSelect").value);
        submitRatingBtn.innerText = "Submitting...";
        submitRatingBtn.disabled = true;

        try {
            const sellerRef = doc(db, "users", sellerUid);
            const sellerSnap = await getDoc(sellerRef);
            
            if (sellerSnap.exists()) {
                const sellerData = sellerSnap.data();
                const currentRatings = sellerData.ratings || [];
                
                // নতুন রেটিং সহ গড় রেটিং হিসাব করা (টপ রেটিং সেকশনে কুয়েরি করার সুবিধার জন্য)
                const newRatingsList = [...currentRatings, ratingVal];
                const newAvgRating = (newRatingsList.reduce((a, b) => a + b, 0) / newRatingsList.length);

                // ফায়ারবেসে রেটিং এবং এভারেজ রেটিং সেভ করা
                await updateDoc(sellerRef, {
                    ratings: arrayUnion(ratingVal),
                    avgRating: Number(newAvgRating.toFixed(2)), // ১.২ কুয়েরির জন্য ডেসিমাল সেভ করা
                    ratingsCount: newRatingsList.length
                });

                alert("Thank you for rating this seller! ❤️");
                location.reload(); // পেজ রিলোড করে ডাটা আপডেট করা
            }
        } catch (error) {
            console.error("Error submitting rating:", error);
            alert("Failed to submit rating.");
        } finally {
            submitRatingBtn.innerText = "Submit";
            submitRatingBtn.disabled = false;
        }
    });
}

// =====================================
// ৩. সেলারের আপলোড করা প্রোডাক্ট লোড করা
// =====================================
async function loadSellerProducts() {
    if (!sellerUid || !sellerProductsContainer) return;

    try {
        const q = query(collection(db, "products"), where("uid", "==", sellerUid));
        const snap = await getDocs(q);

        sellerProductsContainer.innerHTML = "";

        if (snap.empty) {
            sellerProductsContainer.innerHTML = "<p style='color:#94A3B8; font-size:13px; text-align:center; grid-column:1/-1;'>This seller hasn't uploaded any products yet.</p>";
            return;
        }

        snap.forEach((docSnap) => {
            const p = docSnap.data();
            const card = document.createElement("div");
            card.className = "product-card";
            
            // আপনার কাঙ্ক্ষিত গ্লাস-ইফেক্ট মিনিমালিস্টিক স্টাইল
            card.style.background = "rgba(255, 255, 255, 0.03)";
            card.style.backdropFilter = "blur(15px)";
            card.style.border = "1px solid rgba(255, 255, 255, 0.1)";
            card.style.borderRadius = "16px";
            card.style.padding = "0";
            card.style.overflow = "hidden";
            card.style.cursor = "pointer";

            card.innerHTML = `
                <div class="product-image" style="width: 100%; height: 85px; overflow: hidden;">
                    <img src="${p.imageUrl || 'https://via.placeholder.com/300'}" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                </div>
                <div class="product-info" style="padding: 8px;">
                    <h3 style="font-size: 11px; color: #ffffff; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${p.title || "No Title"}
                    </h3>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                        <span style="font-weight: 700; color: #fff; font-size: 11px;">৳ ${p.price || 0}</span>
                        <span style="font-size: 9px; color: #ffc107;">⭐ ${p.rating || "4.8"}</span>
                    </div>
                </div>
            `;

            // প্রোডাক্টে ক্লিক করলে ডিটেইলস পেজে নিয়ে যাবে
            card.onclick = () => {
                window.location.href = `product.html?id=${docSnap.id}`;
            };

            sellerProductsContainer.appendChild(card);
        });
    } catch (error) {
        console.error("Error loading products:", error);
        sellerProductsContainer.innerHTML = "<p style='color:red; font-size:13px;'>Error loading products.</p>";
    }
}

// রান অল ফাংশনস
loadSellerProfile();
loadSellerProducts();