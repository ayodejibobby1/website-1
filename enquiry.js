(() => {
  const aliases = {
    "Website design": "Web Development",
    "Profile optimisation": "Digital Presence and Personal Branding",
    "Google search visibility": "SEO and Search Visibility",
    "Regional search visibility": "SEO and Search Visibility",
    "Ongoing management": "Digital Presence and Personal Branding",
    "Sales funnel and email marketing": "Digital Marketing"
};
  const choice = new URLSearchParams(location.search).get('interest');
  const form = document.getElementById('enquiry');
  form.noValidate = true;
  for (const box of form.querySelectorAll('[name="interest"]')) {
    if (box.value === (aliases[choice] || choice)) box.checked = true;
  }
  const status = document.getElementById('status');
  const button = form.querySelector('button[type="submit"]');
  const messages = {
    'f-name': 'Enter your full name.',
    'f-email': 'Enter a valid email address.',
    'f-profile': 'Choose the option that describes you.',
    'f-msg': 'Tell us about your project.'
  };
  const fields = Object.keys(messages).map(id => document.getElementById(id));
  function validate(field) {
    const valid = field.checkValidity() && !!field.value.trim();
    document.getElementById(field.getAttribute('aria-describedby')).textContent = valid ? '' : messages[field.id];
    field.setAttribute('aria-invalid', String(!valid));
    return valid;
  }
  fields.forEach(field => field.addEventListener('blur', () => validate(field)));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    status.textContent = '';
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) return invalid[0].focus();
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const result = await fetch(form.action, {
        method: 'POST', body: new FormData(form), headers: {Accept: 'application/json'}
      });
      if (result.ok) {
        form.reset();
        status.textContent = 'Thank you. Your enquiry has been sent.';
      } else {
        status.textContent = 'Your enquiry was not sent. Try again or email ayodejibobbydigital@gmail.com.';
      }
    } catch {
      status.textContent = 'We could not confirm delivery. Check your connection or email ayodejibobbydigital@gmail.com.';
    } finally {
      button.disabled = false;
    }
  });
})();
