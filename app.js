// ===== CLAUDE DOWNLOADS API =====
/* PWA mode — no claude.use("downloads") */

// ===== PREVENT FORM SUBMIT =====
(function(){var f=document.getElementById('rf');if(f)f.addEventListener('submit',function(e){e.preventDefault();});})();

// ===== NUMBER FORMAT (Chilean: 1.000,5) =====
function fmtN(n, dec=1) {
  if (n == null || isNaN(n)) return '—';
  const parts = n.toFixed(dec).split('.');
  const int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return int + ',' + parts[1];
}

// ===== CONSTANTS =====
const CARGOS = ['Jefe de Terreno','Supervisor','Prevencionista de Riesgos','Soldador HDPE','Control de Calidad','Ayudante de Soldador','Jefe de Obra','Topógrafo','Operador de Maquinaria','Jornal','Otro'];
const GEO_MATS = [
  {val:'Geomembrana HDPE Lisa',spec:'espesor'},
  {val:'Geomembrana HDPE Texturada',spec:'espesor'},
  {val:'Geomembrana LLDPE Lisa',spec:'espesor'},
  {val:'Geomembrana LLDPE Texturada',spec:'espesor'},
  {val:'Geotextil',spec:'gr_mat'},
  {val:'Geonet',spec:'medida'},
  {val:'Geocompuesto',spec:'medida'},
  {val:'Geogrilla',spec:'medida'},
  {val:'Otro',spec:'medida'}
];
const ESPESORES = ['0,75 mm','1,00 mm','1,25 mm','1,50 mm','2,00 mm','2,50 mm','3,00 mm'];
const PE_OPTS = ['80','100'];
const PN_OPTS = ['4','6','8','10','12,5','16','20','25'];
let bc = 0;

