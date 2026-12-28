// Fills each service page's static HTML with its own content, so the page is not an empty template before JavaScript runs.
// Run from the repo root after editing js/services-data.js:  node tools/prerender-service-pages.js .
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=process.argv[2];
const data=fs.readFileSync(path.join(root,'js/services-data.js'),'utf8');
const rend=fs.readFileSync(path.join(root,'js/service-renderer.js'),'utf8');
const s=rend.indexOf('const STATUTORY_DEFAULTS');
// find matching brace of the object
let i=rend.indexOf('{',s),d=0,e=i;for(;e<rend.length;e++){if(rend[e]=='{')d++;else if(rend[e]=='}'){d--;if(!d)break;}}
const ctx={};vm.createContext(ctx);
vm.runInContext(data+'\n'+rend.slice(s,e+1)+';\nthis.M=MASTER_SERVICES_DATA;this.S=STATUTORY_DEFAULTS;',ctx);
const M=ctx.M,S=ctx.S;
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function setInner(html,id,inner){
  const re=new RegExp('<([a-zA-Z0-9]+)\\b[^>]*\\bid="'+id+'"[^>]*>');
  const m=re.exec(html); if(!m) return [html,false];
  const tag=m[1],start=m.index+m[0].length;
  const tre=new RegExp('<(/?)'+tag+'\\b[^>]*>','g'); tre.lastIndex=start; let depth=1,t;
  while((t=tre.exec(html))){ if(t[0].endsWith('/>'))continue; depth+= t[1]?-1:1; if(!depth) break; }
  if(!t) throw new Error('no close for '+id);
  return [html.slice(0,start)+inner+html.slice(t.index),true];
}
let n=0,miss={};
for(const id of Object.keys(M)){
  const f=path.join(root,'service',id,'index.html'); if(!fs.existsSync(f)) {console.log('no page',id);continue;}
  const x=M[id], def=S[x.category]||{};
  let h=fs.readFileSync(f,'utf8');
  const parts={
    crumbCategory:`<a href="service/${x.category}/" class="breadcrumb-link">${x.categoryLabel}</a>`,
    crumbTitle:esc(x.title),heroBadge:esc(x.badge),heroTitle:esc(x.title),heroTagline:esc(x.tagline),
    heroTimeline:esc(x.timeline),heroPortal:esc(x.govtPortal),heroMode:esc(x.filingMode||'100% Online Paperless'),
    heroIcon:esc(x.icon),heroOverview:esc(x.overview),
    deepDiveTitle:esc(`Understanding ${x.title} in Simple Terms`),
    deepDiveCard:x.detailedOverview||`<p style="font-size: 1.1rem; color: var(--primary-950); font-weight: 600; line-height: 1.75;">${x.overview}</p><p>In India, statutory compliance and legal registration are administered under dedicated statutory authorities such as the <strong>${x.govtPortal}</strong>. When you register or file through <strong>RegisterBizTax</strong> under the direct stewardship of <strong>CA Pradeep Kumar Agrawal</strong>, our chartered accountancy team conducts a thorough pre-scrutiny of all documents to ensure zero rejection, seamless regulatory approval, and complete protection against statutory notices.</p>`,
    whoForGrid:(x.whoIsItFor||def.whoFor||[]).map(it=>`<div class="who-for-card"><div class="who-for-icon">${it.icon}</div><h4 class="who-for-title">${it.title}</h4><p class="who-for-desc">${it.desc}</p></div>`).join(''),
    eligibilityGrid:(x.eligibility||def.eligibility||[]).map(it=>`<div class="eligibility-card"><div class="eligibility-icon">${it.icon}</div><span class="eligibility-label">${it.label}</span><div class="eligibility-value">${it.value}</div><p class="eligibility-desc">${it.desc}</p></div>`).join(''),
    benefitsContainer:x.benefits&&x.benefits.map((b,k)=>`<div class="service-benefit-card"><div class="benefit-icon-badge">${k+1}</div><h3 class="benefit-card-title">${b.title}</h3><p class="benefit-card-desc">${b.desc}</p></div>`).join(''),
    documentsContainer:x.documents&&x.documents.map((doc,k)=>`<label class="doc-check-item"><input type="checkbox" id="docCheck_${k}" class="doc-checkbox"><span class="doc-check-label">${doc}</span></label>`).join(''),
    stepsContainer:x.steps&&x.steps.map(st=>`<div class="process-card"><div class="process-header-row"><span class="process-step-num">Step 0${st.step}</span><div class="process-icon-circle">✓</div></div><h3 class="process-card-title">${st.title}</h3><p class="process-card-desc">${st.desc}</p></div>`).join(''),
    deliverablesContainer:x.deliverables&&x.deliverables.map(it=>`<div class="deliverable-item"><span class="deliverable-check">✓</span><span class="deliverable-text">${it}</span></div>`).join(''),
    postCompGrid:(x.postCompliances||def.postCompliances||[]).map(it=>`<div class="post-compliance-card"><div class="post-comp-header"><span class="post-comp-badge">${it.badge}</span><span class="post-comp-timeline">⏱️ ${it.timeline}</span></div><h4 class="post-comp-title">${it.title}</h4><p class="post-comp-desc">${it.desc}</p></div>`).join(''),
    faqsContainer:x.faqs&&x.faqs.map((q,k)=>`<div class="faq-item ${k===0?'open':''}"><button class="faq-header" type="button"><span class="faq-q-text">${q.q}</span><span class="faq-toggle-icon">${k===0?'−':'+'}</span></button><div class="faq-body"><p>${q.a}</p></div></div>`).join(''),
  };
  for(const [id2,inner] of Object.entries(parts)){ if(inner==null) continue; let ok;[h,ok]=setInner(h,id2,inner); if(!ok) miss[id2]=(miss[id2]||0)+1; }
  fs.writeFileSync(f,h); n++;
}
console.log('pages',n,'missing ids',JSON.stringify(miss));
