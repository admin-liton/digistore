const cloudName = "dmvunihis";

const uploadPreset = "digistore_upload";

async function uploadFile(file){

  const formData = new FormData();

  formData.append("file", file);

  formData.append("upload_preset", uploadPreset);

  const response = await fetch(

    `https://api.cloudinary.com/v1_1/${dmvuihis}/auto/upload`,

    {
      method: "POST",
      body: formData
    }

  );

  const data = await response.json();

  return data.secure_url;
}
import { db }
from "./firebase.js";

import {
  collection,
  addDoc
}
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { auth, db } from "./firebase.js";
import { addDoc, collection } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

window.uploadProduct = async function(data){

  const user = auth.currentUser;

  if(!user){
    alert("Login required");
    return;
  }

  await addDoc(collection(db,"products"),{
    title: data.title,
    price: data.price,
    imageUrl: data.imageUrl,
    description: data.description,

    ownerId: user.uid,
    createdAt: Date.now()
  });

  alert("Product uploaded!");
}