// ===== PDF FILENAME =====
function pdfName(){
  const ot = document.getElementById('ot').value.trim() || 'SinOT';
  const f = document.getElementById('fecha').value;
  let ds = '';
  if(f){const p=f.split('-');ds=p[2]+'-'+p[1]+'-'+p[0];}else{const d=new Date();ds=String(d.getDate()).padStart(2,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+d.getFullYear();}
  return 'OT'+ot.replace(/\s/g,'')+'_'+ds;
}

function toggleClienteOtro(){
  const sel=document.getElementById('cliente');
  const box=document.getElementById('clienteOtroBox');
  const inp=document.getElementById('clienteOtro');
  if(sel.value==='__otro'){sel.style.display='none';box.style.display='';inp.focus();}
  else{box.style.display='none';inp.value='';inp.classList.remove('err');sel.style.display='';}
}
function resetClienteSelect(){
  const sel=document.getElementById('cliente');
  const box=document.getElementById('clienteOtroBox');
  const inp=document.getElementById('clienteOtro');
  sel.value='';sel.style.display='';box.style.display='none';inp.value='';inp.classList.remove('err');
}
function getCliente(){
  const sel=document.getElementById('cliente');
  if(sel.value==='__otro')return document.getElementById('clienteOtro').value.trim();
  return sel.value;
}

// ===== VALIDATION =====
function validate(){
  let ok=true;
  // Required project fields
  ['cliente','faena','proyecto','frenteTrabajo','oc_os','ot','fecha'].forEach(id=>{
    const el=document.getElementById(id);
    if(!el.value.trim()||el.value===''){el.classList.add('err');ok=false;}else{el.classList.remove('err');}
  });
  // Cliente "Otro" requires text
  if(document.getElementById('cliente').value==='__otro'){
    const co=document.getElementById('clienteOtro');
    if(!co.value.trim()){co.classList.add('err');ok=false;}else{co.classList.remove('err');}
  }
  // At least 1 activity
  const acts=document.querySelectorAll('#aB tr');
  let hasAct=false;
  acts.forEach(r=>{const v=r.querySelector('textarea');if(v&&v.value.trim())hasAct=true;});
  if(!hasAct){ok=false;document.querySelectorAll('#aB textarea').forEach(t=>{if(!t.value.trim())t.classList.add('err');});}
  // Block header fields required
  document.querySelectorAll('.wb').forEach(bl=>{
    const tp=bl.dataset.type;
    if(tp==='geo'){
      const sel=bl.querySelector('.gmat');
      if(!sel.value){sel.classList.add('err');ok=false;}else{sel.classList.remove('err');}
      const sv=bl.querySelector('.sv');
      if(sv&&!sv.value){sv.classList.add('err');ok=false;}else if(sv){sv.classList.remove('err');}
      const sv2=bl.querySelector('.sv2');
      if(sv2&&!sv2.value){sv2.classList.add('err');ok=false;}else if(sv2){sv2.classList.remove('err');}
      if(sel.value==='Otro'){const oi=bl.querySelector('.otro-i');if(oi&&!oi.value){oi.classList.add('err');ok=false;}else if(oi){oi.classList.remove('err');}}
    } else if(tp==='pipe'){
      bl.querySelectorAll('.bh select,.bh input').forEach(el=>{
        if(el.classList.contains('rb'))return;
        if(!el.value.trim()){el.classList.add('err');ok=false;}else{el.classList.remove('err');}
      });
    } else if(tp==='flange'){
      bl.querySelectorAll('.bh input').forEach(el=>{
        if(el.classList.contains('rb'))return;
        if(!el.value.trim()){el.classList.add('err');ok=false;}else{el.classList.remove('err');}
      });
    }
  });
  document.getElementById('valBox').classList.toggle('show',!ok);
  if(!ok){document.querySelector('.err')?.scrollIntoView({behavior:'smooth',block:'center'});}
  return ok;
}
// Live clear error on input
document.addEventListener('input',e=>{if(e.target.classList.contains('err'))e.target.classList.remove('err');});

// ===== PERSONNEL =====
function cSel(s){return '<select class="cargo-sel"><option value="">Seleccionar cargo...</option>'+CARGOS.map(c=>`<option${c===s?' selected':''}>${c}</option>`).join('')+'</select>';}
function addP(c){const tb=document.getElementById('pB'),tr=document.createElement('tr');tr.innerHTML=`<td>${cSel(c||'')}</td><td><input type="text"></td><td class="dc"><button type="button" class="db">✕</button></td>`;tb.appendChild(tr);uDot();}
function uDot(){const ct={};document.querySelectorAll('#pB tr').forEach(r=>{const c=r.querySelector('select').value;if(c)ct[c]=(ct[c]||0)+1;});const el=document.getElementById('dotS'),e=Object.entries(ct);if(!e.length){el.innerHTML='<span style="opacity:.5">La dotación se calcula del personal ingresado.</span>';return;}const t=e.reduce((s,x)=>s+x[1],0);el.innerHTML='<strong>Dotación:</strong> '+e.map(([c,n])=>n+' '+c).join(', ')+` — <strong>${t} personas</strong>`;}

// ===== STATUS =====
let cSt='';
function selSt(el,v){document.querySelectorAll('.so').forEach(o=>o.classList.remove('sel'));el.classList.add('sel');el.querySelector('input').checked=true;cSt=v;document.getElementById('stD').style.display=v==='normal'?'none':'block';}

// ===== ACTIVITIES (textarea scrollable) =====
function addA(){const tb=document.getElementById('aB'),tr=document.createElement('tr'),n=tb.rows.length+1;tr.innerHTML=`<td class="nc">${n}</td><td><textarea style="width:100%;border:none;background:transparent;padding:8px 10px;font-family:inherit;font-size:.85rem;color:var(--text);resize:none;overflow-y:auto;min-height:36px;max-height:80px;" rows="1"></textarea></td><td class="dc"><button type="button" class="db">✕</button></td>`;tb.appendChild(tr);}
function autoH(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight,80)+'px';}
function dAR(b){const tb=document.getElementById('aB');if(tb.rows.length<=1)return;b.closest('tr').remove();renum(tb);}
function renum(tb){Array.from(tb.rows).forEach((r,i)=>{const c=r.querySelector('.nc');if(c)c.textContent=i+1;});}

// ===== GENERIC =====
function dR(b,id){const tb=document.getElementById(id);if(tb.rows.length<=1)return;b.closest('tr').remove();}

// ===== GEO BLOCKS =====
function addGeo(){
  const id='g'+(++bc),ct=document.getElementById('wB'),d=document.createElement('div');
  d.className='wb geo-block';d.id=id;d.dataset.type='geo';
  const opts=GEO_MATS.map(m=>`<option value="${m.val}" data-spec="${m.spec}">${m.val}</option>`).join('');
  d.innerHTML=`
    <div class="bh geo">
      <span class="bl">Geosintético</span>
      <select class="gmat"><option value="">Material...</option>${opts}</select>
      <input type="text" class="otro-i" style="display:none;width:140px">
      <span class="spec-area"></span>
      <button type="button" class="rb">✕ Eliminar</button>
    </div>
    <div class="bb">
      <div class="ab"><label>m² acum. previos</label><input type="number" class="ap2" placeholder="0" min="0"><span style="font-size:.8rem;color:var(--text-muted)">m²</span></div>
      <div class="snr"><label>N° paño inicial</label><input type="number" class="sn" value="1" min="1" step="1"></div>
      <div style="overflow-x:auto">
        <table class="dt gt"><thead><tr><th style="width:55px">N° Paño</th><th>Largo (m)</th><th>Ancho (m)</th><th>m² Paño</th><th class="dc"></th></tr></thead><tbody class="gb"></tbody></table>
      </div>
      <div class="ta"><button type="button" class="btn btn-s btn-sm" data-action="aGR">+ Agregar paño</button></div>
      <div class="tr">
        <div class="tc"><div class="tl">Total m² Diario</div><div class="tv gd">0,0</div></div>
        <div class="tc"><div class="tl">m² Acum. Previos</div><div class="tv gp">0,0</div></div>
        <div class="tc hl geo-hl"><div class="tl gtt">Total m² Acumulado</div><div class="tv gt2">0,0</div></div>
      </div>
    </div>`;
  ct.appendChild(d);
  for(let i=0;i<3;i++)aGR(id);
  updateTotalLabels(id);
}

