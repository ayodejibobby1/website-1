const $=s=>document.querySelector(s);
function gallery(target,list){
 $(target).innerHTML=list.map(([file,desc])=>`<figure><button class="expand" aria-label="Expand ${desc}"><img loading="lazy" src="${file}.jpg" alt="${desc}"></button><figcaption><a href="${file}.jpg" download>${desc} ↓</a></figcaption></figure>`).join('');
}
gallery('#photos',[['evening','Evening portrait'],['vanity','Morning ritual'],['duo','Bottle and carton'],['notes','Rose, citrus and cedar']]);
gallery('#ads',[['ad1','The evening edit'],['ad2','A rose after dark'],['ad3','First light']]);
const dialog=$('dialog');
document.addEventListener('click',event=>{
 const image=event.target.closest('.expand')?.querySelector('img');
 if(!image)return;
 $('dialog img').src=$('dialog a').href=image.src;
 $('dialog img').alt=image.alt;
 dialog.showModal();
});
$('dialog button').onclick=()=>dialog.close();
let n=0,x=0;
function slide(delta){
 n=(n+delta+5)%5;
 gallery('#slide',[['slide'+(n+1),['Soie','Bergamot','Rose','Cedar','Meet Soie'][n]]]);
 $('#position').textContent='0'+(n+1)+' / 05';
}
$('#prev').onclick=()=>slide(-1);
$('#next').onclick=()=>slide(1);
$('#slide').ontouchstart=e=>x=e.touches[0].clientX;
$('#slide').ontouchend=e=>{const dx=x-e.changedTouches[0].clientX;if(Math.abs(dx)>45)slide(Math.sign(dx))};
slide(0);
document.querySelectorAll('video').forEach(video=>{
 video.onplay=()=>document.querySelectorAll('video').forEach(v=>{if(v!==video)v.pause()});
});
