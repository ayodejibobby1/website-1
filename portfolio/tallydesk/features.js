// Each currency uses an independent storage key. Switching never converts records.
function blank(business){
 return {business,customers:[],invoices:[],catalogue:[],next:1,nextItem:1,nextClient:1,sample:false};
}
function logo(b){
 return b.logo?'<img alt="Business logo" src="'+esc(b.logo)+'">':'';
}
function settings(){
 main.innerHTML=title('Settings')+`<section>${logo(db.business)}${address(db.business)}
 <p>Default tax ${(db.business.tax||0)/100}% · Net ${db.business.terms??14} days · Next ${db.business.prefix||'INV'}-${String(db.next).padStart(3,'0')}</p>
 ${action('business','Edit business','primary')}</section>
 <section><h2>Currency ledger</h2><p>Each currency has its own customers, settings, catalogue and invoices. Switching leaves other ledgers intact. No conversion takes place.</p>
 <label>Current ledger<select id="ledger">${Object.keys(currencies).map(c=>'<option '+(c===currency?'selected':'')+'>'+c+'</option>').join('')}</select></label></section>
 <section><h2>Local data</h2><p>Browser-local demonstration only. This is not secure accounting software. Do not enter private, banking or card information. Clearing browser data removes your records. Export CSV files for reporting.</p>
 <div class="actions">${action('clear','Start empty')}${action('reset','Restore sample data')}</div></section>`;
 $('#ledger').onchange=e=>{
  localStorage.setItem('tallydesk.currency',e.target.value);
  location.reload();
 };
}
function settingsForm(){
 const b=db.business;
 modal('Business settings',input('Business name','name',b.name,'text',required)+input('Email','email',b.email,'email')+input('Phone','phone',b.phone)+input('Business address','address',b.address)+
 '<label>Logo · PNG or JPEG, up to 100 KB<input type="file" accept="image/png,image/jpeg" name="file"></label>'+
 (b.logo?'<label><input class="check" type="checkbox" name="remove"> Remove logo</label>':'')+
 '<div class="two">'+input('Invoice prefix','prefix',b.prefix||'INV','text','required pattern="[A-Za-z0-9]{1,10}"')+input('Next number','next',db.next,'number','required min="'+db.next+'" max="99999999"')+
 input('Default tax %','tax',(b.tax||0)/100,'number','required min="0" max="100" step=".01"')+input('Terms in days','terms',b.terms??14,'number','required min="0" max="730"')+'</div>'+
 '<label>Invoice accent<input type="color" name="accent" value="'+(b.accent||'#5944d9')+'"></label>'+
 input('Payment instructions','instructions',b.instructions)+notes('Default invoice note',b.notes),'Save',async values=>{
 try{
 const {file,next,remove,...data}=values;
 if(file.size>100000||file.size&&!['image/png','image/jpeg'].includes(file.type))throw Error('Select a PNG or JPEG up to 100 KB.');
 data.logo=remove?'':b.logo;
 if(file.size){
 data.logo=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(file)});
 const image=new Image();image.src=data.logo;await image.decode();
 }
 data.tax=decimal(data.tax);data.terms=Number(data.terms);
 save(d=>{d.business=data;d.next=Number(next)},'settings');
 }catch(e){$('dialog [role=alert]').textContent=e.message}
 });
}
function itemForm(id){
 const item=db.catalogue.find(r=>r.id===id)||{};
 modal(id?'Edit item':'Add item',input('Item name','name',item.name,'text',required)+input('Description','description',item.description)+
 '<label>Type<select name="type"><option>Service</option><option>Product</option></select></label>'+
 input('Unit price ('+currency+')','rate',(item.rate||0)/100,'number','required min=".01" step=".01"'),'Save',v=>{
 v.rate=decimal(v.rate);
 save(d=>{if(id)Object.assign(d.catalogue.find(i=>i.id===id),v);else d.catalogue.push({...v,id:d.nextItem++})},'catalogue');
 });
 form.elements.type.value=item.type||'Service';
}
function catalogue(){
 main.innerHTML=title('Catalogue',action('item','＋ Add item','primary'))+
 '<section><div class="tools"><input type="search" aria-label="Search catalogue" placeholder="Search catalogue"><select aria-label="Item type"><option value="">All types</option><option>Product</option><option>Service</option></select></div><div id="list"></div></section>';
 function update(){
 const q=$('main input').value.toLowerCase(),filter=$('main select').value;
 $('#list').innerHTML=table(['Name','Type','Description','Unit price',''],db.catalogue.filter(i=>(!filter||filter===i.type)&&(i.name+' '+i.description).toLowerCase().includes(q)).map(i=>[esc(i.name),i.type,esc(i.description),money(i.rate),action('item/'+i.id,'Edit','plain')]));
 }
 $('main input').oninput=$('main select').onchange=update;update();
}
function receipt(key){
 const [id,index]=key.split('-'),i=inv(id),p=i?.payments[index];
 if(!p){main.innerHTML=empty;return}
 main.innerHTML=title('Receipt',link('invoice/'+id,'View invoice')+action('print','Print / PDF','primary'))+
 `<section class="paper" style="--accent:${i.sender.accent||'#5944d9'}">${logo(i.sender)}
 <h1>${p.void?'Reversed payment':'Payment receipt'}</h1>
 <div class="two"><div>${address(i.sender)}</div><div>Received from${address(i.client)}</div></div>
 <strong>${money(p.amount)}</strong><p>${date(p.date)} · ${esc(p.method)}</p><p>Reference · ${esc(p.ref)}</p>
 <p>Invoice · ${number(i.id)}</p><p>${esc(p.void)} </p><p>Local demonstration · No funds transferred</p></section>`;
}
let start='',end='';
const within=s=>(!start||s>=start)&&(!end||s<=end);
const scoped=()=>db.invoices.filter(i=>within(i.issue));
const scopedPayments=()=>receipts().filter(p=>within(p.date));
const activeCount=()=>new Set(scoped().filter(i=>!i.draft).map(i=>i.customer)).size;
function rangeControls(){
 return `<form id="range" class="tools">${input('From','start',start,'date')}${input('Through','end',end,'date')}<button>Apply</button><button type="button" id="all">All dates</button><b>${activeCount()} active customers</b></form>
 ${start||end?'<p>Invoice totals use issue dates and current balances. Receipts use payment dates.</p>':''}`;
}
function bindRange(){
 const f=$('#range');
 f.onsubmit=e=>{
 e.preventDefault();
 const data=new FormData(f);
 if(data.get('start')&&data.get('end')&&data.get('start')>data.get('end'))return notify('Choose a valid date range.');
 start=data.get('start');end=data.get('end');render();
 };
 $('#all').onclick=()=>{start=end='';render()};
}
function monthly(){
 const data=new Map();
 function add(s,index,value){
 const key=s.slice(0,7);if(!data.has(key))data.set(key,[key,0,0]);
 data.get(key)[index]+=value;
 }
 scoped().filter(i=>!i.draft).forEach(i=>add(i.issue,1,calculate(i).total));
 scopedPayments().filter(p=>!p.void).forEach(p=>add(p.date,2,p.amount));
 return [...data.values()].sort((a,b)=>b[0].localeCompare(a[0]));
}
function balances(){
 const list=scoped().filter(i=>!i.draft);
 return db.customers.map(c=>{
 const items=list.filter(i=>i.customer===c.id);
 return [c.name,sum(items,i=>calculate(i).total),sum(items,i=>calculate(i).due),sum(items.filter(i=>statusOf(i)==='Overdue'),i=>calculate(i).due)];
 }).filter(r=>r[1]);
}
function reportRows(){
 return [['Month','Invoiced NGN','Received NGN'],...monthly().map(([m,a,b])=>[m,a/100,b/100]),[],['Customer','Invoiced '+currency,'Balance '+currency,'Overdue '+currency],...balances().map(([n,a,b,c])=>[n,a/100,b/100,c/100])];
}
function reports(){
 const list=scoped().filter(i=>!i.draft);
 main.innerHTML=title('Reports',action('csv/report','Export report')+action('print','Print / PDF','primary'))+rangeControls()+
 '<p>'+esc(db.business.name)+' · '+currency+' · '+(start||'All dates')+' – '+(end||'Today')+'</p>'+metrics(list)+
 '<section><h2>Monthly totals</h2><p>Drafts and reversed payments excluded.</p>'+table(['Month','Invoiced','Received'],monthly().map(([m,a,b])=>[m,money(a),money(b)]))+'</section>'+
 '<section><h2>Customer balances</h2>'+table(['Customer','Invoiced','Outstanding','Overdue'],balances().map(([n,...a])=>[esc(n),...a.map(money)]))+'</section>'+
 '<section><h2>Overdue invoices</h2>'+invoiceTable(list.filter(i=>statusOf(i)==='Overdue'))+'</section>';
 bindRange();
}