function gMC(sel,id){
  const hd=sel.closest('.bh'),oi=hd.querySelector('.otro-i'),sa=hd.querySelector('.spec-area'),v=sel.value;
  const opt=sel.selectedOptions[0],spec=opt?.dataset.spec||'';
  oi.style.display=v==='Otro'?'inline-block':'none';
  if(spec==='espesor'){
    const espOpts=ESPESORES.map(e=>`<option value="${e}">${e}</option>`).join('');
    sa.innerHTML=`<span class="il"><label>Espesor</label><select class="sv" style="width:85px"><option value="">...</option>${espOpts}</select></span>`;
    sa.style.display='inline-flex';
  }
  else if(spec==='gr_mat'){sa.innerHTML=`<span class="il"><label>gr/m²</label><input type="number" step="1" min="0" style="width:65px" class="sv"></span><span class="il"><label>Material</label><input type="text" style="width:100px" class="sv2"></span>`;sa.style.display='inline-flex';}
  else if(spec==='medida'){sa.innerHTML=`<span class="il"><label>Medida</label><input type="text" style="width:100px" class="sv"></span>`;sa.style.display='inline-flex';}
  else{sa.innerHTML='';sa.style.display='none';}
  // Listen for label updates
  sa.querySelectorAll('select,input').forEach(el=>el.addEventListener('input',()=>updateTotalLabels(id)));
  updateTotalLabels(id);
}

function aGR(id){const bl=document.getElementById(id),tb=bl.querySelector('.gb'),tr=document.createElement('tr');tr.innerHTML=`<td class="nc"></td><td><input type="number" min="0" placeholder="Largo"></td><td><input type="number" min="0" placeholder="Ancho"></td><td class="cc">—</td><td class="dc"><button type="button" class="db">✕</button></td>`;tb.appendChild(tr);rnB(id);}
function dGR(b,id){const bl=document.getElementById(id),tb=bl.querySelector('.gb');if(tb.rows.length<=1)return;b.closest('tr').remove();rnB(id);cGT(id);}
function rnB(id){const bl=document.getElementById(id),s=parseInt(bl.querySelector('.sn').value)||1,tb=bl.querySelector('.gb,.pb');if(!tb)return;Array.from(tb.rows).forEach((r,i)=>{const c=r.querySelector('.nc');if(c)c.textContent=s+i;});}
function cGR(el,id){const tr=el.closest('tr'),ins=tr.querySelectorAll('input[type="number"]'),l=parseFloat(ins[0].value)||0,a=parseFloat(ins[1].value)||0,m=l*a;tr.querySelector('.cc').textContent=m>0?fmtN(m):'—';cGT(id);}
function cGT(id){const bl=document.getElementById(id);let s=0;bl.querySelectorAll('.cc').forEach(c=>{const t=c.textContent.replace(/\./g,'').replace(',','.');const v=parseFloat(t);if(!isNaN(v))s+=v;});const p=parseFloat(bl.querySelector('.ap2').value)||0;bl.querySelector('.gd').textContent=fmtN(s);bl.querySelector('.gp').textContent=fmtN(p);bl.querySelector('.gt2').textContent=fmtN(s+p);}

function getGeoLabel(id){
  const bl=document.getElementById(id);if(!bl)return'';
  const sel=bl.querySelector('.gmat'),v=sel.value,oi=bl.querySelector('.otro-i');
  let name=v==='Otro'?(oi.value||'Otro'):v;if(!name)name='Geosintético';
  const sv=bl.querySelector('.sv'),sv2=bl.querySelector('.sv2');
  if(sv){
    const opt=sel.selectedOptions[0],spec=opt?.dataset.spec||'';
    if(spec==='espesor'&&sv.value)name+=` ${sv.value}`;
    else if(spec==='gr_mat'){if(sv.value)name+=` ${sv.value}gr/m²`;if(sv2&&sv2.value)name+=` ${sv2.value}`;}
    else if(spec==='medida'&&sv.value)name+=` ${sv.value}`;
  }
  return name;
}
function updateTotalLabels(id){
  const bl=document.getElementById(id);if(!bl)return;
  const label=getGeoLabel(id);
  const ttEl=bl.querySelector('.gtt');
  if(ttEl)ttEl.textContent=`Total m² Acum. ${label}`;
}

