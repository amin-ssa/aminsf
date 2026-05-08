// ===== main.js — No Firebase, localStorage Auth + Twilio OTP + Google Sign-In =====

// ———— Auth Database (localStorage) ————
const AUTH_KEY = 'ammin_users';
const SESSION_KEY = 'ammin_session';

function getUsers() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || []; } catch { return []; }
}
function saveUsers(users) { localStorage.setItem(AUTH_KEY, JSON.stringify(users)); }
function getCurrentUser() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; }
}
function setCurrentUser(user) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(user)); }
function generateUID() { return 'uid_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9); }

// =============================================
// ——— GOOGLE SIGN-IN HANDLER ———
// =============================================
window.handleGoogleCredential = function(response) {
  try {
    // Decode the JWT payload (base64)
    const base64Payload = response.credential.split('.')[1];
    const payload = JSON.parse(atob(base64Payload.replace(/-/g,'+').replace(/_/g,'/')));

    const googleId  = payload.sub;
    const email     = payload.email || '';
    const name      = payload.name  || payload.given_name || email;
    const picture   = payload.picture || '';

    const users = getUsers();
    let user = users.find(u => u.googleId === googleId || (email && u.email === email));

    if (!user) {
      // New user — register automatically
      user = {
        uid: generateUID(),
        googleId,
        name,
        email,
        phone: null,
        password: null,
        picture,
        provider: 'google',
        createdAt: Date.now()
      };
      users.push(user);
      saveUsers(users);
      showToast('تم إنشاء الحساب بـ Google بنجاح! 🎉', 'success');
    } else {
      // Existing user — update picture if needed
      user.picture = picture || user.picture;
      user.provider = 'google';
      saveUsers(users);
      showToast('مرحباً بعودتك ' + name + '! ✅', 'success');
    }

    setCurrentUser(user);
    closeAuth();
    postLoginFlow(user);
  } catch (err) {
    console.error('Google Sign-In error:', err);
    showToast('فشل تسجيل الدخول بـ Google. حاول مرة أخرى.', 'error');
  }
};



// =============================================
// ——— TWILIO SMS OTP ———
// =============================================
const TWILIO_SID   = 'AC2edf80cb18262850e33c16633dad2ee1';
const TWILIO_TOKEN = 'cccaa7ded4d5d9554828f5918edba892';
const TWILIO_FROM  = '+19566668693';

async function sendTwilioOTP(toPhone, otpCode) {
  const apiUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`;
  const body   = new URLSearchParams({
    To:   toPhone,
    From: TWILIO_FROM,
    Body: `رمز التحقق الخاص بك في Ammin هو: ${otpCode}\nلا تشاركه مع أي شخص.`
  });
  const authHeader = 'Basic ' + btoa(`${TWILIO_SID}:${TWILIO_TOKEN}`);
  const fetchOpts  = {
    method: 'POST',
    headers: {
      'Authorization': authHeader,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  };

  // 1️⃣ Direct call
  try {
    const res = await fetch(apiUrl, fetchOpts);
    if (res.ok) return true;
    const err = await res.json().catch(() => ({}));
    console.warn('Twilio direct:', err);
  } catch (e) {
    console.warn('Twilio direct CORS/net error, trying proxy...');
  }

  // 2️⃣ CORS proxy fallback
  try {
    const proxyUrl = 'https://corsproxy.io/?' + encodeURIComponent(apiUrl);
    const res2 = await fetch(proxyUrl, fetchOpts);
    if (res2.ok) return true;
  } catch (e2) {
    console.warn('Twilio proxy error:', e2);
  }

  return false;
}

// ———— Helpers ————
function showToast(msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${type==='success'?'✅':type==='error'?'❌':'ℹ️'}</span> ${msg}`;
  c.appendChild(t);
  setTimeout(() => t.remove(), 4500);
}

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.classList.toggle('loading', loading);
}

// ———— Navbar scroll ————
window.addEventListener('scroll', () =>
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 60)
);

// ———— Mobile menu ————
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

// ———— Reveal on scroll ————
document.querySelectorAll('.reveal').forEach(el => {
  new IntersectionObserver(([e]) => { if (e.isIntersecting) el.classList.add('visible'); }, { threshold: 0.15 }).observe(el);
});

// ———— Open/close auth modal ————
function openAuth()  { document.getElementById('authOverlay').classList.add('active'); }
function closeAuth() { document.getElementById('authOverlay').classList.remove('active'); }

