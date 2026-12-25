(function(){
const codes = window.ClimatCodeData;
const legacy = window.ClimatCodeLegacy;
const fold = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const compact = value => fold(value).replace(/[\s-]+/g, '').replace(/(\w)\.(?=\w)/g, '$1');
const descriptiveAliases = item => [
  item.brand === 'Fujitsu' || (item.brand === 'Atlantic' && item.series.includes('Fujitsu')) ? 'Atlantic Fujitsu' : '',
  item.brand === 'Mitsubishi Heavy Industries' ? 'MHI Mitsubishi Heavy' : '',
  item.brand === 'Mitsubishi Electric' ? 'ME Mitsubishi' : '',
  item.system.startsWith('PAC') ? 'pompe a chaleur chauffage air eau' : '',
  item.system === 'VRV / DRV / VRF' ? 'VRV DRV VRF' : '',
  item.system === 'Groupes d’eau glacée' ? 'chiller groupe eau glacee refrigerateur liquide groupe froid' : '',
  item.system === 'Climatisation tertiaire' ? 'cassette gainable tertiaire console' : '',
].join(' ');
function codeKeys(item) {
  const values = [item.code, ...(item.aliases || [])];
  if (item.brand === 'LG') {
    for (const value of [...values]) {
      const match = String(value).match(/^(?:CH)?(\d+)$/i);
      if (match) {
        const digits = match[1];
        values.push(digits, 'CH'+digits);
        if(digits.length===2 && digits.startsWith('0')) values.push(String(Number(digits)), 'CH'+Number(digits));
      }
    }
  }
  return [...new Set(values.map(compact))];
}
const indexed = codes.map((item, index) => {
  const keys=codeKeys(item);
  const family=String(item.code).match(/^([a-z0-9]{2,3})-\d{2}$/i);
  return {
    item,index,normalizedCode:compact(item.code),keys,family:family?compact(family[1]):null,
    searchable:fold([item.code,...keys,item.brand,item.system,item.series,item.title,item.meaning,descriptiveAliases(item)].join(' ')),
  };
});
const brands = [...new Set(codes.map(x => x.brand))].sort((a,b)=>a.localeCompare(b,'fr'));
const systems = ['Monosplit / Multisplit','VRV / DRV / VRF','PAC air/eau','PAC géothermique','PAC air/eau / géothermie','Climatisation tertiaire','Groupes d’eau glacée','Climatisation mobile'];
const valid = new Set(codes.map(x=>x.id));
function cleanFavorites(values) {
  return [...new Set((Array.isArray(values) ? values : []).map(x => legacy[x] || x).filter(x=>valid.has(x)))];
}
function search({query='', brand='Toutes', system='Tous', favoritesOnly=false, favorites=[]}={}) {
  const q = fold(query).replace(/\bch\s+(?=\d)/g,'ch');
  const c = compact(q);
  const tokens = q.split(/\s+/).filter(Boolean);
  const favoriteSet = new Set(favorites);
  const filtered = indexed.filter(({item})=>{
    if (brand !== 'Toutes' && item.brand !== brand) return false;
    if (system !== 'Tous' && item.system !== system) return false;
    if (favoritesOnly && !favoriteSet.has(item.id)) return false;
    return true;
  });
  if(!q) return filtered.map(v=>v.item);
  const familyMatches=filtered.filter(v=>v.family===c);
  const exact=filtered.filter(v=>v.keys.includes(c));
  // A full code is prioritized, but a main fault code must still reveal
  // its documented subcodes. Explicit aliases (including LG unit suffixes)
  // are indexed without adding duplicate diagnostic cards.
  const precise=[...new Set([...exact,...familyMatches])];
  let matches=precise;
  if (!matches.length) {
    matches=filtered.filter(v=>tokens.every(token=>v.searchable.includes(token)||v.keys.includes(compact(token))||v.family===compact(token)));
  }
  return matches.sort((a,b)=>{
    const rank = v=>fold(v.item.code)===q?0:v.normalizedCode===c?1:v.keys.includes(c)?2:v.family===c?3:v.normalizedCode.startsWith(c)?4:5;
    return rank(a)-rank(b)||a.index-b.index;
  }).map(v=>v.item);
}
window.ClimatCodeSearch={ search, brands, systems, cleanFavorites, codes };

})();
