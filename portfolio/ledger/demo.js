const form = document.querySelector('form');
if (form) {
  const first = form.querySelector('#first');
  const error = form.querySelector('[role=alert]');
  form.addEventListener('invalid', event => {
    error.textContent = event.target.id === 'first' ? 'Enter your first name.' : 'Enter an email such as ada@example.com.';
  }, true);
  form.oninput = () => error.textContent = '';
  form.onsubmit = event => {
    event.preventDefault();
    if (!/\p{L}/u.test(first.value)) {
      first.focus();
      error.textContent = 'Please include a letter in your first name.';
      return;
    }
    const series = form.querySelector('#opt').checked;
    form.reset();
    location.href = 'thanks.html' + (series ? '#series' : '');
  };
}
const booking = document.querySelector('#book');
if (booking) {
  const choice = document.querySelector('#choice');
  if (location.hash === '#series') {
    choice.innerHTML = 'No emails sent. <a href="campaign.html#emails">Preview your five emails →</a>';
  } else {
    choice.textContent = 'Workbook only. No emails scheduled.';
  }
  booking.onclick = () => {
    booking.hidden = true;
    document.querySelector('[role=status]').textContent = 'Demo complete. You reached the booking confirmation. No reservation was made.';
  };
}
document.querySelectorAll('.stop').forEach(button => {
  button.onclick = () => document.querySelectorAll('.stop').forEach(item => {
    item.disabled = true;
    item.textContent = 'Demo subscription ended';
  });
});
