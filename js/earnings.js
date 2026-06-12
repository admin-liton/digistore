import { db, auth } from "./firebase.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

onAuthStateChanged(auth, async (user) => {
    if (!user) { window.location.href = "login.html"; return; }

    const historyDiv = document.getElementById("earningsHistory");
    const totalElement = document.getElementById("totalEarnings");
    const productsDiv = document.getElementById("myProductsList");

    try {
        // ১. আর্নিংস লোড করা
        const orderQ = query(collection(db, "orders"), where("sellerId", "==", user.uid));
        const orderSnap = await getDocs(orderQ);
        
        let total = 0;
        historyDiv.innerHTML = "";
        orderSnap.forEach(doc => {
            const data = doc.data();
            total += Number(data.price || 0);
            historyDiv.innerHTML += `
                <div class="history-item">
                    <span style="color:white; font-size:14px;">${data.productTitle}</span>
                    <span style="color: #4ADE80; font-weight:600;">+ ৳ ${data.price}</span>
                </div>
            `;
        });
        totalElement.innerText = `৳ ${total}`;
        if(orderSnap.empty) historyDiv.innerHTML = "<p style='color:#94A3B8; text-align:center;'>No earnings yet.</p>";

        // ২. প্রোডাক্টস লোড করা
        const prodQ = query(collection(db, "products"), where("uid", "==", user.uid));
        const prodSnap = await getDocs(prodQ);
        
        productsDiv.innerHTML = "";
        if(prodSnap.empty) productsDiv.innerHTML = "<p style='color:#94A3B8; text-align:center;'>No products uploaded.</p>";
        
        prodSnap.forEach(doc => {
            const p = doc.data();
            productsDiv.innerHTML += `
                <div style="background:#111827; padding:12px; border-radius:12px; display:flex; align-items:center; gap:12px; border:1px solid rgba(255,255,255,0.05);">
                    <img src="${p.imageUrl}" style="width:50px; height:50px; border-radius:8px; object-fit:cover;">
                    <div>
                        <h4 style="margin:0; font-size:14px; color:white;">${p.title}</h4>
                        <p style="margin:0; font-size:12px; color:#A855F7;">৳ ${p.price}</p>
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error("Error loading data:", error);
    }
});