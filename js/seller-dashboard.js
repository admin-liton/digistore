import { db, auth } from "./firebase.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    // ১. অর্ডারের ডাটা আনা
    const orderQuery = query(collection(db, "orders"), where("sellerId", "==", user.uid));
    const orderSnap = await getDocs(orderQuery);
    
    let totalEarnings = 0;
    let ordersCount = 0;
    const ordersList = document.getElementById("ordersList");
    ordersList.innerHTML = "";

    orderSnap.forEach((doc) => {
        const order = doc.data();
        totalEarnings += Number(order.price);
        ordersCount++;
        ordersList.innerHTML += `
            <div style="background:#111827; padding:10px; margin-bottom:10px; border-radius:10px; display:flex; justify-content:space-between;">
                <span>${order.productTitle}</span>
                <span style="color:#A855F7;">৳ ${order.price}</span>
            </div>
        `;
    });

    document.getElementById("totalEarnings").innerText = `৳${totalEarnings}`;
    document.getElementById("totalOrders").innerText = ordersCount;

    // ২. সেলারের নিজের প্রোডাক্টগুলো লোড করা
    const productQuery = query(collection(db, "products"), where("uid", "==", user.uid));
    const productSnap = await getDocs(productQuery);
    const myProductsList = document.getElementById("myProductsList");
    myProductsList.innerHTML = "";

    productSnap.forEach((doc) => {
        const p = doc.data();
        myProductsList.innerHTML += `
            <div style="background:#111827; padding:12px; border-radius:12px; display:flex; align-items:center; gap:10px;">
                <img src="${p.imageUrl}" style="width:50px; height:50px; border-radius:8px; object-fit:cover;">
                <div>
                    <h4 style="font-size:13px; margin:0;">${p.title}</h4>
                    <p style="font-size:12px; color:#94A3B8; margin:0;">Price: ৳ ${p.price}</p>
                </div>
            </div>
        `;
    });
});