import { db, auth } from "./firebase.js";
import { 
    doc, 
    getDoc, 
    updateDoc, 
    addDoc, 
    collection, 
    query, 
    where, 
    getDocs,
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const selectAllCheckbox = document.getElementById("selectAllCheckbox");
let currentUser = null;

// =====================================
// AUTH STATE TRACKING
// =====================================
onAuthStateChanged(auth, (user) => {
    currentUser = user;
});

// =====================================
// ১. কার্ট আইটেম রেন্ডার ফাংশন
// =====================================
function renderCart() {
    const cartList = document.getElementById("cartList");
    if (!cartList) return;

    const cart = JSON.parse(localStorage.getItem("cart")) || [];

    // ন্যাভবারের কার্ট সংখ্যা লাইভ আপডেট
    const cartCountElement = document.querySelector(".cart-btn span");
    if (cartCountElement) {
        cartCountElement.innerText = cart.length;
    }

    if (cart.length === 0) {
        cartList.innerHTML = "<p style='color:#94A3B8; text-align:center;'>Your cart is empty.</p>";
        document.getElementById("cartTotal").innerText = "৳ 0";
        if (selectAllCheckbox) selectAllCheckbox.checked = false;
        return;
    }

    cartList.innerHTML = "";
    cart.forEach((item, index) => {
        cartList.innerHTML += `
            <div class="cart-item">
                <input type="checkbox" class="cart-checkbox" data-index="${index}" data-price="${item.price}" checked onchange="updateSelectedTotal()" style="width: 18px; height: 18px; accent-color: #A855F7; cursor: pointer;">
                <img src="${item.imageUrl || 'https://via.placeholder.com/60'}" alt="Product">
                <div class="cart-info">
                    <h4>${item.title}</h4>
                    <p>৳ ${item.price}</p>
                </div>
                <button onclick="removeFromCart(${index})" style="background:#EF4444; border:none; color:white; padding:8px 12px; border-radius:8px; cursor:pointer;">✖</button>
            </div>
        `;
    });

    if (selectAllCheckbox) selectAllCheckbox.checked = true;
    window.updateSelectedTotal();
}

// =====================================
// ২. কার্ট থেকে প্রোডাক্ট রিমুভ লজিক
// =====================================
window.removeFromCart = function(index) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    renderCart();
};

// =====================================
// ৩. সিলেক্ট করা প্রোডাক্টের লাইভ প্রাইজ হিসাব
// =====================================
window.updateSelectedTotal = function() {
    const checkboxes = document.querySelectorAll(".cart-checkbox");
    let total = 0;
    checkboxes.forEach(cb => {
        if (cb.checked) {
            total += Number(cb.dataset.price);
        }
    });
    document.getElementById("cartTotal").innerText = `৳ ${total}`;
};

// Select All চেকবক্স ইভেন্ট লজিক
if (selectAllCheckbox) {
    selectAllCheckbox.addEventListener("change", function() {
        const checkboxes = document.querySelectorAll(".cart-checkbox");
        checkboxes.forEach(cb => {
            cb.checked = selectAllCheckbox.checked;
        });
        window.updateSelectedTotal();
    });
}

