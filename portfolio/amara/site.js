const menu = document.querySelector('#menu');
menu.onclick = () => {
  const open = document.querySelector('nav').classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
};
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.remove('waiting');
  }));
  document.querySelectorAll('section').forEach(section => {
    if (section.getBoundingClientRect().top > innerHeight) section.classList.add('waiting');
    observer.observe(section);
  });
}
const form = document.querySelector('form');
if (form) {
  if (location.hash === '#speaking') form.querySelector('select').value = 'Speaking';
  form.onsubmit = event => {
    event.preventDefault();
    const status = document.querySelector('[role=status]');
    if (form.querySelector('textarea').value.trim().length < 15) {
      status.textContent = 'Please describe your request in at least 15 characters.';
      return;
    }
    status.textContent = form.querySelector('select').value + ' enquiry preview complete. Nothing was sent or saved.';
    form.reset();
  };
}
const toggles = document.querySelectorAll('[aria-pressed]');
toggles.forEach(button => button.onclick = () => {
  toggles.forEach(other => {
    other.setAttribute('aria-pressed', String(button === other));
    document.getElementById(other.getAttribute('aria-controls')).hidden = button !== other;
  });
});
