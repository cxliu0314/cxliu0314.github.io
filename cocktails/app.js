const el = id => document.getElementById(id);
const zh = {'gin':'金酒 琴酒','london-dry-gin':'伦敦干金酒','light-rum':'白朗姆酒','dark-rum':'黑朗姆酒','vodka':'伏特加','lime-juice':'青柠汁','lemon-juice':'柠檬汁','simple-syrup':'糖浆','sugar':'白糖','tequila-blanco':'银龙舌兰','bourbon-whiskey':'波本威士忌','orange-juice':'橙汁','pineapple-juice':'菠萝汁','cola':'可乐','soda-water':'苏打水','tonic-water':'汤力水','angostura-aromatic-bitters':'安格斯图拉苦精','triple-sec':'橙味利口酒','campari':'金巴利','mint':'薄荷','egg-white':'蛋清','water':'水'};
Object.assign(zh, {cointreau:'君度', tonic:'汤力水', 'club-soda':'苏打水', 'grenadine-syrup':'红石榴糖浆', whiskey:'威士忌', lime:'青柠', orange:'橙子', 'coconut-water':'椰子水', 'grape-juice':'葡萄汁', 'small-lime':'小青柠'});
const key = 'cxliu-cocktail-shelf-v1';
let shelf = new Set();
try { shelf = new Set(JSON.parse(localStorage.getItem(key)) || []); } catch {}
const title = i => zh[i._id] ? zh[i._id] + ' · ' + i.name : i.name;
function node(tag, value) {
  const n = document.createElement(tag);
  n.textContent = value;
  return n;
}
function choices(i) { return [i, ...(i.substitutes || [])]; }
function quantity(i) { return [i.amount, i.amount_max ? '– '+i.amount_max : '', i.units].filter(x => x != null && x !== '').join(' '); }
async function start() {
  const response = await fetch('recipes.json');
  if (!response.ok) throw Error();
  const recipes = await response.json();
  const catalog = new Map();
  for (const r of recipes) for (const i of r.ingredients) for (const c of choices(i)) {
    const entry = catalog.get(c._id) || {item:c, count:0};
    entry.count++;
    catalog.set(c._id,entry);
  }
  for (const [id,name] of Object.entries({'grape-juice':'Grape juice','small-lime':'小青柠',orange:'Orange'})) {
    if (!catalog.has(id)) catalog.set(id,{item:{_id:id,name},count:0});
  }
  const shared = new URLSearchParams(location.hash.slice(1)).get('add');
  if (shared) {
    for (const id of shared.split(',')) if (catalog.has(id)) shelf.add(id);
    try { localStorage.setItem(key, JSON.stringify([...shelf])); history.replaceState(null,'',location.pathname+location.search); } catch {}
  }
  const ranked = [...catalog.values()].sort((a,b)=>b.count-a.count);
  function materials() {
    const list = document.createDocumentFragment();
    for (const {item} of ranked) {
      if (!title(item).toLowerCase().includes(el('query').value.trim().toLowerCase())) continue;
      const label = node('label','');
      const box = document.createElement('input');
      box.type='checkbox'; box.checked=shelf.has(item._id);
      box.onchange=()=>{
        if(box.checked) shelf.add(item._id); else shelf.delete(item._id);
        try { localStorage.setItem(key,JSON.stringify([...shelf])); } catch {}
        results();
      };
      label.append(box,' '+title(item)); list.append(label);
    }
    el('items').replaceChildren(list);
  }
  function results() {
    el('stock').textContent='已有材料 · '+shelf.size;
    const list=document.createDocumentFragment();
    let count=0;
    for(const r of recipes) {
      const missing=r.ingredients.filter(i=>!i.optional && !choices(i).some(c=>shelf.has(c._id)));
      if(el('mode').value!=='all' && missing.length!==Number(el('mode').value)) continue;
      count++;
      const card=node('details','');
      card.append(node('summary',r.name));
      if(missing.length) card.append(node('small','缺少 '+missing.map(title).join('、')));
      card.ontoggle=()=>{
        if(!card.open || card.querySelector('ul')) return;
        const ingredients=node('ul','');
        for(const i of r.ingredients) {
          const line=node('li',title(i)+' '+quantity(i)+(i.optional?'（可选）':''));
          if(i.note) line.append(' · '+i.note);
          for(const sub of i.substitutes || []) line.append(node('small',' / 可替换为 '+title(sub)+' '+quantity(sub)));
          ingredients.append(line);
        }
        const steps=node('p',r.instructions); steps.className='steps';
        card.append(ingredients,steps);
        if(r.garnish) card.append(node('p','装饰 · '+r.garnish));
      };
      list.append(card);
    }
    el('results').replaceChildren(list);
    el('status').textContent=count ? count+' 款配方' : shelf.size ? '没有匹配配方。可以切换到其他筛选。' : '先勾选已有材料，或切换到全部配方。';
  }
  el('query').oninput=materials; el('mode').onchange=results;
  materials(); results();
}
start().catch(()=>{el('status').textContent='配方加载失败，请刷新重试。';});
