const SEED_ROWS=[{"store": "سوبر ماركت النور", "product": "لبن كامل الدسم", "price": "٣٠", "unit": "١ لتر", "discount_type": "percentage", "discount_value": "10"}, {"store": "متجر السلام", "product": "لبن كامل الدسم", "price": "32", "unit": "1 لتر", "discount_type": "", "discount_value": ""}, {"store": "هايبر المدينة", "product": "لبن كامل الدسم", "price": "٥٥", "unit": "2x١ لتر", "discount_type": "", "discount_value": ""}, {"store": "أسواق البركة", "product": "لبن كامل الدسم", "price": "29", "unit": "900 مل", "discount_type": "", "discount_value": ""}, {"store": "سوبر ماركت النور", "product": "زيت نباتي", "price": "٤٥", "unit": "2x٥٠٠مل", "discount_type": "", "discount_value": ""}, {"store": "متجر السلام", "product": "زيت نباتي", "price": "48", "unit": "1 لتر", "discount_type": "", "discount_value": ""}, {"store": "هايبر المدينة", "product": "زيت نباتي", "price": "85", "unit": "1.8 لتر", "discount_type": "percentage", "discount_value": "5"}, {"store": "أسواق البركة", "product": "زيت نباتي", "price": "44", "unit": "900 مل", "discount_type": "", "discount_value": ""}, {"store": "سوبر ماركت النور", "product": "أرز أبيض", "price": "٧٠", "unit": "٥ كجم", "discount_type": "fixed", "discount_value": "5"}, {"store": "متجر السلام", "product": "أرز أبيض", "price": "15", "unit": "1 كجم", "discount_type": "", "discount_value": ""}, {"store": "هايبر المدينة", "product": "أرز أبيض", "price": "68", "unit": "5 كجم", "discount_type": "", "discount_value": ""}, {"store": "أسواق البركة", "product": "أرز أبيض", "price": "140", "unit": "10 كجم", "discount_type": "percentage", "discount_value": "10"}, {"store": "سوبر ماركت النور", "product": "علبة تونة", "price": "٢٥", "unit": "١٧٠ جم", "discount_type": "", "discount_value": ""}, {"store": "متجر السلام", "product": "علبة تونة", "price": "27", "unit": "170 جم", "discount_type": "buy1get1", "discount_value": ""}, {"store": "هايبر المدينة", "product": "علبة تونة", "price": "23", "unit": "140 جم", "discount_type": "", "discount_value": ""}, {"store": "أسواق البركة", "product": "علبة تونة", "price": "24", "unit": "170 جم", "discount_type": "", "discount_value": ""}, {"store": "سوبر ماركت النور", "product": "سكر أبيض", "price": "36", "unit": "1 كجم", "discount_type": "", "discount_value": ""}, {"store": "متجر السلام", "product": "سكر أبيض", "price": "34", "unit": "1 كجم", "discount_type": "", "discount_value": ""}, {"store": "هايبر المدينة", "product": "سكر أبيض", "price": "165", "unit": "5 كجم", "discount_type": "", "discount_value": ""}, {"store": "أسواق البركة", "product": "سكر أبيض", "price": "35", "unit": "1 كجم", "discount_type": "percentage", "discount_value": "10"}, {"store": "سوبر ماركت النور", "product": "مكرونة", "price": "22", "unit": "500 جم", "discount_type": "", "discount_value": ""}, {"store": "متجر السلام", "product": "مكرونة", "price": "20", "unit": "400 جم", "discount_type": "", "discount_value": ""}, {"store": "هايبر المدينة", "product": "مكرونة", "price": "40", "unit": "1 كجم", "discount_type": "", "discount_value": ""}, {"store": "أسواق البركة", "product": "مكرونة", "price": "21", "unit": "500 جم", "discount_type": "", "discount_value": ""}]
;
const KEY='waffarly_v1';
const SOURCE_AR={in_store:'من الرف',flyer:'مجلة عروض',website:'موقع',receipt:'فاتورة',demo:'تجريبي'};
const norm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').trim();
const arNum=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const uid=()=> 'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const today=()=>new Date().toISOString().slice(0,10);