// ===== PIPE BLOCKS =====
function addPipe(){
  const id='p'+(++bc),ct=document.getElementById('wB'),d=document.createElement('div');
  d.className='wb pipe-block';d.id=id;d.dataset.type='pipe';
  const peOpts=PE_OPTS.map(v=>`<option value="${v}">${v}</option>`).join('');
  const pnOpts=PN_OPTS.map(v=>`<option value="${v}">${v}</option>`).join('');
  d.innerHTML=`
    <div class="bh pipe">
      <span class="bl">Tubería HDPE</span>
      <span class="il"><label>Tipo</label><select class="ptipo"><option value="">...</option><option>Lisa</option><option>Corrugada</option></select></span>
      <span class="il"><label>Diámetro</label><input type="text" style="width:75px" class="pdiam"></span>
      <span class="il"><label>PE</label><select class="ppe" style="width:65px"><option value="">...</option>${peOpts}</select></span>
      <span class="il"><label>PN</label><select class="ppn" style="width:70px"><option value="">...</option>${pnOpts}</select></span>
      <button type="button" class="rb">✕ Eliminar</button>
    </div>
    <div class="bb">
      <div class="ab"><label>ML acum. previos</label><input type="number" class="ap2" placeholder="0" min="0"><span style="font-size:.8rem;color:var(--text-muted)">m</span></div>
      <div class="snr"><label>N° tramo inicial</label><input type="number" class="sn" value="1" min="1" step="1"></div>
      <div style="overflow-x:auto">
        <table class="dt pt"><thead><tr><th style="width:55px">N° Tramo</th><th>Largo (m)</th><th class="dc"></th></tr></thead><tbody class="pb"></tbody></table>
      </div>
      <div class="ta"><button type="button" class="btn btn-s btn-sm" data-action="aPR">+ Agregar tramo</button></div>
      <div class="weld-sec">
        <div class="wt">Soldaduras</div>
        <table class="weld-tbl">
          <thead><tr><th style="width:140px">Tipo</th><th>Hoy</th><th>Acum. Previo</th><th>Total</th></tr></thead>
          <tbody>
            <tr><td class="wlabel">A Tope</td><td><input type="number" class="wth" min="0" placeholder="0"></td><td><input type="number" class="wtp" min="0" placeholder="0"></td><td class="cc wtt">0</td></tr>
            <tr class="ef-row"><td class="wlabel">Electrofusión</td><td><input type="number" class="weh" min="0" placeholder="0"></td><td><input type="number" class="wep" min="0" placeholder="0"></td><td class="cc wet">0</td></tr>
          </tbody>
        </table>
      </div>
      <div class="tr" style="margin-top:14px">
        <div class="tc"><div class="tl">ML Diario</div><div class="tv ppd">0,0</div></div>
        <div class="tc"><div class="tl">ML Acum. Previos</div><div class="tv ppp">0,0</div></div>
        <div class="tc hl pipe-hl"><div class="tl pptl">Total ML Tubería HDPE</div><div class="tv ppt">0,0</div></div>
      </div>
      <div class="tr" style="margin-top:8px">
        <div class="tc"><div class="tl">Total Sold. A Tope</div><div class="tv swtt">0</div></div>
        <div class="tc"><div class="tl">Total Sold. Electrofusión</div><div class="tv swet">0</div></div>
        <div class="tc hl pipe-hl"><div class="tl">Total Soldaduras</div><div class="tv swat">0</div></div>
      </div>
    </div>`;
  ct.appendChild(d);
  for(let i=0;i<3;i++)aPR(id);
  d.querySelectorAll('.bh select,.bh input').forEach(el=>el.addEventListener('input',()=>updatePipeLabel(id)));
  updatePipeLabel(id);
}
function aPR(id){const bl=document.getElementById(id),tb=bl.querySelector('.pb'),tr=document.createElement('tr');tr.innerHTML=`<td class="nc"></td><td><input type="number" min="0" placeholder="Largo"></td><td class="dc"><button type="button" class="db">✕</button></td>`;tb.appendChild(tr);rnPB(id);}
function dPR(b,id){const bl=document.getElementById(id),tb=bl.querySelector('.pb');if(tb.rows.length<=1)return;b.closest('tr').remove();rnPB(id);cPT(id);}
function rnPB(id){const bl=document.getElementById(id),s=parseInt(bl.querySelector('.sn').value)||1;Array.from(bl.querySelector('.pb').rows).forEach((r,i)=>{r.querySelector('.nc').textContent=s+i;});}
function cPT(id){
  const bl=document.getElementById(id);let ml=0;
  bl.querySelectorAll('.pb input[type="number"]').forEach(i=>{ml+=parseFloat(i.value)||0;});
  const p=parseFloat(bl.querySelector('.ap2').value)||0;
  bl.querySelector('.ppd').textContent=fmtN(ml);
  bl.querySelector('.ppp').textContent=fmtN(p);
  bl.querySelector('.ppt').textContent=fmtN(ml+p);
  const wth=parseInt(bl.querySelector('.wth').value)||0,wtp=parseInt(bl.querySelector('.wtp').value)||0;
  const weh=parseInt(bl.querySelector('.weh').value)||0,wep=parseInt(bl.querySelector('.wep').value)||0;
  bl.querySelector('.wtt').textContent=wth+wtp;
  bl.querySelector('.wet').textContent=weh+wep;
  bl.querySelector('.swtt').textContent=wth+wtp;
  bl.querySelector('.swet').textContent=weh+wep;
  bl.querySelector('.swat').textContent=wth+wtp+weh+wep;
}
function getPipeLabel(id){
  const bl=document.getElementById(id);if(!bl)return'Tubería HDPE';
  const tipo=bl.querySelector('.ptipo').value,diam=bl.querySelector('.pdiam').value,pe=bl.querySelector('.ppe').value,pn=bl.querySelector('.ppn').value;
  let l='Tubería HDPE';
  if(tipo)l+=' '+tipo;if(diam)l+=', '+diam;if(pe)l+=', PE'+pe;if(pn)l+=', PN'+pn;
  return l;
}
function updatePipeLabel(id){
  const bl=document.getElementById(id);if(!bl)return;
  bl.querySelector('.pptl').textContent='Total ML '+getPipeLabel(id);
}