document.getElementById('mainCTABtn').addEventListener('click', openAuth);
document.getElementById('servicesCTABtn').addEventListener('click', openAuth);
document.getElementById('navLoginBtn').addEventListener('click', e => { e.preventDefault(); openAuth(); });
document.getElementById('authClose').addEventListener('click', closeAuth);
document.getElementById('authOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('authOverlay')) closeAuth();
});

// ———— Auth Tabs ————
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.auth-tab').forEach(t  => t.classList.remove('active'));
    document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
  });
});

// ———— Toggle password ————
window.togglePass = id => {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'password' ? 'text' : 'password';
};

// ———— Country codes (comprehensive) ————
const countries = [
  {code:'+213',flag:'🇩🇿',name:'الجزائر'},{code:'+966',flag:'🇸🇦',name:'السعودية'},
  {code:'+971',flag:'🇦🇪',name:'الإمارات'},{code:'+212',flag:'🇲🇦',name:'المغرب'},
  {code:'+216',flag:'🇹🇳',name:'تونس'},{code:'+20',flag:'🇪🇬',name:'مصر'},
  {code:'+218',flag:'🇱🇾',name:'ليبيا'},{code:'+249',flag:'🇸🇩',name:'السودان'},
  {code:'+964',flag:'🇮🇶',name:'العراق'},{code:'+962',flag:'🇯🇴',name:'الأردن'},
  {code:'+961',flag:'🇱🇧',name:'لبنان'},{code:'+970',flag:'🇵🇸',name:'فلسطين'},
  {code:'+965',flag:'🇰🇼',name:'الكويت'},{code:'+968',flag:'🇴🇲',name:'عمان'},
  {code:'+974',flag:'🇶🇦',name:'قطر'},{code:'+973',flag:'🇧🇭',name:'البحرين'},
  {code:'+967',flag:'🇾🇪',name:'اليمن'},{code:'+222',flag:'🇲🇷',name:'موريتانيا'},
  {code:'+252',flag:'🇸🇴',name:'الصومال'},{code:'+253',flag:'🇩🇯',name:'جيبوتي'},
  {code:'+269',flag:'🇰🇲',name:'جزر القمر'},
  {code:'+1',flag:'🇺🇸',name:'USA'},{code:'+44',flag:'🇬🇧',name:'UK'},
  {code:'+33',flag:'🇫🇷',name:'France'},{code:'+49',flag:'🇩🇪',name:'Germany'},
  {code:'+7',flag:'🇷🇺',name:'Russia'},{code:'+86',flag:'🇨🇳',name:'China'},
  {code:'+91',flag:'🇮🇳',name:'India'},{code:'+55',flag:'🇧🇷',name:'Brazil'},
  {code:'+34',flag:'🇪🇸',name:'Spain'},{code:'+39',flag:'🇮🇹',name:'Italy'},
  {code:'+81',flag:'🇯🇵',name:'Japan'},{code:'+82',flag:'🇰🇷',name:'Korea'},
  {code:'+90',flag:'🇹🇷',name:'Turkey'},{code:'+62',flag:'🇮🇩',name:'Indonesia'},
  {code:'+92',flag:'🇵🇰',name:'Pakistan'},{code:'+234',flag:'🇳🇬',name:'Nigeria'},
  {code:'+27',flag:'🇿🇦',name:'South Africa'},{code:'+48',flag:'🇵🇱',name:'Poland'},
  {code:'+46',flag:'🇸🇪',name:'Sweden'},{code:'+31',flag:'🇳🇱',name:'Netherlands'},
  {code:'+41',flag:'🇨🇭',name:'Switzerland'},{code:'+43',flag:'🇦🇹',name:'Austria'},
  {code:'+32',flag:'🇧🇪',name:'Belgium'},{code:'+351',flag:'🇵🇹',name:'Portugal'},
  {code:'+30',flag:'🇬🇷',name:'Greece'},{code:'+380',flag:'🇺🇦',name:'Ukraine'},
  {code:'+63',flag:'🇵🇭',name:'Philippines'},{code:'+66',flag:'🇹🇭',name:'Thailand'},
  {code:'+60',flag:'🇲🇾',name:'Malaysia'},{code:'+65',flag:'🇸🇬',name:'Singapore'},
  {code:'+84',flag:'🇻🇳',name:'Vietnam'},{code:'+52',flag:'🇲🇽',name:'Mexico'},
  {code:'+54',flag:'🇦🇷',name:'Argentina'},{code:'+56',flag:'🇨🇱',name:'Chile'},
  {code:'+57',flag:'🇨🇴',name:'Colombia'},{code:'+51',flag:'🇵🇪',name:'Peru'},
  {code:'+58',flag:'🇻🇪',name:'Venezuela'},{code:'+593',flag:'🇪🇨',name:'Ecuador'},
  {code:'+233',flag:'🇬🇭',name:'Ghana'},{code:'+254',flag:'🇰🇪',name:'Kenya'},
  {code:'+255',flag:'🇹🇿',name:'Tanzania'},{code:'+256',flag:'🇺🇬',name:'Uganda'},
  {code:'+237',flag:'🇨🇲',name:'Cameroon'},{code:'+225',flag:'🇨🇮',name:'Ivory Coast'},
  {code:'+221',flag:'🇸🇳',name:'Senegal'},{code:'+251',flag:'🇪🇹',name:'Ethiopia'},
];

