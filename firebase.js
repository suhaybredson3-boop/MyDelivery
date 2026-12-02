
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";

import {
    getAuth,
    GoogleAuthProvider
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

import {
    getFirestore
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyB2DVInV3ZtVhnlcXBCCyvt4cyWWiTkq9U",
    authDomain: "my-delivery-dbbed.firebaseapp.com",
    projectId: "my-delivery-dbbed",
    storageBucket: "my-delivery-dbbed.firebasestorage.app",
    messagingSenderId: "537335530033",
    appId: "1:537335530033:web:937dc130d99601ce660b10",
    measurementId: "G-02D0N2K21W"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();

export const db = getFirestore(app);

export default app;