// =====================================
// ৪. চেকআউট এবং ব্যালেন্স কাটার মেইন লজিক
// =====================================
document.getElementById("checkoutBtn").addEventListener("click", async () => {
    if (!currentUser) {
        alert("Please login first to proceed to checkout!");
        return;
    }

    const checkboxes = document.querySelectorAll(".cart-checkbox:checked");
    if (checkboxes.length === 0) {
        alert("Please select at least one item to checkout!");
        return;
    }

    // সিলেক্ট করা প্রোডাক্টগুলোর মোট মূল্য হিসাব করা
    let selectedTotal = 0;
    checkboxes.forEach(cb => {
        selectedTotal += Number(cb.dataset.price);
    });

    const checkoutBtn = document.getElementById("checkoutBtn");
    checkoutBtn.innerText = "Processing Checkout...";
    checkoutBtn.disabled = true;

    try {
        // ক) ইউজারের ব্যালেন্স সরাসরি ফায়ারবেস থেকে ফেচ করা
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        let baseBalance = 0;
        if (userSnap.exists()) {
            baseBalance = Number(userSnap.data().balance || 0);
        }

        // যেহেতু পেমেন্টের সাথে সাথে সেলার ব্যালেন্স সরাসরি ক্রেডিটেড হবে,
        // তাই মোট এভেলেবেল ব্যালেন্স হলো সরাসরি ইউজারের মূল ব্যালেন্স।
        const totalBalance = baseBalance;

        if (totalBalance < selectedTotal) {
            alert(`Insufficient balance! Your total balance is ৳ ${totalBalance}. You need ৳ ${selectedTotal} to buy these items.`);
            return;
        }

        const confirmCheckout = confirm(`Are you sure you want to purchase these ${checkboxes.length} items for ৳ ${selectedTotal}?`);
        if (!confirmCheckout) return;

        // খ) মূল ব্যালেন্স থেকে মোট টাকা কেটে নেওয়া
        const newBaseBalance = baseBalance - selectedTotal;
        await updateDoc(userRef, { balance: newBaseBalance });

        // গ) সিলেক্ট করা প্রতিটি প্রোডাক্টের ফায়ারবেস ভেরিফিকেশন, অর্ডার ক্রিয়েশন এবং সেলার ব্যালেন্স ক্রেডিট
        const cart = JSON.parse(localStorage.getItem("cart")) || [];
        const remainingCart = [];
        const selectedIndices = Array.from(checkboxes).map(cb => Number(cb.dataset.index));

        for (let i = 0; i < cart.length; i++) {
            if (selectedIndices.includes(i)) {
                const item = cart[i];
                
                // ডাটাবেস থেকে রিয়েল-টাইমে প্রোডাক্ট রিড করা হচ্ছে
                const prodSnap = await getDoc(doc(db, "products", item.id));
                if (prodSnap.exists()) {
                    const prodData = prodSnap.data();
                    
                    // বায়ার নিজের প্রোডাক্ট নিজে কিনতে পারবে না চেক
                    if (prodData.uid === currentUser.uid) {
                        alert(`Skipping purchase of your own product: ${prodData.title}`);
                        remainingCart.push(item); 
                        continue;
                    }

                    const productPrice = Number(prodData.price);

                    // সরাসরি সংশ্লিষ্ট সেলারের ফায়ারবেস ব্যালেন্সে টাকা যোগ করা হচ্ছে
                    try {
                        const sellerRef = doc(db, "users", prodData.uid);
                        const sellerSnap = await getDoc(sellerRef);
                        if (sellerSnap.exists()) {
                            const sellerCurrentBalance = Number(sellerSnap.data().balance || 0);
                            await updateDoc(sellerRef, { balance: sellerCurrentBalance + productPrice });
                        }
                    } catch (err) {
                        console.error("Error crediting seller account in cart checkout: ", err);
                    }

                    // অর্ডার সেভ করা হচ্ছে
                    await addDoc(collection(db, "orders"), {
                        productId: item.id,
                        productTitle: prodData.title,
                        price: productPrice,
                        buyerId: currentUser.uid,
                        sellerId: prodData.uid, 
                        imageUrl: prodData.imageUrl || "",
                        fileUrl: prodData.fileUrl || "", 
                        status: "completed",
                        createdAt: serverTimestamp()
                    });
                }
            } else {
                // আনসিলেক্টেড আইটেমগুলো কার্টে বহাল থাকবে
                remainingCart.push(cart[i]);
            }
        }

        // ঘ) কার্ট ডেটা আপডেট এবং মাই অর্ডারস পেজে রিডাইরেক্ট
        localStorage.setItem("cart", JSON.stringify(remainingCart));
        alert("Checkout Successful! Your products are ready for download in My Orders.");
        window.location.href = "orders.html";

    } catch (error) {
        console.error("Checkout Error:", error);
        alert("Checkout failed: " + error.message);
    } finally {
        checkoutBtn.innerText = "Proceed to Checkout";
        checkoutBtn.disabled = false;
    }
});

// ইনিশিয়ালাইজ করা
window.onload = renderCart;