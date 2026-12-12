const canvas3=el('world'),g=canvas3.getContext('2d'),slider=el('quick');
g.scale(2,2);
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,angle=.57,drag=null,time=0,lastFrame=0,fillCount=0,aim=0;
const steel=['#ecc3ec','#9c6199','#643260'],lime=['#ffd2ad','#ff6a51','#be3447'],ice=['#ffeab8','#ea954e','#b65443'],orange=['#ffdda1','#f6a453','#b96636'],dark=['#d3e4f3','#90aec8','#516f93'];
let C,S;
function pt(x,y,z){return [320+C*x-S*z,308+.46*(S*x+C*z)-y*.89]}
function face(col,...points){g.beginPath();for(let p of points)g.lineTo(...p);g.closePath();g.fillStyle=col;g.fill();g.strokeStyle='#071c252b';g.lineWidth=.65;g.stroke()}
function box(x,y,z,w,h,d,p){
 let a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;
 face(p[2],pt(b,y,l),pt(b,y,r),pt(b,t,r),pt(b,t,l));
 face(p[1],pt(a,y,r),pt(b,y,r),pt(b,t,r),pt(a,t,r));
 face(p[0],pt(a,t,l),pt(b,t,l),pt(b,t,r),pt(a,t,r))
}
function parcel(x,y,z,p){
 box(x,y,z,44,36,40,p);
 box(x,y+36,z,8,.6,40,['#fff6d1','#eee0be','#cfaa77']);
 box(x,y+24,z+20,8,12,.4,['#fdf1be','#ffedbd','#ccb184']);
 box(x-10,y+6,z+20,14,9,.5,['#fff','#fff','#ccc']);
 for(let k of [-15,-12,-10,-7])box(x+k,y+8,z+20.4,1,5,.4,dark)
}
function render(){
 if(page!=="index"&&page!=="inventory")return sculpture();
 let a=angle+.06*Math.sin(time*.65);C=Math.cos(a);S=Math.sin(a);g.clearRect(0,0,640,480);
 for(let i=0;i<4;i++){g.shadowColor='#54799755';g.shadowBlur=40;box(0,-31+i*6,0,422,5,313,i===2?ice:dark)}g.shadowBlur=0;
 box(0,-8,0,420,8,312,steel);
 for(let i=-5;i<5;i++)for(let j=-4;j<4;j++)box(i*41+20.5,0,j*38+19,40,1,37,dark);
 for(let k=0;k<2;k++){
 let x=k*182-91,z=-69;
 for(let dx of [-85,85])box(x+dx,1,z-30,6,204,6,ice);
 for(let j=0;j<3;j++){
 let y=6+j*64;box(x,y,z,176,7,69,steel);
 box(x,y+2,z+35,168,3,1,j===0?lime:ice);
 for(let i=0;i<3;i++){
 let idx=j*6+k*3+i;
 if(idx<fillCount)parcel(x+(i-1)*53,y+13+Math.max(0,idx+1-fillCount)*14,z,[orange,ice,orange,lime][idx%4]);
 }
 }
 for(let dx of [-85,85])box(x+dx,1,z+31,6,204,6,ice);
 box(x,202,z,178,7,71,steel);box(x,206,z+36,170,3,2,lime)
 }
 for(let x of [-153,0,153])for(let z of [53,100])box(x,1,z,12,32,12,steel);
 box(0,30,77,385,14,70,dark);
 for(let i=0;i<31;i++)box(-186+i*12+(time*35)%12,44,77,9,3,61,steel);
 for(let i=0;i<3;i++){
 let x=-206+(time*35+i*137)%411;
 if(aim>0&&Math.abs(x)<170)parcel(x,47,77,i===1?lime:orange)
 }
 box(0,39,111,384,5,4,ice);
 for(let x of [-181,181]){box(x,1,77,7,93,7,steel);box(x,94,77,7,6,7,lime)}
 g.shadowColor='#ffae65';g.shadowBlur=12;box(0,100,77,367,2,3,lime);g.shadowBlur=0
}
function tick(t){if(!paused&&!document.hidden&&t-lastFrame>30&&(!canvas3.getBoundingClientRect||canvas3.getBoundingClientRect().bottom>0)){time+=Math.min(.05,(t-lastFrame)/1000);lastFrame=t;fillCount+=Math.sign(aim-fillCount)*Math.min(.8,Math.abs(aim-fillCount));render()}requestAnimationFrame(tick)}
function sync(){
 route();
 if(window.refreshShop)window.refreshShop();
 if(!decision){put('action','Check inputs');return}
 const {stock,target,order,promo_pct}=decision;
 slider.max=Math.max(600,target*4,stock);slider.value=stock;
 put('chosen',current.name);put('num',stock+' units');put('goal','Target '+target+' · '+(blended?'Blend':'Original'));
 put('action',order?'Order '+order:promo_pct?'Test '+promo_pct+'% off':'Hold · no offer');
 aim=Math.min(18,Math.ceil(9*stock/Math.max(target,1)));if(paused)fillCount=aim;render()
}
slider.oninput=()=>{el('stock').value=slider.value;recommend()};
document.querySelectorAll('[data-case]').forEach(btn=>btn.onclick=()=>{
 el('query').value='';listProducts('');reset();let v=+btn.dataset.case;el('stock').value=v===40?500:v;el('floor').value=v===40?40:25;recommend()
});
canvas3.onpointerdown=e=>{drag=[e.clientX,angle];canvas3.setPointerCapture(e.pointerId)};
canvas3.onpointermove=e=>{if(drag){angle=Math.min(1.14,Math.max(.12,drag[1]+(e.clientX-drag[0])*.005));render()}};
canvas3.onlostpointercapture=()=>drag=null;
el('motion').onclick=()=>{paused=!paused;put('motion',paused?'Play':'Pause');if(paused){fillCount=aim;render()}};
put('motion',paused?'Play':'Pause');