// ===== FLANGE BLOCKS =====
function addFlange(){
  const id='f'+(++bc),ct=document.getElementById('wB'),d=document.createElement('div');
  d.className='wb flange-block';d.id=id;d.dataset.type='flange';
  d.innerHTML=`
    <div class="bh flange">
      <span class="bl">Flanges</span>
      <span class="il"><label>Medida</label><input type="text" style="width:70px" class="fmed"></span>
      <span class="il"><label>Material</label><input type="text" style="width:90px" class="fmat"></span>
      <span class="il"><label>Norma</label><input type="text" style="width:70px" class="fnor"></span>
      <button type="button" class="rb">✕ Eliminar</button>
    </div>
    <div class="bb">
      <table class="weld-tbl">
        <thead><tr><th>Cantidad Hoy</th><th>Acum. Previo</th><th>Total Acumulado</th></tr></thead>
        <tbody><tr>
          <td><input type="number" class="fh" min="0" placeholder="0"></td>
          <td><input type="number" class="fp" min="0" placeholder="0"></td>
          <td class="cc ftt" style="font-weight:700">0</td>
        </tr></tbody>
      </table>
      <div class="tr" style="margin-top:12px">
        <div class="tc hl flange-hl"><div class="tl ftl">Total Flanges</div><div class="tv ft2">0</div></div>
      </div>
    </div>`;
  ct.appendChild(d);
  d.querySelectorAll('.bh input').forEach(el=>el.addEventListener('input',()=>{
    const med=d.querySelector('.fmed').value,mat=d.querySelector('.fmat').value,nor=d.querySelector('.fnor').value;
    let l='Total Flanges';if(med)l+=` ${med}`;if(mat)l+=` ${mat}`;if(nor)l+=` ${nor}`;
    d.querySelector('.ftl').textContent=l;
  }));
}
function cFT(id){const bl=document.getElementById(id),h=parseInt(bl.querySelector('.fh').value)||0,p=parseInt(bl.querySelector('.fp').value)||0;bl.querySelector('.ftt').textContent=h+p;bl.querySelector('.ft2').textContent=h+p;}

function rmB(id){document.getElementById(id)?.remove();}