function parsePack(text){
  const t=arNum(text).replace(/\s+/g,' ').trim();
  const m=t.match(/^(?:(\d+(?:\.\d+)?)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(لتر|مل|كجم|جم|قطعة|قطعه)$/);
  if(!m) return null;
  const mult=m[1]?parseFloat(m[1]):1, qty=parseFloat(m[2])*mult, unit=m[3];
  if(unit==='لتر') return {quantity:qty,base:'لتر'};
  if(unit==='مل') return {quantity:qty/1000,base:'لتر'};
  if(unit==='كجم') return {quantity:qty,base:'كجم'};
  if(unit==='جم') return {quantity:qty/1000,base:'كجم'};
  return {quantity:qty,base:'قطعة'};
}
function effective(price,type,value){
  if(type==='percentage') return price*(1-Math.min(100,Math.max(0,value||0))/100);
  if(type==='fixed') return Math.max(0,price-Math.max(0,value||0));
  if(type==='buy1get1') return price/2;
  return price;
}
function compute(e){
  const p=parsePack(e.pack_size_text); if(!p||!Number.isFinite(e.price)||!(e.price>0)||!(p.quantity>0)) return null;
  const eff=effective(e.price,e.discount_type,e.discount_value);
  return {pack_quantity:p.quantity,base_unit:p.base,effective_price:eff,unit_price:eff/p.quantity};
}
function seedDB(){
  const products=[],stores=[],entries=[];
  const pid={},sid={};
  SEED_ROWS.forEach((r,i)=>{
    if(!pid[r.product]){pid[r.product]='p'+(products.length+1);products.push({id:pid[r.product],name_ar:r.product,brand:'',category:'',base_unit:'',product_key:norm(r.product)});}
    if(!sid[r.store]){sid[r.store]='s'+(stores.length+1);stores.push({id:sid[r.store],name_ar:r.store,is_real_name:false,area:''});}
    entries.push({id:'demo-'+(i+1),product_id:pid[r.product],store_id:sid[r.store],
      price:parseFloat(arNum(r.price)),pack_size_text:r.unit,
      discount_type:r.discount_type||'',discount_value:r.discount_value?parseFloat(arNum(r.discount_value)):null,
      observed_at:'2026-12-24',source:'demo',source_note:'',is_demo:true,
      created_at:'2026-12-24T00:00:00',updated_at:'2026-12-24T00:00:00'});
  });
  return {version:1,products,stores,entries};
}

/* تنقية صارمة لأي بيانات جاية من localStorage أو ملف استيراد:
   أنواع وحدود وقوائم بيضاء، وIDs آمنة فقط (وإلا تتولد IDs جديدة وتتربط المراجع بيها). */
const ID_OK=/^[A-Za-z0-9_-]{1,64}$/;
const strCap=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function sanitizeDB(data){
  if(!data||typeof data!=='object'||Array.isArray(data)) return null;
  if(!Array.isArray(data.products)||!Array.isArray(data.stores)||!Array.isArray(data.entries)) return null;
  if(data.products.length>1000||data.stores.length>1000||data.entries.length>5000) return null;
  const remap=(items,nameKey)=>{
    const map=new Map(),out=[],used=new Set();
    items.forEach(it=>{
      if(!it||typeof it!=='object') return;
      const name=strCap(it[nameKey],120).trim(); if(!name) return;
      let id=typeof it.id==='string'&&ID_OK.test(it.id)&&!used.has(it.id)?it.id:uid();
      used.add(id);
      if(typeof it.id==='string'&&!map.has(it.id)) map.set(it.id,id);
      out.push({it,id,name});
    });
    return {map,out};
  };
  const P=remap(data.products,'name_ar'),S=remap(data.stores,'name_ar');
  const products=P.out.map(({it,id,name})=>({id,name_ar:name,brand:strCap(it.brand,80),
    category:strCap(it.category,80),base_unit:strCap(it.base_unit,20),product_key:norm(name)}));
  const stores=S.out.map(({it,id,name})=>({id,name_ar:name,is_real_name:it.is_real_name===true,area:strCap(it.area,80)}));
  const usedE=new Set();let dropped=0;
  const entries=[];
  data.entries.forEach(e=>{
    const bad=()=>{dropped++;};
    if(!e||typeof e!=='object') return bad();
    const pid2=P.map.get(e.product_id),sid2=S.map.get(e.store_id);
    if(!pid2||!sid2) return bad();
    const price=typeof e.price==='number'?e.price:NaN;
    if(!Number.isFinite(price)||price<=0||price>1e6) return bad();
    const pack=strCap(e.pack_size_text,40).trim(); if(!pack||!parsePack(pack)) return bad();
    const dtype=['','percentage','fixed','buy1get1'].includes(e.discount_type)?e.discount_type:'';
    let dval=null;
    if(dtype==='percentage'||dtype==='fixed'){
      dval=typeof e.discount_value==='number'&&Number.isFinite(e.discount_value)?e.discount_value:null;
      if(dval===null||dval<0||(dtype==='percentage'&&dval>100)||dval>1e6) return bad();
    }
    const observed=typeof e.observed_at==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.observed_at)&&!isNaN(Date.parse(e.observed_at))?e.observed_at:null;
    if(!observed) return bad();
    const source=Object.prototype.hasOwnProperty.call(SOURCE_AR,e.source)?e.source:'in_store';
    let id=typeof e.id==='string'&&ID_OK.test(e.id)&&!usedE.has(e.id)?e.id:uid(); usedE.add(id);
    entries.push({id,product_id:pid2,store_id:sid2,price,pack_size_text:pack,
      discount_type:dtype,discount_value:dval,observed_at:observed,source,
      source_note:strCap(e.source_note,500),is_demo:e.is_demo===true,
      created_at:strCap(e.created_at,40)||observed+'T00:00:00',
      updated_at:strCap(e.updated_at,40)||observed+'T00:00:00'});
  });
  return {db:{version:1,products,stores,entries},dropped};
}
let DB;
try{ const clean=sanitizeDB(JSON.parse(localStorage.getItem(KEY))); DB=clean?clean.db:seedDB(); }catch(e){ DB=seedDB(); }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(DB)); }
  catch(e){ alert('مساحة المتصفح ممتلئة، البيانات متسجلتش. صدّر نسخة JSON وقلّل السجلات.'); } }
