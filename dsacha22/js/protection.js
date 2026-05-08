// ===== Protection System (10 hours per user) =====

const PROTECTION_KEY = 'ammin_protection';
const COOLDOWN_MS = 10 * 60 * 60 * 1000; // 10 hours

export function getProtectionData() {
  try {
    const raw = localStorage.getItem(PROTECTION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

export function saveProtectionData(data) {
  localStorage.setItem(PROTECTION_KEY, JSON.stringify(data));
}

export function checkUserCooldown(uid) {
  const data = getProtectionData();
  if (!data[uid]) return { allowed: true, remaining: 0 };
  const elapsed = Date.now() - data[uid].lastRequest;
  if (elapsed >= COOLDOWN_MS) return { allowed: true, remaining: 0 };
  const remaining = COOLDOWN_MS - elapsed;
  return { allowed: false, remaining };
}

export function checkUsernameCooldown(igUsername) {
  const data = getProtectionData();
  const key = 'ig_' + igUsername.toLowerCase();
  if (!data[key]) return { allowed: true, remaining: 0 };
  const elapsed = Date.now() - data[key].lastRequest;
  if (elapsed >= COOLDOWN_MS) return { allowed: true, remaining: 0 };
  const remaining = COOLDOWN_MS - elapsed;
  return { allowed: false, remaining };
}

export function recordRequest(uid, igUsername) {
  const data = getProtectionData();
  const now = Date.now();
  data[uid] = { lastRequest: now };
  data['ig_' + igUsername.toLowerCase()] = { lastRequest: now };
  saveProtectionData(data);
}

export function formatRemainingTime(ms) {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h} ساعة و${m} دقيقة`;
}
