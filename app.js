(() => {
  const {codes, brands, systems, search, cleanFavorites}=window.ClimatCodeSearch;
  const $=id=>document.getElementById(id);
  const state={query:'',brand:'Toutes',system:'Tous',tab:'codes',limit:60,selected:null,results:[],favorites:[],history:[]};
  const byID=new Map(codes.map(d=>[d.id,d]));
  const store=(key,value)=>{try{localStorage.setItem('climatcode:web:'+key,JSON.stringify(value));}catch(e){console.warn('Stockage local indisponible',e);}};
  const read=(key)=>{try{return JSON.parse(localStorage.getItem('climatcode:web:'+key)||'[]');}catch(e){return [];}};
  state.favorites=cleanFavorites(read('favorites'));
  state.history=cleanFavorites(read('history')).slice(0,20);
  const el=(name,cls,value)=>{const e=document.createElement(name);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  const append=(root,...elements)=>{for(const element of elements)root.append(element);return root;};
  const renderTabs=()=>{document.querySelectorAll('[data-tab]').forEach(btn=>{const active=btn.dataset.tab===state.tab;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));if(btn.dataset.tab==='favorites')btn.textContent='Favoris'+(state.favorites.length?' '+state.favorites.length:'');});};
  function renderChips(){
    $('chips').replaceChildren(...['Toutes',...brands].map(b=>{const button=el('button','chip'+(state.brand===b?' active':''),b);button.type='button';button.setAttribute('aria-pressed',String(state.brand===b));button.onclick=()=>{$('brand').value=b;state.brand=b;refresh();};return button;}));
  }
  function card(item){
    const button=el('button','result-card');button.type='button';button.setAttribute('aria-label',item.code+' '+item.brand+' '+item.series+' '+item.title);
    const top=append(el('div','card-top'),el('span','code',item.code),el('span','brand-name',item.brand));
    if(state.favorites.includes(item.id))top.append(el('span','star','★'));
    append(button,top,el('span','card-title',item.title),el('span','card-series',item.series),el('span','card-system',item.system+(item.kind==='Information'?' · Information':'')));
    button.onclick=()=>openDetail(item);return button;
  }
  function refresh(resetLimit=true) {
    if(resetLimit)state.limit=60;
    state.results=search({query:state.query,brand:state.brand,system:state.system,favoritesOnly:state.tab==='favorites',favorites:state.favorites});
    if(state.tab==='history'){const ids=new Set(state.results.map(x=>x.id));state.results=state.history.filter(x=>ids.has(x)).map(x=>byID.get(x)).filter(Boolean);}
    renderTabs();renderChips();
    $('heading').textContent=state.tab==='favorites'?'Mes favoris':state.tab==='history'?'Consultations récentes':'Codes défauts';
    $('count').textContent=state.results.length.toLocaleString('fr-FR')+' fiche'+(state.results.length===1?'':'s');
    $('clear').hidden=!state.query;
    renderResults();
  }
  function renderResults(){
    const root=$('results');
    root.replaceChildren(...state.results.slice(0,state.limit).map(card));
    if(!state.results.length){
      const empty=el('div','empty',state.tab==='favorites'&&!state.favorites.length?'Aucun favori pour le moment.':state.tab==='history'&&!state.history.length?'Aucune fiche consultée.':'Aucun résultat avec ces filtres.');
      if(state.query||state.brand!=='Toutes'||state.system!=='Tous'){const reset=el('button','outline','Effacer les filtres');reset.onclick=()=>{state.query='';state.brand='Toutes';state.system='Tous';$('query').value='';$('brand').value='Toutes';$('system').value='Tous';refresh();};empty.append(reset);}root.append(empty);
    }
    $('more').hidden=state.results.length<=state.limit;
  }
  function section(title,...children){return append(el('section','detail-section'),el('h3','',title),...children);}
  function list(values){return append(el('ul'),...values.map(v=>el('li','',v)));}
  function openDetail(item){
    state.selected=item;state.history=[item.id,...state.history.filter(x=>x!==item.id)].slice(0,20);store('history',state.history);
    $('catalog').hidden=true;$('detail').hidden=false;renderDetail(item);window.scrollTo(0,0);
  }
  function renderDetail(item){
    const root=$('detail');const back=el('button','back','‹ Retour aux résultats');back.onclick=closeDetail;
    const info=append(el('div','info'),el('label','','GAMME CONCERNÉE'),el('strong','',item.series),el('p','',item.applicability.replace(item.series+' — ','')));
    const meaning=section('Signification',el('p','',item.meaning));
    if(item.aliases?.length)meaning.append(el('p','muted','Affichages associés : '+[...new Set(item.aliases)].filter(a=>!/^CH\d/.test(a)||!item.aliases.includes(a.slice(2))).join(' · ')));
    const fav=el('button','primary',state.favorites.includes(item.id)?'★ Retirer des favoris':'☆ Ajouter aux favoris');
    fav.onclick=()=>{state.favorites=state.favorites.includes(item.id)?state.favorites.filter(x=>x!==item.id):[...state.favorites,item.id];store('favorites',state.favorites);fav.textContent=state.favorites.includes(item.id)?'★ Retirer des favoris':'☆ Ajouter aux favoris';};
    const link=el('a','outline','Ouvrir la documentation');if(/^https:\/\//.test(item.source_url)){link.href=item.source_url;link.target='_blank';link.rel='noopener noreferrer';}
    const docs=section('Documentation',el('p','',item.source),link,el('p','muted','Connexion Internet nécessaire'));
    root.replaceChildren(back,el('p','detail-brand',item.brand+' · '+item.system),el('h1','detail-code',item.code),el('h2','detail-title',item.title),info,meaning);
    if(item.kind!=='Information')root.append(section('Pistes de causes possibles',el('p','muted','Pistes générales à confirmer selon le modèle.'),list(item.causes)));
    append(root,section('Contrôles conseillés',list(item.checks)),section(item.kind==='Information'?'À savoir':'Suite du diagnostic',el('p','',item.solution)),el('p','warning','Vérifie toujours la notice de la référence exacte. Travaux électriques ou frigorifiques : personnel qualifié, consignation et procédures constructeur. Ne neutralise jamais une sécurité.'),fav,docs,el('footer','','ClimatCode · Base indépendante, non exhaustive.'));
  }
  function closeDetail(){state.selected=null;$('detail').hidden=true;$('catalog').hidden=false;refresh(false);window.scrollTo(0,0);}
  for(const name of brands)$('brand').append(new Option(name,name));
  for(const name of systems)$('system').append(new Option(name,name));
  $('query').addEventListener('input',e=>{state.query=e.target.value;refresh();});$('clear').onclick=()=>{$('query').value='';state.query='';refresh();$('query').focus();};
  $('brand').onchange=e=>{state.brand=e.target.value;refresh();};
  $('system').onchange=e=>{state.system=e.target.value;refresh();};
  document.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{state.tab=btn.dataset.tab;refresh();});
  $('more').onclick=()=>{state.limit+=60;renderResults();};
  $('database-size').textContent=codes.length.toLocaleString('fr-FR')+' fiches · '+brands.length+' marques';
  let deferredPrompt=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;});
  $('install').onclick=async()=>{if(deferredPrompt){try{await deferredPrompt.prompt();}finally{deferredPrompt=null;}}else $('install-dialog').showModal();};
  $('close-install').onclick=$('done-install').onclick=()=>$('install-dialog').close();
  if(window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true)$('install').hidden=true;
  const offline=$('offline-state');
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offline.textContent='Base prête pour la consultation hors ligne.';}).catch(()=>{offline.textContent='Cache hors ligne indisponible sur cet appareil.';});
  }else offline.textContent='Pour le mode hors ligne, ouvre le site en HTTPS.';
  refresh();
})();