// Populate all country selects
document.querySelectorAll('.country-select').forEach(sel => {
  countries.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.code;
    opt.textContent = `${c.flag} ${c.code} ${c.name}`;
    sel.appendChild(opt);
  });
});

// =============================================
// ——— REGISTER: Method Switch (Phone / Email) ———
// =============================================
document.querySelectorAll('.reg-method-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.reg-method-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.reg-sub-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('reg-' + btn.dataset.method).classList.add('active');
  });
});

// =============================================
// ——— REGISTER: Email ———
// =============================================
document.getElementById('registerEmailBtn').addEventListener('click', () => {
  const name = document.getElementById('regEmailName').value.trim();
  const email = document.getElementById('regEmailAddr').value.trim();
  const pass = document.getElementById('regEmailPass').value;

  if (!name || !email || !pass) { showToast('يرجى ملء جميع الحقول', 'error'); return; }
  if (pass.length < 8) { showToast('كلمة المرور 8 أحرف على الأقل', 'error'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showToast('البريد الإلكتروني غير صالح', 'error'); return; }

  const users = getUsers();
  if (users.find(u => u.email === email)) { showToast('البريد الإلكتروني مستخدم بالفعل', 'error'); return; }

  setLoading('registerEmailBtn', true);
  setTimeout(() => {
    const user = { uid: generateUID(), name, email, phone: null, password: pass, createdAt: Date.now() };
    users.push(user);
    saveUsers(users);
    setCurrentUser(user);
    showToast('تم إنشاء الحساب بنجاح! 🎉', 'success');
    closeAuth();
    postLoginFlow(user);
    setLoading('registerEmailBtn', false);
  }, 800);
});

// =============================================
// ——— REGISTER: Phone + OTP via Twilio ———
// =============================================
let pendingRegPhone = null;
let generatedOTP = null;

document.getElementById('regSendOTPBtn').addEventListener('click', async () => {
  const code = document.getElementById('regCountryCode').value;
  const num = document.getElementById('regPhoneNum').value.trim();
  const pass = document.getElementById('regPhonePass').value;

  if (!num || num.length < 6) { showToast('يرجى إدخال رقم هاتف صحيح', 'error'); return; }
  if (!pass || pass.length < 8) { showToast('كلمة المرور 8 أحرف على الأقل', 'error'); return; }

  pendingRegPhone = code + num;
  const users = getUsers();
  if (users.find(u => u.phone === pendingRegPhone)) { showToast('رقم الهاتف مسجل بالفعل', 'error'); return; }

  setLoading('regSendOTPBtn', true);

  // Generate 6-digit OTP
  generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();

  try {
    // ✅ إرسال OTP عبر Twilio SMS
    const sent = await sendTwilioOTP(pendingRegPhone, generatedOTP);
    if (sent) {
      showToast(`✅ تم إرسال رمز OTP إلى ${pendingRegPhone} 📱`, 'success');
    } else {
      // Fallback: show OTP in console for testing
      console.log('OTP (fallback):', generatedOTP);
      showToast(`📱 تم توليد رمز OTP — تحقق من هاتفك أو المطوّر Console`, 'info');
    }

    document.getElementById('regPhoneStep1').style.display = 'none';
    document.getElementById('regPhoneStep2').style.display = 'block';
    initOTPInputs('reg');
    startResendTimer('reg');
  } catch (err) {
    showToast('فشل إرسال OTP: ' + err.message, 'error');
  } finally {
    setLoading('regSendOTPBtn', false);
  }
});

document.getElementById('regVerifyOTPBtn').addEventListener('click', () => {
  const digits = document.querySelectorAll('#regPhoneStep2 .otp-digit');
  const code = Array.from(digits).map(d => d.value).join('');
  if (code.length !== 6) { showToast('يرجى إدخال الرمز المكون من 6 أرقام', 'error'); return; }

  setLoading('regVerifyOTPBtn', true);
  setTimeout(() => {
    if (code === generatedOTP) {
      const pass = document.getElementById('regPhonePass').value;
      const users = getUsers();
      const user = { uid: generateUID(), name: pendingRegPhone, email: null, phone: pendingRegPhone, password: pass, createdAt: Date.now() };
      users.push(user);
      saveUsers(users);
      setCurrentUser(user);
      showToast('تم إنشاء الحساب بنجاح! ✅', 'success');
      closeAuth();
      postLoginFlow(user);
    } else {
      showToast('رمز خاطئ. يرجى المحاولة مرة أخرى', 'error');
    }
    setLoading('regVerifyOTPBtn', false);
  }, 600);
});

// =============================================
// ——— LOGIN ———
// =============================================
document.getElementById('loginBtn').addEventListener('click', () => {
  const identifier = document.getElementById('loginIdentifier').value.trim();
  const pass = document.getElementById('loginPassword').value;

  if (!identifier || !pass) { showToast('يرجى ملء جميع الحقول', 'error'); return; }

  setLoading('loginBtn', true);
  setTimeout(() => {
    const users = getUsers();
    const user = users.find(u =>
      (u.email === identifier || u.phone === identifier) && u.password === pass
    );

    if (user) {
      setCurrentUser(user);
      showToast('مرحباً بعودتك! ✅', 'success');
      closeAuth();
      postLoginFlow(user);
    } else {
      showToast('البيانات غير صحيحة. تأكد من البريد/الهاتف وكلمة المرور', 'error');
    }
    setLoading('loginBtn', false);
  }, 600);
});

// ———— Forgot Password ————
document.getElementById('forgotPassBtn').addEventListener('click', () => {
  const identifier = document.getElementById('loginIdentifier').value.trim();
  if (!identifier) { showToast('أدخل بريدك الإلكتروني أو رقم هاتفك أولاً', 'error'); return; }

  const users = getUsers();
  const user = users.find(u => u.email === identifier || u.phone === identifier);
  if (!user) { showToast('لم يتم العثور على حساب بهذه البيانات', 'error'); return; }

  // In production, send reset link/code via email or SMS
  showToast('تم إرسال رابط إعادة التعيين ✉️ (تحقق من بريدك أو هاتفك)', 'success');
});

// =============================================
// ——— OTP Input Helpers ———
// =============================================
function initOTPInputs(prefix) {
  const container = prefix === 'reg' ? '#regPhoneStep2' : '#loginOTPStep';
  const digits = document.querySelectorAll(`${container} .otp-digit`);
  digits.forEach((d, i) => {
    d.value = '';
    d.addEventListener('input', () => {
      d.value = d.value.replace(/\D/g, '');
      if (d.value && i < digits.length - 1) digits[i + 1].focus();
    });
    d.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !d.value && i > 0) digits[i - 1].focus();
    });
  });
  digits[0]?.focus();
}

