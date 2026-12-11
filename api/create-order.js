const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue, Timestamp } = require("firebase-admin/firestore");

function getFirebaseAdmin() {
  if (getApps().length) return getApps()[0];

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    const error = new Error("Firebase Admin credentials are not configured.");
    error.statusCode = 503;
    throw error;
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey })
  });
}

function respond(res, status, data) {
  return res.status(status).json(data);
}

function asDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

module.exports = async function createOrder(req, res) {
  const origin = String(req.headers.origin || "");
  const requestHost = String(req.headers.host || "").toLowerCase();
  const allowedOrigins = String(process.env.APP_ORIGINS || "")
    .split(",").map(value => value.trim()).filter(Boolean);
  const originHost = (() => {
    try { return new URL(origin).host.toLowerCase(); } catch { return ""; }
  })();

  if (origin && originHost !== requestHost && !allowedOrigins.includes(origin)) {
    return respond(res, 403, { error: "Origin lama la oggola." });
  }

  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return respond(res, 405, { error: "Habka codsiga lama oggola." });

  try {
    const app = getFirebaseAdmin();
    const authorization = String(req.headers.authorization || "");
    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return respond(res, 401, { error: "Fadlan marka hore gal account-kaaga." });

    const identity = await getAuth(app).verifyIdToken(tokenMatch[1], true);
    if (!identity.email_verified) {
      return respond(res, 403, { error: "Fadlan xaqiiji email-kaaga ka hor dalabka." });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const fullName = String(body.fullName || "").trim().slice(0, 100);
    const phone = String(body.phone || "").trim().slice(0, 24);
    const address = String(body.address || "").trim().slice(0, 240);
    const city = String(body.city || "").trim().slice(0, 80);
    const notes = String(body.notes || "").trim().slice(0, 500);
    const paymentMethod = body.paymentMethod === "mobile" ? "mobile" : "cash";

    if (!fullName || phone.length < 6 || !address || !city) {
      return respond(res, 400, { error: "Fadlan buuxi magaca, telefoonka, address-ka iyo magaalada." });
    }

    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) {
      return respond(res, 400, { error: "Cart-ka dalabka sax ma aha." });
    }

    const quantities = new Map();
    for (const raw of body.items) {
      const productId = String(raw?.productId || "").trim();
      const qty = Number(raw?.qty);
      if (!/^[A-Za-z0-9_-]{1,150}$/.test(productId) || !Number.isInteger(qty) || qty < 1 || qty > 99) {
        return respond(res, 400, { error: "Alaab ama tiro aan sax ahayn ayaa ku jirta Cart-ka." });
      }
      const next = (quantities.get(productId) || 0) + qty;
      if (next > 99) return respond(res, 400, { error: "Tirada alaab kasta kama badnaan karto 99." });
      quantities.set(productId, next);
    }

    const db = getFirestore(app);
    const buyerRef = db.collection("users").doc(identity.uid);
    const orderRef = db.collection("orders").doc();
    const productRefs = [...quantities.keys()].map(id => db.collection("products").doc(id));

    const result = await db.runTransaction(async transaction => {
      const buyerSnap = await transaction.get(buyerRef);
      if (!buyerSnap.exists) {
        const error = new Error("Xogta account-kaaga lama helin.");
        error.statusCode = 403;
        throw error;
      }

      const buyer = buyerSnap.data() || {};
      const role = buyer.role || buyer.accountType;
      if (!["buyer", "seller"].includes(role) || buyer.blocked === true) {
        const error = new Error("Account-kan looma oggola inuu dalab sameeyo.");
        error.statusCode = 403;
        throw error;
      }

      const productSnaps = [];
      for (const ref of productRefs) productSnaps.push(await transaction.get(ref));

      const sellerIds = new Set();
      const verifiedItems = [];
      for (const productSnap of productSnaps) {
        if (!productSnap.exists) {
          const error = new Error("Alaab lama helin. Ka saar Cart-ka oo dib uga dooro Home.");
          error.statusCode = 400;
          throw error;
        }

        const product = productSnap.data() || {};
        const sellerId = product.sellerId || product.userId || "";
        const qty = quantities.get(productSnap.id);
        const price = Number(product.price);

        if (!sellerId || typeof sellerId !== "string") {
          const error = new Error("Xogta milkiilaha alaabta lama helin.");
          error.statusCode = 400;
          throw error;
        }
        if (role === "seller" && sellerId === identity.uid) {
          const error = new Error("Ma dalban kartid alaabta adiga kuu gaarka ah. Ka saar Cart-ka.");
          error.statusCode = 403;
          throw error;
        }
        if (product.blocked === true || product.active === false || product.status === "inactive") {
          const error = new Error("Alaab ka mid ah Cart-ka hadda lama iibinayo.");
          error.statusCode = 400;
          throw error;
        }
        if (!Number.isFinite(price) || price <= 0) {
          const error = new Error("Qiimaha alaabta qaarkeed sax ma aha.");
          error.statusCode = 400;
          throw error;
        }

        sellerIds.add(sellerId);
        verifiedItems.push({
          productId: productSnap.id,
          sellerId,
          name: String(product.name || product.title || "Product").slice(0, 120),
          price,
          qty,
          image: String(product.imageUrl || product.image || "").slice(0, 500000)
        });
      }

      const ownerRefs = [...sellerIds].map(id => db.collection("users").doc(id));
      const ownerSnaps = [];
      for (const ref of ownerRefs) ownerSnaps.push(await transaction.get(ref));

      for (let index = 0; index < ownerSnaps.length; index++) {
        const ownerId = ownerRefs[index].id;
        if (ownerId === identity.uid && identity.email === "suhaybredson3@gmail.com") continue;

        const ownerSnap = ownerSnaps[index];
        if (!ownerSnap.exists) {
          const error = new Error("Xogta milkiilaha alaabta lama helin.");
          error.statusCode = 400;
          throw error;
        }

        const owner = ownerSnap.data() || {};
        const ownerRole = owner.role || owner.accountType;
        if (owner.blocked === true) {
          const error = new Error("Dukaanka alaabtan hadda ma iibin karo.");
          error.statusCode = 400;
          throw error;
        }

        if (ownerRole === "seller") {
          const approved = owner.approved === true || owner.approvalStatus === "approved";
          const subscriptionEnd = asDate(owner.subscriptionEnd);
          if (!approved || !subscriptionEnd || subscriptionEnd.getTime() <= Date.now()) {
            const error = new Error("Dukaanka alaabtan hadda ma iibin karo.");
            error.statusCode = 400;
            throw error;
          }
        } else if (ownerRole !== "admin") {
          const error = new Error("Milkiilaha alaabta ma aha Seller la ansixiyey.");
          error.statusCode = 400;
          throw error;
        }
      }

      const sellerNames = new Map();
      ownerSnaps.forEach((snap, index) => {
        const o = snap.exists ? (snap.data() || {}) : {};
        sellerNames.set(
          ownerRefs[index].id,
          String(o.companyName || o.businessName || o.company || o.name || "").slice(0, 120)
        );
      });

      const round2 = value => Math.round(value * 100) / 100;
      const deliveryFee = 0;

      // One checkout can contain several companies. The checkout is split into
      // independent seller orders that share one groupId, so every company
      // confirms or rejects ONLY its own order.
      const groupId = orderRef.id;
      const bySeller = new Map();
      for (const item of verifiedItems) {
        if (!bySeller.has(item.sellerId)) bySeller.set(item.sellerId, []);
        bySeller.get(item.sellerId).push(item);
      }

      const grandSubtotal = round2(verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0));
      const grandTotal = round2(grandSubtotal + deliveryFee);
      const orderIds = [];
      const sellerOrders = [];

      for (const [sellerId, items] of bySeller) {
        const childRef = db.collection("orders").doc();
        const subtotal = round2(items.reduce((sum, item) => sum + item.price * item.qty, 0));
        orderIds.push(childRef.id);
        sellerOrders.push({ orderId: childRef.id, sellerId, subtotal });

        transaction.create(childRef, {
          groupId,
          parentOrderId: groupId,
          sellerOrderCount: bySeller.size,
          buyerId: identity.uid,
          userId: identity.uid,
          customerRole: role,
          fullName,
          customer: fullName,
          phone,
          address,
          city,
          notes,
          paymentMethod,
          items,
          sellerId,
          sellerName: sellerNames.get(sellerId) || "",
          sellerIds: [sellerId],
          subtotal,
          deliveryFee,
          total: round2(subtotal + deliveryFee),
          checkoutTotal: grandTotal,
          status: "pending",
          statusHistory: [{ status: "pending", at: Timestamp.now() }],
          createdAt: FieldValue.serverTimestamp()
        });
      }

      return { orderId: groupId, groupId, orderIds, sellerOrders, total: grandTotal };
    });

    return respond(res, 201, { success: true, ...result });
  } catch (error) {
    console.error("Create order error:", error);
    const status = Number(error.statusCode) || 500;
    return respond(res, status, {
      error: status >= 500 ? "Dalabka lama dirin. Fadlan mar kale isku day." : error.message
    });
  }
};
