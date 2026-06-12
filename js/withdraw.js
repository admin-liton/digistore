import { db, auth } from "./firebase.js";
import { 
    doc, 
    getDoc, 
    updateDoc, 
    addDoc, 
    collection, 
    query, 
    where, 
    getDocs 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

let currentUser = null;
let baseBalance = 0;   // সরাসরি ফায়ারবেস থেকে এভেলেবেল ব্যালেন্স

// =====================================
// AUTH STATE LISTENER
// =====================================
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }
    currentUser = user;
    await initWithdrawPage();
});

// =====================================
// INITIALIZE WITHDRAW PAGE
// =====================================
async function initWithdrawPage() {
    try {
        // ১. ইউজারের মূল ব্যালেন্স সরাসরি ফায়ারবেস থেকে লোড করা
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
            baseBalance = Number(userSnap.data().balance || 0);
        }

        // এভেলেবেল ব্যালেন্স সরাসরি ডাটাবেসের ব্যালেন্স প্রদর্শন করছে (ডাবল-কাউন্টিং ছাড়া)
        document.getElementById("userBalance").innerText = `৳ ${baseBalance}`;

        // ২. উইথড্র হিস্ট্রি রেন্ডার করা
        await loadWithdrawalHistory();

    } catch (err) {
        console.error("Error initializing withdraw page:", err);
    }
}

// =====================================
// REQUEST WITHDRAW (ব্যালেন্স কাটার লজিকসহ)
// =====================================
document.getElementById("withdrawBtn").addEventListener("click", async () => {
    if (!currentUser) return;

    const amountInput = document.getElementById("amount");
    const methodSelect = document.getElementById("withdrawMethod");
    const accountInput = document.getElementById("accountInput");

    const amount = Number(amountInput.value);
    const method = methodSelect.value;
    const accountInfo = accountInput.value.trim();

    if (!amount || amount <= 0) {
        alert("Please enter a valid withdrawal amount!");
        return;
    }

    if (amount > baseBalance) {
        alert(`Insufficient balance! Your available balance is ৳ ${baseBalance}`);
        return;
    }

    if (!accountInfo) {
        alert("Please enter your account number or wallet address!");
        return;
    }

    const confirmWithdraw = confirm(`Are you sure you want to withdraw ৳ ${amount} via ${method}?`);
    if (!confirmWithdraw) return;

    const withdrawBtn = document.getElementById("withdrawBtn");
    withdrawBtn.innerText = "Processing...";
    withdrawBtn.disabled = true;

    try {
        // ১. ফায়ারবেস ব্যালেন্স থেকে সরাসরি টাকা কেটে নেওয়া হচ্ছে
        const userRef = doc(db, "users", currentUser.uid);
        const newBaseBalance = baseBalance - amount;
        await updateDoc(userRef, { balance: newBaseBalance });

        // ২. ফায়ারবেসের withdrawals কালেকশনে রিকোয়েস্ট জমা দেওয়া হচ্ছে
        await addDoc(collection(db, "withdrawals"), {
            userId: currentUser.uid,
            userEmail: currentUser.email,
            amount: amount,
            method: method,
            account: accountInfo,
            status: "pending", 
            createdAt: Date.now()
        });

        alert("Withdrawal request submitted successfully! Your balance has been updated.");
        location.reload(); 

    } catch (err) {
        console.error("Withdraw Error:", err);
        alert("Withdrawal request failed: " + err.message);
    } finally {
        withdrawBtn.innerText = "Request Withdraw";
        withdrawBtn.disabled = false;
    }
});

// =====================================
// LOAD WITHDRAWAL HISTORY (LIVE STATUS)
// =====================================
async function loadWithdrawalHistory() {
    const historyDiv = document.getElementById("withdrawHistory");
    if (!historyDiv) return;

    try {
        const q = query(
            collection(db, "withdrawals"),
            where("userId", "==", currentUser.uid)
        );
        const snap = await getDocs(q);

        historyDiv.innerHTML = "";
        if (snap.empty) {
            historyDiv.innerHTML = "<p style='color:#94A3B8; font-size:13px; text-align:center;'>No withdrawal history found.</p>";
            return;
        }

        // হিস্ট্রি ডেট অনুযায়ী সাজানো (সবচেয়ে নতুন রিকোয়েস্ট উপরে থাকবে)
        const docsList = [];
        snap.forEach(doc => docsList.push({ id: doc.id, ...doc.data() }));
        docsList.sort((a, b) => b.createdAt - a.createdAt);

        docsList.forEach((data) => {
            let statusColor = "#F59E0B"; // Pending (Orange)
            let statusText = "PENDING";

            if (data.status === "completed" || data.status === "approved" || data.status === "successful" || data.status === "success") {
                statusColor = "#4ADE80"; // Completed (Green)
                statusText = "COMPLETED";
            } else if (data.status === "rejected" || data.status === "failed") {
                statusColor = "#EF4444"; // Rejected (Red)
                statusText = "REJECTED";
            }

            historyDiv.innerHTML += `
                <div style="background:#111827; padding:12px; border-radius:10px; margin-bottom:8px; border:1px solid rgba(255,255,255,0.05);">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-size:14px; color:white; font-weight:600;">৳ ${data.amount}</span>
                        <span style="font-size:11px; color:${statusColor}; font-weight:700; letter-spacing:0.5px;">${statusText}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; font-size:11px; color:#94A3B8;">
                        <span>Method: ${data.method}</span>
                        <span style="max-width: 60%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Info: ${data.account}</span>
                    </div>
                </div>
            `;
        });

    } catch (err) {
        console.error("Error loading history:", err);
        historyDiv.innerHTML = "<p style='color:red; font-size:13px;'>Error loading history.</p>";
    }
}