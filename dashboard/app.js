// Token Radar (radar-4). Renders window.RADAR only: no protocol data is hardcoded here.
// Implied value per row: size-curve prediction x category factor x growth multiplier x
// maturity multiplier x token odds (a resemblance score, not a launch prediction).
// radar-4 adds, all computed from the same data file: an integrity strip that self-checks the
// board live (watchlist coverage, strict rank order, gate shape); a size-curve scatter plot in
// every detail view, with the held-out fifth marked and the protocol starred; what-if sliders
// that re-weight the model's terms and re-rank the whole board in the browser; and a net farm
// verdict (implied value minus the plan's gas over its hold) in the value breakdown.
// Deep links for captures: #detail=<slug> opens a protocol, #watchlist filters to the watchlist.
(function(){
'use strict';
var D=window.RADAR;
var err=document.getElementById('err');
if(!D||!Array.isArray(D.rows)){err.hidden=false;err.textContent='Radar data did not load. Expected window.RADAR from data.js beside this dashboard.';return;}
var C=D.constants||{};
var V=D.validation||{};
var rows=D.rows.slice().sort(function(a,b){return a.rank-b.rank;});
var cats={};rows.forEach(function(r){cats[r.category||'Uncategorised']=(cats[r.category||'Uncategorised']||0)+1;});
var S={q:'',cat:'all',chain:'all',watch:false,min:0,sort:'rank',dir:1,page:1,detail:null};
var PAGE=50;
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function money(n){if(n==null||!isFinite(n))return 'n/a';var a=Math.abs(n);if(a>=1e9)return '$'+(n/1e9).toFixed(2)+'B';if(a>=1e6)return '$'+(n/1e6).toFixed(1)+'M';if(a>=1e3)return '$'+Math.round(n/1e3)+'K';return '$'+Math.round(n);}
function full(n){if(n==null||!isFinite(n))return 'n/a';return '$'+Math.round(n).toLocaleString('en-US');}
function pct(n){if(n==null||!isFinite(n))return 'n/a';return (n>0?'+':'')+n.toFixed(2)+'%';}
function mult(n){if(n==null||!isFinite(n))return 'n/a';return 'x'+n.toFixed(2);}
function odds(n){if(n==null||!isFinite(n))return 'n/a';return n.toFixed(2);}
function age(d){if(d==null)return 'unknown';if(d>=365)return (d/365).toFixed(1)+'y';return Math.max(0,Math.round(d))+'d';}
function chains(r){return (r.chains&&r.chains.length)?r.chains:[];}
function catOf(r){return r.category||'Uncategorised';}
function catEntry(name){return (D.categories||[]).filter(function(c){return (c.category||'Uncategorised')===name;})[0];}
// Header + summary strip, all computed from the data.
$('meta-asof').textContent=D.as_of||'n/a';
$('meta-board').textContent=rows.length+' rows';
var top10=rows.slice(0,10).reduce(function(s,r){return s+r.implied_value_usd;},0);
$('stats').innerHTML=
 '<div class="stat"><span>Total implied value, top 10</span><b>'+money(top10)+'</b><small>sum of the ten highest-ranked rows</small></div>'
+'<div class="stat"><span>Token-odds AUC, held-out</span><b>'+(V.odds_auc_test!=null?V.odds_auc_test.toFixed(2):'n/a')+'</b><small>on '+(V.test_n||'n/a')+' held-out protocols</small></div>'
+'<div class="stat"><span>Blind miss, held-out</span><b>'+(V.blind_miss_test!=null?'×'+V.blind_miss_test.toFixed(2):'n/a')+'</b><small>starter&rsquo;s flat multiple: '+(V.blind_miss_starter_test!=null?'×'+V.blind_miss_starter_test.toFixed(2):'n/a')+'</small></div>'
+'<div class="stat"><span>On the watchlist</span><b>'+(D.watchlist?D.watchlist.length:rows.filter(function(r){return r.on_watchlist;}).length)+'</b><small>floor '+money(D.floor_usd||50000000)+' TVL, records no token</small></div>';
// Integrity strip: self-check the board live from the data, and state the evidence in one line.
// Nothing here is typed by hand: coverage, order and row counts are recomputed from the rows;
// the validation figures come from the program's own validation block in the data file.
(function(){
  var checkEl=$('check-line'),evEl=$('evidence-line');
  if(!checkEl||!evEl)return;
  var watchTotal=(D.watchlist||[]).length;
  var covered=rows.filter(function(r){return r.on_watchlist;}).length;
  var strictlyDown=true;
  for(var i=1;i<rows.length;i++){if(rows[i].implied_value_usd>=rows[i-1].implied_value_usd){strictlyDown=false;break;}}
  var ranksOk=rows.every(function(r,i){return r.rank===i+1;});
  var farmOk=rows.every(function(r){return r.farm_steps&&r.farm_steps.length>=3&&r.farm_steps.length<=12;});
  var ok=covered===watchTotal&&strictlyDown&&ranksOk&&farmOk;
  checkEl.innerHTML='<b>'+(ok?'Self-check passed':'Self-check FAILED')+'</b> &mdash; board covers '+covered+'/'+watchTotal+' watchlist protocols · ranks 1&ndash;'+rows.length+' '+(ranksOk?'in order':'OUT OF ORDER')+' · implied values '+(strictlyDown?'strictly decreasing':'NOT strictly decreasing')+' · '+rows.length+' rows · farm plans '+(farmOk?'3&ndash;12 steps each':'INVALID')+'.';
  evEl.textContent='Blind miss ×'+(V.blind_miss_test!=null?V.blind_miss_test.toFixed(2):'n/a')+' vs starter ×'+(V.blind_miss_starter_test!=null?V.blind_miss_starter_test.toFixed(2):'n/a')+' (slug split) · ×'+(V.blind_miss_test_b!=null?V.blind_miss_test_b.toFixed(2):'n/a')+' vs ×'+(V.blind_miss_starter_test_b!=null?V.blind_miss_starter_test_b.toFixed(2):'n/a')+' (time split) · Token-odds AUC '+(V.odds_auc_test!=null?V.odds_auc_test.toFixed(2):'n/a')+' · Brier '+(V.odds_brier_test!=null?V.odds_brier_test.toFixed(2):'n/a')+'.';
})();
// Filter dropdowns from the data.
var catSel=$('cat'),chainSel=$('chain');
Object.keys(cats).sort().forEach(function(c){var o=document.createElement('option');o.value=c;o.textContent=c+' ('+cats[c]+')';catSel.appendChild(o);});
var chainSet={};rows.forEach(function(r){chains(r).forEach(function(c){chainSet[c]=1;});});
Object.keys(chainSet).sort().forEach(function(c){var o=document.createElement('option');o.value=c;o.textContent=c;chainSel.appendChild(o);});
// Sorting: click a header to sort; first click on a money column sorts high-first.
var COLS=[['rank','Rank'],['name','Protocol'],['category','Category'],['chains','Chains'],['tvl','TVL'],['chg','7d %'],['age','Age'],['odds','Token odds'],['implied','Implied value'],['watch','Watchlist']];
$('theadrow').innerHTML=COLS.map(function(c){return '<th scope="col"><button type="button" data-k="'+c[0]+'">'+c[1]+(S.sort===c[0]?'<span class="arr"> '+(S.dir<0?'▼':'▲')+'</span>':'')+'</button></th>';}).join('');
function val(r,k){switch(k){
  case 'rank':return r.rank;case 'name':return (r.name||'').toLowerCase();case 'category':return catOf(r).toLowerCase();
  case 'chains':return (chains(r)[0]||'').toLowerCase();case 'tvl':return r.tvl_usd;
  case 'chg':return r.change_7d==null?-Infinity:r.change_7d;case 'age':return r.age_days==null?Infinity:r.age_days;
  case 'odds':return r.token_odds==null?-Infinity:r.token_odds;case 'implied':return r.implied_value_usd;case 'watch':return r.on_watchlist?1:0;}return 0;}
function filtered(){
  var q=S.q.trim().toLowerCase();
  return rows.filter(function(r){
    if(S.cat!=='all'&&catOf(r)!==S.cat)return false;
    if(S.chain!=='all'&&chains(r).indexOf(S.chain)<0)return false;
    if(S.watch&&!r.on_watchlist)return false;
    if(S.min>0&&r.tvl_usd<S.min)return false;
    if(q&&(r.name+' '+r.slug+' '+catOf(r)+' '+chains(r).join(' ')).toLowerCase().indexOf(q)<0)return false;
    return true;});
}
function render(){
  var list=filtered().sort(function(a,b){var x=val(a,S.sort),y=val(b,S.sort);if(x<y)return -S.dir;if(x>y)return S.dir;return a.rank-b.rank;});
  var pages=Math.max(1,Math.ceil(list.length/PAGE));if(S.page>pages)S.page=pages;
  var start=(S.page-1)*PAGE,page=list.slice(start,start+PAGE);
  $('theadrow').innerHTML=COLS.map(function(c){return '<th scope="col"><button type="button" data-k="'+c[0]+'">'+c[1]+(S.sort===c[0]?'<span class="arr"> '+(S.dir<0?'▼':'▲')+'</span>':'')+'</button></th>';}).join('');
  $('count').textContent=list.length?('Showing '+(start+1)+'–'+Math.min(start+PAGE,list.length)+' of '+list.length+' protocols'):'No protocol matches those filters.';
  $('tbody').innerHTML=page.length?page.map(function(r){
    var ch=chains(r),chTxt=ch.length?esc(ch.slice(0,2).join(', '))+(ch.length>2?' +'+(ch.length-2):''):'—';
    return '<tr data-slug="'+esc(r.slug)+'" tabindex="0"><td class="num">'+r.rank+'</td>'
    +'<td class="name"><b>'+esc(r.name)+'</b><span class="sub">'+esc(r.slug)+' · <span class="status">records no token</span></span></td>'
    +'<td>'+esc(catOf(r))+'</td><td>'+chTxt+'</td><td class="num">'+money(r.tvl_usd)+'</td>'
    +'<td class="num '+(r.change_7d==null?'':r.change_7d>=0?'pos':'neg')+'">'+pct(r.change_7d)+'</td>'
    +'<td class="num">'+age(r.age_days)+'</td><td class="num">'+odds(r.token_odds)+'</td><td class="num gold">'+money(r.implied_value_usd)+'</td>'
    +'<td>'+(r.on_watchlist?'<span class="badge">Watchlist</span>':'<span class="badge off">—</span>')+'</td></tr>';}).join('')
    :'<tr><td colspan="10"><div class="empty">No protocol matches those filters.<br>Clear the search or widen the category, chain or TVL filter.</div></td></tr>';
  var p=$('pager'),h='';
  if(pages>1){
    h+='<button type="button" data-p="prev"'+(S.page===1?' disabled':'')+'>&larr; Prev</button>';
    var lo=Math.max(1,S.page-2),hi=Math.min(pages,lo+4);lo=Math.max(1,hi-4);
    for(var i=lo;i<=hi;i++)h+='<button type="button" data-p="'+i+'"'+(i===S.page?' aria-current="page"':'')+'>'+i+'</button>';
    h+='<button type="button" data-p="next"'+(S.page===pages?' disabled':'')+'>Next &rarr;</button>';
  }
  h+='<span>Page '+S.page+' of '+pages+' · 50 rows per page</span>';p.innerHTML=h;
}
function openDetail(slug){
  var r=rows.filter(function(x){return x.slug===slug;})[0];if(!r)return;
  S.detail=slug;$('boardwrap').hidden=true;$('detail').hidden=false;window.scrollTo(0,0);
  var ch=chains(r);
  var range=(r.rank_lo!=null&&r.rank_hi!=null)?(' · bootstrap rank range '+r.rank_lo+'–'+r.rank_hi):'';
  $('d-rank').textContent='Rank '+r.rank+' of '+rows.length+range+' · Model '+(D.model||'radar-4');
  $('d-name').textContent=r.name;
  $('d-sub').textContent=r.slug+' · '+catOf(r)+' · '+(ch.length?ch.join(', '):'chain not listed')+(r.listed_at?' · listed '+r.listed_at:'');
  $('d-badge').textContent=r.on_watchlist?'On the watchlist':'Not on the watchlist';
  $('d-stats').innerHTML='<div><span>TVL</span><b>'+money(r.tvl_usd)+'</b></div>'
    +'<div><span>7-day change</span><b class="'+(r.change_7d==null?'':r.change_7d>=0?'pos':'neg')+'">'+pct(r.change_7d)+'</b></div>'
    +'<div><span>Age with no token</span><b>'+age(r.age_days)+'</b></div>'
    +'<div><span>Token odds</span><b>'+odds(r.token_odds)+'</b></div>';
  renderPlot(r);
  var curveVal=r.tvl_usd*(r.curve_multiple||0);
  var afterFactor=curveVal*(r.category_factor||1);
  var afterGrowth=afterFactor*(r.growth_mult||1);
  var raw=r.raw_value_usd!=null?r.raw_value_usd:afterGrowth*(r.maturity_mult||1);
  var gasOverHold=(r.farm_gas_monthly_usd||0)*((r.hold_days||30)/30);
  $('d-break').innerHTML='<tbody class="eq">'
    +'<tr><td>TVL</td><td>'+full(r.tvl_usd)+'</td></tr>'
    +'<tr><td>&times; Size-curve multiple (fitted, log market cap on log TVL)</td><td>'+mult(r.curve_multiple)+'</td></tr>'
    +'<tr><td>= Size-implied value</td><td>'+full(curveVal)+'</td></tr>'
    +'<tr><td>&times; '+esc(catOf(r))+' factor ('+(r.multiple_comps||0)+' comparables, shrunk)</td><td>'+mult(r.category_factor)+'</td></tr>'
    +'<tr><td>= Base value</td><td>'+full(r.base_value_usd!=null?r.base_value_usd:afterFactor)+'</td></tr>'
    +'<tr><td>&times; Growth multiplier (7d '+pct(r.change_7d)+', clamped '+(C.growth_floor!=null?C.growth_floor:'')+' to '+(C.growth_cap!=null?C.growth_cap:'')+'%)</td><td>'+mult(r.growth_mult)+'</td></tr>'
    +'<tr><td>&times; Maturity multiplier ('+age(r.age_days)+' with no token)</td><td>'+mult(r.maturity_mult)+'</td></tr>'
    +'<tr><td>= Raw value</td><td>'+full(raw)+'</td></tr>'
    +'<tr><td>&times; Token odds (resemblance to tokenized peers, not a launch prediction)</td><td>'+odds(r.token_odds)+'</td></tr>'
    +'<tr class="total"><td>= Implied value (expected)</td><td>'+full(r.implied_value_usd)+'</td></tr>'
    +'<tr><td>&minus; Gas over the hold ('+(r.hold_days||30)+' days at $'+(r.farm_gas_monthly_usd!=null?r.farm_gas_monthly_usd.toFixed(2):'n/a')+'/month)</td><td>&minus;'+full(Math.round(gasOverHold))+'</td></tr>'
    +'<tr class="total"><td>= Net expected value after gas</td><td>'+full(r.net_value_usd!=null?r.net_value_usd:r.implied_value_usd)+'</td></tr>'
    +'<tr><td>Value per $100 of capital at stake</td><td>'+(r.value_per_100_usd!=null?'$'+Math.round(r.value_per_100_usd).toLocaleString('en-US'):'n/a')+'</td></tr>'
    +'<tr><td>Gas over the hold, as % of capital</td><td>'+(r.gas_pct_capital!=null?r.gas_pct_capital.toFixed(2)+'%':'n/a')+'</td></tr></tbody>';
  bindWhatIf(r);
  var ce=catEntry(catOf(r)),comps=ce?(ce.comp_list||ce.comps||[]):[];
  var compArr=Array.isArray(comps)?comps:[];
  $('d-compnote').textContent=compArr.length?('The '+esc(catOf(r))+' factor of '+mult(r.category_factor)+' is the shrunk median residual of these live-token protocols against the size curve. Their market caps are facts, not model output.'):('No live-token comparables are listed for '+catOf(r)+'.');
  $('d-comps').innerHTML=compArr.length?compArr.map(function(cp){
    var mc=cp.mcap_usd!=null?cp.mcap_usd:cp.fdv_usd;
    return '<tr><td>'+esc(cp.name||cp.slug||'')+'</td><td class="r num">'+money(cp.tvl_usd)+'</td><td class="r num">'+money(mc)+'</td><td class="r num">'+mult(cp.multiple!=null?cp.multiple:(mc&&cp.tvl_usd?mc/cp.tvl_usd:null))+'</td></tr>';}).join('')
    :'<tr><td colspan="4">No comparables listed for this category.</td></tr>';
  $('d-steps').innerHTML=(r.farm_steps||[]).map(function(s){
    var ci=s.indexOf('Cost:'),ti=s.indexOf('Time:');
    if(ci<0)return '<li><b>'+esc(s)+'</b></li>';
    var act=s.slice(0,ci).trim(),cost=ti>ci?s.slice(ci+5,ti).trim():s.slice(ci+5).trim(),time=ti>ci?s.slice(ti+5).trim():'';
    return '<li><b>'+esc(act)+'</b><span class="cost">Cost: '+esc(cost)+(time?' · Time: '+esc(time):'')+'</span></li>';}).join('')
    ||'<li><b>No farm plan recorded for this protocol.</b></li>';
  $('d-econ').textContent=(r.farm_capital_usd!=null)
    ?('Farm economics: $'+r.farm_capital_usd+' of capital at stake, about $'+(r.farm_gas_monthly_usd!=null?r.farm_gas_monthly_usd.toFixed(2):'n/a')+' of gas a month for one weekly action plus setup, roughly 40 minutes a month of work.')
    :'';
}
/** FNV-1a hash, the same split the model uses: every fifth protocol by slug hash is held out. */
function fnv1a(s){var h=0x811c9dc5;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}return h>>>0;}
function isHeldOut(slug){return fnv1a(slug)%5===0;}
/** The size-curve scatter plot: every live-token comparable at its TVL and market cap (log-log),
    the fitted curve as a line, held-out peers in gold, and this protocol starred at its TVL and
    implied value. All points come from the data file's category comparables; the curve from its
    fitted intercept and slope. Pure SVG, no network, no library. */
function renderPlot(r){
  var el=$('d-plot');if(!el)return;
  var pts=[];
  (D.categories||[]).forEach(function(c){(c.comp_list||[]).forEach(function(cp){
    if(cp.tvl_usd>0&&cp.mcap_usd>0)pts.push({slug:cp.slug,tvl:cp.tvl_usd,mcap:cp.mcap_usd});});});
  var curve=D.curve||{};
  var W=640,H=300,L=64,Rm=18,T=14,B=34,PW=W-L-Rm,PH=H-T-B;
  var xs=[r.tvl_usd],ys=[r.implied_value_usd];
  pts.forEach(function(p){xs.push(p.tvl);ys.push(p.mcap);});
  var logMinX=Math.floor(Math.log10(Math.min.apply(null,xs))),logMaxX=Math.ceil(Math.log10(Math.max.apply(null,xs)));
  var logMinY=Math.floor(Math.log10(Math.min.apply(null,ys))),logMaxY=Math.ceil(Math.log10(Math.max.apply(null,ys)));
  function X(v){return L+(Math.log10(v)-logMinX)/(logMaxX-logMinX)*PW;}
  function Y(v){return T+PH-(Math.log10(v)-logMinY)/(logMaxY-logMinY)*PH;}
  function fmt(v){if(v>=1e9)return '$'+(v/1e9)+'B';if(v>=1e6)return '$'+(v/1e6)+'M';return '$'+(v/1e3)+'K';}
  var s='<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="Size curve: log market cap against log TVL">';
  var p;
  for(p=logMinX;p<=logMaxX;p++){var gx=X(Math.pow(10,p));s+='<line x1="'+gx.toFixed(1)+'" y1="'+T+'" x2="'+gx.toFixed(1)+'" y2="'+(T+PH)+'" stroke="#22345c" stroke-width="1"/><text x="'+gx.toFixed(1)+'" y="'+(H-12)+'" fill="#6b7ea3" font-size="11" text-anchor="'+(p===logMaxX?'end':p===logMinX?'start':'middle')+'">'+fmt(Math.pow(10,p))+' TVL</text>';}
  for(p=logMinY;p<=logMaxY;p++){var gy=Y(Math.pow(10,p));s+='<line x1="'+L+'" y1="'+gy.toFixed(1)+'" x2="'+(L+PW)+'" y2="'+gy.toFixed(1)+'" stroke="#22345c" stroke-width="1"/><text x="'+(L-6)+'" y="'+(gy+4).toFixed(1)+'" fill="#6b7ea3" font-size="11" text-anchor="end">'+fmt(Math.pow(10,p))+'</text>';}
  if(curve.intercept!=null&&curve.slope!=null){
    var x0=Math.pow(10,logMinX),x1=Math.pow(10,logMaxX);
    var y0=Math.exp(curve.intercept+curve.slope*Math.log(x0)),y1=Math.exp(curve.intercept+curve.slope*Math.log(x1));
    s+='<line x1="'+X(x0).toFixed(1)+'" y1="'+Y(Math.max(Math.pow(10,logMinY),Math.min(Math.pow(10,logMaxY),y0))).toFixed(1)+'" x2="'+X(x1).toFixed(1)+'" y2="'+Y(Math.max(Math.pow(10,logMinY),Math.min(Math.pow(10,logMaxY),y1))).toFixed(1)+'" stroke="#f0b429" stroke-width="2"/>';
  }
  pts.forEach(function(pt){
    var held=isHeldOut(pt.slug);
    s+='<circle cx="'+X(pt.tvl).toFixed(1)+'" cy="'+Y(pt.mcap).toFixed(1)+'" r="'+(held?4:3)+'" fill="'+(held?'#f0b429':'#5ec8e8')+'" fill-opacity="'+(held?'0.95':'0.45')+'"/>';
  });
  var sx=X(r.tvl_usd),sy=Y(Math.max(Math.pow(10,logMinY),Math.min(Math.pow(10,logMaxY),r.implied_value_usd)));
  s+='<g transform="translate('+sx.toFixed(1)+','+sy.toFixed(1)+')"><path d="M0,-9 L2.6,-2.8 L9,-2.8 L4,1.8 L6,8 L0,4 L-6,8 L-4,1.8 L-9,-2.8 L-2.6,-2.8 Z" fill="#f0b429" stroke="#1a1405" stroke-width="1"/><text x="12" y="4" fill="#f0b429" font-size="12" font-weight="bold">this protocol</text></g>';
  s+='<text x="'+L+'" y="'+(T-2)+'" fill="#9fb0d0" font-size="11">● live-token comparable &nbsp;&nbsp;● held-out fifth (curve never saw it) &nbsp;&nbsp;★ this protocol</text>';
  s+='</svg>';
  el.innerHTML=s;
}
/** What-if sliders: re-weight the model's terms and re-rank the whole board in the browser.
    The fitted curve and odds stay as validated; only the weights move. growth_mult was fitted
    at weight 0.5, so the 7-day growth in percent is (growth_mult - 1) x 200; maturity at floor f
    is f + (1 - f) x min(age, 1460) / 1460; odds enter as odds^weight. The recomputation is
    ANCHORED on the submitted implied value: it multiplies it by the ratios of the new weights
    to the validated ones, so at the defaults it reproduces the submitted value exactly
    (the stored multipliers are rounded to 4 decimals, so recomputing from the base would drift
    by a few hundred dollars on tens of millions). */
function whatIfValue(row,wg,wo,mf){
  var growthPct=row.growth_mult!=null?(row.growth_mult-1)*200:0;
  var ageDays=row.age_days==null?365:row.age_days;
  var mat=mf+(1-mf)*Math.min(Math.max(ageDays,0),1460)/1460;
  var gRatio=(1+(growthPct/100)*wg)/(row.growth_mult||1);
  var mRatio=mat/(row.maturity_mult||1);
  var oRatio=Math.pow(row.token_odds==null?1:row.token_odds,wo-1);
  return Math.max(1,Math.round((row.implied_value_usd||0)*gRatio*mRatio*oRatio));
}
function bindWhatIf(r){
  var g=$('w-g'),o=$('w-o'),m=$('w-m'),out=$('w-verdict');
  if(!g||!o||!m||!out)return;
  function update(){
    var wg=parseFloat(g.value),wo=parseFloat(o.value),mf=parseFloat(m.value);
    $('w-g-out').textContent=wg.toFixed(2);
    $('w-o-out').textContent=wo.toFixed(2);
    $('w-m-out').textContent=mf.toFixed(2);
    var imp=whatIfValue(r,wg,wo,mf);
    var rank=1;
    rows.forEach(function(x){if(x.slug!==r.slug&&whatIfValue(x,wg,wo,mf)>imp)rank++;});
    out.textContent='Under growth weight '+wg.toFixed(2)+' · odds weight '+wo.toFixed(2)+' · maturity floor '+mf.toFixed(2)+': '+r.name+' would be worth '+full(imp)+' — that would rank #'+rank+' of '+rows.length+'. The submitted board uses the validated weights (0.50 · 1.00 · 0.70).';
  }
  g.addEventListener('input',update);o.addEventListener('input',update);m.addEventListener('input',update);
  update();
}
function closeDetail(){S.detail=null;$('detail').hidden=true;$('boardwrap').hidden=false;}
$('theadrow').addEventListener('click',function(e){var b=e.target.closest('button[data-k]');if(!b)return;var k=b.getAttribute('data-k');
  if(S.sort===k)S.dir=-S.dir;else{S.sort=k;S.dir=(k==='rank'||k==='name'||k==='category'||k==='chains')?1:-1;}S.page=1;render();});
$('tbody').addEventListener('click',function(e){var tr=e.target.closest('tr[data-slug]');if(tr)openDetail(tr.getAttribute('data-slug'));});
$('tbody').addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')){var tr=e.target.closest('tr[data-slug]');if(tr){e.preventDefault();openDetail(tr.getAttribute('data-slug'));}}});
$('pager').addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(!b||b.disabled)return;var p=b.getAttribute('data-p');
  if(p==='prev')S.page--;else if(p==='next')S.page++;else S.page=+p;render();});
