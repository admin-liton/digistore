import { auth, db } from "./firebase.js";

import {
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const container = document.getElementById("downloadContainer");

// =========================
// LOAD ORDERS (ONLY USER)
// =========================
async function loadDownloads() {

  const user = auth.currentUser;

  if (!user) {
    alert("Login required");
    window.location.href = "../pages/login.html";
    return;
  }

  const q = query(
    collection(db, "orders"),
    where("buyerId", "==", user.uid)
  );

  const snap = await getDocs(q);

  container.innerHTML = "";

  snap.forEach((doc) => {

    const d = doc.data();

    container.innerHTML += `
      <div class="card">

        <h3>${d.productTitle || "No Title"}</h3>
        <p>Price: ৳${d.price}</p>

        <button class="btn"
          onclick="downloadFile('${d.fileUrl}')">
          Download
        </button>

      </div>
    `;
  });

}

// =========================
// DOWNLOAD FUNCTION
// =========================
window.downloadFile = function(url){

  if(!url){
    alert("File not found");
    return;
  }

  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.download = "product-file";

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

// AUTH CHECK
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

onAuthStateChanged(auth, (user) => {
  if (user) {
    loadDownloads();
  } else {
    window.location.href = "../pages/login.html";
  }
});