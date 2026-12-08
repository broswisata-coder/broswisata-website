const fs=require('node:fs');
const path=require('node:path');
const {rates,labels:rateLabels,formatRateAmount}=require('./visa-rate-card.cjs');
const {products}=require('./visa-product-details.cjs');
const {icon}=require('./visa-illustrations.cjs');
const {countryMark,typeBadge,entryLabel}=require('./visa-visuals.cjs');
const {synchronizePage,locales:navigationLabels}=require('./sync-global-rental-navigation.cjs');
const root=path.resolve(__dirname,'..');
const check=process.argv.includes('--check');
// A product-only preview must not rewrite other visas or discovery files.
const productArg=process.argv.find(arg=>arg.startsWith('--product='));
const selectedProduct=productArg?.slice('--product='.length).toUpperCase();
if(productArg&&!rates.some(rate=>rate.code===selectedProduct))throw new Error('Unknown visa product: '+selectedProduct);
const selectedRates=selectedProduct?rates.filter(rate=>rate.code===selectedProduct):rates;
const languages=['id','en','ms'];
const origin='https://broswisata.id';
const date='2026-10-28';
const modifiedDateFor=code=>products[code]?.modifiedDate||date;
const phone='6281370233750';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const stem=code=>'indonesia-visa-'+code.toLowerCase();
const changed=[];
const ui={
  id:{home:'Beranda',catalog:'Visa Indonesia',detail:'Detail layanan',requirements:'Baca syarat & dokumen',compare:'Lihat pilihan visa lain',purpose:'Untuk kebutuhan apa?',stay:'Jenis masuk & masa tinggal',documents:'Persiapan dokumen',docIntro:'Ini panduan persiapan awal, bukan daftar akhir untuk semua pemohon. Ms Yana memeriksa kewarganegaraan, kegiatan, penjamin dan dokumen yang berlaku sebelum pengajuan.',limits:'Batasan yang perlu dipahami',rate:'Tarif acuan layanan Bros',rateNote:'Bukan tarif resmi pemerintah atau penawaran all-inclusive. Minta rincian biaya dan cakupan tertulis sebelum pembayaran.',contact:'Konsultasikan dengan Ms Yana',role:'PIC Visa BROS Wisata',process:'Sesudah membaca, bagaimana langkahnya?',steps:[['Ceritakan rencana','Sampaikan kewarganegaraan, kegiatan, tanggal dan lokasi saat ini.'],['Tinjau kategori & dokumen','Ms Yana memeriksa pilihan, penjamin dan checklist yang relevan.'],['Setujui penawaran tertulis','Konfirmasikan cakupan, biaya, pembayaran serta pihak dan kanal penerima dokumen.'],['Koordinasi pengajuan','Administrasi diproses setelah persyaratan disepakati; keputusan tetap oleh otoritas.']],privacy:'Jangan unggah paspor atau rekening di formulir umum. Pastikan penerima, tujuan penggunaan dan saluran pengiriman sudah dijelaskan sebelum menyerahkan dokumen.',privacyLink:'Kebijakan privasi & dokumen visa',faq:'Pertanyaan sebelum mengajukan',related:'Baca pilihan yang berkaitan',sources:'Rujukan resmi & pembaruan',reviewed:'Informasi umum ditinjau 28 Oktober 2026. Persyaratan operasional dan kelayakan diperiksa kembali sebelum pengajuan.',message:'Halo Ms Yana, saya sudah membaca detail visa BROS Wisata dan ingin meninjau kebutuhan untuk',entrySingle:'Sekali masuk',entryMultiple:'Beberapa kali masuk',entryLimited:'Izin tinggal terbatas',fqs:['Apakah saya otomatis memenuhi syarat?','Apakah tarif ini sudah mencakup semua biaya?','Apakah proses dan persetujuan dijamin?','Apakah boleh melakukan kegiatan di luar tujuan visa?'],fas:['Tidak. Kewarganegaraan, dokumen perjalanan, kegiatan sebenarnya, penjamin dan status saat ini perlu ditinjau. Halaman ini adalah informasi awal, bukan persetujuan keimigrasian.','Tarif yang tampil adalah acuan layanan Bros. Komponen, cakupan, syarat pembayaran dan harga yang berlaku dijelaskan dalam penawaran tertulis sebelum pembayaran.','Tidak. Estimasi mengikuti kategori, kelengkapan dan pemeriksaan otoritas. BROS membantu koordinasi administrasi, bukan menentukan keputusan visa atau izin masuk.','Kegiatan harus sesuai izin yang diberikan. Aturan pekerjaan dan imbalan berbeda menurut kategori; sampaikan peran dan kegiatan sebenarnya agar ditinjau sebelum pengajuan.']},
  en:{home:'Home',catalog:'Indonesia visas',detail:'Service details',requirements:'Read requirements & documents',compare:'Compare other visa options',purpose:'What is this route for?',stay:'Entry type & permitted stay',documents:'Document preparation',docIntro:'This is initial preparation guidance, not a final checklist for every applicant. Ms Yana checks nationality, activities, guarantor requirements and applicable documents before submission.',limits:'Important limits',rate:'Bros reference service rate',rateNote:'Not an official government fee or an all-inclusive quotation. Request a written scope and fee breakdown before payment.',contact:'Discuss this visa with Ms Yana',role:'BROS Wisata Visa Contact',process:'After reading, what happens next?',steps:[['Share your plans','Tell us your nationality, activities, dates and current location.'],['Review category & documents','Ms Yana checks the relevant option, guarantor and document checklist.'],['Agree a written quotation','Confirm scope, fees, payment and the recipient and channel for personal documents.'],['Coordinate the application','Administration follows the agreed requirements; the authorities decide the outcome.']],privacy:'Do not upload passports or bank statements through general website forms. Confirm the recipient, intended use and delivery channel before sharing documents.',privacyLink:'Privacy & visa documents',faq:'Before you apply',related:'Read related options',sources:'Official references & updates',reviewed:'General information reviewed on 28 October 2026. Operational requirements and eligibility are checked again before submission.',message:'Hello Ms Yana, I have read the BROS Wisata visa details and would like to review my needs for',entrySingle:'Single entry',entryMultiple:'Multiple entry',entryLimited:'Limited stay',fqs:['Am I automatically eligible?','Does this price include every fee?','Are processing and approval guaranteed?','Can I carry out activities beyond the visa purpose?'],fas:['No. Nationality, travel documents, actual activities, guarantor requirements and current status need review. This page provides initial information, not immigration approval.','The displayed amount is a Bros reference service rate. Components, scope, payment terms and the applicable price are explained in a written quotation before payment.','No. Estimates depend on the category, complete documents and official review. BROS assists with administration, not the visa or entry decision.','Your activities must match the permission granted. Work and remuneration rules vary by category; explain your real role and activities for review before applying.']},
  ms:{home:'Utama',catalog:'Visa Indonesia',detail:'Butiran perkhidmatan',requirements:'Baca syarat & dokumen',compare:'Lihat pilihan visa lain',purpose:'Untuk keperluan apa?',stay:'Jenis kemasukan & tempoh tinggal',documents:'Persediaan dokumen',docIntro:'Ini panduan persediaan awal, bukan senarai akhir untuk semua pemohon. Ms Yana menyemak kewarganegaraan, aktiviti, penjamin dan dokumen yang terpakai sebelum permohonan.',limits:'Batasan yang perlu difahami',rate:'Kadar rujukan perkhidmatan Bros',rateNote:'Bukan bayaran rasmi kerajaan atau sebut harga all-inclusive. Minta skop dan pecahan bayaran bertulis sebelum pembayaran.',contact:'Bincangkan visa ini dengan Ms Yana',role:'PIC Visa BROS Wisata',process:'Selepas membaca, apakah langkahnya?',steps:[['Kongsikan rancangan','Nyatakan kewarganegaraan, aktiviti, tarikh dan lokasi semasa.'],['Semak kategori & dokumen','Ms Yana menyemak pilihan, penjamin dan senarai dokumen yang berkaitan.'],['Setujui sebut harga bertulis','Sahkan skop, bayaran, pembayaran serta penerima dan saluran dokumen peribadi.'],['Selaras permohonan','Urusan pentadbiran mengikut syarat yang dipersetujui; keputusan kekal pada pihak berkuasa.']],privacy:'Jangan muat naik pasport atau penyata bank melalui borang umum laman web. Sahkan penerima, tujuan penggunaan dan saluran penghantaran sebelum menyerahkan dokumen.',privacyLink:'Privasi & dokumen visa',faq:'Sebelum memohon',related:'Baca pilihan berkaitan',sources:'Rujukan rasmi & kemas kini',reviewed:'Maklumat umum disemak pada 28 Oktober 2026. Syarat operasi dan kelayakan disemak semula sebelum permohonan.',message:'Hai Ms Yana, saya sudah membaca butiran visa BROS Wisata dan ingin menyemak keperluan untuk',entrySingle:'Sekali masuk',entryMultiple:'Berbilang kemasukan',entryLimited:'Permit tinggal terhad',fqs:['Adakah saya layak secara automatik?','Adakah kadar ini merangkumi semua bayaran?','Adakah proses dan kelulusan dijamin?','Bolehkah saya melakukan aktiviti di luar tujuan visa?'],fas:['Tidak. Kewarganegaraan, dokumen perjalanan, aktiviti sebenar, penjamin dan status semasa perlu disemak. Halaman ini ialah maklumat awal, bukan kelulusan keimigrasian.','Jumlah yang dipaparkan ialah kadar rujukan perkhidmatan Bros. Komponen, skop, syarat pembayaran dan harga yang terpakai dijelaskan dalam sebut harga bertulis sebelum pembayaran.','Tidak. Anggaran bergantung pada kategori, dokumen lengkap dan semakan pihak berkuasa. BROS membantu pentadbiran, bukan menentukan keputusan visa atau kebenaran masuk.','Aktiviti mesti mengikut permit yang diberikan. Peraturan kerja dan imbuhan berbeza mengikut kategori; jelaskan peranan serta aktiviti sebenar untuk disemak sebelum memohon.']},
};
function save(relative,content){
  const file=path.join(root,relative),before=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';
  // Image metadata is owned by sync_social_previews.py. Keep it untouched in
  // a product-only copy preview instead of inheriting the catalog's captions.
  if(selectedProduct&&before&&relative.endsWith('.html')){
    for(const key of ['og:image','og:image:type','og:image:width','og:image:height','og:image:alt','twitter:card','twitter:image','twitter:image:alt']){
      const re=new RegExp(`<meta\\b(?=[^>]*(?:name|property)="${key}")[^>]*>`);
      const existing=before.match(re)?.[0];
      if(existing)content=content.replace(re,existing);
    }
  }
  const normal=s=>s.replace(/\r\n/g,'\n');
  const withoutSocial=s=>normal(s).split('\n').filter(line=>line.trim()&&!/^<meta\b[^>]*(?:og:image|twitter:image|twitter:card)/.test(line)).join('\n');
  if(normal(before)===normal(content)||(check&&relative.endsWith('.html')&&withoutSocial(before)===withoutSocial(content)))return;
  changed.push(relative);if(!check)fs.writeFileSync(file,content,'utf8');
}
function contact(lang,rate,key){
  const l=ui[lang],name=rate.names[rateLabels[lang].index];
  const message=`${l.message} ${rate.code} · ${name}. ${lang==='en'?'Nationality: __. Purpose: __. Dates: __. Current location: __.':lang==='ms'?'Kewarganegaraan: __. Tujuan: __. Tarikh: __. Lokasi semasa: __.':'Kewarganegaraan: __. Tujuan: __. Tanggal: __. Lokasi saat ini: __.'}`;
  return `<a class="visa-button" href="https://wa.me/${phone}?text=${encodeURIComponent(message)}" data-cta="visa_product_${key}" target="_blank" rel="noopener noreferrer">${esc(l.contact)} <span aria-hidden="true">↗</span></a>`;
}
function build(lang,rate,template){
  const product=products[rate.code];if(!product?.copy?.[lang])throw new Error('Missing product copy: '+rate.code+'/'+lang);
  const c=product.copy[lang],l=ui[lang],r=rateLabels[lang],name=rate.names[r.index];
  const description=c.description||c.summary;
  const purposeDescription=c.purposeAnswer?`${c.purposeAnswer} ${c.purpose}`:c.purpose;
  const slug=stem(rate.code),url=`${origin}/${lang}/${slug}`,title=c.title||`Visa ${rate.code} · ${name} | BROS Wisata`;
  const entry=rate.basis==='single'?l.entrySingle:rate.basis==='year'?l.entryMultiple:l.entryLimited;
  const faq=l.fqs.map((q,i)=>[q,l.fas[i]]);
  const related=product.relatedCodes
    ?product.relatedCodes.map(code=>rates.find(other=>other.code===code&&other.code!==rate.code)).filter(Boolean).slice(0,3)
    :rates.filter(other=>other.code!==rate.code&&products[other.code].group===product.group).slice(0,3);
  if(!related.length)related.push(...rates.filter(other=>other.code!==rate.code).slice(0,3));
  const bullets=list=>`<ul class="visa-check-list">${list.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`;
  const main=`<main id="main-content" data-visa-product="${rate.code}">
<section class="visa-hero visa-detail-hero"><div class="visa-shell"><nav class="visa-breadcrumb" aria-label="Breadcrumb"><a href="/${lang}/">${esc(l.home)}</a><span aria-hidden="true">/</span><a href="/${lang}/indonesia-visa">${esc(l.catalog)}</a><span aria-hidden="true">/</span><span aria-current="page">${rate.code}</span></nav>
<div class="visa-hero-grid"><div><div class="visa-heading-meta">${countryMark(lang)}<p class="visa-eyebrow">${rate.code} · ${esc(l.detail)}</p></div><div class="visa-detail-symbol">${icon(product.icon)}</div><h1 class="visa-title font-display">${esc(c.heading||`Visa ${rate.code}`)}<br/>${esc(name)}</h1><p class="visa-lead">${esc(c.summary)}</p><div class="visa-actions"><a class="visa-button" href="#visa-detail-documents">${esc(l.requirements)} <span aria-hidden="true">↓</span></a><a class="visa-text-link" href="/${lang}/indonesia-visa#visa-pricing">${esc(l.compare)} <span aria-hidden="true">→</span></a></div></div>
<aside class="visa-detail-rate" data-visa-rate="${rate.code}" data-rate-idr="${rate.amount}"><img class="visa-detail-logo" src="/bros-wisata-logos/bros-wisata-logo-horizontal-white.svg" alt="BROS Wisata — Hub of Sumatra" width="300" height="80"/><p class="visa-eyebrow">${esc(l.rate)}</p><div class="visa-rate-top">${typeBadge(rate,true)}${entryLabel(rate,lang)}</div><p class="visa-rate-amount">${formatRateAmount(rate,lang)}</p><p class="visa-usd-note">${esc(r.usdNote)}</p><p class="visa-small">${esc(l.rateNote)}</p><div class="visa-detail-contact"><img class="visa-person-avatar" src="/assets/visa/ms-yana-avatar-v1.webp" width="80" height="80" alt="${lang==='en'?'Illustrated avatar for Ms Yana':'Ilustrasi avatar Ms Yana'}" loading="lazy" decoding="async"/><div><strong>Ms Yana</strong><p>${esc(l.role)}</p><p>+62 813-7023-3750</p></div></div>${contact(lang,rate,'contact')}</aside></div></div></section>
<section class="visa-section visa-section--white" id="visa-detail-overview"><div class="visa-shell visa-check-grid"><div><h2 class="font-display">${esc(c.purposeHeading||l.purpose)}</h2>${c.purposeAnswer?`<p class="visa-purpose-answer">${esc(c.purposeAnswer)}</p>`:''}<p>${esc(c.purpose)}</p><div class="visa-note"><h3>${esc(l.stay)}</h3><p>${esc(entry)}. ${esc(c.stay)}</p></div></div><div><h2 class="font-display">${esc(l.limits)}</h2>${bullets(c.limits)}</div></div></section>
<section class="visa-section" id="visa-detail-documents"><div class="visa-shell visa-check-grid"><div><h2 class="font-display">${esc(l.documents)}</h2><p>${esc(l.docIntro)}</p>${bullets(c.documents)}</div><aside class="visa-note"><h3>${esc(l.privacyLink)}</h3><p>${esc(l.privacy)}</p><a class="visa-text-link" href="/${lang}/privacy-policy#visa-data-guidance">${esc(l.privacyLink)} <span aria-hidden="true">→</span></a></aside></div></section>
<section class="visa-section visa-section--white" id="visa-detail-process"><div class="visa-shell"><div class="visa-section-heading"><h2 class="font-display">${esc(l.process)}</h2></div><ol class="visa-step-grid">${l.steps.map(([heading,body],i)=>`<li class="visa-step"><div class="visa-step-top">${icon(['chat','review','document','coordinate'][i])}<span class="visa-step-no" aria-hidden="true">${i+1}</span></div><h3>${esc(heading)}</h3><p>${esc(body)}</p></li>`).join('')}</ol></div></section>
<section class="visa-section" id="visa-detail-faq"><div class="visa-shell"><div class="visa-section-heading"><h2 class="font-display">${esc(l.faq)}</h2></div><div class="visa-faq">${faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></div></section>
<section class="visa-section visa-section--white"><div class="visa-shell"><div class="visa-section-heading"><h2 class="font-display">${esc(l.related)}</h2></div><div class="visa-related-grid">${related.map(other=>`<a class="visa-related-option visa-detail-link" href="/${lang}/${stem(other.code)}"><span class="visa-rate-code">${other.code}</span><strong>${esc(other.names[r.index])}</strong><span aria-hidden="true">→</span></a>`).join('')}</div><p><a class="visa-text-link" href="/${lang}/indonesia-visa#visa-pricing">${esc(l.compare)} <span aria-hidden="true">→</span></a></p></div></section>
<section class="visa-section visa-final"><div class="visa-shell"><h2 class="font-display">${esc(l.contact)}</h2><p>${esc(l.rateNote)}</p><div class="visa-actions">${contact(lang,rate,'final')}</div></div></section>
<section class="visa-section visa-sources"><div class="visa-shell"><h2>${esc(l.sources)}</h2><ul class="visa-source-links">${product.sources.map(source=>`<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul><p class="visa-small">${esc(l.reviewed)}</p></div></section>
</main>`;
  const graph={'@context':'https://schema.org','@graph':[
    {'@type':'WebPage','@id':url,url,name:title,description,inLanguage:lang,dateModified:modifiedDateFor(rate.code),mainEntity:{'@id':url+'#service'},primaryImageOfPage:{'@type':'ImageObject',url:`${origin}/assets/og/${lang}/${slug}.jpg`,width:1200,height:630}},
    {'@type':'Service','@id':url+'#service',name:`BROS Wisata · Visa ${rate.code} · ${name}`,description:purposeDescription,url,serviceType:'Indonesia visa administrative assistance',areaServed:{'@type':'Country',name:'Indonesia'},provider:{'@type':'Organization','@id':origin+'/#localbusiness',name:'BROS Wisata',url:origin,logo:origin+'/bros-wisata-logos/bros-wisata-logo-horizontal.svg',contactPoint:{'@type':'ContactPoint',name:'Ms Yana',contactType:'Indonesia visa services',telephone:'+62-813-7023-3750',url:`https://wa.me/${phone}`}}},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:l.home,item:`${origin}/${lang}/`},{'@type':'ListItem',position:2,name:l.catalog,item:`${origin}/${lang}/indonesia-visa`},{'@type':'ListItem',position:3,name:`Visa ${rate.code}`,item:url}]},
    {'@type':'FAQPage','@id':url+'#faq',mainEntity:faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))},
  ]};
  let html=template.replace(/<title>[\s\S]*?<\/title>/,`<title>${esc(title)}</title>`);
  const meta=(key,value)=>{const re=new RegExp(`<meta\\b(?=[^>]*(?:name|property)="${key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}")[^>]*>`);if(!re.test(html))throw new Error('Missing metadata '+key);html=html.replace(re,tag=>tag.replace(/content="[^"]*"/,`content="${esc(value)}"`));};
  for(const key of ['title','og:title','twitter:title'])meta(key,title);
  for(const key of ['description','og:description','twitter:description'])meta(key,description);
  meta('og:url',url);
  for(const key of ['og:image','twitter:image'])meta(key,`${origin}/assets/og/${lang}/${slug}.jpg`);
  html=html.replace(/<link\b(?=[^>]*\brel="canonical")[^>]*>/,tag=>tag.replace(/href="[^"]*"/,`href="${url}"`));
  html=html.replace(/<link\b(?=[^>]*\bhreflang=")[^>]*>/g,tag=>{const locale=tag.match(/hreflang="([^"]+)"/)[1];return tag.replace(/href="[^"]*"/,`href="${origin}/${locale==='x-default'?'en':locale}/${slug}"`);});
  html=html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,`<script type="application/ld+json">${JSON.stringify(graph,null,2).replace(/</g,'\\u003c')}</script>`);
  html=html.replace(/<body\b[^>]*>/,tag=>tag.replace('visa-page','visa-page visa-detail-page'));
  html=html.replace(/<main\b[\s\S]*?<\/main>/,main);
  html=html.replace(/<a\b(?=[^>]*id="lang-(?:id|my|en)")[^>]*>/g,tag=>{const locale={id:'id',my:'ms',en:'en'}[tag.match(/id="lang-([^"]+)"/)[1]];return tag.replace(/href="[^"]*"/,`href="/${locale}/${slug}"`);});
  // Keep the shared source handler; only the product-specific contact text changes.
  html=html.replace(/<a\b(?=[^>]*data-cta="visa_floating")[^>]*>[\s\S]*?<\/a>/,contact(lang,rate,'floating').replace('class="visa-button"','class="visa-float"'));
  return synchronizePage(html,lang,navigationLabels[lang],`${lang}/${slug}.html`);
}
for(const lang of languages){
  const template=fs.readFileSync(path.join(root,lang,'indonesia-visa.html'),'utf8');
  for(const rate of selectedRates)save(`${lang}/${stem(rate.code)}.html`,build(lang,rate,template));
}
if(!selectedProduct){
const sitemapPath='sitemap.xml',sitemap=fs.readFileSync(path.join(root,sitemapPath),'utf8');
const xml=languages.flatMap(lang=>rates.map(rate=>`  <url>\n    <loc>${origin}/${lang}/${stem(rate.code)}</loc>\n    <lastmod>${modifiedDateFor(rate.code)}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.70</priority>\n${['x-default',...languages].map(locale=>`    <xhtml:link rel="alternate" hreflang="${locale}" href="${origin}/${locale==='x-default'?'en':locale}/${stem(rate.code)}" />`).join('\n')}\n  </url>`)).join('\n');
const sitemapClean=sitemap.replace(/\s*<!-- BROS VISA DETAILS START -->[\s\S]*?<!-- BROS VISA DETAILS END -->\s*/,'\n');
save(sitemapPath,sitemapClean.replace('</urlset>',`  <!-- BROS VISA DETAILS START -->\n${xml}\n  <!-- BROS VISA DETAILS END -->\n</urlset>`));
const redirectPath='_redirects',redirects=fs.readFileSync(path.join(root,redirectPath),'utf8');
const routes=languages.flatMap(lang=>rates.map(rate=>`/${lang}/${stem(rate.code)}.html    /${lang}/${stem(rate.code)}    301`)).join('\n');
const routeBlock=`# BROS VISA DETAILS START\n${routes}\n# BROS VISA DETAILS END`;
save(redirectPath,redirects.includes('# BROS VISA DETAILS START')?redirects.replace(/# BROS VISA DETAILS START[\s\S]*?# BROS VISA DETAILS END/,routeBlock):redirects.trimEnd()+'\n\n'+routeBlock+'\n');
const llmsPath='llms.txt',llms=fs.readFileSync(path.join(root,llmsPath),'utf8');
const directory=`<!-- BROS VISA DETAILS START -->\n## Readable Indonesia Visa Details\n\nRead the purpose, preparation checklist, reference rate and limits before contacting Ms Yana. Information is not a complete eligibility decision; official requirements and applicant-specific documents are checked before submission.\n\n${rates.map(rate=>`- [Visa ${rate.code} — ${rate.names[1]}](${origin}/en/${stem(rate.code)})`).join('\n')}\n<!-- BROS VISA DETAILS END -->`;
save(llmsPath,llms.includes('<!-- BROS VISA DETAILS START -->')?llms.replace(/<!-- BROS VISA DETAILS START -->[\s\S]*?<!-- BROS VISA DETAILS END -->/,directory):llms.trimEnd()+'\n\n'+directory+'\n');
}
if(check&&changed.length)throw new Error('Visa details out of sync: '+changed.join(', '));
console.log(check?'Readable visa details synchronized in ID,EN,MS.':`Generated readable visa details in${changed.length}files; no publishing or indexing performed.`);
