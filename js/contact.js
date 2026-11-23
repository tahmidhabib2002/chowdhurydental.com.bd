/* Appointment form — EmailJS (keys unchanged from previous site) */
(function () {
  'use strict';
  var form = document.getElementById('appointmentForm');
  if (!form) return;
  var btn = document.getElementById('submitBtn');
  var ok = document.getElementById('successMsg');
  var err = document.getElementById('errorMsg');
  var btnHTML = btn.innerHTML;
  var initDone = false;
  function init() {
    if (!initDone && window.emailjs) { window.emailjs.init('mgr_hDpn5ZimgiqMV'); initDone = true; }
    return initDone;
  }
  // Earliest selectable date = today
  var d = document.getElementById('date');
  if (d) d.min = new Date().toISOString().slice(0, 10);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    ok.classList.remove('show'); err.classList.remove('show');
    var name = form.from_name.value.trim(), phone = form.phone_number.value.trim(), msg = form.message.value.trim();
    var digits = phone.replace(/[০-৯]/g, function (c) { return '০১২৩৪৫৬৭৮৯'.indexOf(c); }).replace(/\D/g, '');
    if (!name) { form.from_name.focus(); return; }
    if (digits.length < 10) { form.phone_number.focus(); form.phone_number.setCustomValidity('সঠিক ফোন নম্বর দিন'); form.phone_number.reportValidity(); form.phone_number.setCustomValidity(''); return; }
    if (!msg) { form.message.focus(); return; }
    if (!init()) { err.classList.add('show'); return; }

    btn.disabled = true;
    btn.textContent = 'পাঠানো হচ্ছে...';
    window.emailjs.send('service_oy5veii', 'template_33jcj48', {
      from_name: name,
      phone_number: phone,
      email: form.email.value.trim() || 'ইমেইল দেওয়া হয়নি',
      date: form.date.value || 'তারিখ উল্লেখ নেই',
      service_type: form.service_type.value,
      message: msg
    }).then(function () {
      ok.classList.add('show');
      form.reset();
      ok.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }).catch(function (e2) {
      console.error('EmailJS Error:', e2);
      err.classList.add('show');
      err.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }).then(function () {
      btn.disabled = false;
      btn.innerHTML = btnHTML;
    });
  });
})();