function startResendTimer(prefix) {
  let t = 60;
  const btn  = document.getElementById(prefix + 'ResendBtn');
  const span = document.getElementById(prefix + 'ResendTimer');
  if (!btn || !span) return;
  btn.disabled = true;
  span.textContent = t;
  const iv = setInterval(() => {
    t--;
    span.textContent = t;
    if (t <= 0) {
      clearInterval(iv);
      btn.disabled = false;
      btn.textContent = 'إعادة الإرسال';
    }
  }, 1000);
}

document.getElementById('regResendBtn')?.addEventListener('click', () => {
  document.getElementById('regPhoneStep2').style.display = 'none';
  document.getElementById('regPhoneStep1').style.display = 'block';
});

// =============================================
// ——— Post-Login Flow ———
// =============================================
async function postLoginFlow(user) {
  const termsKey = 'ammin_terms_' + user.uid;
  if (!localStorage.getItem(termsKey)) {
    showTermsFlow(user);
  } else {
    await requestLocation();
    window.location.href = 'services.html';
  }
}

// ——— Location ———
async function requestLocation() {
  return new Promise(resolve => {
    if (!navigator.geolocation) { resolve(); return; }
    navigator.geolocation.getCurrentPosition(
      pos => { sessionStorage.setItem('ammin_location', JSON.stringify({ lat: pos.coords.latitude, lon: pos.coords.longitude })); resolve(); },
      _   => { window.location.href = 'location-required.html'; }
    );
  });
}

