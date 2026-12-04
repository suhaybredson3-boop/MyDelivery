
import { db } from "./firebase.js";
import {
  doc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const settingsRef = doc(db, "systemSettings", "global");

let maintenanceOverlay = null;

function showMaintenance(message) {
  if (maintenanceOverlay) return;

  const overlay = document.createElement("div");
  overlay.id = "maintenanceOverlay";

  overlay.innerHTML = `
    <style>
      #maintenanceOverlay {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: #f3faf5;
        font-family: Arial, sans-serif;
      }

      #maintenanceOverlay .maintenance-card {
        width: 100%;
        max-width: 390px;
        padding: 30px 22px;
        text-align: center;
        background: #fff;
        border-radius: 20px;
        box-shadow: 0 8px 35px rgba(0,0,0,.10);
      }

      #maintenanceOverlay .maintenance-icon {
        width: 76px;
        height: 76px;
        margin: 0 auto 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #e7f5ec;
        border-radius: 50%;
      }

      #maintenanceOverlay h2 {
        margin: 0 0 12px;
        color: #168b45;
        font-size: 23px;
      }

      #maintenanceOverlay p {
        margin: 0 0 24px;
        color: #555;
        font-size: 15px;
        line-height: 1.7;
      }

      #maintenanceOverlay button {
        width: 100%;
        padding: 14px;
        border: 0;
        border-radius: 10px;
        background: #168b45;
        color: white;
        font-size: 16px;
        font-weight: bold;
        cursor: pointer;
      }
    </style>

    <div class="maintenance-card">
      <div class="maintenance-icon">
        <svg width="42" height="42" viewBox="0 0 24 24"
          fill="none" stroke="#168b45" stroke-width="1.8"
          stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3v9"/>
          <path d="M7.5 5.8a8 8 0 1 0 9 0"/>
        </svg>
      </div>

      <h2>MY DELIVERY</h2>
      <p id="maintenanceMessage"></p>
      <button id="maintenanceOK">OK</button>
    </div>
  `;

  document.body.appendChild(overlay);
  maintenanceOverlay = overlay;

  overlay.querySelector("#maintenanceMessage").textContent = message;

  overlay.querySelector("#maintenanceOK").addEventListener("click", () => {
    location.replace("index.html");
  });
}

function hideMaintenance() {
  if (maintenanceOverlay) {
    maintenanceOverlay.remove();
    maintenanceOverlay = null;
  }
}

onSnapshot(
  settingsRef,
  (snapshot) => {
    // Haddii document-ku aanu jirin, website-ku ON ayuu ahaanayaa.
    if (!snapshot.exists()) {
      hideMaintenance();
      return;
    }

    const settings = snapshot.data();

    if (settings.websiteEnabled === false) {
      const message =
        settings.maintenanceMessage ||
        settings.websiteMessage ||
        settings.offMessage ||
        "Website-ka MY DELIVERY hadda waa xiran yahay. Fadlan riix OK.";

      showMaintenance(message);
    } else {
      hideMaintenance();
    }
  },
  (error) => {
    console.error("Maintenance status error:", error);
    showMaintenance(
      "Xaaladda website-ka lama hubin karin. Hubi internet-ka kadibna riix OK."
    );
  }
);
