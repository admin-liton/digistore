import { db, auth } from "./firebase.js";

import {
    doc,
    getDoc,
    addDoc,
    collection,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

window.buyProduct = async function (product) {

    try {

        console.log("BUY PRODUCT:", product);

        const user = auth.currentUser;

        if (!user) {
            alert("Please login first");
            return;
        }

        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            alert("User account not found");
            return;
        }

        const balance = Number(userSnap.data().balance || 0);
        const price = Number(product.price || 0);

        if (balance < price) {
            alert("Insufficient balance");
            return;
        }

        await updateDoc(userRef, {
            balance: balance - price
        });

        console.log("FILE URL:", product.fileUrl);

        await addDoc(collection(db, "orders"), {

            productId: product.id || "",
            buyerId: user.uid,
            sellerId: product.uid || "",

            productTitle: product.title || "",
            imageUrl: product.imageUrl || "",

            fileUrl: product.fileUrl || "",

            price: price,
            status: "paid",
            createdAt: Date.now()
        });

        alert("Purchase successful!");
        window.location.href = "orders.html";

    } catch (err) {
        console.error(err);
        alert("Purchase failed");
    }
};