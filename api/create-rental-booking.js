const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue, Timestamp } = require("firebase-admin/firestore");

function adminApp() {
  if (getApps().length) return getApps()[0];
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    const error = new Error("Firebase Admin credentials are not configured.");
    error.statusCode = 503;
    throw error;
  }
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}

const fail = (res, code, error) => res.status(code).json({ error });

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

module.exports = async function createRentalBooking(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "POST") return fail(res, 405, "Habka codsiga lama oggola.");

  try {
    const app = adminApp();
    const authHeader = String(req.headers.authorization || "");
    const match = authHeader.match(/^Bearer\\s+(.+)$/i);
    if (!match) return fail(res, 401, "Fadlan marka hore gal account-kaaga.");

    const identity = await getAuth(app).verifyIdToken(match[1], true);
    if (!identity.email_verified) return fail(res, 403, "Fadlan xaqiiji email-kaaga.");

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const vehicleId = String(body.vehicleId || "").trim();
    const phone = String(body.phone || "").trim().slice(0, 30);
    const notes = String(body.notes || "").trim().slice(0, 500);
    const start = toDate(body.startDate);
    const end = toDate(body.endDate);

    if (!/^[A-Za-z0-9_-]{1,150}$/.test(vehicleId) || !phone || phone.length < 6 || !start || !end || end <= start) {
      return fail(res, 400, "Fadlan hubi baabuurka, telefoonka iyo taariikhaha kirada.");
    }
    const days = Math.ceil((end.getTime() - start.getTime()) / 86400000);
    if (days < 1 || days > 90 || start < new Date(Date.now() - 60000)) {
      return fail(res, 400, "Muddada kiradu waa inay noqotaa 1 ilaa 90 maalmood, taariikhda bilowguna waa inay mustaqbalka tahay.");
    }

    const db = getFirestore(app);
    const buyerRef = db.collection("users").doc(identity.uid);
    const vehicleRef = db.collection("vehicles").doc(vehicleId);
    const bookingRef = db.collection("rentalBookings").doc();

    const result = await db.runTransaction(async tx => {
      const buyerSnap = await tx.get(buyerRef);
      const vehicleSnap = await tx.get(vehicleRef);
      if (!buyerSnap.exists) {
        const e = new Error("Xogta account-ka lama helin."); e.statusCode = 403; throw e;
      }
      if (!vehicleSnap.exists) {
        const e = new Error("Baabuurkan lama helin."); e.statusCode = 404; throw e;
      }

      const buyer = buyerSnap.data() || {};
      const role = buyer.role || buyer.accountType || "buyer";
      if (!["buyer", "seller"].includes(role) || buyer.blocked === true) {
        const e = new Error("Account-kan looma oggola inuu kiraysi codsado."); e.statusCode = 403; throw e;
      }

      const vehicle = vehicleSnap.data() || {};
      const ownerId = String(vehicle.ownerId || vehicle.sellerId || "");
      if (!ownerId || vehicle.status !== "active" || vehicle.available === false) {
        const e = new Error("Baabuurkan hadda lama kiraysan karo."); e.statusCode = 400; throw e;
      }
      if (ownerId === identity.uid) {
        const e = new Error("Ma kiraysan kartid baabuurka shirkaddaada."); e.statusCode = 403; throw e;
      }

      const ownerRef = db.collection("users").doc(ownerId);
      const ownerSnap = await tx.get(ownerRef);
      if (!ownerSnap.exists) {
        const e = new Error("Shirkadda baabuurka leh lama helin."); e.statusCode = 400; throw e;
      }
      const owner = ownerSnap.data() || {};
      const approved = owner.approved === true || owner.approvalStatus === "approved";
      const subscriptionEnd = toDate(owner.subscriptionEnd);
      if (owner.blocked === true || !approved || !subscriptionEnd || subscriptionEnd <= new Date()) {
        const e = new Error("Shirkadda baabuurkan leh hadda ma laha rukhsad shaqaynaysa."); e.statusCode = 400; throw e;
      }

      const existingQuery = db.collection("rentalBookings").where("vehicleId", "==", vehicleId).limit(500);
      const existing = await tx.get(existingQuery);
      for (const doc of existing.docs) {
        const booking = doc.data() || {};
        if (!["requested", "confirmed"].includes(String(booking.status || ""))) continue;
        const oldStart = toDate(booking.startDate);
        const oldEnd = toDate(booking.endDate);
        if (oldStart && oldEnd && start < oldEnd && end > oldStart) {
          const e = new Error("Baabuurkan hore ayaa loo codsaday ama loo xaqiijiyey muddadaas."); e.statusCode = 409; throw e;
        }
      }

      const pricePerDay = Number(vehicle.pricePerDay);
      if (!Number.isFinite(pricePerDay) || pricePerDay <= 0) {
        const e = new Error("Qiimaha kirada baabuurka sax ma aha."); e.statusCode = 400; throw e;
      }
      const total = Math.round(pricePerDay * days * 100) / 100;
      const customerName = String(buyer.fullName || buyer.name || identity.name || "Customer").slice(0, 100);
      tx.create(bookingRef, {
        vehicleId,
        vehicleName: String(vehicle.name || vehicle.model || "Vehicle").slice(0, 120),
        ownerId,
        buyerId: identity.uid,
        customerName,
        phone,
        notes,
        startDate: Timestamp.fromDate(start),
        endDate: Timestamp.fromDate(end),
        days,
        pricePerDay,
        total,
        currency: String(vehicle.currency || "USD").slice(0, 8),
        status: "requested",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });
      return { bookingId: bookingRef.id, days, total, status: "requested" };
    });

    return res.status(201).json({ success: true, ...result });
  } catch (error) {
    console.error("Rental booking error:", error);
    return fail(res, Number(error.statusCode) || 500,
      Number(error.statusCode) ? error.message : "Codsiga kirada lama dirin. Fadlan mar kale isku day.");
  }
};
