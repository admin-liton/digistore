import { db, auth } from "./firebase.js";
import { 
    collection, 
    addDoc, 
    doc, 
    getDoc 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

window.uploadProduct = async function () {
    const user = auth.currentUser;
    if (!user) {
        alert("Login required");
        return;
    }

    const title = document.getElementById("title").value.trim();
    const description = document.getElementById("description").value.trim();
    const price = Number(document.getElementById("price").value);
    const category = document.getElementById("category").value;
    const image = document.getElementById("imageInput").files[0];
    const file = document.getElementById("fileInput").files[0];

    if (!title || !description || !price || !category || !image || !file) {
        alert("Fill all fields");
        return;
    }

    try {
        // ১. সেলারের প্রোফাইল থেকে নাম খুঁজে নেওয়া
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        
        // যদি ডাটাবেসে নাম থাকে তবে সেটা নিবে, না থাকলে ডিফল্ট "DigiStore Seller"
        const sellerName = userSnap.exists() ? (userSnap.data().name || "DigiStore Seller") : "DigiStore Seller";

        // ২. IMAGE UPLOAD
        const imgForm = new FormData();
        imgForm.append("file", image);
        imgForm.append("upload_preset", "digistore_upload");

        const imgRes = await fetch("https://api.cloudinary.com/v1_1/dmvunihis/image/upload", {
            method: "POST",
            body: imgForm
        });
        const imgData = await imgRes.json();
        if (!imgData.secure_url) throw new Error("Image upload failed");

        // ৩. FILE UPLOAD
        const fileForm = new FormData();
        fileForm.append("file", file);
        fileForm.append("upload_preset", "digistore_upload");

        const fileRes = await fetch("https://api.cloudinary.com/v1_1/dmvunihis/raw/upload", {
            method: "POST",
            body: fileForm
        });
        const fileData = await fileRes.json();
        if (!fileData.secure_url) throw new Error("File upload failed");

        // ৪. SAVE TO FIREBASE
        await addDoc(collection(db, "products"), {
            title,
            description,
            price,
            category,
            imageUrl: imgData.secure_url,
            fileUrl: fileData.secure_url,
            uid: user.uid,
            sellerId: user.uid,
            sellerName: sellerName, // এখন ডাটাবেস থেকে আসা নাম সেভ হবে
            createdAt: Date.now()
        });

        alert("Product Uploaded Successfully!");
        window.location.href = "my-products.html"; // আপলোডের পর মাই প্রোডাক্টস পেজে রিডাইরেক্ট

    } catch (err) {
        console.error("UPLOAD ERROR:", err);
        alert(err.message || "Upload failed");
    }
};