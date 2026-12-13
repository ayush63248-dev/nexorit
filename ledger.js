(()=>{
const online=!!window.ledger;
const bar=document.createElement('div');bar.className='ledgerBar';
bar.textContent=online?'SQLite connected · Initial stock simulated · Save movements in Dashboard':'Preview only · Run python day2_server.py to save dashboard';
document.querySelector('header').after(bar);
if(!online){if(page==='dashboard')el('ledgerPanel').hidden=true;return}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(page!=='dashboard')return;
let previous='',pending=false,serial=0;
const button=el('saveMove'),qty=el('moveQty'),type=el('moveType');
async function historyFor(code){
 const token=++serial;
 el('movements').replaceChildren();put('historyNote','Loading…');
 try{
  const response=await fetch('/api/history/'+encodeURIComponent(code));
  if(!response.ok)throw Error();
  const list=await response.json();
  if(token!==serial)return;
  put('historyNote',list.length?'Export Excel for full history.':'No movements for this product yet.');
  for(const m of list){
   const tr=document.createElement('tr');
   for(const text of [new Date(m.time_utc.replace(' ','T')+'Z').toLocaleString(),m.action,m.qty,m.before_qty,m.after_qty]){
    const td=document.createElement('td');td.textContent=text;tr.append(td)
   }
   el('movements').append(tr)
  }
 }catch{if(token===serial)put('historyNote','History unavailable. Refresh to retry.')}
}
function load(){
 const record=window.ledger[current.code];
 if(previous===current.code)return;
 previous=current.code;type.value='restock';button.textContent='Confirm restock';
 const pos=positionFor(current,record.units,0,2);
 put('savedItem',record.sku+' · '+record.name);
 put('savedUnits',record.units+' units on hand');
 put('savedStatus',labels[pos.status]+' · target '+pos.target+' (2:1, zero inbound)');
 qty.value=pos.order||'';qty.placeholder='Enter units';
 put('moveNote','');historyFor(current.code)
}
window.selectLedger=load;load();
type.onchange=()=>{button.textContent=type.value==='remove'?'Confirm removal':'Confirm restock';qty.value='';qty.focus()};
el('moveForm').onsubmit=async event=>{
 event.preventDefault();if(pending)return;
 const code=current.code,record=window.ledger[code],action=type.value,n=qty.valueAsNumber;
 const result=record.units+(action==='restock'?n:-n);
 if(result<0||result>10000000){put('moveNote','Invalid balance. Check your quantity.');return}
 if(!confirm(record.name+' · '+action+' '+n+' units?\nSaved stock: '+record.units+' → '+result))return;
 pending=true;button.disabled=true;
 try{
  const res=await fetch('/api/stock/'+encodeURIComponent(code),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,qty:n,version:record.version})});
  const data=await res.json();if(!res.ok){put('moveNote',data.error||'Check stock and retry.');return}
  Object.assign(record,data);edits.delete(code);
  if(code===current.code){
   previous='';reset();load();
   put('moveNote','Saved to SQLite · '+code+' · '+data.units+' units. Planner reset to saved stock.');
   history.replaceState(null,'',location.pathname+'?'+keep(new URLSearchParams({sku:code,model:blended?'blend':'original'})))
  }else{sync();put('moveNote','Saved '+code+' · '+data.units+' units.')}
 }catch{put('moveNote','Could not verify save. Refresh and check history before retrying.')}
 finally{pending=false;button.disabled=false}
};
})();
