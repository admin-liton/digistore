import { db, auth } from "./firebase.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

document.getElementById("depositBtn").addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) { alert("Please login!"); return; }

    const amount = document.getElementById("amount").value;
    const method = document.getElementById("method").value;
    const trxId = document.getElementById("trxId").value;

    if (!amount || !trxId) { alert("Please fill all fields"); return; }

    try {
        await addDoc(collection(db, "deposits"), {
            userId: user.uid,
            userEmail: user.email,
            amount: Number(amount),
            method: method,
            trxId: trxId,
            status: "pending", // এটি অ্যাডমিন এপ্রুভ করবে
            createdAt: serverTimestamp()
        });
        
        alert("Deposit submitted! Admin will verify your transaction shortly.");
        window.location.href = "../index.html";
    } catch (error) {
        alert("Error: " + error.message);
    }
});