// ===== EVENT DELEGATION (iOS compatibility) =====
(function(){
  const form=document.getElementById('rf');
  if(!form)return;

  // CLICK
  form.addEventListener('click',function(e){
    const t=e.target;

    // Status option labels (.so)
    const so=t.closest('.so');
    if(so){selSt(so,so.querySelector('input').value);return;}

    // Photo zone
    if(t.closest('#pZ')){document.getElementById('pI').click();return;}

    // Any button or data-action element
    const btn=t.closest('button,[data-action]');
    if(!btn)return;

    const action=btn.dataset.action;
    if(action){
      const wb=btn.closest('.wb');
      const wbId=wb?wb.id:null;
      switch(action){
        case 'addP':addP();break;
        case 'addA':addA();break;
        case 'addGeo':addGeo();break;
        case 'addPipe':addPipe();break;
        case 'addFlange':addFlange();break;
        case 'savePDF':savePDF();break;
        case 'copyTxt':copyTxt();break;
        case 'clearAll':clearAll();break;
        case 'resetCliente':resetClienteSelect();break;
        case 'aGR':if(wbId)aGR(wbId);break;
        case 'aPR':if(wbId)aPR(wbId);break;
        case 'xP':{const idx=parseInt(btn.dataset.idx);if(!isNaN(idx))xP(idx);break;}
      }
      return;
    }

    // Delete row buttons (.db)
    if(btn.classList.contains('db')){
      const tbody=btn.closest('tbody');
      if(tbody&&tbody.id==='pB'){dR(btn,'pB');uDot();}
      else if(tbody&&tbody.id==='aB'){dAR(btn);}
      else{
        const wb=btn.closest('.wb');
        if(wb&&wb.dataset.type==='geo'){dGR(btn,wb.id);}
        else if(wb&&wb.dataset.type==='pipe'){dPR(btn,wb.id);}
      }
      return;
    }

    // Remove block buttons (.rb)
    if(btn.classList.contains('rb')){
      const wb=btn.closest('.wb');
      if(wb)rmB(wb.id);
      return;
    }
  });

  // CHANGE
  form.addEventListener('change',function(e){
    const t=e.target;
    if(t.id==='cliente'){toggleClienteOtro();return;}
    if(t.id==='pI'){hP(t.files);return;}
    // Cargo select in personnel table
    if(t.closest('#pB')&&t.tagName==='SELECT'){uDot();return;}
    // Geo material select
    if(t.classList.contains('gmat')){
      const wb=t.closest('.wb');
      if(wb)gMC(t,wb.id);
      return;
    }
  });

  // INPUT
  form.addEventListener('input',function(e){
    const t=e.target;

    // Activity textareas auto-height
    if(t.closest('#aB')&&t.tagName==='TEXTAREA'){autoH(t);return;}

    // Work blocks
    const wb=t.closest('.wb');
    if(!wb)return;
    const wbId=wb.id,type=wb.dataset.type;

    if(type==='geo'){
      if(t.classList.contains('ap2')||t.classList.contains('sn')){
        if(t.classList.contains('sn'))rnB(wbId);
        cGT(wbId);return;
      }
      if(t.closest('.gb')&&t.type==='number'){cGR(t,wbId);return;}
    }
    else if(type==='pipe'){
      if(t.classList.contains('ap2')){cPT(wbId);return;}
      if(t.classList.contains('sn')){rnPB(wbId);return;}
      if(t.closest('.pb')&&t.type==='number'){cPT(wbId);return;}
      if(t.classList.contains('wth')||t.classList.contains('wtp')||t.classList.contains('weh')||t.classList.contains('wep')){cPT(wbId);return;}
    }
    else if(type==='flange'){
      if(t.classList.contains('fh')||t.classList.contains('fp')){cFT(wbId);return;}
    }
  });
})();

