import { db, auth } from "./firebase.js";
import { 
    doc, 
    getDoc, 
    addDoc, 
    collection 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

let currentUser = null;

// =====================================
// AUTH STATE LISTENER
// =====================================
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }
    currentUser = user;
    
    // পেজ লোড হওয়ার সাথে সাথে অ্যাডমিন প্যানেল থেকে লাইভ পেমেন্ট অ্যাকাউন্ট লোড হবে
    await loadPaymentInfo();
});

// =====================================
// ১. ফায়ারবেস থেকে লাইভ পেমেন্ট অ্যাকাউন্ট লোড করা
// =====================================
async function loadPaymentInfo() {
    try {
        const settingsRef = doc(db, "settings", "payment_methods");
        const snap = await getDoc(settingsRef);
        
        if (snap.exists()) {
            const data = snap.data();
            
            // আইডিগুলোর ভেতর লাইভ ডাটা পুশ করা হচ্ছে
            document.getElementById("depositUsdtAddress").innerText = data.usdt || "Not Configured";
            document.getElementById("depositBkashNumber").innerText = data.bkash || "Not Configured";
            document.getElementById("depositNagadNumber").innerText = data.nagad || "Not Configured";
        } else {
            // যদি ডাটাবেসে কোনো সেটিংস না থাকে
            document.getElementById("depositUsdtAddress").innerText = "Not Configured";
            document.getElementById("depositBkashNumber").innerText = "Not Configured";
            document.getElementById("depositNagadNumber").innerText = "Not Configured";
        }
    } catch (err) {
        console.error("Error loading payment info from database:", err);
    }
}

// =====================================
// ২. ডিপোজিট রিকোয়েস্ট সাবমিট করা
// =====================================
document.getElementById("depositBtn").addEventListener("click", async () => {
    if (!currentUser) {
        alert("Please login first!");
        return;
    }

    const amountInput = document.getElementById("amount");
    const methodSelect = document.getElementById("method");
    const trxIdInput = document.getElementById("trxId");

    const amount = Number(amountInput.value);
    const method = methodSelect.value;
    const trxId = trxIdInput.value.trim();

    if (!amount || amount <= 0) {
        alert("Please enter a valid deposit amount!");
        return;
    }

    if (!trxId) {
        alert("Please enter your Transaction ID or Hash!");
        return;
    }

    const confirmDeposit = confirm(`Are you sure you want to submit a deposit request of ৳ ${amount} via ${method}?`);
    if (!confirmDeposit) return;

    const depositBtn = document.getElementById("depositBtn");
    depositBtn.innerText = "Submitting Request...";
    depositBtn.disabled = true;

    try {
        // ফায়ারবেসে ডিপোজিট ডাটা পাঠানো হচ্ছে
        await addDoc(collection(db, "deposits"), {
            userId: currentUser.uid,
            userEmail: currentUser.email, // এডমিনের দেখার সুবিধার জন্য ইমেইল ট্র্যাক করা হচ্ছে
            amount: amount,
            method: method,
            trxId: trxId,
            status: "pending", // প্রাথমিক স্ট্যাটাস পেন্ডিং থাকবে
            createdAt: Date.now()
        });

        alert("Deposit request submitted successfully! Please wait for admin approval.");
        window.location.href = "../index.html"; // হোমপেজে রিডাইরেক্ট

    } catch (error) {
        console.error("Deposit Submission Error:", error);
        alert("Failed to submit request: " + error.message);
    } finally {
        depositBtn.innerText = "Submit Request";
        depositBtn.disabled = false;
    }
});