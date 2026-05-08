// ===== services.js — Complete Services Logic without Firebase =====
import { fetchInstagramProfile } from './instagram.js';
import { checkUserCooldown, checkUsernameCooldown, recordRequest, formatRemainingTime } from './protection.js';

// ——— Auth Database (localStorage) ————
const SESSION_KEY = 'ammin_session';
function getCurrentUser() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; }
}

// ——— EmailJS — NEW credentials ———
const EJS_SERVICE  = 'service_xhv76rt';
const EJS_TEMPLATE = 'template_e06azdr';
const EJS_KEY      = 'v8IJXFwsJ_J6ilPvw';
if (window.emailjs) emailjs.init(EJS_KEY);

// ——— Toast ———
function toast(msg, type='info') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${type==='success'?'✅':type==='error'?'❌':'ℹ️'}</span> ${msg}`;
  c.appendChild(t);
  setTimeout(() => t.remove(), 5000);
}

// ——— Navbar scroll ———
window.addEventListener('scroll', () =>
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 60));

// ——— Mobile menu ————
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
if (hamburger) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('mobile-open');
  });
  navLinks.addEventListener('click', e => {
    if (e.target.tagName === 'A') {
      hamburger.classList.remove('active');
      navLinks.classList.remove('mobile-open');
    }
  });
}

// ——— Auth guard ———
const currentUser = getCurrentUser();
if (!currentUser) {
  window.location.href = 'index.html';
}

// ——— Logout ———
document.getElementById('logoutBtn')?.addEventListener('click', e => {
  e.preventDefault();
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = 'index.html';
});

// ——— State ———
let igProfile       = null;
let selectedFol     = null;
let selectedDevice  = null;
let verifiedYT      = false;
let verifiedIG      = false;
let userLocation    = null;
const verifyTimers  = {};

// ——— Go to step ———
function goStep(id) {
  ['step-username','step-followers','step-device','step-verify','step-get']
    .forEach(s => document.getElementById(s).style.display = s===id ? 'block':'none');
}

// ——— Build followers grid ———
const FOLS = [
  {n:100,free:true},{n:200,free:true},{n:300,free:true},
  {n:400,free:false},{n:500,free:false}
];
const grid = document.getElementById('folGrid');
if (grid) {
  FOLS.forEach(f => {
    const d = document.createElement('div');
    d.className = 'fol-opt' + (f.free ? '' : ' locked');
    d.innerHTML = `<div class="fol-num">${f.n}</div>
      <div class="${f.free?'fol-tag':'fol-lock-tag'}">${f.free?'مجاني':'مغلق'}</div>`;
    if (f.free) d.addEventListener('click', () => {
      document.querySelectorAll('.fol-opt').forEach(x => x.classList.remove('sel'));
      d.classList.add('sel');
      selectedFol = f.n;
      const nb = document.getElementById('folNextBtn');
      nb.disabled = false; nb.style.opacity = '1';
    });
    grid.appendChild(d);
  });
}

// ===== STEP 1: Search Instagram =====
document.getElementById('igSearchBtn')?.addEventListener('click', async () => {
  const raw = document.getElementById('igInput').value.trim();
  if (!raw) { toast('يرجى إدخال اسم المستخدم', 'error'); return; }
  const username = raw.replace('@','');
  if (!currentUser) { toast('يجب تسجيل الدخول أولاً', 'error'); return; }

  // Cooldown check
  const uc = checkUserCooldown(currentUser.uid);
  if (!uc.allowed) { toast(`انتظر ${formatRemainingTime(uc.remaining)} قبل الطلب التالي ⏰`, 'error'); return; }
  const ic = checkUsernameCooldown(username);
  if (!ic.allowed) { toast(`هذا الحساب سبق استخدامه، انتظر ${formatRemainingTime(ic.remaining)} ⏰`, 'error'); return; }

  // Loading state
  document.getElementById('igSearchTxt').style.display = 'none';
  document.getElementById('igSearchSpin').style.display = 'inline';
  document.getElementById('igSearchBtn').disabled = true;

  try {
    igProfile = await fetchInstagramProfile(username);
    const prev = document.getElementById('accPreview');
    prev.classList.add('show');

    document.getElementById('accName').textContent = igProfile.fullName || igProfile.username;

    if (igProfile.followers !== null) {
      document.getElementById('accFollowers').textContent = (+igProfile.followers).toLocaleString('ar');
      document.getElementById('accFollowing').textContent = (+igProfile.following).toLocaleString('ar');
    } else {
      document.getElementById('accFollowers').textContent = 'غير متاح';
      document.getElementById('accFollowing').textContent = 'غير متاح';
    }

    if (igProfile.profilePic) {
      const img = document.getElementById('accImg');
      img.src = igProfile.profilePic;
      img.style.display = 'block';
      document.getElementById('accInit').style.display = 'none';
    } else {
      document.getElementById('accInit').textContent = username[0].toUpperCase();
    }

    toast('تم العثور على الحساب! ✅', 'success');
  } catch (err) {
    igProfile = { username, fullName: username, followers: null, following: null, profilePic: '', bio: '' };
    const prev = document.getElementById('accPreview');
    prev.classList.add('show');
    document.getElementById('accName').textContent = username;
    document.getElementById('accFollowers').textContent = 'غير متاح';
    document.getElementById('accFollowing').textContent = 'غير متاح';
    document.getElementById('accInit').textContent = username[0].toUpperCase();
    toast('تعذّر جلب البيانات — تأكد من اسم الحساب', 'info');
  } finally {
    document.getElementById('igSearchTxt').style.display = 'inline';
    document.getElementById('igSearchSpin').style.display = 'none';
    document.getElementById('igSearchBtn').disabled = false;
  }
});

document.getElementById('confirmBtn')?.addEventListener('click', () => {
  if (!igProfile) return;
  toast('تم تأكيد الحساب ✅', 'success');
  goStep('step-followers');
});

// ===== STEP 2: Followers =====
document.getElementById('folNextBtn')?.addEventListener('click', () => {
  if (!selectedFol) { toast('يرجى اختيار عدد المتابعين', 'error'); return; }
  goStep('step-device');
});

// ===== STEP 3: Device =====
window.pickDevice = function(type) {
  selectedDevice = type;
  document.getElementById('devAndroid').classList.toggle('sel', type==='android');
  document.getElementById('devIphone').classList.toggle('sel', type==='iphone');
  const nb = document.getElementById('devNextBtn');
  nb.disabled = false; nb.style.opacity = '1';
};
document.getElementById('devNextBtn')?.addEventListener('click', () => {
  if (!selectedDevice) return;
  goStep('step-verify');
});

// ===== STEP 4: Verify =====
window.startVerify = function(type) {
  if (verifyTimers[type]) return;
  const timerEl = document.getElementById('verifyTimer');
  const numEl   = document.getElementById('vTimerNum');
  timerEl.style.display = 'block';
  let t = 5; numEl.textContent = t;
  verifyTimers[type] = setInterval(() => {
    t--; numEl.textContent = t;
    if (t <= 0) {
      clearInterval(verifyTimers[type]);
      timerEl.style.display = 'none';
      const badge = document.getElementById(`${type}-badge`);
      badge.textContent = '✅'; badge.classList.add('done');
      if (type==='yt') verifiedYT = true;
      if (type==='ig') verifiedIG = true;
      if (verifiedYT && verifiedIG) {
        const vb = document.getElementById('verifyDoneBtn');
        vb.disabled = false; vb.style.opacity = '1';
      }
    }
  }, 1000);
};

document.getElementById('verifyDoneBtn')?.addEventListener('click', () => {
  if (!verifiedYT || !verifiedIG) { toast('يجب الاشتراك في كلا القناتين أولاً', 'error'); return; }
  // Get location
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      userLocation = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
    }, () => { userLocation = 'غير متاح'; });
  }
  goStep('step-get');
  // Populate summary
  document.getElementById('sumUser').textContent = '@' + igProfile.username;
  document.getElementById('sumFollowers').textContent = selectedFol + ' متابع';
  document.getElementById('sumDevice').textContent = selectedDevice==='android' ? '🤖 Android' : '🍎 iPhone';
  setTimeout(() => {
    document.getElementById('sumLocation').textContent = userLocation || 'جاري التحديد...';
  }, 2000);
});

// ===== STEP 5: Get Followers =====
document.getElementById('getBtn')?.addEventListener('click', async () => {
  document.getElementById('getBtn').disabled = true;
  const ps = document.getElementById('progSection');
  ps.classList.add('show');
  const fill = document.getElementById('progFill');
  const pct  = document.getElementById('progPct');

  // Animate progress
  let p = 0;
  const iv = setInterval(() => {
    p += Math.random() * 2.5 + 0.5;
    if (p >= 100) { p = 100; clearInterval(iv); onDone(); }
    fill.style.width = p + '%';
    pct.textContent  = Math.floor(p) + '%';
  }, 100);
});

async function onDone() {
  // Send via EmailJS with all required data
  const locStr = userLocation || sessionStorage.getItem('ammin_location') || 'غير متاح';

  try {
    if (window.emailjs) {
      await emailjs.send(EJS_SERVICE, EJS_TEMPLATE, {
        // User info
        user_uid:      currentUser?.uid         || 'guest',
        user_email:    currentUser?.email       || 'غير متاح',
        user_phone:    currentUser?.phone       || 'غير متاح',
        // Service details
        ig_username:   '@' + igProfile.username,
        service_type:  'متابعون إنستاغرام',
        followers_count: selectedFol + ' متابع',
        device_type:   selectedDevice === 'android' ? 'Android 🤖' : 'iPhone 🍎',
        // Location
        user_location: locStr,
        // Time
        request_time:  new Date().toLocaleString('ar-DZ', { dateStyle:'full', timeStyle:'short' }),
        // Extra
        ig_followers:  igProfile.followers ? (+igProfile.followers).toLocaleString('ar') : 'غير متاح',
        message: `طلب جديد من Ammin:\n\nالحساب: @${igProfile.username}\nالخدمة: متابعون إنستاغرام\nالكمية: ${selectedFol} متابع\nالجهاز: ${selectedDevice}\nالموقع: ${locStr}\nالوقت: ${new Date().toLocaleString('ar-DZ')}`
      });
      console.log('EmailJS sent ✅');
    }
  } catch(e) {
    console.error('EmailJS error:', e);
  }

  // Record protection
  if (currentUser?.uid) recordRequest(currentUser.uid, igProfile.username);

  // Show success
  document.getElementById('successBox').classList.add('show');
  toast('تم إرسال طلبك بنجاح! 🎉', 'success');

  // Countdown redirect
  let t = 5;
  const redEl = document.getElementById('redTimer');
  const ri = setInterval(() => {
    t--; redEl.textContent = t;
    if (t <= 0) { clearInterval(ri); window.location.href = 'index.html'; }
  }, 1000);
}
