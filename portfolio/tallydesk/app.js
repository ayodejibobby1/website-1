const $=s=>document.querySelector(s);
const main=$('main'),dialog=$('dialog'),form=$('dialog form');
const currencies={NGN:'₦',USD:'$',GBP:'£',EUR:'€'};
let currency='NGN';
try{const v=localStorage.getItem('tallydesk.currency');if(Object.hasOwn(currencies,v))currency=v}catch{}
const key='tallydesk.v2.'+currency;
let db,snapshot,timer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>(n<0?'-':'')+currencies[currency]+Math.floor(Math.abs(n)/100).toLocaleString('en-GB')+(n%100?'.'+String(Math.abs(n)%100).padStart(2,'0'):'');
const date=s=>new Date(s+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const number=id=>inv(id)?.code||'INV-'+String(id).padStart(3,'0');
const inv=id=>db.invoices.find(i=>i.id===+id);
const customer=id=>db.customers.find(c=>c.id===+id);
const action=(name,label,cls='')=>`<button class="${cls}" data-action="${name}">${label}</button>`;
const link=(dest,label,cls='btn')=>`<a class="${cls}" href="#${dest}">${label}</a>`;
const title=(name,buttons='')=>`<div class="bar"><h1>${name}</h1><div class="actions">${buttons}</div></div>`;
const add=link('new','＋ New invoice','btn primary');
const badge=i=>`<span class="badge ${statusOf(i)}">${statusOf(i)==='Partial'?'Partially paid':statusOf(i)}</span>`;
const empty='<p class="empty">No records here yet. Add a record or adjust your filters.</p>';
const posted=()=>db.invoices.filter(i=>!i.draft);
const receipts=()=>posted().flatMap(i=>i.payments.map((p,index)=>({...p,index,invoice:i}))).sort((a,b)=>b.date.localeCompare(a.date));
const sum=(list,fn)=>list.reduce((total,item)=>{const n=total+fn(item);if(!Number.isSafeInteger(n))throw Error('Aggregate exceeds the supported limit.');return n},0);
function notify(message){
 $('#notice').textContent=message;
 clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3600);
}
function load(){
 try{
  snapshot=localStorage.getItem(key);
  db=snapshot?JSON.parse(snapshot):currency==='NGN'?sample():blank(sample().business);
  if(!snapshot){snapshot=JSON.stringify(db);localStorage.setItem(key,snapshot)}
 }catch{main.textContent='Cannot access stored data. Enable browser storage and reload.';return false}
 return true;
}
function save(change,dest,message='Saved'){
 const copy=structuredClone(db);
 change(copy);
 sum(copy.invoices,i=>calculate(i).total);
 const data=JSON.stringify(copy);
 if(localStorage.getItem(key)!==snapshot)throw Error('Another tab changed the records. Reload before continuing.');
 localStorage.setItem(key,data);
 snapshot=data;db=copy;dialog.close();$('#fields').replaceChildren();
 if(typeof dest==='function')dest();else if(location.hash==='#'+dest)render();else location.hash=dest;
 notify(message);
}
function modal(heading,html,submit,callback){
 $('dialog h2').textContent=heading;
 $('#fields').innerHTML=html;
 $('dialog [type=submit]').textContent=submit;
 $('dialog [role=alert]').textContent='';
 form.onsubmit=e=>{
  e.preventDefault();
  try{callback(Object.fromEntries(new FormData(form)))}catch(e){$('dialog [role=alert]').textContent=e.message}
 };
 dialog.showModal();
}
$('#cancel').onclick=()=>dialog.close();
function input(label,name,value='',type='text',attrs=''){
 return `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" maxlength="120" ${attrs}></label>`;
}
const required='required pattern=".*\\S.*"';
const notes=(label,value)=>`<label>${label}<textarea name="notes" maxlength="800" rows="3">${esc(value)}</textarea></label>`;
function profile(obj={},business=false,inline=false){
 const id=obj.id;
 modal(business?'Business settings':id?'Edit customer':'New customer',
 input('Name','name',obj.name,'text',required)+input('Contact person','contact',obj.contact)+input('Email','email',obj.email,'email')+input('Phone','phone',obj.phone,'tel')+input('Address','address',obj.address)+notes(business?'Default invoice note':'Private notes',obj.notes),'Save',values=>{
 values.name=values.name.trim();
 const next=id||db.nextClient;
 save(d=>{
  if(business)d.business=values;
  else if(id)Object.assign(d.customers.find(c=>c.id===id),values);
  else d.customers.push({...values,id:d.nextClient++});
 },inline?()=>{
 const select=$('#editor select[name=customer]');
 select.add(new Option(values.name+' · '+next,next));select.value=next;
 }:'customer/'+next);
 });
}
const icons=[
 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 'M5 3h14v18l-4-2-3 2-3-2-4 2z M9 8h6 M9 12h6',
 'M3 20v-2a6 5 0 0 1 12 0v2 M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M17 4q6 4 0 7 M18 14q4 1 3 6',
 'M2 5h20v14H2z M2 10h20 M6 15h4',
 'M3 21h18 M5 17v-5 M12 17V3 M19 17V7',
 'M4 7h9m4 0h3M4 17h4m4 0h8M13 4h4v6h-4zM8 14h4v6H8z'];
