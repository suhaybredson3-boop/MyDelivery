import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const ADMIN_EMAIL = "suhaybredson3@gmail.com";
const page = document.body?.dataset?.requireActiveSeller === "true";
if (page) {
  const lock = message => {
    const layer = document.createElement("div");
    layer.id = "sellerAccessLock";
    layer.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:#f4faf6;display:grid;place-items:center;padding:20px;font-family:Arial,sans-serif";
    layer.innerHTML = '<div style="max-width:390px;width:100%;padding:28px;background:white;border-radius:18px;text-align:center;box-shadow:0 10px 35px #1232"><h2 style="color:#168B45">MY DELIVERY</h2><p id="sellerLockMessage" style="line-height:1.7"></p><a href="home.html" style="display:block;background:#168B45;color:white;padding:13px;border-radius:10px;text-decoration:none;font-weight:bold">Ku noqo Home</a></div>';
    layer.querySelector("#sellerLockMessage").textContent = message;
    document.body.appendChild(layer);
  };
  onAuthStateChanged(auth, async user => {
    if (!user) { location.replace("login.html"); return; }
    if (user.emailVerified && String(user.email || "").toLowerCase() === ADMIN_EMAIL) return;
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      const data = snap.exists() ? snap.data() : {};
      const role = data.role || data.accountType;
      const end = data.subscriptionEnd;
      const expiry = end?.toDate ? end.toDate() : new Date(end || 0);
      const active = role === "seller" && data.blocked !== true &&
        (data.approved === true || data.approvalStatus === "approved") &&
        Number.isFinite(expiry.getTime()) && expiry.getTime() > Date.now();
      if (!active) {
        lock(role !== "seller"
          ? "Boggan waxaa isticmaali kara shirkad Seller ah oo la ansixiyey."
          : "Subscription-ka shirkaddaadu wuu dhammaaday ama ma shaqaynayo. La xiriir Admin-ka si loo cusboonaysiiyo.");
      }
    } catch (error) {
      console.error("Seller access check failed:", error);
      lock("Xaaladda subscription-ka lama xaqiijin. Fadlan dib u hubi ama la xiriir Admin-ka.");
    }
  });
}
