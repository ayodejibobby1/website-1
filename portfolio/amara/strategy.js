const nodes = document.querySelectorAll('.map button');
nodes.forEach(node => node.addEventListener('click', () => {
  nodes.forEach(item => {
    const selected = item === node;
    item.setAttribute('aria-current', String(selected));
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
}));
