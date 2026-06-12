import { auth } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail // ফায়ারবেস পাসওয়ার্ড রিসেট মেথড ইমপোর্ট করা হলো
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

/* =======================
   TOAST
======================= */
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");

  if (!toast) return;

  toast.innerText = message;
  toast.style.opacity = "1";
  toast.style.background =
    type === "error" ? "#dc2626" : "#16a34a";

  setTimeout(() => {
    toast.style.opacity = "0";
  }, 3000);
}

/* =======================
   SIGNUP
======================= */
window.signupUser = async function () {

  const email = document.getElementById("signupPhone").value;
  const password = document.getElementById("signupPassword").value;

  try {
    await createUserWithEmailAndPassword(auth, email, password);

    showToast("Signup Successful");

    setTimeout(() => {
      location.href = "login.html";
    }, 1500);

  } catch (err) {
    showToast(err.message, "error");
  }
};

/* =======================
   LOGIN
======================= */
window.loginUser = async function () {

  const email = document.getElementById("loginPhone").value;
  const password = document.getElementById("loginPassword").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);

    showToast("Login Successful");

    setTimeout(() => {
      location.href = "../index.html";
    }, 1500);

  } catch (err) {
    showToast("Login Failed", "error");
  }
};

/* =======================
   FORGOT PASSWORD (নতুন যোগ করা হয়েছে)
======================= */
window.forgotPassword = async function () {
  // ইউজারের কাছ থেকে প্রম্পট বক্সের মাধ্যমে রেজিস্টার্ড জিমেইল নেওয়া হচ্ছে
  const email = prompt("Please enter your registered email address:");
  
  if (email === null) return; // ইউজার বাতিল বা ক্যানসেল করলে ব্যাক করবে

  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    showToast("Email address cannot be empty", "error");
    return;
  }

  try {
    // ফায়ারবেস অফিশিয়াল রিসেট লিংক জেনারেটর
    await sendPasswordResetEmail(auth, trimmedEmail);
    showToast("Password reset link sent to: " + trimmedEmail);
  } catch (err) {
    showToast("Error: " + err.message, "error");
  }
};

/* =======================
   AUTH STATE (SAFE)
======================= */
onAuthStateChanged(auth, (user) => {

  // শুধু UI system এর জন্য use করো
  const btn = document.getElementById("authBtn");

  if (btn) {
    btn.innerText = user ? "Logout" : "Login";
  }

  window.currentUser = user;
});

/* =======================
   LOGOUT
======================= */
window.authAction = function () {

  if (auth.currentUser) {

    signOut(auth).then(() => {
      showToast("Logged out");
      location.reload();
    });

  } else {
    location.href = "../pages/login.html";
  }
};