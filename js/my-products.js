import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
  updateDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const grid = document.getElementById("productGrid");
let currentEditId = null;
let currentProductData = null;
let selectedFile = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "../pages/login.html";
    return;
  }

  loadUserProducts(user.uid);
});

// =====================================
// LOAD USER PRODUCTS
// =====================================
async function loadUserProducts(uid) {
  try {
    const q = query(
      collection(db, "products"),
      where("uid", "==", uid)
    );

    const snap = await getDocs(q);
    grid.innerHTML = "";

    // কাউন্ট আপডেট করা
    const countElement = document.getElementById("count");
    if (countElement) {
      countElement.innerText = snap.size;
    }

    if (snap.empty) {
      grid.innerHTML = "<p style='color:white;text-align:center;width:100%;grid-column:1/-1;'>No products found</p>";
      return;
    }

    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const card = document.createElement("div");
      card.className = "product-card";

      // আপনার অরিজিনাল মডিউল ডিজাইনের সাথে মিল রেখে কার্ড
      card.innerHTML = `
        <div class="product-image" style="width:100%; height:150px; overflow:hidden; border-radius:10px;">
          <img src="${d.imageUrl}" style="width:100%; height:100%; object-fit:cover;">
        </div>
        <div class="product-info" style="padding:10px 0;">
          <h3 style="font-size:14px; color:white; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:5px;">${d.title}</h3>
          <p style="color:#A855F7; font-weight:600; margin-bottom:10px;">৳ ${d.price}</p>
          
          <div style="display:flex; gap:8px;">
            <button onclick="openEditModal('${docSnap.id}', ${JSON.stringify(d).replace(/"/g, '&quot;')})"
              style="flex:1; background:#7C3AED; color:white; border:none; padding:8px; border-radius:8px; cursor:pointer; font-size:12px; font-weight:500;">
              Edit
            </button>
            <button onclick="deleteProduct('${docSnap.id}')"
              style="flex:1; background:red; color:white; border:none; padding:8px; border-radius:8px; cursor:pointer; font-size:12px; font-weight:500;">
              Delete
            </button>
          </div>
        </div>
      `;

      grid.appendChild(card);
    });
  } catch (err) {
    console.error("Error loading products: ", err);
  }
}

// =====================================
// OPEN EDIT MODAL
// =====================================
window.openEditModal = function (id, productData) {
  currentEditId = id;
  currentProductData = productData;
  selectedFile = null;

  // ইনপুট ফিল্ডগুলোতে ডাটা লোড করা
  document.getElementById("editTitle").value = productData.title || "";
  document.getElementById("editPrice").value = productData.price || 0;
  document.getElementById("editDesc").value = productData.description || "";
  
  // ইমেজ প্রিভিউ সেট করা
  const preview = document.getElementById("editImagePreview");
  if (preview) {
    preview.src = productData.imageUrl || "https://via.placeholder.com/300";
  }

  // মডাল শো করা
  document.getElementById("editModal").style.display = "flex";
};

// =====================================
// CLOSE MODAL
// =====================================
window.closeModal = function () {
  document.getElementById("editModal").style.display = "none";
  currentEditId = null;
  currentProductData = null;
  selectedFile = null;
};

// =====================================
// IMAGE SELECT & PREVIEW
// =====================================
document.getElementById("editImageInput").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (file) {
    selectedFile = file;
    // তাৎক্ষণিক প্রিভিউ দেখানোর জন্য
    const reader = new FileReader();
    reader.onload = function (event) {
      document.getElementById("editImagePreview").src = event.target.result;
    };
    reader.readAsDataURL(file);
  }
});

// =====================================
// UPDATE PRODUCT
// =====================================
window.updateProduct = async function () {
  if (!currentEditId) return;

  const title = document.getElementById("editTitle").value.trim();
  const price = Number(document.getElementById("editPrice").value);
  const description = document.getElementById("editDesc").value.trim();

  if (!title || !price || !description) {
    alert("Please fill all fields");
    return;
  }

  const updateBtn = document.querySelector("#editModal button[onclick='updateProduct()']");
  if (updateBtn) {
    updateBtn.innerText = "Updating...";
    updateBtn.disabled = true;
  }

  try {
    let imageUrl = currentProductData.imageUrl;

    // নতুন ইমেজ সিলেক্ট করা হয়ে থাকলে সেটি Cloudinary-তে আপলোড করা হবে
    if (selectedFile) {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("upload_preset", "digistore_upload");

      const response = await fetch(
        "https://api.cloudinary.com/v1_1/dmvunihis/image/upload",
        {
          method: "POST",
          body: formData
        }
      );

      const result = await response.json();

      if (!result.secure_url) {
        throw new Error("Image upload to Cloudinary failed.");
      }
      imageUrl = result.secure_url;
    }

    // ফায়ারবেস আপডেট লজিক
    const productRef = doc(db, "products", currentEditId);
    await updateDoc(productRef, {
      title: title,
      price: price,
      description: description,
      imageUrl: imageUrl
    });

    alert("Product updated successfully!");
    closeModal();
    location.reload();

  } catch (err) {
    console.error("Update Error:", err);
    alert("Update failed: " + err.message);
  } finally {
    if (updateBtn) {
      updateBtn.innerText = "Update Product";
      updateBtn.disabled = false;
    }
  }
};

// =====================================
// DELETE PRODUCT
// =====================================
window.deleteProduct = async function (id) {
  const confirmDelete = confirm("Are you sure you want to delete this product?");
  if (!confirmDelete) return;

  try {
    await deleteDoc(doc(db, "products", id));
    alert("Deleted successfully!");
    location.reload();
  } catch (err) {
    console.error("Delete Error:", err);
    alert("Delete failed.");
  }
};