const pages=['Overview','Invoices','Customers','Payments','Reports','Settings','Catalogue'];
icons.push('M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10');
const icon=i=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>`;
$('#navigation').innerHTML=pages.map((p,i)=>link(p.toLowerCase(),icon(i)+p,'navlink')).join('');
$('nav').onclick=()=>menu(false);
function menu(open){$('#menu').setAttribute('aria-expanded',String(open));$('nav').classList.toggle('open',open)}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'));
function table(labels,rows){
 return rows.length?`<div class="scroll"><table><thead><tr>${labels.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:empty;
}
const initials=s=>esc(s.trim().split(/\s+/).slice(0,2).map(t=>t[0]).join('').toUpperCase());
function clientName(c){return link('customer/'+c.id,`<span class="avatar tone${c.id%5}">${initials(c.name)}</span>${esc(c.name)}`,'person')}
function invoiceTable(list){
 return table(['Invoice','Customer','Due date','Status','Total','Balance'],list.map(i=>[link('invoice/'+i.id,number(i.id),'number'),clientName(customer(i.customer)),date(i.due),badge(i),money(calculate(i).total),i.draft?'—':money(calculate(i).due)]));
}
function paymentTable(list){
 return table(['Date','Reference','Invoice','Method','Amount','Receipt','Status'],list.map(p=>[date(p.date),esc(p.ref),link('invoice/'+p.invoice.id,number(p.invoice.id),'number'),esc(p.method),money(p.amount),link('receipt/'+p.invoice.id+'-'+p.index,'Receipt','number'),p.void?'Reversed':action('reverse/'+p.invoice.id+'/'+p.index,'Reverse','plain')]));
}
function metrics(list){
 const overdue=list.filter(i=>statusOf(i)==='Overdue');
 return '<div class="metrics">'+[['Total invoiced',list,'total',1],['Received',list,'paid',3],['Outstanding',list,'due',4],['Overdue',overdue,'due',0]].map(([label,items,k,idx])=>
 `<div class="metric"><span>${icon(idx)}${label}</span><strong>${money(k==='paid'&&!location.hash.startsWith('#customer')?sum(scopedPayments().filter(p=>!p.void),p=>p.amount):sum(items,i=>calculate(i)[k]))}</strong></div>`).join('')+'</div>';
}
function monthKey(offset){
 const d=end?new Date(end+'T12:00'):new Date();return iso(new Date(d.getFullYear(),d.getMonth()+offset,1)).slice(0,7);
}
function series(n){
 return Array.from({length:n},(_,i)=>{
 const m=monthKey(i-n+1);
 return [m,sum(posted().filter(i=>within(i.issue)&&i.issue.startsWith(m)),i=>calculate(i).total),sum(receipts().filter(p=>!p.void&&within(p.date)&&p.date.startsWith(m)),p=>p.amount)];
 });
}
function chart(n){
 const rows=series(n),max=Math.max(1,...rows.flatMap(r=>r.slice(1)));
 $('#chart').innerHTML=rows.map(([m,a,b])=>`<button class="month" data-action="month/${m}" aria-label="${m} invoiced ${money(a)}, received ${money(b)}"><span><i style="height:${100*a/max}%"></i><i style="height:${100*b/max}%"></i></span>${new Date(m+'-01T12:00').toLocaleString('en',{month:'short'})}</button>`).join('');
 $('#peak').textContent='Peak '+money(max===1&&!rows.some(r=>r[1]||r[2])?0:max);
}
function overview(){
 const counts=['Paid','Partial','Unpaid','Overdue','Draft'].map(s=>scoped().filter(i=>statusOf(i)===s).length);
 let pos=0;
 const stops=counts.map((n,i)=>{const start=pos;pos+=n*100/(scoped().length||1);return 'var(--c'+i+') '+start+'% '+pos+'%'});
 main.innerHTML=title('Overview',action('client','＋ Customer')+add)+rangeControls()+metrics(scoped().filter(i=>!i.draft))+`
 <div class="panels"><section><div class="bar"><h2>Billing activity</h2><select id="period" aria-label="Chart period"><option value="6">6 months</option><option value="3">3 months</option><option value="12">12 months</option></select></div>
 <div class="keys"><b>Invoiced</b><b>Received</b><span id="peak"></span></div><div id="chart"></div></section>
 <section><h2>Invoice status</h2><div class="ringwrap"><div class="ring" style="background:${scoped().length?'conic-gradient('+stops.join(',')+')':'#ddd'}"><div><strong>${scoped().length}</strong>Invoices</div></div>
 <div class="legend">${counts.map((n,i)=>link('invoices/'+['Paid','Partial','Unpaid','Overdue','Draft'][i],`<i style="background:var(--c${i})"></i>${['Paid','Partial','Unpaid','Overdue','Draft'][i]} <b>${n}</b>`,'')).join('')}</div></div></section></div>
 <section><div class="bar"><h2>Recent invoices</h2>${link('invoices','View all →','number')}</div>${invoiceTable(scoped().slice(-5).reverse())}</section><section><div class="bar"><h2>Recent transactions</h2>${link('payments','All payments →','number')}</div>${paymentTable(scopedPayments().slice(0,4))}</section>`;
 bindRange();chart(6);$('#period').onchange=e=>chart(+e.target.value);
}
function register(type,filter){
 const clients=type==='customers',payments=type==='payments';
 main.innerHTML=title(clients?'Customers':payments?'Payments':'Invoices',action('csv/'+type,'Export CSV')+(clients?action('client','＋ Customer','primary'):add))+
 `<section><div class="tools"><input type="search" aria-label="Search" placeholder="Search ${type}…"><select aria-label="Filter">${(clients?['All customers','With balance']:payments?['All payments','Recorded','Reversed']:['All statuses','Draft','Unpaid','Partial','Paid','Overdue']).map(s=>'<option value="'+s+'">'+(s==='Partial'?'Partially paid':s)+'</option>').join('')}</select>${type==='invoices'?'<select id="sort" aria-label="Sort invoices"><option>Newest</option><option>Due date</option><option>Highest total</option><option>Largest balance</option></select>':''}</div><div id="results"></div></section>`;
 const search=$('main input'),select=$('main select');
 if(filter&&Array.from(select.options).some(o=>o.value===filter))select.value=filter;
 function update(){
 const match=s=>s.toLowerCase().includes(search.value.toLowerCase().trim());
 const chosen=s=>!select.selectedIndex||s===select.value;
 if(clients){
 const rows=db.customers.filter(c=>match([c.name,c.email,c.phone].join(' '))).map(c=>{
 const list=posted().filter(i=>i.customer===c.id);
 const due=sum(list,i=>calculate(i).due);
 return [clientName(c),esc(c.email),esc(c.phone),list.length,money(due),link('new/'+c.id,'New invoice','number')];
 }).filter(row=>!select.selectedIndex||row[4]!==money(0));
 $('#results').innerHTML=table(['Customer','Email','Phone','Issued','Balance','Action'],rows);
 }else if(payments)$('#results').innerHTML=paymentTable(receipts().filter(p=>match([p.ref,p.invoice.client.name,number(p.invoice.id),p.method].join(' '))&&chosen(p.void?'Reversed':'Recorded')));
 else $('#results').innerHTML=invoiceTable(db.invoices.filter(i=>match([number(i.id),customer(i.customer).name,i.client.name].join(' '))&&chosen(statusOf(i))).sort((a,b)=>[b.id-a.id,a.due.localeCompare(b.due),calculate(b).total-calculate(a).total,(b.draft?0:calculate(b).due)-(a.draft?0:calculate(a).due)][$('#sort').selectedIndex]));
 }
 if($('#sort'))$('#sort').onchange=update;search.oninput=select.onchange=update;update();
}
function totals(i){
 const c=calculate(i);
 return '<div class="totals">'+[['Subtotal',c.subtotal],['Discount ('+i.discount/100+'%)',-c.discount||0],['Tax ('+i.tax/100+'%)',c.tax],['Invoice total',c.total],['Received',c.paid],['Balance',c.due]].map(([label,v])=>'<div>'+label+'<b>'+money(v)+'</b></div>').join('')+'</div>';
}
function editor(old,client,duplicate=false){
 const editing=old&&!duplicate;
 const selected=old?.customer||client;
 const pc='type="number" required min="0" step="0.01" max="100"';
 main.innerHTML=title(editing?'Edit '+number(old.id):'New invoice')+`
 <form id="editor"><section><button type="button" id="inline">＋ Create customer</button><div class="three">
 <label>Customer<select name="customer" required><option value="">Choose customer</option>${db.customers.map(c=>`<option value="${c.id}" ${+selected===c.id?'selected':''}>${esc(c.name)} · ${c.id}</option>`).join('')}</select></label>
 ${input('Issue date','issue',editing?old.issue:iso(),'date','required max="'+iso()+'"')}${input('Due date','due',editing?old.due:shift(db.business.terms??14),'date','required')}</div>
 <div class="bar"><h2>Invoice items</h2><select id="pick" aria-label="Add from catalogue"><option value="">Add from catalogue</option>${db.catalogue.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('')}</select></div><div id="items"></div><button type="button" id="more">＋ Add item</button>
 <div class="two"><div><div class="two"><label>Discount %<input name="discount" ${pc} value="${(old?.discount||0)/100}"></label><label>Tax %<input name="tax" ${pc} value="${(old?.tax??db.business.tax??0)/100}"></label></div>
 ${input('Payment instructions','instructions',old?.instructions??db.business.instructions)}${notes('Invoice note',old?.notes??db.business.notes)}<p>Tax is calculated after discount. Prices in ${currency}.</p></div><div id="summary" aria-live="polite"></div></div>
 <p role="alert"></p><div class="actions">${link('invoices','Cancel')}${!editing||old.draft?'<button value="draft">Save draft</button>':''}<button class="primary" value="issue">${editing&&!old.draft?'Save changes':'Issue invoice'}</button></div></section></form>`;
 const f=$('#editor');
 function line(l={name:'',qty:100,rate:0}){
 $('#items').insertAdjacentHTML('beforeend',`<div class="item">${input('Description','item',l.name,'text',required)}${input('Quantity','qty',l.qty/100,'number','min="0.01" step="0.01" required')}${input('Rate ('+currency+')','rate',l.rate/100,'number','min="0" step="0.01" required')}<output></output><button type="button" aria-label="Remove item">×</button></div>`);
 }
 (old?.items||[undefined]).forEach(line);
 function read(){
 const data=Object.fromEntries(new FormData(f));
 const items=Array.from(f.querySelectorAll('.item'),row=>({name:row.querySelector('[name=item]').value.trim(),qty:decimal(row.querySelector('[name=qty]').value),rate:decimal(row.querySelector('[name=rate]').value)}));
 return {instructions:data.instructions,code:editing?number(old.id):(db.business.prefix||'INV')+'-'+String(db.next).padStart(3,'0'),id:editing?old.id:db.next,customer:+data.customer,issue:data.issue,due:data.due,notes:data.notes,items,discount:decimal(data.discount),tax:decimal(data.tax),payments:[],client:((({notes,...publicFields})=>publicFields)(customer(data.customer)||{})),sender:{...db.business}};
 }
 function preview(){
 try{
 const i=read(),c=calculate(i);
 f.querySelectorAll('output').forEach((out,j)=>out.textContent=money(c.rows[j]));
 $('#summary').innerHTML=totals(i);
 f.querySelector('[role=alert]').textContent='';
 }catch(e){$('#summary').textContent=e.message;f.querySelectorAll('output').forEach(o=>o.textContent='—')}
 }
 $('#inline').onclick=()=>profile({},false,true);
 $('#pick').onchange=e=>{
 const c=db.catalogue.find(c=>c.id===+e.target.value);if(!c)return;
 if($('#items').children.length===1&&!$('#items input').value&&!Number($('#items [name=rate]').value))$('#items').replaceChildren();
 line({name:c.name,rate:c.rate,qty:100});
 e.target.value='';preview();
 };
 f.elements.issue.onchange=()=>{
 if(!editing&&f.elements.issue.value){
 const d=new Date(f.elements.issue.value+'T12:00');d.setDate(d.getDate()+(db.business.terms??14));f.elements.due.value=iso(d);
 }
 };
 f.oninput=preview;
 $('#more').onclick=()=>{line();preview()};
 $('#items').onclick=e=>{if(e.target.matches('button')&&$('#items').children.length>1){e.target.parentElement.remove();preview()}};
 f.onsubmit=e=>{
 e.preventDefault();
 try{
 const i=read();
 if(i.due<i.issue)throw Error('Due date cannot precede issue date.');
 if(!calculate(i).total)throw Error('Enter a positive invoice total.');
 i.draft=e.submitter?.value==='draft';
 save(d=>{if(editing)d.invoices[d.invoices.findIndex(x=>x.id===i.id)]=i;else{d.next++;d.invoices.push(i)}},'invoice/'+i.id);
 }catch(err){f.querySelector('[role=alert]').textContent=err.message}
 };
 preview();
}
function address(c){return `<h2>${esc(c.name)}</h2>${[c.contact,c.email,c.phone,c.address].filter(Boolean).map(esc).join('<br>')}` }
function detail(i){
 const c=calculate(i);
 main.innerHTML=title(number(i.id),link('copy/'+i.id,'Duplicate')+(!i.payments.length?link('edit/'+i.id,'Edit'):'')+action('print','Print / PDF')+(i.draft?action('delete/'+i.id,'Delete draft')+action('issue/'+i.id,'Issue invoice','primary'):c.due?action('pay/'+i.id,'Record payment','primary'):''))+
 `<section class="paper" style="--accent:${i.sender.accent||'#5944d9'}">${logo(i.sender)}<div class="bar"><h2>Invoice · ${number(i.id)}</h2>${badge(i)}</div><div class="three"><div>From${address(i.sender)}</div><div>Bill to${address(i.client)}</div><div>Issued<br><b>${date(i.issue)}</b><p>Due<br><b>${date(i.due)}</b></p></div></div>
 ${table(['Description','Qty','Rate','Amount'],i.items.map((l,j)=>[esc(l.name),l.qty/100,money(l.rate),money(c.rows[j])]))}
 <div class="two"><p class="note">${esc(i.instructions)}<br>${esc(i.notes)}</p>${totals(i)}</div><p>Demo invoice · ${currency} · No payment requested</p></section>
 ${i.payments.length?'<section><h2>Payment history</h2>'+paymentTable(receipts().filter(p=>p.invoice.id===i.id))+'</section>':''}`;
}
function pay(i){
 const due=calculate(i).due;
 modal('Record payment',`<p>${number(i.id)} · Balance ${money(due)}</p>`+input('Amount ('+currency+')','amount',due/100,'number','min="0.01" step="0.01" required max="'+due/100+'"')+input('Payment date','date',iso(),'date','required min="'+i.issue+'" max="'+iso()+'"')+input('Reference','ref','','text',required)+'<label>Method<select name="method"><option>Bank transfer</option><option>Cash</option><option>Card</option></select></label><p>Records a payment locally. No funds are transferred.</p>','Record',p=>{
 p.amount=decimal(p.amount);p.ref=p.ref.trim();
 if(!p.amount||p.amount>due||i.draft)throw Error('Check the outstanding balance.');
 if(receipts().some(x=>x.ref.toLowerCase()===p.ref.toLowerCase()))throw Error('Reference already recorded. Check payment history first.');
 save(d=>d.invoices.find(x=>x.id===i.id).payments.push(p),'invoice/'+i.id,'Payment recorded');
 });
}
function csv(type){
 let rows;
 if(type==='report')rows=reportRows();
 else if(type==='customers')rows=[['ID','Customer','Email','Phone','Address'],...db.customers.map(c=>[c.id,c.name,c.email,c.phone,c.address])];
 else if(type==='payments')rows=[['Invoice','Date','Reference','Amount NGN','Method','Reversed','Reason'],...receipts().map(p=>[number(p.invoice.id),p.date,p.ref,p.amount/100,p.method,!!p.void,p.void||''])];
 else rows=[['Invoice','Customer','Issued','Due','Status','Total NGN','Paid NGN','Balance NGN'],...db.invoices.map(i=>[number(i.id),i.client.name,i.issue,i.due,statusOf(i),...['total','paid','due'].map(k=>calculate(i)[k]/100)])];
 rows[0]=rows[0].map(x=>x.replace('NGN',currency));
 const a=document.createElement('a');
 const text=rows.map(row=>row.map(v=>'"'+String(v).replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"').join(',')).join('\r\n');
 a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/csv'}));a.download=type+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function customerPage(c){
 const list=db.invoices.filter(i=>i.customer===c.id);
 main.innerHTML=title(esc(c.name),action('client/'+c.id,'Edit')+(!list.length?action('remove/'+c.id,'Delete'):'')+link('new/'+c.id,'＋ New invoice','btn primary'))+
 '<section>'+[c.contact,c.email,c.phone,c.address].filter(Boolean).map(esc).join(' · ')+'<p class="note">'+esc(c.notes)+'</p></section>'+metrics(list.filter(i=>!i.draft))+'<section><h2>Invoice history</h2>'+invoiceTable(list.reverse())+'</section><section><h2>Payment history</h2>'+paymentTable(receipts().filter(p=>p.invoice.customer===c.id))+'</section>';
}
function render(){
 dialog.close();menu(false);
 const [page,id]=(location.hash.slice(1)||'overview').split('/');
 const active=({new:'invoices',edit:'invoices',copy:'invoices',invoice:'invoices',customer:'customers'})[page]||page;
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+active));
 $('#company').innerHTML='<span class="avatar">'+initials(db.business.name)+'</span>'+esc(db.business.name)+(db.sample?' <small>Sample workspace</small>':'');
 $('#date').textContent=currency+'  ·  '+date(iso());
 if(['invoices','customers','payments'].includes(page))register(page,id);
 else if(page==='customer'&&customer(id))customerPage(customer(id));
 else if(page==='new')editor(null,id);
 else if(page==='invoice'&&inv(id))detail(inv(id));
 else if(page==='copy'&&inv(id))editor(inv(id),null,true);
 else if(page==='edit'&&inv(id)&&!inv(id).payments.length)editor(inv(id));
 else if(page==='reports')reports();
 else if(page==='catalogue')catalogue();
 else if(page==='receipt')receipt(id);
 else if(page==='settings')settings();
 else overview();
 document.title=main.querySelector('h1').textContent+' | Tallydesk';window.scrollTo(0,0);
}
document.addEventListener('click',event=>{
 const b=event.target.closest('[data-action]');if(!b)return;
 const [op,id,index]=b.dataset.action.split('/');
 const i=inv(id);
 if(op==='item')itemForm(+id);
 if(op==='client')profile(customer(id));
 if(op==='business')settingsForm();
 if(op==='print')window.print();
 if(op==='csv')csv(id);
 if(op==='pay')pay(i);
 if(op==='month'){
 const [,a,v]=series(12).find(row=>row[0]===id);
 notify(id+' · Invoiced '+money(a)+' · Received '+money(v));
 }
 if(op==='reverse')modal('Reverse '+i.payments[index].ref,'Restore '+money(i.payments[index].amount)+' to the balance.'+input('Correction reason','reason','','text',required),'Reverse',data=>save(d=>d.invoices.find(x=>x.id===i.id).payments[index].void=data.reason,'invoice/'+id));
 if(op==='issue')modal('Issue invoice','Include this invoice in billing totals? No email will be sent.','Issue',()=>save(d=>d.invoices.find(x=>x.id===i.id).draft=false,'invoice/'+id));
 if(op==='delete')modal('Delete draft','This cannot be undone.','Delete',()=>save(d=>d.invoices=d.invoices.filter(x=>x.id!==+id||!x.draft),'invoices'));
 if(op==='remove')modal('Delete customer','Delete this customer with no linked invoices?','Delete',()=>save(d=>d.customers=d.customers.filter(c=>c.id!==+id),'customers'));
 if(['clear','reset'].includes(op))modal('Replace workspace','This removes all current local invoices, customers and payments. Type REPLACE to confirm.'+input('Confirmation','confirm','','text','required pattern="REPLACE"'),'Replace',()=>save(d=>{
 const seed=sample();Object.assign(d,op==='reset'?seed:blank(d.business));
 },'overview'));
});
window.addEventListener('hashchange',render);
window.addEventListener('storage',e=>{if(e.key===key)notify('Records changed in another tab. Reload before editing.')});
if(load())render();
