// ===== EmailJS Service =====
// Service:  service_xhv76rt
// Template: template_e06azdr
// Key:      v8IJXFwsJ_J6ilPvw

const EJS_SERVICE  = 'service_xhv76rt';
const EJS_TEMPLATE = 'template_e06azdr';
const EJS_KEY      = 'v8IJXFwsJ_J6ilPvw';

export function initEmailJS() {
  if (window.emailjs) {
    emailjs.init(EJS_KEY);
    console.log('EmailJS initialized ✅');
  }
}

/**
 * إرسال معلومات الطلب كاملة إلى بريد المشرف.
 * يُستدعى بعد كل طلب ناجح من صفحة services.html
 */
export async function sendRequestEmail(params = {}) {
  if (!window.emailjs) {
    console.warn('EmailJS not loaded');
    return false;
  }

  emailjs.init(EJS_KEY);

  const templateParams = {
    // معلومات المستخدم
    user_uid:        params.uid       || 'N/A',
    user_name:       params.name      || 'N/A',
    user_email:      params.email     || 'N/A',
    user_phone:      params.phone     || 'N/A',
    // معلومات الخدمة
    ig_username:     params.igUsername     || 'N/A',
    ig_followers:    params.igFollowers    || 'N/A',
    followers_count: params.followersCount || 'N/A',
    device_type:     params.device         || 'N/A',
    service_type:    params.serviceType    || 'متابعون إنستاغرام',
    // الموقع والوقت
    user_location:   params.location   || 'غير متاح',
    request_time:    new Date().toLocaleString('ar-DZ', { dateStyle: 'full', timeStyle: 'short' }),
    // رسالة ملخصة
    message: [
      '📋 طلب جديد من منصة Ammin',
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      `👤 المستخدم    : ${params.name  || 'N/A'}`,
      `🆔 UID         : ${params.uid   || 'N/A'}`,
      `📧 الإيميل     : ${params.email || 'N/A'}`,
      `📱 الهاتف      : ${params.phone || 'N/A'}`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      `📸 حساب IG     : @${params.igUsername || 'N/A'}`,
      `👥 متابعون IG  : ${params.igFollowers || 'N/A'}`,
      `✨ الكمية المطلوبة : ${params.followersCount || 'N/A'} متابع`,
      `📲 الجهاز      : ${params.device || 'N/A'}`,
      '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
      `📍 الموقع      : ${params.location || 'غير متاح'}`,
      `🕐 وقت الطلب   : ${new Date().toLocaleString('ar-DZ')}`,
    ].join('\n')
  };

  try {
    await emailjs.send(EJS_SERVICE, EJS_TEMPLATE, templateParams);
    console.log('✅ EmailJS: تم إرسال بريد الطلب بنجاح');
    return true;
  } catch (err) {
    console.error('❌ EmailJS Error:', err);
    return false;
  }
}
