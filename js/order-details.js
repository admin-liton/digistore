import { auth, db } from "./firebase.js";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const container = document.getElementById("orderContainer");

const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get("id");

// DOWNLOAD FUNCTION
function downloadFile(url, title){

  const a = document.createElement("a");
  a.href = url;
  a.download = title + ".zip";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

auth.onAuthStateChanged(async (user) => {

  if(!user){
    container.innerHTML = "<p style='color:red'>Please login first</p>";
    return;
  }

  if(!productId){
    container.innerHTML = "<p style='color:red'>Invalid product</p>";
    return;
  }

  try {

    // PRODUCT LOAD
    const productRef = doc(db, "products", productId);
    const productSnap = await getDoc(productRef);

    if(!productSnap.exists()){
      container.innerHTML = "<p>Product not found</p>";
      return;
    }

    const product = productSnap.data();

    // ORDER CHECK
    const q = query(
      collection(db, "orders"),
      where("productId", "==", productId),
      where("buyerId", "==", user.uid),
      where("status", "==", "paid")
    );

    const orderSnap = await getDocs(q);

    let html = `
      <div class="order-card">
        <img src="${product.imageUrl}">
        <h2>${product.title}</h2>
        <p>${product.description}</p>
        <p><b>Price:</b> ${product.price}</p>
    `;

    if(!orderSnap.empty){
      html += `<button id="downloadBtn">📥 Download Now</button>`;
    } else {
      html += `<p style="color:red">❌ You have not purchased this product</p>`;
    }

    html += `</div>`;

    container.innerHTML = html;

    // DOWNLOAD CLICK
    const btn = document.getElementById("downloadBtn");

    if(btn){
      btn.addEventListener("click", () => {
        downloadFile(product.fileUrl, product.title);
      });
    }

  } catch (err) {
    console.log(err);
    container.innerHTML = "<p>Error loading product</p>";
  }

});