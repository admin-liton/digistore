import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("Profile JS Started");

// =====================================
// LOAD PROFILE & MAIN LOGIC
// =====================================
onAuthStateChanged(auth, async (user) => {
  console.log("Auth state changed:", user);

  if (!user) {
    console.log("No user → redirect login");
    window.location.href = "../pages/login.html";
    return;
  }

  try {
    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      console.log("No user document found in Firestore");
      return;
    }

    const data = snap.data();

    // PROFILE INFO
    document.getElementById("name").innerText = data.name || "No Name";
    document.getElementById("email").innerText = data.email || "No Email";

    // PROFILE PHOTO
    if (data.photo) {
      document.getElementById("photo").src = data.photo;
    }

    // ব্যালেন্স সরাসরি ফায়ারবেস থেকে দেখাচ্ছে (ডাবল-কাউন্টিং দূর করা হয়েছে)
    const currentBalance = Number(data.balance || 0);
    const balanceElement = document.getElementById("balance");
    if (balanceElement) {
        balanceElement.innerText = currentBalance;
    }

    // বায়ার অর্ডার কাউন্ট এবং উইশলিস্ট কাউন্ট লোড
    await loadProfileCounts(user.uid);

    console.log("Profile Loaded Successfully");

  } catch (err) {
    console.error("Profile error:", err);
  }
});

// =====================================
// LOAD PROFILE COUNTS (ORDERS & WISHLIST)
// =====================================
async function loadProfileCounts(uid) {
  try {
    // ১. বায়ার অর্ডার কাউন্ট গণনা করা (orders কালেকশন থেকে যেখানে buyerId == uid)
    const buyerOrdersQuery = query(
      collection(db, "orders"),
      where("buyerId", "==", uid)
    );
    const buyerOrdersSnap = await getDocs(buyerOrdersQuery);
    const orderCountElement = document.getElementById("orderCount");
    if (orderCountElement) {
      orderCountElement.innerText = buyerOrdersSnap.size;
    }

    // ২. উইশলিস্ট কাউন্ট গণনা করা (wishlist কালেকশন থেকে যেখানে userId == uid)
    const wishlistQuery = query(
      collection(db, "wishlist"),
      where("userId", "==", uid)
    );
    const wishlistSnap = await getDocs(wishlistQuery);
    const wishlistCountElement = document.getElementById("wishlistCount");
    if (wishlistCountElement) {
      wishlistCountElement.innerText = wishlistSnap.size;
    }

  } catch (err) {
    console.error("Error loading profile counts:", err);
  }
}

// =====================================
// UPLOAD PROFILE PHOTO (Cloudinary)
// =====================================
window.uploadProfilePhoto = async function() {
  const file = document.getElementById("photoInput").files[0];

  if (!file) {
    alert("Select image first");
    return;
  }

  try {
    const user = auth.currentUser;

    if (!user) {
      alert("Login required");
      return;
    }

    // FORM DATA
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "digistore_upload");

    // CLOUDINARY UPLOAD
    const response = await fetch(
      "https://api.cloudinary.com/v1_1/dmvunihis/image/upload",
      {
        method: "POST",
        body: formData
      }
    );

    const result = await response.json();
    console.log(result);

    if (!result.secure_url) {
      alert("Cloudinary upload failed");
      return;
    }

    const imageUrl = result.secure_url;

    // SAVE FIRESTORE
    await updateDoc(
      doc(db, "users", user.uid),
      {
        photo: imageUrl
      }
    );

    // UPDATE UI
    document.getElementById("photo").src = imageUrl;
    alert("Profile photo updated");

  } catch (err) {
    console.log(err);
    alert("Upload failed");
  }
}

// AUTO UPLOAD WHEN IMAGE SELECTED
const photoInput = document.getElementById("photoInput");
if (photoInput) {
  photoInput.addEventListener("change", () => {
    uploadProfilePhoto();
  });
}