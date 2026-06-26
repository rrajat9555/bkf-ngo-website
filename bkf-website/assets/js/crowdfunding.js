(() => {
  const cfg = window.BKF_CONFIG || {};
  const sheetCfg = cfg.googleSheet || {};
  const publicStatuses = new Set((cfg.crowdfunding?.publicStatuses || []).map(s => String(s).toLowerCase()));
  const fallbackCampaigns = [
    {id:'from-your-hands',title:'From Your Hands to Their Future',category:'General Giving',goal:500000,raised:6875,supporters:8,description:'Support education, meals, women empowerment, groceries, clean water and wider community welfare.',image:'assets/images/page-07.webp',donateLink:'https://bhartekadamfoundation.org/donations/from-your-hands-to-their-future/',lastUpdated:'Fallback data'},
    {id:'clean-water',title:'Clean Water Initiative',category:'Health & Hygiene',goal:295000,raised:10,supporters:1,description:'Help provide safer drinking water for children, families and community members.',image:'assets/images/page-18.webp',donateLink:'https://bhartekadamfoundation.org/donations/clean-water-initiative/',lastUpdated:'Fallback data'},
    {id:'shade-installation',title:'Shade Installation Project for Underprivileged Children',category:'Infrastructure',goal:65000,raised:27375,supporters:25,description:'Create a weather-safe and comfortable learning space for children.',image:'assets/images/page-20.webp',donateLink:'https://bhartekadamfoundation.org/donations/shade-installation-project-for-underprivileged-children/',lastUpdated:'Fallback data'},
    {id:'special-day',title:'Celebrate a Special Day with Kids',category:'Celebration',goal:500000,raised:5300,supporters:5,description:'Celebrate birthdays, festivals and milestones by sharing meals and joy with children.',image:'assets/images/page-13.webp',donateLink:'special-day/',lastUpdated:'Fallback data'},
    {id:'grocery-kits',title:'Grocery Kits for Families in Need',category:'Hunger Relief',goal:500000,raised:33055,supporters:19,description:'Sponsor ration and essential grocery support for families facing hardship.',image:'assets/images/page-11.webp',donateLink:'https://bhartekadamfoundation.org/donations/grocery-kits-for-families-in-need/',lastUpdated:'Fallback data'},
    {id:'hygiene-kits',title:'Support Hygiene Kit Distribution',category:'Dignity & Health',goal:500000,raised:0,supporters:0,description:'Provide hygiene essentials and menstrual health support with dignity.',image:'assets/images/page-16.webp',donateLink:'https://bhartekadamfoundation.org/donations/support-hygiene-kit-distribution/',lastUpdated:'Fallback data'}
  ];
  const titleToId = Object.fromEntries(fallbackCampaigns.map(c => [normal(c.title), c.id]));
  const state = { campaigns:fallbackCampaigns, donations:[], source:'fallback', error:null };

  function normal(v){return String(v??'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
  function slug(v){return normal(v).replace(/\s+/g,'-')}
  function num(v){
    if(typeof v === 'number') return Number.isFinite(v)?v:0;
    const x = String(v??'').replace(/[₹,$,%\s]/g,'').replace(/,/g,'');
    const n = Number(x); return Number.isFinite(n)?n:0;
  }
  function yes(v){return ['yes','y','true','1','public','show','approved'].includes(normal(v))}
  function money(v){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(num(v))}
  function dateText(v){
    if(!v) return '';
    const d = new Date(v); if(Number.isNaN(d.getTime())) return String(v);
    return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  }
  function relativeDate(v){
    const d = new Date(v); if(Number.isNaN(d.getTime())) return dateText(v);
    const diff = Date.now()-d.getTime(); const mins=Math.floor(diff/60000);
    if(mins<2) return 'Just now'; if(mins<60) return `${mins} minutes ago`;
    const hours=Math.floor(mins/60); if(hours<24) return `${hours} hour${hours>1?'s':''} ago`;
    const days=Math.floor(hours/24); if(days<7) return `${days} day${days>1?'s':''} ago`;
    return dateText(v);
  }
  function get(row, names){
    for(const n of names){
      const key=Object.keys(row).find(k=>normal(k)===normal(n));
      if(key!==undefined && row[key]!=='' && row[key]!=null) return row[key];
    }
    return '';
  }
  function gvizUrl(tab){
    return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetCfg.id)}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(tab)}`;
  }
  async function fetchGviz(tab){
    const res=await fetch(gvizUrl(tab),{cache:'no-store'});
    if(!res.ok) throw new Error(`Google Sheet returned ${res.status}`);
    const text=await res.text();
    const start=text.indexOf('{'), end=text.lastIndexOf('}');
    if(start<0||end<0) throw new Error('Invalid Google Sheet response');
    const data=JSON.parse(text.slice(start,end+1));
    const cols=(data.table.cols||[]).map((c,i)=>c.label||c.id||`Column ${i+1}`);
    return (data.table.rows||[]).map(r=>Object.fromEntries(cols.map((c,i)=>[c,r.c?.[i]?.v??r.c?.[i]?.f??''])));
  }
  async function fetchEndpoint(action){
    const base=sheetCfg.appsScriptUrl;
    if(!base) throw new Error('No Apps Script endpoint configured');
    const u=new URL(base);u.searchParams.set('action',action);
    const res=await fetch(u,{cache:'no-store'});if(!res.ok)throw new Error(`Endpoint returned ${res.status}`);return res.json();
  }
  async function postEndpoint(action,payload){
    const base=sheetCfg.appsScriptUrl;
    if(!base) throw new Error('No Apps Script endpoint configured');
    const res=await fetch(base,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,...payload})});
    if(!res.ok)throw new Error(`Endpoint returned ${res.status}`);
    const data=await res.json();
    if(data && data.ok===false) throw new Error(data.error||'Donation tracking failed');
    return data;
  }
  async function addDonation(payload){
    const data=await postEndpoint('donation',payload||{});
    await load();
    return data;
  }
  function parseCampaigns(rows){
    const list=rows.map(r=>{
      const title=get(r,['Campaign Name','Campaign Title','Title','Name']);
      const id=slug(get(r,['Campaign ID','Campaign Slug','Slug','ID'])||title);
      if(!title||!id) return null;
      return {id,title,category:get(r,['Category','Campaign Category'])||'Campaign',goal:num(get(r,['Goal Amount','Goal','Target Amount','Target'])),raised:num(get(r,['Raised Amount','Raised','Amount Raised'])),supporters:num(get(r,['Supporters Count','Supporters','Donors','Donor Count'])),description:get(r,['Short Description','Description','Campaign Description']),image:get(r,['Image','Image URL','Image Url'])||fallbackCampaigns.find(c=>c.id===id)?.image||'assets/images/page-07.webp',donateLink:get(r,['Donate Link','Donation Link','Payment Link','Razorpay Link'])||fallbackCampaigns.find(c=>c.id===id)?.donateLink||'donate.html',status:get(r,['Status'])||'Active',lastUpdated:get(r,['Last Updated','Updated','Update Date'])};
    }).filter(Boolean).filter(c=>!c.status||!['inactive','closed','draft'].includes(normal(c.status)));
    return list.length?list:fallbackCampaigns;
  }
  function parseDonations(rows){
    return rows.map(r=>{
      const status=normal(get(r,['Payment Status','Status','Payment State']));
      const consent=get(r,['Public Consent','Display Publicly','Show Publicly','Consent']);
      const displayName=get(r,['Display Name','Donor Display Name','Public Name','Donor Name','Name'])||'Anonymous Supporter';
      return {id:get(r,['Donation ID','Receipt ID','Transaction ID']),campaignId:slug(get(r,['Campaign ID','Campaign Slug','Campaign'])||''),name:displayName,amount:num(get(r,['Amount','Donation Amount','Paid Amount'])),status,public:yes(consent)||normal(displayName)==='anonymous'||normal(displayName)==='anonymous supporter',date:get(r,['Date','Donation Date','Paid At','Timestamp'])};
    }).filter(d=>d.amount>0 && d.public && (!statusRequired() || publicStatuses.has(d.status))).sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
  }
  function statusRequired(){return publicStatuses.size>0}
  async function load(){
    try{
      let crows,drows;
      if(sheetCfg.appsScriptUrl){
        const payload=await fetchEndpoint('crowdfunding');
        crows=payload.campaigns||[];drows=payload.donations||[];
      }else{
        [crows,drows]=await Promise.all([fetchGviz(sheetCfg.tabs?.campaigns||'Campaigns'),fetchGviz(sheetCfg.tabs?.donations||'Donations')]);
      }
      state.campaigns=parseCampaigns(crows);state.donations=parseDonations(drows);state.source='Google Sheet';state.error=null;
    }catch(err){state.error=err;state.source='fallback';console.warn('BKF crowdfunding live data:',err.message)}
    syncSupporterCounts();renderAll();
  }
  function syncSupporterCounts(){
    state.campaigns=state.campaigns.map(c=>{const ds=state.donations.filter(d=>d.campaignId===c.id);return {...c,supporters:c.supporters||ds.length,raised:c.raised||ds.reduce((s,d)=>s+d.amount,0)}})
  }
  function campaignById(id){return state.campaigns.find(c=>c.id===id)||fallbackCampaigns.find(c=>c.id===id)}
  function campaignIdForCard(card){
    const explicit=card.dataset.campaignId;if(explicit)return explicit;
    const title=card.querySelector('h2,h3')?.textContent||'';return titleToId[normal(title)]||slug(title);
  }
  function updateCard(card){
    const c=campaignById(campaignIdForCard(card));if(!c)return;
    card.dataset.campaignId=c.id;
    const pct=c.goal?Math.min(100,Math.max(0,c.raised/c.goal*100)):0;
    const bar=card.querySelector('.campaign-progress i,.campaign-bar-fill');if(bar)bar.style.width=`${pct.toFixed(2)}%`;
    const nums=card.querySelector('.campaign-numbers');
    if(nums){const strong=nums.querySelector('strong');const span=nums.querySelector('span');const b=nums.querySelector('b');if(strong)strong.textContent=money(c.raised);if(span)span.textContent=`raised of ${money(c.goal)}`;if(b)b.textContent=`${pct.toFixed(pct<1?2:1)}%`;}
    const raised=card.querySelector('.campaign-raised');if(raised)raised.textContent=`${money(c.raised)} raised`;
    const pctEl=card.querySelector('.campaign-pct');if(pctEl)pctEl.textContent=`${pct.toFixed(pct<1?2:1)}% of ${money(c.goal)}`;
    const body=card.querySelector('.campaign-body');
    if(body&&!body.querySelector('.campaign-live-meta')){const meta=document.createElement('div');meta.className='campaign-live-meta';meta.innerHTML=`<span>♥ <b data-supporters>${c.supporters}</b> supporters</span><span data-updated>${c.lastUpdated?dateText(c.lastUpdated):'Live tracking'}</span>`;body.append(meta)}
    const supporters=card.querySelector('[data-supporters]');if(supporters)supporters.textContent=c.supporters;
    const updated=card.querySelector('[data-updated]');if(updated&&c.lastUpdated)updated.textContent=dateText(c.lastUpdated);
    const detail=card.querySelector('[data-detail-link]');if(detail)detail.href=`campaign-detail.html?campaign=${encodeURIComponent(c.id)}`;
  }
  function renderFeed(el){
    const id=el.dataset.recentDonors||'all';
    const list=(id==='all'?state.donations:state.donations.filter(d=>d.campaignId===id)).slice(0,Number(cfg.crowdfunding?.recentDonorsLimit||12));
    if(!list.length){el.innerHTML=`<div class="supporter-item"><div class="supporter-avatar">♥</div><div class="supporter-copy"><strong>Be the first public supporter</strong><span>Verified donations with consent will appear here.</span></div></div>`;return;}
    el.innerHTML=list.map(d=>{const c=campaignById(d.campaignId);const initial=(d.name||'A').trim().charAt(0).toUpperCase();return `<article class="supporter-item"><div class="supporter-avatar">${escapeHtml(initial)}</div><div class="supporter-copy"><strong>${escapeHtml(d.name)}</strong><span>donated <b>${money(d.amount)}</b>${c?` to ${escapeHtml(c.title)}`:''}</span><span>${escapeHtml(relativeDate(d.date))}</span></div></article>`}).join('');
  }
  function escapeHtml(v){return String(v??'').replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[ch]))}
  function renderStatus(){document.querySelectorAll('[data-crowdfunding-status]').forEach(el=>{el.innerHTML=state.source==='Google Sheet'?`<span><strong>Live campaign tracking:</strong> connected to the BKF donor tracker.</span><span>Refreshes automatically every ${cfg.crowdfunding?.refreshMinutes||5} minutes.</span>`:`<span><strong>Preview data shown.</strong> Deploy the Apps Script endpoint and add its Web App URL in site-config.js to activate live totals and donor names.</span><span>${state.error?escapeHtml(state.error.message):''}</span>`})}
  function renderDetail(){
    const root=document.querySelector('[data-campaign-detail]');if(!root)return;
    const id=new URLSearchParams(location.search).get('campaign')||fallbackCampaigns[0].id;const c=campaignById(id)||fallbackCampaigns[0];const pct=c.goal?Math.min(100,c.raised/c.goal*100):0;
    root.innerHTML=`<div class="campaign-detail-grid"><article class="campaign-detail-main"><img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.title)}"><div class="campaign-detail-content"><span class="hero-eyebrow">${escapeHtml(c.category)}</span><h1>${escapeHtml(c.title)}</h1><p>${escapeHtml(c.description||'Support this community-led crowdfunding campaign by Bharte Kadam Foundation.')}</p><h2>Why this campaign matters</h2><p>Your support helps Bharte Kadam Foundation deliver transparent, ground-level assistance. Campaign updates and public utilisation details can be published here as the work progresses.</p><h2>Recent verified supporters</h2><div class="supporters-feed" data-recent-donors="${escapeHtml(c.id)}"></div></div></article><aside class="campaign-detail-side"><span class="hero-eyebrow">Live progress</span><div class="campaign-summary-grid"><div><span>Raised</span><strong>${money(c.raised)}</strong></div><div><span>Goal</span><strong>${money(c.goal)}</strong></div><div><span>Supporters</span><strong>${c.supporters}</strong></div><div><span>Progress</span><strong>${pct.toFixed(pct<1?2:1)}%</strong></div></div><div class="campaign-detail-progress"><i style="width:${pct}%"></i></div><a class="btn primary" style="width:100%;margin-top:22px" target="_blank" rel="noopener" href="${escapeHtml(c.donateLink)}">Donate to This Campaign →</a><div class="donor-consent-note"><b>Public supporter wall:</b> only successful donations marked for public display should show the donor's chosen display name and amount. Private contact or payment details must never be published.</div><p style="font-size:12px;color:var(--bkf-slate);margin-top:14px">Last updated: ${escapeHtml(c.lastUpdated?dateText(c.lastUpdated):'Live tracking')}</p></aside></div>`;
  }
  function renderAll(){document.querySelectorAll('.campaign-card,[data-campaign-card]').forEach(updateCard);document.querySelectorAll('[data-recent-donors]').forEach(renderFeed);renderStatus();renderDetail();document.querySelectorAll('[data-recent-donors]').forEach(renderFeed)}
  window.BKF_CROWDFUNDING={load,addDonation,getState:()=>({...state})};
  document.addEventListener('DOMContentLoaded',()=>{renderAll();load();const mins=Number(cfg.crowdfunding?.refreshMinutes||5);if(mins>0)setInterval(load,mins*60000)});
})();