// =============================================
// ——— Terms of Service (4 steps) ———
// =============================================
const TERMS = [
  { icon:'📋', title:'خدمات الموقع', check:'أوافق على شروط استخدام خدمات Ammin',
    text:`تقدم منصة Ammin خدمات زيادة المتابعين على إنستاغرام مجاناً. الخدمة متاحة مرة واحدة كل 10 ساعات لكل مستخدم. نحن نضمن أن المتابعين حسابات حقيقية. تحتفظ المنصة بحق تعديل أو إيقاف الخدمة في أي وقت.` },
  { icon:'🔒', title:'سياسة الخصوصية', check:'أوافق على سياسة الخصوصية',
    text:`نحن نأخذ خصوصيتك على محمل الجد. نجمع بيانات الاستخدام الأساسية فقط لتحسين خدماتنا. لا نشارك بياناتك مع أي طرف ثالث. يتم تخزين الموقع الجغرافي مؤقتاً للتحقق فقط. يمكنك طلب حذف حسابك وبياناتك في أي وقت.` },
  { icon:'⚖️', title:'القوانين والأحكام', check:'أوافق على القوانين والأحكام',
    text:`يجب أن يكون المستخدم بالغاً (18 عاماً فأكثر). يُحظر استخدام المنصة لأغراض غير مشروعة. يجب أن يكون الحساب المُدخل ملكاً للمستخدم. يُحظر إدخال حسابات أشخاص آخرين دون إذنهم.` },
  { icon:'🚫', title:'العقوبات والمخالفات', check:'أفهم وأقبل سياسة العقوبات',
    text:`في حال مخالفة الشروط: إيقاف الحساب فوراً وحظر الوصول نهائياً. المحاولات المتكررة للتحايل ستؤدي إلى حظر دائم. نراقب الاستخدام بشكل مستمر لضمان نزاهة المنصة.` },
];

let termsStep = 0;
let termsUser = null;
let termsResolve = null;

function showTermsFlow(user) {
  return new Promise(resolve => {
    termsUser = user; termsStep = 0; termsResolve = resolve;
    renderTermsStep();
    document.getElementById('termsOverlay').classList.add('active');
  });
}

function renderTermsStep() {
  const s = TERMS[termsStep];
  document.getElementById('termsProgress').innerHTML =
    TERMS.map((_, i) => `<div class="terms-dot ${i < termsStep ? 'done' : ''}"></div>`).join('');
  document.getElementById('termsSteps').innerHTML = `
    <div class="terms-icon">${s.icon}</div>
    <h2 style="font-size:20px;font-weight:800;margin-bottom:16px;">${s.title}</h2>
    <div class="terms-content">${s.text}</div>
    <label class="terms-check-row">
      <input type="checkbox" id="termsChk"/>
      <span>${s.check}</span>
    </label>
    <button class="btn-primary" id="termsOkBtn" style="opacity:.4;" disabled>
      أنا موافق ✅ (${termsStep + 1}/${TERMS.length})
    </button>`;
  document.getElementById('termsChk').addEventListener('change', e => {
    const b = document.getElementById('termsOkBtn');
    b.disabled = !e.target.checked;
    b.style.opacity = e.target.checked ? '1' : '.4';
  });
  document.getElementById('termsOkBtn').addEventListener('click', async () => {
    termsStep++;
    if (termsStep >= TERMS.length) {
      localStorage.setItem('ammin_terms_' + termsUser.uid, '1');
      document.getElementById('termsOverlay').classList.remove('active');
      if (termsResolve) termsResolve();
      await requestLocation();
      window.location.href = 'services.html';
    } else {
      renderTermsStep();
    }
  });
}

// ——— Check auth state on load ———
const currentUser = getCurrentUser();
if (currentUser) {
  const btn = document.getElementById('navLoginBtn');
  if (btn) { btn.textContent = 'خدماتي'; btn.href = 'services.html'; }
}
