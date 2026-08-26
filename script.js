/* =========================================================================
   1. FIREBASE CONFIG — replace with YOUR project's values.
      Get these from: Firebase Console > Project Settings > General
      > "Your apps" > Web app > SDK setup and configuration.
   ========================================================================= */
  const firebaseConfig = {
    apiKey: "AIzaSyA-9CLbTkjhLV5jNe9qyX0IDpT63-psGnE",
    authDomain: "asme-c43aa.firebaseapp.com",
    projectId: "asme-c43aa",
    storageBucket: "asme-c43aa.firebasestorage.app",
    messagingSenderId: "10263675735",
    appId: "1:10263675735:web:a112e9eb56b3fab8ed3412",
    measurementId: "G-Q1FEJZMY4H"
  };
  
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const submissionsRef = db.collection("submissions");

/* ========================================================================= */

// ---- constellation background ----
(function () {
  const svg = document.getElementById('constellation');
  const w = window.innerWidth, h = window.innerHeight;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  let dots = '';
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = Math.random() * 1.4 + 0.3;
    dots += `<circle cx="${x}" cy="${y}" r="${r}" fill="#c9a227" opacity="${Math.random() * 0.5 + 0.1}"/>`;
  }
  svg.innerHTML = dots;
})();

const detailsStage = document.getElementById('detailsStage');
const formStage = document.getElementById('formStage');
const successStage = document.getElementById('successStage');
const archiveView = document.getElementById('archiveView');
const stepNode1 = document.getElementById('stepNode1');
const stepNode2 = document.getElementById('stepNode2');

const detailsForm = document.getElementById('detailsForm');
const detailsError = document.getElementById('detailsError');

const deviceForm = document.getElementById('deviceForm');
const errorMsg = document.getElementById('errorMsg');
const submitBtn = document.getElementById('submitBtn');
const fConcept = document.getElementById('fConcept');
const charCount = document.getElementById('charCount');
const dropZone = document.getElementById('dropZone');
const fImage = document.getElementById('fImage');
const previewWrap = document.getElementById('previewWrap');
const previewImg = document.getElementById('previewImg');
const removeImg = document.getElementById('removeImg');

let imageDataUrl = null;
let participant = null; // { name, scholarId, email } — filled after page 1

// ---- PAGE 1: participant details ----
const detailsSubmitBtn = detailsForm.querySelector('button[type="submit"]');

detailsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  detailsError.textContent = '';

  const name = document.getElementById('pName').value.trim();
  const scholarId = document.getElementById('pScholar').value.trim();
  const email = document.getElementById('pEmail').value.trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const scholarIdPattern = /^[A-Za-z0-9_-]{2,50}$/; // adjust to match your actual ID format

  if (!name || !scholarId || !email) {
    detailsError.textContent = 'Please fill in every field before continuing.';
    return;
  }
  if (!emailPattern.test(email)) {
    detailsError.textContent = 'Please enter a valid email address.';
    return;
  }
  if (!scholarIdPattern.test(scholarId)) {
    detailsError.textContent = 'Scholar ID should only contain letters, numbers, hyphens, or underscores.';
    return;
  }

  // Check early whether this scholarId has already submitted, so they don't
  // waste time filling in page 2 only to be blocked at the very end.
  // NOTE: this is a courtesy check only — the Firestore security rule is
  // what actually prevents a duplicate write, since this check can't be
  // trusted/enforced on its own.
  if (detailsSubmitBtn) {
    detailsSubmitBtn.disabled = true;
    detailsSubmitBtn.textContent = 'Checking…';
  }

  try {
    const existing = await submissionsRef.doc(scholarId).get();
    if (existing.exists) {
      detailsError.textContent = 'An entry with this Scholar ID has already been submitted. Only one entry is allowed per participant.';
      return;
    }
  } catch (err) {
    console.error(err);
    // If the check itself fails (e.g. offline), let them continue —
    // the security rule still enforces uniqueness at final submit time.
  } finally {
    if (detailsSubmitBtn) {
      detailsSubmitBtn.disabled = false;
      detailsSubmitBtn.textContent = 'Continue';
    }
  }

  participant = { name, scholarId, email };
  document.getElementById('recapName').textContent = participant.name;
  document.getElementById('recapScholar').textContent = participant.scholarId;
  document.getElementById('recapEmail').textContent = participant.email;

  detailsStage.classList.add('hidden');
  formStage.classList.remove('hidden');
  stepNode1.classList.remove('active');
  stepNode2.classList.add('active');
});

document.getElementById('backBtn').addEventListener('click', () => {
  formStage.classList.add('hidden');
  detailsStage.classList.remove('hidden');
  stepNode2.classList.remove('active');
  stepNode1.classList.add('active');
});

// ---- PAGE 2: competition entry ----
fConcept.addEventListener('input', () => {
  charCount.textContent = `${fConcept.value.length} / 3000`;
});

dropZone.addEventListener('click', () => fImage.click());

fImage.addEventListener('change', () => {
  const file = fImage.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // downscale so the base64 stays well under Firestore's 1MB document limit
      const maxDim = 900;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      imageDataUrl = canvas.toDataURL('image/jpeg', 0.72);
      previewImg.src = imageDataUrl;
      previewWrap.style.display = 'block';
      dropZone.style.display = 'none';
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
});

removeImg.addEventListener('click', () => {
  imageDataUrl = null;
  fImage.value = '';
  previewWrap.style.display = 'none';
  dropZone.style.display = 'block';
});

deviceForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMsg.textContent = '';

  if (!participant) {
    errorMsg.textContent = 'Please complete Step 1 (Participant Details) first.';
    return;
  }

  const deviceName = document.getElementById('fDevice').value.trim();
  const concept = fConcept.value.trim();

  if (!deviceName || !concept) {
    errorMsg.textContent = 'Please fill in every required field before sealing your entry.';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sealing…';

  const entry = {
    name: participant.name,
    scholarId: participant.scholarId,
    email: participant.email,
    deviceName,
    concept,
    image: imageDataUrl || null,
    ts: Date.now()
  };

  try {
    // Using scholarId as the document ID (instead of an auto-generated one)
    // lets the Firestore security rule reject a second submission from the
    // same scholarId server-side, even if someone bypasses this form entirely.
    await submissionsRef.doc(participant.scholarId).set(entry);
    formStage.classList.add('hidden');
    successStage.classList.remove('hidden');
  } catch (err) {
    console.error(err);
    if (err.code === 'permission-denied') {
      errorMsg.textContent = 'An entry with this Scholar ID has already been submitted. Only one entry is allowed per participant.';
    } else {
      errorMsg.textContent = 'Something went wrong sealing your entry. Please try again.';
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Seal Your Entry';
  }
});

document.getElementById('submitAnother').addEventListener('click', () => {
  detailsForm.reset();
  deviceForm.reset();
  charCount.textContent = '0 / 3000';
  imageDataUrl = null;
  participant = null;
  previewWrap.style.display = 'none';
  dropZone.style.display = 'block';
  successStage.classList.add('hidden');
  formStage.classList.add('hidden');
  detailsStage.classList.remove('hidden');
  stepNode2.classList.remove('active');
  stepNode1.classList.add('active');
});

// ---- archive (protected by real Firebase Authentication + Firestore rules) ----
const archiveToggle = document.getElementById('archiveToggle');
const archiveList = document.getElementById('archiveList');
let cachedEntries = [];

archiveToggle.addEventListener('click', () => {
  if (auth.currentUser) {
    loadArchive();
    return;
  }
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h3>Archivist Login</h3>
      <input type="email" id="loginEmail" autocomplete="username" placeholder="your-admin-email@example.com">
      <input type="password" id="loginPass" autocomplete="current-password" placeholder="Password">
      <div class="modal-error" id="loginError"></div>
      <div class="modal-actions">
        <button class="go" id="loginGo">Log In</button>
        <button class="cancel" id="loginCancel">Cancel</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const emailInput = overlay.querySelector('#loginEmail');
  const passInput = overlay.querySelector('#loginPass');
  const loginError = overlay.querySelector('#loginError');
  emailInput.focus();

  const tryLogin = async () => {
    loginError.textContent = '';
    try {
      await auth.signInWithEmailAndPassword(emailInput.value.trim(), passInput.value);
      overlay.remove();
      await loadArchive();
    } catch (err) {
      loginError.textContent = 'Incorrect email or password.';
    }
  };

  overlay.querySelector('#loginGo').addEventListener('click', tryLogin);
  passInput.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') tryLogin(); });
  overlay.querySelector('#loginCancel').addEventListener('click', () => overlay.remove());
});

document.getElementById('closeArchive').addEventListener('click', () => {
  archiveView.classList.add('hidden');
  detailsStage.classList.remove('hidden');
  formStage.classList.add('hidden');
  stepNode2.classList.remove('active');
  stepNode1.classList.add('active');
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await auth.signOut();
  archiveView.classList.add('hidden');
  detailsStage.classList.remove('hidden');
  formStage.classList.add('hidden');
  stepNode2.classList.remove('active');
  stepNode1.classList.add('active');
});

async function loadArchive() {
  detailsStage.classList.add('hidden');
  formStage.classList.add('hidden');
  successStage.classList.add('hidden');
  archiveView.classList.remove('hidden');
  archiveList.innerHTML = '<div class="empty-note">Unsealing the archive…</div>';

  try {
    const snapshot = await submissionsRef.orderBy('ts', 'desc').get();
    if (snapshot.empty) {
      archiveList.innerHTML = '<div class="empty-note">No entries have been sealed yet.</div>';
      cachedEntries = [];
      return;
    }
    cachedEntries = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderEntries(cachedEntries);
  } catch (err) {
    console.error(err);
    archiveList.innerHTML = '<div class="empty-note">Could not load the archive. Make sure you are logged in with the admin account and that Firestore rules are set correctly.</div>';
  }
}

function renderEntries(entries) {
  archiveList.innerHTML = entries.map(e => `
    <div class="entry">
      <div class="entry-top">
        <span class="entry-device">${escapeHtml(e.deviceName)}</span>
        <span class="entry-meta">${new Date(e.ts).toLocaleString()}</span>
      </div>
      <div class="entry-name">submitted by ${escapeHtml(e.name)}</div>
      <div class="entry-sub">Scholar ID: ${escapeHtml(e.scholarId || '—')} &nbsp;|&nbsp; ${escapeHtml(e.email || '—')}</div>
      <div class="entry-concept">${escapeHtml(e.concept)}</div>
      ${e.image ? `<img src="${e.image}" alt="Depiction of ${escapeHtml(e.deviceName)}">` : ''}
    </div>
  `).join('');
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

document.getElementById('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(cachedEntries, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'mythical_device_submissions.json';
  a.click();
  URL.revokeObjectURL(url);
});