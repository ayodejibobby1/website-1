// Prices are stored in minor units. Quantities and percentages use hundredths.
function decimal(value) {
 const s=String(value).trim();
 if(!/^\d{1,10}(\.\d{1,2})?$/.test(s)) throw Error('Enter a non-negative number with up to two decimal places.');
 const [whole,part='']=s.split('.');
 return Number(whole)*100+Number(part.padEnd(2,'0'));
}
function roundProduct(a,b,divisor){
 const n=Number((BigInt(a)*BigInt(b)+BigInt(divisor/2))/BigInt(divisor));
 if(!Number.isSafeInteger(n)||n>999999999999)throw Error('Amount exceeds the supported limit.');
 return n;
}
function calculate(inv){
 const rows=inv.items.map(l=>roundProduct(l.qty,l.rate,100));
 const subtotal=rows.reduce((a,b)=>a+b,0);
 if(subtotal>999999999999||inv.tax>10000||inv.discount>10000)throw Error('Check the subtotal and percentages.');
 const discount=roundProduct(subtotal,inv.discount,10000);
 const tax=roundProduct(subtotal-discount,inv.tax,10000);
 const total=subtotal-discount+tax;
 if(total>999999999999)throw Error('Invoice exceeds the supported limit.');
 const paid=inv.payments.reduce((s,p)=>s+(p.void?0:p.amount),0);
 return {rows,subtotal,discount,tax,total,paid,due:total-paid};
}
function iso(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function shift(n){const d=new Date();d.setDate(d.getDate()+n);return iso(d)}
function statusOf(inv){
 const c=calculate(inv);
 return inv.draft?'Draft':!c.due?'Paid':inv.due<iso()?'Overdue':c.paid?'Partial':'Unpaid';
}
function sample(){
 const customers=['Atlas Works','Olive & Co','Cobalt Interiors','Northline Studio','Marble House','Fern Design'].map((name,id)=>({id:id+1,name,email:'studio'+id+'@example.com',phone:'',address:'Lagos, Nigeria',notes:''}));
 const business={name:'Meridian Studio',email:'hello@example.com',address:'Lagos, Nigeria',notes:'Please quote the invoice number with your payment.'};
 const invoices=[];
 const now=new Date();
 for(let i=1;i<=18;i++){
  const client=customers[(i-1)%6];
  const issue=i<14?iso(new Date(now.getFullYear(),now.getMonth()-Math.ceil((14-i)/3),3+(i%3)*7)):shift((i-18)*3);
  const amount=[48,92,150,82,125,55,138,68,105,188,42,182,74,80,140,230,175,95][i-1]*100000;
  const paid=i===14?3000000:i===16?0:i===18?0:amount;
  invoices.push({id:i,customer:client.id,client:{...client},sender:{...business},issue,due:i<14?issue:shift(i===16?-2:14),draft:i===18,
   items:[{name:['Brand identity','Editorial design','Product photography','Website support','Art direction','Design consultation'][i%6],qty:100,rate:amount}],discount:0,tax:0,notes:business.notes,
   payments:paid?[{ref:'PAY-'+(400+i),date:issue,amount:paid,method:'Bank transfer'}]:[]});
 }
 return {catalogue:invoices.slice(0,6).map(i=>({id:i.id,name:i.items[0].name,rate:i.items[0].rate,type:"Service",description:""})),nextItem:7,business,customers,invoices,next:19,nextClient:7,sample:true};
}