save();
const prodName=id=>(DB.products.find(p=>p.id===id)||{}).name_ar||'؟';
const storeName=id=>(DB.stores.find(s=>s.id===id)||{}).name_ar||'؟';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toFixed(2).replace(/\.00$/,'');
const ageDays=d=>Math.floor((new Date(today())-new Date(d))/86400000);

/* العرض: أحدث سجل لكل منتج×متجر، والحقيقي يخفي التجريبي لنفس الزوج */
function displayedEntries(){
  const byPair={};
  DB.entries.forEach(e=>{const k=e.product_id+'|'+e.store_id;(byPair[k]??=[]).push(e);});
  return Object.values(byPair).map(list=>{
    const real=list.filter(e=>!e.is_demo);
    const pool=real.length?real:list;
    return pool.slice().sort((a,b)=>b.observed_at.localeCompare(a.observed_at)||b.created_at.localeCompare(a.created_at))[0];
  }).filter(e=>compute(e));
}
function render(){
  const q=norm(document.getElementById('q').value);
  const rows=displayedEntries().filter(e=>!q||norm(prodName(e.product_id)).includes(q));
  document.getElementById('demoNote').hidden=!rows.some(e=>e.is_demo);
  const groups={};
  rows.forEach(e=>{(groups[e.product_id]??=[]).push(e);});
  document.getElementById('out').innerHTML=Object.entries(groups).map(([pid2,list])=>{
    const sorted=list.slice().sort((a,b)=>compute(a).unit_price-compute(b).unit_price);
    const fresh=sorted.filter(e=>ageDays(e.observed_at)<=30);
    const best=(fresh[0]||sorted[0]);
    return `<section class="card"><h2>${esc(prodName(pid2))}</h2><div class="tablewrap"><table>
    <tr><th>المتجر</th><th>العبوة</th><th>السعر الفعلي</th><th>سعر الوحدة</th><th>الرصد</th></tr>
    ${sorted.map(e=>{const c=compute(e),stale=ageDays(e.observed_at)>30;return `<tr class="${e===best?'best':''}">
      <td>${esc(storeName(e.store_id))}${e===best?' 🏆 الأوفر':''}</td><td>${esc(e.pack_size_text)}</td>
      <td>${fmt(c.effective_price)} ج</td><td>${fmt(c.unit_price)} ج/${c.base_unit}</td>
      <td>${e.is_demo?'<span class="badge demo">تجريبي</span>':`<span class="badge real">حقيقي</span> ${esc(e.observed_at)} · ${esc(SOURCE_AR[e.source]||'')}`}
      ${stale&&!e.is_demo?`<span class="badge stale">قديم — آخر تحديث ${esc(e.observed_at)}</span>`:''}</td></tr>`;}).join('')}
    </table></div></section>`;
  }).join('')||'<p>لا توجد نتائج.</p>';
  renderAdmin();
}
let editingId=null;
function fillSelects(){
  const fp=document.getElementById('fProduct'),fs=document.getElementById('fStore');
  const pv=fp.value,sv=fs.value;
  fp.innerHTML=DB.products.map(p=>`<option value="${esc(p.id)}">${esc(p.name_ar)}</option>`).join('');
  fs.innerHTML=DB.stores.map(s=>`<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join('');
  if(pv)fp.value=pv; if(sv)fs.value=sv;
}
function renderAdmin(){
  fillSelects();
  const q=norm(document.getElementById('adminQ').value);
  const list=DB.entries.slice().sort((a,b)=>b.observed_at.localeCompare(a.observed_at))
    .filter(e=>!q||norm(prodName(e.product_id)).includes(q)||norm(storeName(e.store_id)).includes(q));
  document.getElementById('entries').innerHTML=list.length?`<div class="tablewrap"><table>
    <tr><th>المنتج</th><th>المتجر</th><th>السعر</th><th>العبوة</th><th>سعر الوحدة</th><th>التاريخ/المصدر</th><th></th></tr>
    ${list.map(e=>{const c=compute(e);return `<tr><td>${esc(prodName(e.product_id))}</td><td>${esc(storeName(e.store_id))}</td>
    <td>${fmt(e.price)} ج</td><td>${esc(e.pack_size_text)}</td><td>${c?fmt(c.unit_price)+' ج/'+c.base_unit:'—'}</td>
    <td>${esc(e.observed_at)} · ${esc(SOURCE_AR[e.source]||e.source||'')} ${e.is_demo?'<span class="badge demo">تجريبي</span>':''}</td>
    <td><button type="button" class="secondary" data-edit="${esc(e.id)}">تعديل</button>
    <button type="button" class="danger" data-del="${esc(e.id)}">حذف</button></td></tr>`;}).join('')}</table></div>`
    :'<p>لا توجد سجلات.</p>';
  const latest={};
  DB.entries.filter(e=>!e.is_demo).forEach(e=>{const k=e.product_id+'|'+e.store_id;
    if(!latest[k]||e.observed_at>latest[k].observed_at)latest[k]=e;});
  const stale=Object.values(latest).filter(e=>ageDays(e.observed_at)>14)
    .sort((a,b)=>a.observed_at.localeCompare(b.observed_at));
  document.getElementById('needsUpdate').innerHTML=stale.length?
    '<ul>'+stale.map(e=>`<li>${esc(prodName(e.product_id))} — ${esc(storeName(e.store_id))}: آخر رصد ${esc(e.observed_at)} (${ageDays(e.observed_at)} يوم)</li>`).join('')+'</ul>'
    :'<p>مفيش أسعار حقيقية أقدم من 14 يوم.</p>';
}
function formEntry(){
  return {price:parseFloat(document.getElementById('fPrice').value),
    pack_size_text:document.getElementById('fPack').value.trim(),
    discount_type:document.getElementById('fDiscountType').value,
    discount_value:document.getElementById('fDiscountValue').value?parseFloat(document.getElementById('fDiscountValue').value):null};
}
function liveUpdate(){
  const e=formEntry(),c=compute(e),box=document.getElementById('livePrice'),warn=document.getElementById('devWarn');
  box.textContent=c?`سعر الوحدة: ${fmt(c.unit_price)} ج/${c.base_unit} (الفعلي ${fmt(c.effective_price)} ج لـ ${c.pack_quantity} ${c.base_unit})`
    :'اكتب السعر وحجم العبوة بصيغة مفهومة (مثال: 900 مل، 2x500مل، 1 كجم) عشان يتحسب سعر الوحدة.';
  warn.hidden=true;
  if(c){
    const pid2=document.getElementById('fProduct').value;
    const prev=DB.entries.filter(x=>x.product_id===pid2&&x.id!==editingId&&compute(x))
      .sort((a,b)=>b.observed_at.localeCompare(a.observed_at))[0];
    if(prev){const pu=compute(prev).unit_price;
      if(pu>0&&Math.abs(c.unit_price-pu)/pu>0.4){
        warn.textContent=`تنبيه: سعر الوحدة ده مختلف ${Math.round(Math.abs(c.unit_price-pu)/pu*100)}% عن آخر سعر لنفس المنتج (${fmt(pu)} ج). اتأكد إنه مش غلطة إدخال.`;
        warn.hidden=false;}}
  }
}
['fPrice','fPack','fDiscountType','fDiscountValue','fProduct'].forEach(id=>
  document.getElementById(id).addEventListener('input',liveUpdate));

document.getElementById('entryForm').addEventListener('submit',ev=>{
  ev.preventDefault();
  const newP=document.getElementById('fNewProduct').value.trim();
  const newS=document.getElementById('fNewStore').value.trim();
  let pid2=document.getElementById('fProduct').value, sid2=document.getElementById('fStore').value;
  if(newP){pid2=uid();DB.products.push({id:pid2,name_ar:newP,brand:'',category:'',base_unit:'',product_key:norm(newP)});}
  if(newS){sid2=uid();DB.stores.push({id:sid2,name_ar:newS,is_real_name:false,area:''});}
  const base=formEntry();
  if(!(base.price>0)||base.price>1e6){alert('السعر لازم يكون رقم أكبر من صفر.');return;}
  if(base.discount_type==='percentage'&&(base.discount_value===null||base.discount_value<0||base.discount_value>100)){alert('نسبة الخصم لازم تكون بين 0 و100.');return;}
  if(base.discount_type==='fixed'&&(base.discount_value===null||base.discount_value<0)){alert('قيمة الخصم لازم تكون رقمًا موجبًا.');return;}
  if(!compute(base)){alert('السعر أو حجم العبوة مش مفهوم. مثال للعبوة: 900 مل أو 2x500مل أو 1 كجم');return;}
  const data={product_id:pid2,store_id:sid2,...base,
    observed_at:document.getElementById('fDate').value,
    source:document.getElementById('fSource').value,
    source_note:document.getElementById('fNote').value.trim(),
    is_demo:false,updated_at:new Date().toISOString()};
  if(editingId){
    const e=DB.entries.find(x=>x.id===editingId);Object.assign(e,data);
  }else{
    DB.entries.push({id:uid(),created_at:new Date().toISOString(),...data});
  }
  save();
  const tour=document.getElementById('fTour').checked;
  const keep={store:sid2,date:data.observed_at,source:data.source};
  ev.target.reset();editingId=null;
  document.getElementById('saveBtn').textContent='حفظ السعر';
  document.getElementById('cancelEdit').hidden=true;
  document.getElementById('fDate').value=today();
  render();
  if(tour){document.getElementById('fStore').value=keep.store;
    document.getElementById('fDate').value=keep.date;
    document.getElementById('fSource').value=keep.source;
    document.getElementById('fTour').checked=true;}
  liveUpdate();
});
function editEntry(id){
  const e=DB.entries.find(x=>x.id===id);if(!e)return;
  editingId=id;fillSelects();
  document.getElementById('fProduct').value=e.product_id;
  document.getElementById('fStore').value=e.store_id;
  document.getElementById('fPrice').value=e.price;
  document.getElementById('fPack').value=e.pack_size_text;
  document.getElementById('fDiscountType').value=e.discount_type||'';
  document.getElementById('fDiscountValue').value=e.discount_value??'';
  document.getElementById('fDate').value=e.observed_at;
  document.getElementById('fSource').value=e.is_demo?'in_store':e.source;
  document.getElementById('fNote').value=e.source_note||'';
  document.getElementById('saveBtn').textContent='حفظ التعديل';
  document.getElementById('cancelEdit').hidden=false;
  document.getElementById('adminBox').open=true;
  liveUpdate();window.scrollTo({top:document.getElementById('adminBox').offsetTop,behavior:'smooth'});
};
function deleteEntry(id){
  const e=DB.entries.find(x=>x.id===id);if(!e)return;
  if(!confirm(`حذف سعر ${prodName(e.product_id)} في ${storeName(e.store_id)} بتاريخ ${e.observed_at}؟`))return;
  DB.entries=DB.entries.filter(x=>x.id!==id);save();render();
};
document.getElementById('entries').addEventListener('click',ev=>{
  const ed=ev.target.closest('[data-edit]'),del=ev.target.closest('[data-del]');
  if(ed)editEntry(ed.dataset.edit); else if(del)deleteEntry(del.dataset.del);
});
document.getElementById('cancelEdit').addEventListener('click',()=>{
  editingId=null;document.getElementById('entryForm').reset();
  document.getElementById('fDate').value=today();
  document.getElementById('saveBtn').textContent='حفظ السعر';
  document.getElementById('cancelEdit').hidden=true;liveUpdate();
});
document.getElementById('exportBtn').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(DB,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='waffarly-prices-'+today()+'.json';a.click();URL.revokeObjectURL(a.href);
});
document.getElementById('importFile').addEventListener('change',ev=>{
  const f=ev.target.files[0];ev.target.value='';if(!f)return;
  if(f.size>2*1024*1024){alert('الملف أكبر من 2 ميجا، مش هيتستورد.');return;}
  f.text().then(t=>{
    const clean=sanitizeDB(JSON.parse(t));
    if(!clean)throw new Error('bad format');
    const msg='الاستيراد هيستبدل البيانات الحالية في المتصفح ده بـ '+clean.db.entries.length+' سجل سعر.'
      +(clean.dropped?' (اترفض '+clean.dropped+' سجل غير صالح)':'')+' متأكد؟';
    if(!confirm(msg))return;
    DB=clean.db;editingId=null;save();render();alert('تم الاستيراد.');
  }).catch(()=>alert('الملف مش صالح. لازم يكون JSON مصدّر من وفّرلي.'));
});
document.getElementById('resetBtn').addEventListener('click',()=>{
  if(!confirm('رجوع للبيانات التجريبية؟ الأسعار الحقيقية المدخلة في المتصفح ده هتتمسح. صدّر نسخة الأول لو محتاجها.'))return;
  DB=seedDB();save();render();
});
document.getElementById('q').addEventListener('input',render);
document.getElementById('adminQ').addEventListener('input',renderAdmin);
document.getElementById('fDate').value=today();
render();liveUpdate();
