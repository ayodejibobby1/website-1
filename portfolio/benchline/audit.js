const [before,after] = measurements;
const get = id => document.getElementById(id);
function switchGroup(key, render) {
  const buttons = document.querySelectorAll('[data-'+key+']');
  buttons.forEach(button => button.onclick = () => {
    buttons.forEach(other => other.setAttribute('aria-pressed',String(button === other)));
    render(button.dataset[key]);
  });
  render(Array.from(buttons).find(b=>b.getAttribute('aria-pressed')==='true').dataset[key]);
}
switchGroup('size',width => {
  get('chart').innerHTML = measurements.map((row,i) =>
    '<div>'+ (i?'After':'Before')+' · '+row[width].toLocaleString('en-GB')+' bytes</div><div class="track"><i></i></div>'
  ).join('')+'<b class="saving">'+((1-after[width]/before[width])*100).toFixed(1)+'% smaller</b> at '+width+' px';
  get('chart').querySelectorAll('i').forEach((bar,i)=>bar.style.width=100*measurements[i][width]/before[width]+'%');
});
const checks = [
 ['Page title','title','Put the service and city in the title so the page is understandable outside the site.'],
 ['Description','description','Summarise the available repairs and visit options. Search engines may select different snippet text.'],
 ['Main heading','heading','Replace the greeting with the service and city customers are looking for.'],
 ['Image alternative','alt','Describe the visible repair for readers who cannot see the image.'],
 ['Image dimensions','dimensions','Supply width and height to reserve space before the photo loads.'],
 ['Local business data','schema','Match the structured name and service area to the visible workshop details.'],
 ['In-page links','links','Use descriptive links to the price guide and visit planner. This count covers main-content fragment links.'],
 ['Indexing safeguard','noindex','Keep both portfolio examples out of the search index.']
];
get('structure').innerHTML = [['Title characters','title'],['Description characters','description'],['In-page links','links']].map(([label,key]) =>
 '<p>'+label+'<b>'+measurements.map(row=>key==='links'?row[key]:row[key].length).join(' → ')+'</b></p>').join('');
switchGroup('mode',mode=>{
 const container=get('findings');
 const expanded=Array.from(container.children,d=>d.open);
 container.replaceChildren();
 checks.forEach(([label,key,action],i)=>{
   const detail=document.createElement('details');
   const value=measurements[mode][key];
   detail.open=expanded[i] ?? i===0;
   detail.innerHTML='<summary>'+label+'<span></span></summary><p>'+action+'</p>';
   detail.querySelector('span').textContent=typeof value==='boolean'?(value?'Present':'Missing'):value===''?'Missing':value;
   container.append(detail);
 });
});
const examples=[
 ['Price comparison','Show the starting cost and what changes it.','screen','Laptop screen repair in Bristol','From £95 including labour. Check panel and cable options before booking.'],
 ['Troubleshooting','Explain battery testing before suggesting a replacement.','battery','Laptop battery checks in Bristol','Compare charging faults and battery wear. Replacement from £65.'],
 ['Service comparison','Explain compatibility and the separate migration cost.','ssd','Desktop SSD upgrades in Redland','Drive health checks and SSD upgrades from £85. Ask about moving your files.'],
 ['Local appointment','Make diagnostic fees and drop-off hours easy to find.','power','Computer diagnosis in Redland, Bristol','Book a weekday drop-off for a £35 start-up diagnosis.']
];
const query=get('query');
query.onchange=()=>{
 const [type,action,id,title,copy]=examples[query.selectedIndex];
 get('reason').innerHTML='<h3>'+type+'</h3><p>'+action+'</p>';
 get('term').textContent=query.value;
 get('result').textContent=title;
 get('result').href='index.html#'+id;
 get('snippet').textContent=copy;
};
query.onchange();
const wipe = document.querySelector('.wipe');
const slider = wipe.querySelector('input');
slider.oninput = () => wipe.style.setProperty('--position', slider.value+'%');
switchGroup('view',width=>{
  wipe.classList.toggle('phone',width==='390');
  wipe.querySelectorAll('img').forEach((img,i)=>img.src=(i?'before':'after')+width+'.webp');
});
function mapQuery(){
  const i=query.selectedIndex;
  const labels=[query.value,examples[i][0],['Screen replacement','Battery check','SSD upgrade','Start-up diagnosis'][i]];
  document.querySelectorAll('.route b').forEach((b,j)=>{
    b.textContent=labels[j];
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      b.animate([{opacity:0,transform:'translateX(-6px)'},{opacity:1,transform:'none'}],{duration:300,delay:j*110,fill:'backwards'});
  });
}
query.addEventListener('change',mapQuery);
mapQuery();
const sections=document.querySelectorAll('main>section[id],.dark');
const links=document.querySelectorAll('aside a');
function activeLink(){
  let active=0;
  sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.4) active=i});
  links.forEach((a,i)=>a.classList.toggle('active',i===active));
}
addEventListener('scroll',activeLink,{passive:true});
activeLink();
