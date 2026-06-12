import { db, auth } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const ordersContainer = document.getElementById("ordersContainer");

// =====================================
// AUTH STATE TRACKING
// =====================================
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    // ন্যাভবারের কার্ট সংখ্যা লাইভ আপডেট
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const cartCountElement = document.querySelector(".cart-btn span");
    if (cartCountElement) {
        cartCountElement.innerText = cart.length;
    }

    // বায়ারের কেনা অর্ডারগুলো লোড করা
    await loadUserOrders(user.uid);
});

// =====================================
// LOAD USER PURCHASED ORDERS
// =====================================
async function loadUserOrders(uid) {
    if (!ordersContainer) return;

    try {
        const q = query(
            collection(db, "orders"),
            where("buyerId", "==", uid)
        );
        const snap = await getDocs(q);

        ordersContainer.innerHTML = "";

        if (snap.empty) {
            ordersContainer.innerHTML = `
                <div style="text-align:center; padding: 40px 20px; color:#94A3B8;">
                    <p style="font-size:15px; margin:0;">You haven't ordered any digital products yet.</p>
                    <button onclick="location.href='explore.html'" style="margin-top:15px; padding:10px 20px; background:linear-gradient(145deg, #7C3AED, #9333EA); color:white; border:none; border-radius:10px; cursor:pointer; font-weight:500;">Browse Products</button>
                </div>
            `;
            return;
        }

        // ক্লায়েন্ট-সাইড সর্টিং এরর এড়ানোর জন্য অ্যারে তৈরি করা
        const ordersList = [];
        snap.forEach((docSnap) => {
            ordersList.push({ id: docSnap.id, ...docSnap.data() });
        });

        // সবচেয়ে নতুন অর্ডারটি সবার উপরে দেখানোর লজিক
        ordersList.sort((a, b) => {
            const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : (a.createdAt || 0);
            const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : (b.createdAt || 0);
            return timeB - timeA;
        });

        // কার্ড রেন্ডার করা
        ordersList.forEach((order) => {
            const card = document.createElement("div");
            card.className = "order-item-card"; 
            
            card.style.background = "#111827";
            card.style.padding = "14px";
            card.style.borderRadius = "16px";
            card.style.display = "flex";
            card.style.alignItems = "center";
            card.style.gap = "12px";
            card.style.marginBottom = "12px";
            card.style.border = "1px solid rgba(255, 255, 255, 0.04)";

            const img = order.imageUrl || "https://via.placeholder.com/80";
            const fileUrl = order.fileUrl || "";

            card.innerHTML = `
                <img src="${img}" style="width:70px; height:70px; object-fit:cover; border-radius:12px; border: 1px solid rgba(255, 255, 255, 0.05);">
                <div style="flex:1; overflow:hidden;">
                    <h3 style="color:white; font-size:14px; margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${order.productTitle || "No Title"}
                    </h3>
                    <p style="color:#A855F7; font-weight:600; font-size:13px; margin:4px 0 0 0;">৳ ${order.price || 0}</p>
                    <span style="font-size:9px; color:#4ADE80; background:rgba(74,222,128,0.1); padding:2px 8px; border-radius:12px; display:inline-block; margin-top:6px; font-weight:600;">PURCHASED</span>
                </div>
                <!-- বাটন সেকশন (ডাউনলোড এবং ডিলিট) -->
                <div style="display:flex; flex-direction:column; gap:6px; align-items:flex-end;">
                    ${fileUrl ? 
                        `<button onclick="window.open('${fileUrl}', '_blank')" style="background:linear-gradient(135deg, #7C3AED, #9333EA); color:white; border:none; padding:8px 12px; border-radius:8px; cursor:pointer; font-size:11px; font-weight:600; box-shadow: 0 4px 10px rgba(124, 58, 237, 0.2);">Download</button>` 
                        : 
                        `<button style="background:#1E293B; color:#94A3B8; border:none; padding:8px 12px; border-radius:8px; cursor:not-allowed; font-size:11px;" disabled>N/A</button>`
                    }
                    <button onclick="deleteOrder('${order.id}')" style="background:#EF4444; color:white; border:none; padding:6px 10px; border-radius:8px; cursor:pointer; font-size:10px; font-weight:600;">
                        Delete
                    </button>
                </div>
            `;

            ordersContainer.appendChild(card);
        });

    } catch (err) {
        console.error("Error loading purchased orders:", err);
        ordersContainer.innerHTML = "<p style='color:red; text-align:center;'>Failed to load orders. Please refresh the page.</p>";
    }
}

// =====================================
// DELETE ORDER FROM BUYER LIST
// =====================================
window.deleteOrder = async function(id) {
    const confirmDelete = confirm("Are you sure you want to delete this order from your list?");
    if (!confirmDelete) return;

    try {
        await deleteDoc(doc(db, "orders", id));
        alert("Order deleted successfully!");
        location.reload(); // পেজ রিলোড দিয়ে রিয়েল-টাইমে আপডেট করা
    } catch (err) {
        console.error("Error deleting order:", err);
        alert("Delete failed: " + err.message);
    }
};