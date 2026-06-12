import { auth, db } from "./firebase.js";
import { onAuthStateChanged, updateProfile, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let currentUser = null;

// =====================================
// AUTH STATE LISTENER & DATA PRE-LOAD
// =====================================
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }
    currentUser = user;

    // ইনপুট বক্সে ইউজারের বর্তমান নাম লোড করা
    try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
            document.getElementById("userName").value = userSnap.data().name || user.displayName || "";
        } else {
            document.getElementById("userName").value = user.displayName || "";
        }
    } catch (e) {
        console.error("Error loading user name:", e);
        document.getElementById("userName").value = user.displayName || "";
    }
});

// =====================================
// ১. প্রোফাইল নাম আপডেট লজিক
// =====================================
document.getElementById("updateNameBtn").addEventListener("click", async () => {
    if (!currentUser) return;

    const newName = document.getElementById("userName").value.trim();
    if (!newName) {
        alert("Please enter a name first!");
        return;
    }

    const updateNameBtn = document.getElementById("updateNameBtn");
    updateNameBtn.innerText = "Updating...";
    updateNameBtn.disabled = true;

    try {
        // ক) ফায়ারবেস অথেনটিকেশনে নাম আপডেট
        await updateProfile(currentUser, {
            displayName: newName
        });

        // খ) ফায়ারস্টোর ডাটাবেসে 'users' ডকুমেন্টে নাম আপডেট (যাতে ড্যাশবোর্ড ও প্রোফাইলে আপডেট হয়)
        const userRef = doc(db, "users", currentUser.uid);
        await updateDoc(userRef, {
            name: newName
        });

        alert("Profile Name Updated Successfully!");
    } catch (err) {
        console.error("Error updating profile:", err);
        alert("Failed to update name: " + err.message);
    } finally {
        updateNameBtn.innerText = "Update Name";
        updateNameBtn.disabled = false;
    }
});

// =====================================
// ২. ফায়ারবেস পাসওয়ার্ড রিসেট লিংক সেন্ডার লজিক
// =====================================
document.getElementById("resetPasswordBtn").addEventListener("click", async () => {
    if (!currentUser) return;

    const email = currentUser.email;
    if (!email) {
        alert("User email not found!");
        return;
    }

    const confirmReset = confirm(`Are you sure you want to send a password reset link to ${email}?`);
    if (!confirmReset) return;

    const resetPasswordBtn = document.getElementById("resetPasswordBtn");
    resetPasswordBtn.innerText = "Sending Link...";
    resetPasswordBtn.disabled = true;

    try {
        // ফায়ারবেস পাসওয়ার্ড রিসেট ইমেইল এপিআই কল করা হচ্ছে
        await sendPasswordResetEmail(auth, email);
        alert(`Password reset link sent successfully! Please check your email inbox (and spam folder) at: ${email}`);
    } catch (err) {
        console.error("Error sending password reset email:", err);
        alert("Failed to send reset link: " + err.message);
    } finally {
        resetPasswordBtn.innerText = "Change Password";
        resetPasswordBtn.disabled = false;
    }
});