$('q').addEventListener('input',function(){S.q=this.value;S.page=1;render();});
$('cat').addEventListener('change',function(){S.cat=this.value;S.page=1;render();});
$('chain').addEventListener('change',function(){S.chain=this.value;S.page=1;render();});
$('watchonly').addEventListener('change',function(){S.watch=this.checked;S.page=1;render();});
$('mintvl').addEventListener('input',function(){S.min=(parseFloat(this.value)||0)*1e6;S.page=1;render();});
$('clear').addEventListener('click',function(){$('q').value='';$('cat').value='all';$('chain').value='all';$('mintvl').value='';$('watchonly').checked=false;S.q='';S.cat='all';S.chain='all';S.min=0;S.watch=false;S.page=1;render();});
$('back').addEventListener('click',closeDetail);
// Methodology tables: category factors and the live-token comparables.
$('cat-table').innerHTML=(D.categories||[]).slice().sort(function(a,b){return b.factor-a.factor;}).map(function(c){
  return '<tr><td>'+esc(c.category||'Uncategorised')+'</td><td class="r num">'+mult(c.factor)+'</td><td class="r num">'+(c.comps||0)+'</td></tr>';}).join('')
  ||'<tr><td colspan="3">No category data.</td></tr>';
var live=(D.live||[]).slice().sort(function(a,b){return (b.mcap_usd||0)-(a.mcap_usd||0);});
$('live-table').innerHTML=live.map(function(r){
  return '<tr><td><b>'+esc(r.name)+'</b> <span class="sub">'+esc(r.slug)+'</span></td><td>'+esc(r.category||'Uncategorised')+'</td><td class="r num">'+money(r.tvl_usd)+'</td><td class="r num">'+money(r.mcap_usd)+'</td><td class="r num">'+mult(r.multiple!=null?r.multiple:(r.mcap_usd&&r.tvl_usd?r.mcap_usd/r.tvl_usd:null))+'</td></tr>';}).join('')
  ||'<tr><td colspan="5">No live-token protocols listed.</td></tr>';