// ===== INIT =====
function initForm(){
  try{
    document.getElementById('fecha').valueAsDate=new Date();
    ['Jefe de Terreno','Supervisor','Prevencionista de Riesgos','Soldador HDPE','Ayudante de Soldador'].forEach(c=>addP(c));
    for(let i=0;i<3;i++)addA();
    selSt(document.querySelector('.so.green'),'normal');
    uDot();
  }catch(e){console.error('Init error:',e);}
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',initForm);}else{initForm();}

// ===== PHOTOS =====
const MX=10;let ph=[];
const pz=document.getElementById('pZ');
pz.addEventListener('dragover',e=>{e.preventDefault();pz.classList.add('dov');});
pz.addEventListener('dragleave',()=>pz.classList.remove('dov'));
pz.addEventListener('drop',e=>{e.preventDefault();pz.classList.remove('dov');hP(e.dataTransfer.files);});
function hP(fs){for(const f of fs){if(ph.length>=MX)break;if(!f.type.startsWith('image/'))continue;const r=new FileReader();r.onload=e=>{ph.push({n:f.name,d:e.target.result});rP();};r.readAsDataURL(f);}}
function xP(i){ph.splice(i,1);rP();}
function rP(){document.getElementById('pG').innerHTML=ph.map((p,i)=>`<div class="pt2"><img src="${p.d}" alt="${p.n}"><button type="button" data-action="xP" data-idx="${i}">✕</button></div>`).join('');}

// ===== SAVE PDF =====
function hideUI(){
  document.querySelector('.fa').style.display='none';
  document.getElementById('valBox').style.display='none';
  document.querySelectorAll('.dc,.ta,.addbl,.rb,.pz').forEach(e=>e.style.display='none');
}
function showUI(){
  document.querySelector('.fa').style.display='';
  document.getElementById('valBox').style.display='';
  document.querySelectorAll('.dc,.ta,.addbl,.rb,.pz').forEach(e=>e.style.display='');
}
function genPDF(){
  if(typeof html2pdf==='undefined'){alert('La librería de PDF aún no cargó. Verifica tu conexión a internet e intenta de nuevo.');return Promise.reject('html2pdf not loaded');}
  const el=document.getElementById('rf');
  hideUI();
  const fc=document.querySelector('.fc');
  const origFcOv=fc.style.overflow;fc.style.overflow='visible';
  el.style.overflow='visible';
  document.querySelectorAll('.sec,.wb,.bb').forEach(s=>{s.style.overflow='visible';});
  /* Force text wrapping in table cells (mobile sets white-space:nowrap) */
  document.querySelectorAll('.dt td,.dt th').forEach(c=>{c.style.whiteSpace='normal';c.style.wordWrap='break-word';});
  /* Expand textareas to full content with word wrap */
  document.querySelectorAll('textarea').forEach(t=>{
    t.style.whiteSpace='pre-wrap';t.style.wordWrap='break-word';t.style.overflowWrap='break-word';
    t.style.maxHeight='none';t.style.overflow='visible';t.style.height=t.scrollHeight+'px';
  });
  const opt={margin:[8,8,8,8],filename:pdfName()+'.pdf',image:{type:'jpeg',quality:0.95},html2canvas:{scale:2,useCORS:true,scrollY:0,windowHeight:el.scrollHeight+100,logging:false},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['.wb','.dt','table']}};
  return html2pdf().set(opt).from(el).outputPdf('arraybuffer').then(buf=>{
    fc.style.overflow=origFcOv;el.style.overflow='';
    document.querySelectorAll('.sec,.wb,.bb').forEach(s=>{s.style.overflow='';});
    document.querySelectorAll('.dt td,.dt th').forEach(c=>{c.style.whiteSpace='';c.style.wordWrap='';});
    document.querySelectorAll('textarea').forEach(t=>{t.style.height='';t.style.maxHeight='';t.style.overflow='';t.style.whiteSpace='';t.style.wordWrap='';t.style.overflowWrap='';});
    showUI();return buf;
  }).catch(e=>{
    fc.style.overflow=origFcOv;el.style.overflow='';
    document.querySelectorAll('.sec,.wb,.bb').forEach(s=>{s.style.overflow='';});
    document.querySelectorAll('.dt td,.dt th').forEach(c=>{c.style.whiteSpace='';c.style.wordWrap='';});
    document.querySelectorAll('textarea').forEach(t=>{t.style.height='';t.style.maxHeight='';t.style.overflow='';t.style.whiteSpace='';t.style.wordWrap='';t.style.overflowWrap='';});
    showUI();throw e;
  });
}
async function savePDF(){
  if(!validate())return;
  try{
    const buf=await genPDF();
    const fn=pdfName()+'.pdf';
    const blob=new Blob([buf],{type:'application/pdf'});
      // Method 1: navigator.share (works on iOS Safari & mobile)
      if(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([blob],fn,{type:'application/pdf'})]})){
        try{
          await navigator.share({files:[new File([blob],fn,{type:'application/pdf'})],title:fn});
          return;
        }catch(se){if(se.name==='AbortError')return;/* user cancelled */}
      }
      // Method 2: window.open with blob URL
      const url=URL.createObjectURL(blob);
      const opened=window.open(url,'_blank');
      if(!opened){
        // Method 3: anchor click (standard download)
        const a=document.createElement('a');a.href=url;a.download=fn;
        document.body.appendChild(a);a.click();document.body.removeChild(a);
      }
      setTimeout(function(){URL.revokeObjectURL(url);},10000);
  }catch(e){console.error('PDF error',e);}
}

