const repairs = Array.from(document.querySelectorAll('.choices button'));
const issue = document.querySelector('#issue');
const statusLine = document.querySelector('[role=status]');
function choose(index) {
  issue.selectedIndex = index;
  price();
  repairs.forEach((button,i) => {
    button.setAttribute('aria-pressed',String(i === index));
    document.querySelectorAll('#repairs .panel div')[i].hidden = i !== index;
  });
  statusLine.textContent = '';
}
repairs.forEach((button,i) => {
  issue.add(new Option(button.textContent));
  button.onclick = () => choose(i);
});
issue.onchange = () => choose(issue.selectedIndex);
function followHash() {
  const index = repairs.findIndex(b => '#' + b.id === location.hash);
  if (index >= 0) {
    choose(index);
    document.querySelector('#repairs').scrollIntoView();
  }
}
window.addEventListener('hashchange',followHash);
followHash();
const form = document.querySelector('form');
form.oninput = () => statusLine.textContent = '';
form.onsubmit = event => {
  event.preventDefault();
  statusLine.textContent = 'Preview only — ' + issue.value + ' · ' + document.querySelector('#time').value + '. No visit booked.';
};

function price() {
  const i = issue.selectedIndex;
  const clean = document.getElementById('clean').checked;
  const total = [95,65,85,35][i] + (clean ? 20 : 0);
  const label = (i===3 ? 'Diagnosis' : 'Estimate from') + ' £' + total;
  document.getElementById('estimate').textContent = label;
  document.getElementById('summary').textContent = label + (clean ? ' including clean' : '');
  statusLine.textContent = '';
}
document.getElementById('clean').onchange = price;
price();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const photo = document.querySelector('figure img');
  window.addEventListener('scroll', () => {
    if (scrollY < 1400) photo.style.transform = 'translateY('+Math.min(scrollY*.09,75)+'px)';
  }, {passive:true});
  const reveal = new IntersectionObserver(entries=>entries.forEach(entry=>{
    if (entry.isIntersecting) {
      entry.target.animate([{opacity:.5,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:450});
      reveal.unobserve(entry.target);
    }
  }));
  document.querySelectorAll('main section:not(.hero)').forEach(s=>reveal.observe(s));
}
