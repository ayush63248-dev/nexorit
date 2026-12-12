(()=>{
 const bg=document.createElement('div');bg.className='flow';bg.setAttribute('aria-hidden','true');
 const shapes=['M5 10H35L38 37H2ZM12 15V9A8 8 0 0 1 28 9V15','M2 10L20 2L38 10V30L20 39L2 30ZM2 10L20 19L38 10M20 19V39M11 6L29 15V22','M2 3H13L38 28L27 39L2 14ZM10 9H11V10H10Z'];
 bg.innerHTML=Array.from({length:18},(_,i)=>'<svg viewBox="-2 -2 44 44" style="left:'+((i*29+3)%98)+'%;animation-duration:'+(15+i%6*3)+'s;animation-delay:-'+(i*7.13)+'s;width:'+(32+i%4*14)+'px"><path d="'+shapes[i%3]+'"/></svg>').join('');
 document.body.prepend(bg);
 const motionButton=el('animate');
 function motionState(){
 document.body.classList.toggle('still',paused);
 motionButton.textContent=paused?'▶ Play motion':'Ⅱ Pause motion';
 put('motion',paused?'Play':'Pause');
 }
 el('motion').onclick=motionButton.onclick=()=>{paused=!paused;motionState();if(paused){fillCount=aim;render()}};
 motionState();
 if(page!=='index')return;
 const featured=['85099B','22423','22197','47566'];
 const list=[...featured.map(code=>byCode.get(code)),...items.filter(p=>!featured.includes(p.code))];
 const groups=['All products','Bags','Party & baking','Home & gifts'];
 const category=p=>/BAG|SHOPPER|PURSE/.test(p.name)?1:/BUNTING|PARTY|POPCORN|CAKE|BAKING|MUFFIN/.test(p.name)?2:3;
 let group=0,offsetShop=0;
 groups.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v;b.onclick=()=>{group=i;offsetShop=0;renderShop()};el('categories').append(b)});
 function renderShop(){
 const q=el('shopQuery').value.trim().toLowerCase();
 const pool=list.filter(p=>(!group||category(p)===group)&&(byCode.has(q.toUpperCase())?p.code===q.toUpperCase():(p.code+' '+p.name).toLowerCase().includes(q)));
 Array.from(el('categories').children).forEach((b,i)=>b.setAttribute('aria-pressed',group===i));
 const host=el('products');host.replaceChildren();
 for(const p of pool.slice(offsetShop,offsetShop+4)){
 const {status,stock}=positionFor(p,...(edits.get(p.code)||sample(p)));
 const icon=category(p)===1?'bag':/CAKESTAND/.test(p.name)?'stand':/POPCORN/.test(p.name)?'pop':/BUNTING/.test(p.name)?'flags':'gift';
 const card=document.createElement('a');card.className='merchCard '+icon;
 const u=keep(new URLSearchParams({sku:p.code,model:blended?'blend':'original'}));
 if(decision&&current.code===p.code){u.set('floor',decision.margin_floor_pct);u.set('cost',decision.unit_cost_gbp)}
 card.href='inventory.html?'+u;
 card.innerHTML='<div class="art"><img alt="" src="'+icon+'.svg"><span class="tone'+status+'">'+labels[status]+'</span></div><div class="descr"><small></small><h3></h3><div class="row"><strong>'+money(p.price)+'</strong><b>Manage →</b></div></div>';
 card.querySelector('h3').textContent=p.name.toLowerCase();card.querySelector('small').textContent='SKU '+p.code+' · '+stock+' on hand';host.append(card)
 }
 put('shopCount',(pool.length?(offsetShop+1)+'–'+Math.min(pool.length,offsetShop+4)+' of '+pool.length:'No matches')+' · Sample inventory · Median prices · Illustrative artwork');
 el('prevShop').disabled=!offsetShop;el('nextShop').disabled=offsetShop+4>=pool.length
 }
 el('shopQuery').oninput=()=>{offsetShop=0;renderShop()};
 el('prevShop').onclick=()=>{offsetShop-=4;renderShop()};el('nextShop').onclick=()=>{offsetShop+=4;renderShop()};
 window.refreshShop=renderShop;renderShop();
})();