// ===== COPY TEXT =====
function copyTxt(){
  const v=id=>(document.getElementById(id)?.value||'').trim();
  const se={normal:'🟢',atencion:'🟡',critico:'🔴'};
  const sl={normal:'Normal',atencion:'Atención',critico:'Crítico'};
  const lines=['EMPRESA ROCCFLEX','REPORTE DIARIO DE ACTIVIDADES','═══════════════════════════',`Fecha: ${v('fecha')}`,`Cliente: ${v('cliente')}`,`Proyecto: ${v('proyecto')}`];
  if(v('frenteTrabajo'))lines.push(`Frente de Trabajo: ${v('frenteTrabajo')}`);
  if(v('oc_os')||v('ot'))lines.push(`OC/OS: ${v('oc_os')}  |  OT: ${v('ot')}`);
  const pers=[];
  document.querySelectorAll('#pB tr').forEach(r=>{const c=r.querySelector('select').value,n=r.querySelector('input').value.trim();if(c||n)pers.push({c,n});});
  if(pers.length){const ct={};pers.forEach(p=>{if(p.c)ct[p.c]=(ct[p.c]||0)+1;});const t=Object.values(ct).reduce((s,n)=>s+n,0);lines.push('','DOTACIÓN: '+Object.entries(ct).map(([c,n])=>n+' '+c).join(', ')+` (${t} personas)`,'','PERSONAL:');pers.forEach(p=>lines.push(`  ${p.c}: ${p.n}`));}
  if(cSt)lines.push('',`ESTADO DEL FRENTE: ${se[cSt]||''} ${sl[cSt]||cSt}`);
  if(v('stN'))lines.push(`  ${v('stN')}`);
  const acts=[];document.querySelectorAll('#aB tr').forEach(r=>{const t=r.querySelector('textarea');if(t&&t.value.trim())acts.push(t.value.trim());});
  if(acts.length){lines.push('','ACTIVIDADES EJECUTADAS:');acts.forEach((a,i)=>lines.push(`  ${i+1}. ${a}`));}
  if(v('situaciones'))lines.push('','SITUACIONES QUE AFECTAN EL AVANCE:',v('situaciones'));

  document.querySelectorAll('.wb').forEach(bl=>{
    const tp=bl.dataset.type;
    if(tp==='geo'){
      const label=getGeoLabel(bl.id);
      lines.push('',`GEOSINTÉTICO: ${label}`);
      bl.querySelectorAll('.gb tr').forEach(tr=>{
        const num=tr.querySelector('.nc').textContent,ins=tr.querySelectorAll('input[type="number"]'),l=ins[0]?.value,a=ins[1]?.value,m=tr.querySelector('.cc').textContent;
        if(l||a)lines.push(`  Paño ${num}: ${l||0}×${a||0}m = ${m} m²`);
      });
      lines.push(`  m² Diario: ${bl.querySelector('.gd').textContent}`,`  m² Acum. Previos: ${bl.querySelector('.gp').textContent}`,`  Total m² Acumulado: ${bl.querySelector('.gt2').textContent}`);
    } else if(tp==='pipe'){
      const label=getPipeLabel(bl.id);
      lines.push('',`${label.toUpperCase()}`);
      bl.querySelectorAll('.pb tr').forEach(tr=>{const num=tr.querySelector('.nc').textContent,largo=tr.querySelector('input[type="number"]')?.value;if(largo)lines.push(`  Tramo ${num}: ${largo}m`);});
      lines.push(`  ML Diario: ${bl.querySelector('.ppd').textContent}`,`  ML Acum. Previos: ${bl.querySelector('.ppp').textContent}`,`  Total ML: ${bl.querySelector('.ppt').textContent}`);
      lines.push(`  Sold. A Tope: ${bl.querySelector('.swtt').textContent}`,`  Sold. Electrofusión: ${bl.querySelector('.swet').textContent}`,`  Total Soldaduras: ${bl.querySelector('.swat').textContent}`);
    } else if(tp==='flange'){
      const med=bl.querySelector('.fmed').value,mat=bl.querySelector('.fmat').value,nor=bl.querySelector('.fnor').value;
      lines.push('',`FLANGES: ${med} ${mat} ${nor}`,`  Hoy: ${bl.querySelector('.fh').value}`,`  Acum. Previo: ${bl.querySelector('.fp').value}`,`  Total: ${bl.querySelector('.ft2').textContent}`);
    }
  });
  if(v('observaciones'))lines.push('','OBSERVACIONES:',v('observaciones'));
  try{navigator.clipboard.writeText(lines.join('\n'));}catch(e){}
}

// ===== CLEAR =====
function clearAll(){
  if(!confirm('¿Está seguro de limpiar todo el formulario?'))return;
  document.getElementById('rf').reset();
  document.getElementById('fecha').valueAsDate=new Date();
  document.getElementById('pB').innerHTML='';
  ['Jefe de Terreno','Supervisor','Prevencionista de Riesgos','Soldador HDPE','Ayudante de Soldador'].forEach(c=>addP(c));
  document.getElementById('aB').innerHTML='';
  for(let i=0;i<3;i++)addA();
  selSt(document.querySelector('.so.green'),'normal');
  document.getElementById('stN').value='';
  document.getElementById('wB').innerHTML='';
  document.getElementById('valBox').classList.remove('show');
  document.querySelectorAll('.err').forEach(e=>e.classList.remove('err'));
  bc=0;ph=[];rP();uDot();
}
/* Mobile: add touch-action to interactive elements for reliable taps */
(function(){
  if(!('ontouchstart' in window))return;
  var style=document.createElement('style');
  style.textContent='button,.btn,.so,.db,.rb,.pz{touch-action:manipulation;-webkit-tap-highlight-color:transparent;}';
  document.head.appendChild(style);
})();
