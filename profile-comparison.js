(() => {
  const panel = document.getElementById('serp');
  const buttons = document.querySelectorAll('#demo .switch button');
  let interacted = false;

  function select(mode) {
    panel.dataset.mode = mode;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.m === mode));
    }
    for (const text of panel.querySelectorAll('.a, .b')) {
      const visible = text.classList.contains(mode === 'after' ? 'a' : 'b');
      text.setAttribute('aria-hidden', String(!visible));
    }
  }

  select('before');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      interacted = true;
      select(button.dataset.m);
    });
  }

  // Show the resolved profiles once, unless the visitor has already chosen a view.
  if (!('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    if (!motion.matches) {
      setTimeout(() => {
        if (!interacted && !motion.matches) select('after');
      }, 1300);
    }
  }, { threshold: 0.18 });
  observer.observe(panel);
})();