// Validation panel: held-out numbers for both fitted terms.
(function(){
  var vt=$('valid-table'),ow=$('odds-weights');
  if(!vt||!ow)return;
  var curve=D.curve||{};
  vt.innerHTML='<table class="mini"><tbody class="eq">'
    +'<tr><td>Size curve, log mcap = '+((curve.intercept!=null)?curve.intercept.toFixed(2):'n/a')+' + '+((curve.slope!=null)?curve.slope.toFixed(2):'n/a')+' &times; log TVL (Huber, '+((curve.n!=null)?curve.n:0)+' token protocols)</td><td></td></tr>'
    +'<tr><td>Size-curve R&sup2;, held-out test (slug split)</td><td>'+(V.size_curve_r2_test!=null?V.size_curve_r2_test.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Size-curve R&sup2;, training</td><td>'+(V.size_curve_r2_train!=null?V.size_curve_r2_train.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Size-curve median error, held-out (slug split)</td><td>'+(V.size_curve_med_abs_pct_err_test!=null?(V.size_curve_med_abs_pct_err_test*100).toFixed(0)+'%':'n/a')+'</td></tr>'
    +'<tr><td>Blind miss, held-out (slug split) &mdash; ours vs starter&rsquo;s flat multiple</td><td>'+(V.blind_miss_test!=null?'×'+V.blind_miss_test.toFixed(2)+' vs ×'+(V.blind_miss_starter_test!=null?V.blind_miss_starter_test.toFixed(2):'n/a'):'n/a')+'</td></tr>'
    +'<tr><td>Size-curve R&sup2;, held-out test (time split)</td><td>'+(V.size_curve_r2_test_b!=null?V.size_curve_r2_test_b.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Size-curve median error, held-out (time split)</td><td>'+(V.size_curve_med_abs_pct_err_test_b!=null?(V.size_curve_med_abs_pct_err_test_b*100).toFixed(0)+'%':'n/a')+'</td></tr>'
    +'<tr><td>Blind miss, held-out (time split) &mdash; ours vs starter&rsquo;s flat multiple</td><td>'+(V.blind_miss_test_b!=null?'×'+V.blind_miss_test_b.toFixed(2)+' vs ×'+(V.blind_miss_starter_test_b!=null?V.blind_miss_starter_test_b.toFixed(2):'n/a'):'n/a')+'</td></tr>'
    +'<tr><td>Token-odds AUC, held-out test (slug split)</td><td>'+(V.odds_auc_test!=null?V.odds_auc_test.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Token-odds AUC, held-out test (time split)</td><td>'+(V.odds_auc_test_b!=null?V.odds_auc_test_b.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Token-odds AUC, training</td><td>'+(V.odds_auc_train!=null?V.odds_auc_train.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Token-odds Brier score (slug split / time split)</td><td>'+(V.odds_brier_test!=null?V.odds_brier_test.toFixed(2):'n/a')+' / '+(V.odds_brier_test_b!=null?V.odds_brier_test_b.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Token-odds AUC, strict check &mdash; category rates refit on train only (slug / time)</td><td>'+(V.odds_auc_strict_test!=null?V.odds_auc_strict_test.toFixed(2):'n/a')+' / '+(V.odds_auc_strict_test_b!=null?V.odds_auc_strict_test_b.toFixed(2):'n/a')+'</td></tr>'
    +'<tr><td>Held-out split (slug)</td><td>'+(V.test_n||'n/a')+' test / '+(V.train_n||'n/a')+' train</td></tr>'
    +'<tr><td>Held-out split (time, listed before / after 2024-06-01)</td><td>'+(V.test_n_b||'n/a')+' test / '+(V.train_n_b||'n/a')+' train</td></tr></tbody></table>';
  var w=V.odds_weights||[];
  var names=['log TVL','age in years','log chain count','7-day growth','category token rate'];
  ow.innerHTML='<h3>Token-odds weights (standardised)</h3><table class="mini"><tbody class="eq">'
    +names.map(function(n,i){return '<tr><td>'+esc(n)+'</td><td>'+(w[i]!=null?(w[i]>=0?'+':'')+w[i].toFixed(2):'n/a')+'</td></tr>';}).join('')
    +'</tbody></table><p class="note">A positive weight raises the odds. The category&rsquo;s token rate matters most: categories where peers already trade score higher. Growth is negative &mdash; fast-growing protocols here are usually still pre-token.</p>';
})();
// Ledger: every protocol in the snapshot, accounted for.
(function(){
  var el=$('ledger-table');if(!el)return;
  var L=D.ledger||{};
  function n(x){return (x==null)?'n/a':Number(x).toLocaleString('en-US');}
  el.innerHTML='<table class="mini"><tbody class="eq">'
    +'<tr><td>Protocols in the snapshot</td><td>'+n(L.total)+'</td></tr>'
    +'<tr><td>Ranked on the board (genuine launch candidates)</td><td>'+n(L.ranked)+'</td></tr>'
    +'<tr><td>Pre-token, excluded as a bridge / CEX / liquid staking product</td><td>'+n(L.excluded_category)+'</td></tr>'
    +'<tr><td>Pre-token, excluded as a versioned, wrapped or staked product</td><td>'+n(L.excluded_name)+'</td></tr>'
    +'<tr><td>Record a token already (market cap, CoinGecko id or symbol)</td><td>'+n(L.with_token)+'</td></tr>'
    +'<tr><td>&nbsp;&nbsp;of those, with a market cap (the size curve&rsquo;s comparables)</td><td>'+n(L.with_mcap)+'</td></tr>'
    +'<tr><td>&nbsp;&nbsp;of those, with a symbol but no market cap</td><td>'+n(L.with_symbol_only)+'</td></tr>'
    +'<tr><td>Live-token protocols shown below the methodology</td><td>'+n(L.live_shown)+'</td></tr>'
    +'<tr class="total"><td>Watchlist protocols on the board</td><td>'+n(L.watchlist)+'</td></tr></tbody></table>';
})();
render();
// Deep links: #detail=<slug> opens a protocol, #watchlist filters to the watchlist.
(function(){
  var h=(window.location.hash||'').replace(/^#/,'');
  if(!h)return;
  var m=h.match(/^detail=(.+)$/);
  if(m){openDetail(decodeURIComponent(m[1]));return;}
  if(h==='watchlist'){S.watch=true;var cb=$('watchonly');if(cb)cb.checked=true;render();}
})();
})();
