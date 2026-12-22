const $ = selector=>document.querySelector(selector);
const main=$('main');
const money=n=>'£'+n.toLocaleString('en-GB');
const link=(path,text)=>'<a class="cta" href="#'+path+'">'+text+' <span>→</span></a>';
const slug=p=>p.name.toLowerCase().replaceAll(' ','-');
const productURL=p=>'#piece/'+slug(p);
const read=()=>{try{return JSON.parse(localStorage.getItem('orvelle.v1'))}catch{return null}};
let state=read()||{bag:[],saved:[],order:null};
let timer;
function notify(text){
 $('#toast').textContent=text;
 clearTimeout(timer);
 timer=setTimeout(()=>$('#toast').textContent='',2800);
}
function counters(){
 $('#count').textContent=state.bag.reduce((n,line)=>n+line.qty,0);
 $('#saved').textContent=state.saved.length||'';
}
function persist(){
 counters();
 try{localStorage.setItem('orvelle.v1',JSON.stringify(state))}
 catch{notify('Storage unavailable. Selections last until reload.')}
}
function heart(p){
 const on=state.saved.includes(p.id);
 return `<button class="heart" data-save="${p.id}" aria-label="Save ${p.name}" aria-pressed="${on}">${on?'♥':'♡'}</button>`;
}
function cards(list){
 return list.map(p=>`<div class="card"><a href="${productURL(p)}"><div class="frame"><img src="p${p.id}.webp" alt="${p.name}, ${p.finishes[0]}" loading="lazy"></div>
 <div class="caption"><b>${p.name}</b><span>${money(p.price)}</span></div></a>${heart(p)}</div>`).join('');
}
function roomPage(key){
 const [title,copy]=rooms[key];
 return `<section><small>Orvelle / Interiors</small><h1>${title}</h1><p>${copy}</p>
 <div class="roomnav">${Object.keys(rooms).map(k=>`<a href="#rooms/${k}" ${k===key?'aria-current="page"':''}>${rooms[k][0]}</a>`).join('')}</div>
 <img class="wide" src="${key}.webp" alt="${title}"><h2>Shop the room</h2><div class="grid">${cards(products.filter(p=>p.room===key))}</div></section>`;
}
function home(){
 return `<div class="hero"><img src="living.webp" fetchpriority="high" alt="Onda armchair and Lino sofa in afternoon light"><div>
 <small>Collection N° 01 &nbsp; / &nbsp; Living</small><h1>Stillness<br><i>in form.</i></h1>
 ${link('shop','Shop the collection')}</div><a href="#rooms/living">Shop this room →</a></div>
 <section><div class="bar"><h2>The house edit</h2><a href="#shop">View all pieces →</a></div><div class="grid">${cards([0,5,9,1].map(i=>products[i]))}</div></section>
 <div class="editorial"><img loading="lazy" src="reading.webp" alt="Sella chair by a garden window"><div><small>Room studies / 02</small><h2>A corner<br><i>to linger in.</i></h2>${link('rooms/reading','Explore the room')}</div></div>`;
}
function catalogue(category,focus){
 const cats=[...new Set(products.map(p=>p.category))];
 main.innerHTML=`<section><small>Furniture &amp; objects</small><h1>The collection</h1>
 <div class="filters"><input type="search" placeholder="Search pieces" aria-label="Search products">
 <select aria-label="Category"><option value="">All categories</option>${cats.map(c=>'<option>'+c+'</option>').join('')}</select>
 <select aria-label="Maximum price"><option value="99999">Any price</option><option value="500">Up to £500</option><option value="1500">Up to £1,500</option></select>
 <select aria-label="Sort products"><option value="0">Featured</option><option value="1">Price · low to high</option><option value="-1">Price · high to low</option></select></div>
 <div class="bar"><p id="matches" aria-live="polite"></p><button id="reset">Clear filters</button></div><div class="grid"></div></section>`;
 const [q,cat,max,sort]=document.querySelectorAll('.filters>*');
 if(cats.includes(category))cat.value=category;
 function update(){
  const list=products.filter(p=>(!cat.value||p.category===cat.value)&&p.price<=Number(max.value)&&[p.name,p.category,...p.finishes].join(' ').toLowerCase().includes(q.value.trim().toLowerCase()));
  list.sort((a,b)=>(a.price-b.price)*Number(sort.value));
  $('#matches').textContent=list.length?list.length+(list.length===1?' piece':' pieces'):'No matches. Try another material.';
  $('.grid').innerHTML=cards(list);
 }
 $('.filters').oninput=update;
 $('#reset').onclick=()=>{q.value='';cat.selectedIndex=max.selectedIndex=sort.selectedIndex=0;update()};
 update();
 if(focus)q.focus();
}
function piece(p){
 main.innerHTML=`<section class="split"><div><button class="zoom" aria-label="Zoom photograph"><img id="photo" src="p${p.id}.webp" alt="${p.name}"><span>Zoom +</span></button>
 <div class="thumbs"><button aria-pressed="true">Studio</button><button aria-pressed="false">In the room</button></div></div>
 <div><a href="#shop/${p.category}">← ${p.category}</a><h1>${p.name}</h1><b>${money(p.price)}</b><p>${p.description}</p>
 <label>Finish<select>${p.finishes.map(f=>'<option>'+f+'</option>').join('')}</select></label>
 <p class="note">Photographed in ${p.finishes[0]}.</p>
 <div class="buy"><button id="add" class="cta">Add to bag <span>+</span></button>${heart(p)}</div>
 <details><summary>Dimensions &amp; care</summary><p>W × D × H in cm · ${p.size}</p>Dust gently with a dry, soft cloth. Keep away from moisture and direct heat.</details>
 <details><summary>Delivery options</summary>Standard UK delivery is £35 or free from £1,500. Room placement is £95 per order. Demo orders only.</details>
 </div></section><section><h2>In the same room</h2><div class="grid">${cards(products.filter(a=>a.room===p.room&&a!==p))}</div></section>`;
 const buttons=document.querySelectorAll('.thumbs button');
 buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  $('#photo').src=(i?p.room:'p'+p.id)+'.webp';
  $('#photo').alt=p.name+(i?' in the room':' studio view');
 });
 $('.zoom').onclick=()=>{
  $('dialog img').src=$('#photo').src;
  $('dialog img').alt=$('#photo').alt;
  $('dialog').showModal();
  const box=$('dialog');
  const centre=()=>box.scrollTo((box.scrollWidth-box.clientWidth)/2,(box.scrollHeight-box.clientHeight)/2);
  $('dialog img').decode().then(centre);
 };
 $('#add').onclick=()=>{
  const finish=$('main select').value;
  const line=state.bag.find(l=>l.id===p.id&&l.finish===finish);
  if(line)line.qty++;else state.bag.push({id:p.id,finish,qty:1});
  persist();location.hash='bag';
 };
}
function empty(title){
 main.innerHTML='<section><h1>'+title+'</h1>'+link('shop','Browse the collection')+'</section>';
}
function basket(mode){
 const done=mode==='confirmation',edit=mode==='bag';
 const lines=done?state.order?.lines:state.bag;
 if(!lines?.length)return empty(done?'No recent order':'Your bag is empty');
 const subtotal=lines.reduce((sum,l)=>sum+l.qty*products[l.id].price,0);
 const standard=subtotal>=1500?0:35;
 const title=done?'Order confirmed':edit?'Your bag':'Checkout';
 main.innerHTML=`<section><small>Orvelle / ${done?'Demo confirmation':'Shopping'}</small><h1>${title}</h1>
 ${done?'<p>This simulated order is complete. No payment was taken and nothing will be shipped.</p>':''}
 <div class="split order"><div>${lines.map((line,i)=>{
 const p=products[line.id];
 return `<div class="line"><a href="${productURL(p)}"><img src="p${line.id}.webp" alt="${p.name}"></a><div><b>${p.name}</b><p>${line.finish} · ${money(p.price)} each</p>
 ${edit?`<button aria-label="Decrease quantity" data-change="${i}" value="-1" ${line.qty===1?'disabled':''}>−</button> ${line.qty} <button aria-label="Increase quantity" data-change="${i}" value="1">+</button> <button data-change="${i}" value="0">Remove</button>`:'Qty '+line.qty}</div><b>${money(line.qty*p.price)}</b></div>`;
 }).join('')}<p><a href="#shop">Continue shopping</a></p></div>
 <div class="summary"><h2>Order summary</h2>
 ${edit?'<p>Standard UK delivery. Free from £1,500.</p>':done?'<p>'+state.order.method+'</p>':`<label>Delivery method<select><option>Standard UK delivery</option><option>Room placement</option></select></label><p>Simulation only. No personal details or payment required.</p>`}
 <div id="totals" aria-live="polite"></div>
 ${edit?link('checkout','Checkout'):done?link('home','Return home'):'<button class="cta" id="place">Place demo order →</button><p><a href="#bag">Edit bag</a></p>'}</div></div></section>`;
 let fee=done?state.order.fee:standard;
 function totals(){
  $('#totals').innerHTML=['Subtotal','Delivery','Total'].map((t,i)=>'<p class="bar">'+t+'<b>'+money([subtotal,fee,subtotal+fee][i])+'</b></p>').join('');
 }
 totals();
 if(edit)document.querySelectorAll('[data-change]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.change);
  if(+b.value)lines[i].qty+=Number(b.value);else lines.splice(i,1);
  persist();basket(mode);
 });
 if(mode==='checkout'){
  const delivery=$('main select');
  delivery.onchange=()=>{fee=delivery.selectedIndex?95:standard;totals()};
  $('#place').onclick=()=>{
   state.order={lines,fee,method:delivery.value};state.bag=[];persist();location.hash='confirmation';
  };
 }
}
function info(contact){
 main.innerHTML=`<section class="split"><img src="${contact?'reading':'dining'}.webp" alt="Orvelle interior"><div><small>Orvelle / Studio</small>${contact?
 `<h1>Contact</h1><p>Try a product enquiry with sample text. Nothing is saved or sent.</p><form autocomplete="off"><label>Topic<select><option>Materials</option><option>Dimensions</option><option>Delivery</option></select></label><label>Question<textarea required maxlength="500" rows="4"></textarea></label><button class="cta">Preview enquiry</button><p role="status"></p></form>`:
 `<h1>Our story</h1><p>Orvelle begins with a room at the end of the day. A table catches the last light. The chair beside it leaves enough space to stretch out.</p><p>Our first collection brings together twelve pieces in walnut, stone, glass and cloth. Each is shown alone and in a room, so you can judge its proportions alongside the others.</p>${link('rooms/dining','Visit the dining room')}`}</div></section>`;
 if(contact)$('form').onsubmit=e=>{
  e.preventDefault();
  $('form [role=status]').textContent=$('textarea').value.trim()?$('select').value+' enquiry preview · '+$('textarea').value:'Please enter a question.';
 };
}
function menu(open){
 $('#menu').setAttribute('aria-expanded',String(open));
 $('#nav').classList.toggle('open',open);
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
$('dialog button').onclick=()=>$('dialog').close();
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-save]');
 if(e.target.closest('a'))menu(false);
 if(!button)return;
 const p=products[+button.dataset.save];
 const saved=state.saved.includes(p.id);
 state.saved=saved?state.saved.filter(i=>i!==p.id):[...state.saved,p.id];
 button.outerHTML=heart(p);
 notify(saved?'Removed from wishlist':'Saved to wishlist');
 persist();
 if(location.hash==='#wishlist')render();
});
function render(){
 const [page,key]=location.hash.slice(1).split('/');
 menu(false);$('dialog').close();main.focus({preventScroll:true});
 if(page==='shop'||page==='search')catalogue(key,page==='search');
 else if(page==='rooms')main.innerHTML=roomPage(Object.hasOwn(rooms,key)?key:'living');
 else if(page==='wishlist'){
  if(!state.saved.length)empty('Your wishlist is empty');
  else main.innerHTML='<section><h1>Wishlist</h1><div class="grid">'+cards(state.saved.map(i=>products[i]))+'</div></section>';
 }else if(page==='piece'){
  const p=products.find(p=>slug(p)===key);
  if(p)piece(p);else empty('Piece unavailable');
 }else if(['bag','checkout','confirmation'].includes(page))basket(page);
 else if(['about','contact'].includes(page))info(page==='contact');
 else main.innerHTML=home();
 document.title=main.querySelector('h1').innerText.replaceAll('\n',' ')+' — Orvelle';
 counters();
 window.scrollTo({top:0,behavior:'instant'});
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)main.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:320});
}
window.addEventListener('hashchange',render);
window.addEventListener('storage',event=>{if(event.key==='orvelle.v1'){state=read();render()}});
render();
