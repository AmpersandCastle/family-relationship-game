const STORAGE_KEY='familyQuestionDeckV1';
let cards=[], state, currentCard=null, activeDeck=[];

const defaultPacks=['Laugh','Stories','Dreams','Us','Deep','Special','Travel','Movies','Music','Books','Video Games','Family Night','Kids Edition','Around the World','Geek Edition','Foods','Animals & Nature','Superpowers & Heroes','School—but Fun','Gross, Weird & Wonderful','Sports & Games','Family Memories','Future Me'];
const icons={Special:'⭐',Challenge:'🎭'};
const $=id=>document.getElementById(id);

function loadState(){
  try{state=JSON.parse(localStorage.getItem(STORAGE_KEY))}catch(e){}
  if(!state||!state.profiles){
    state={theme:'light',activeProfile:'family',profiles:{
      family:{name:'Family Night',packs:[...defaultPacks],favorites:[],drawn:[],deck:[]},
      parents:{name:'Mom & Dad',packs:['Laugh','Stories','Dreams','Us','Deep','Special','Travel','Movies','Music','Books','Video Games','Geek Edition','Foods'],favorites:[],drawn:[],deck:[]},
      kids:{name:'Kids',packs:['Laugh','Family Night','Kids Edition','Movies','Books','Video Games','Around the World','Geek Edition','Foods','Animals & Nature','Superpowers & Heroes','School—but Fun','Gross, Weird & Wonderful','Sports & Games','Family Memories','Future Me','Special','Challenge'],favorites:[],drawn:[],deck:[]}
    }};
  }
}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}
function profile(){return state.profiles[state.activeProfile]}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function enabledCards(){return cards.filter(c=>profile().packs.includes(c.category))}
function resetDeck(message='Deck shuffled.'){profile().drawn=[];profile().deck=shuffle(enabledCards().map(c=>c.id));activeDeck=profile().deck;currentCard=null;save();showEmpty();$('status').textContent=message;updateStats()}
function ensureDeck(){activeDeck=profile().deck||[];if(!activeDeck.length&&profile().drawn.length===0)resetDeck('Fresh deck ready.')}
function draw(){
  if(!profile().deck.length){showEmpty();$('status').textContent='You reached the end. Shuffle and reset to begin again.';return}
  const id=profile().deck.shift();profile().drawn.push(id);currentCard=cards.find(c=>c.id===id);save();showCard(currentCard);updateStats()
}
function showCard(card){
  $('emptyState').classList.add('hidden');$('questionCard').classList.remove('hidden');
  $('cardIcon').textContent=card.icon;$('cardCategory').textContent=card.label?`${card.category} · ${card.label}`:card.category;
  $('cardQuestion').textContent=card.question;$('cardInstruction').textContent=card.instruction;
  $('favoriteBtn').classList.toggle('on',profile().favorites.includes(card.id));$('favoriteBtn').textContent=profile().favorites.includes(card.id)?'★':'☆';
}
function showEmpty(){$('questionCard').classList.add('hidden');$('emptyState').classList.remove('hidden')}
function updateStats(){
  $('remainingStat').textContent=`${profile().deck.length} remaining`;
  $('drawnStat').textContent=`${profile().drawn.length} drawn`;
  $('favoriteStat').textContent=`${profile().favorites.length} favourites`;
  $('profileSubtitle').textContent=`${profile().name} · progress saved on this device`;
}
function toggleFavorite(){
  if(!currentCard)return;const f=profile().favorites;const i=f.indexOf(currentCard.id);
  if(i>=0)f.splice(i,1);else f.push(currentCard.id);save();showCard(currentCard);renderFavorites();updateStats()
}
function renderPacks(){
  const counts={};cards.forEach(c=>counts[c.category]=(counts[c.category]||0)+1);
  const categories=[...new Set(cards.map(c=>c.category))];
  $('packList').innerHTML=categories.map(cat=>`<label class="pack"><input type="checkbox" data-pack="${cat}" ${profile().packs.includes(cat)?'checked':''}><span class="emoji">${cards.find(c=>c.category===cat)?.icon||icons[cat]||'🎴'}</span><span><strong>${cat}</strong><small>${counts[cat]} cards</small></span></label>`).join('');
  document.querySelectorAll('[data-pack]').forEach(el=>el.onchange=()=>{
    const cat=el.dataset.pack;if(el.checked&&!profile().packs.includes(cat))profile().packs.push(cat);if(!el.checked)profile().packs=profile().packs.filter(x=>x!==cat);
    save();resetDeck('Deck rebuilt from selected packs.');
  })
}
function renderFavorites(){
  const favs=profile().favorites.map(id=>cards.find(c=>c.id===id)).filter(Boolean);
  $('favoritesList').innerHTML=favs.length?favs.map(c=>`<div class="saved-card" data-card="${c.id}"><strong>${c.icon} ${c.category}</strong><span>${c.question}</span></div>`).join(''):'<p>No favourites yet. Tap ☆ on any card.</p>';
  document.querySelectorAll('[data-card]').forEach(el=>el.onclick=()=>{currentCard=cards.find(c=>c.id===el.dataset.card);switchView('play');showCard(currentCard)})
}
function renderProfiles(){
  $('profileList').innerHTML=Object.entries(state.profiles).map(([id,p])=>`<div class="profile ${id===state.activeProfile?'active':''}"><div><strong>${p.name}</strong><div class="muted">${p.favorites.length} favourites · ${p.drawn.length} drawn</div></div><div class="profile-actions"><button data-use="${id}">${id===state.activeProfile?'Active':'Use'}</button>${Object.keys(state.profiles).length>1?`<button data-delete="${id}">×</button>`:''}</div></div>`).join('');
  document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{state.activeProfile=b.dataset.use;save();currentCard=null;showEmpty();renderAll()});
  document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{if(b.dataset.delete===state.activeProfile)return alert('Switch profiles before deleting this one.');delete state.profiles[b.dataset.delete];save();renderProfiles()})
}
function renderAll(){document.documentElement.dataset.theme=state.theme;renderPacks();renderFavorites();renderProfiles();ensureDeck();updateStats()}
function switchView(name){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===`${name}View`));document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.view===name));if(name==='favorites')renderFavorites();if(name==='profiles')renderProfiles();if(name==='packs')renderPacks()}
function buildTonight(){
  const length=Number($('tonightLength').value), include=$('includeChallenges').checked;
  let pool=enabledCards().filter(c=>include||c.category!=='Challenge');
  const byCat={};pool.forEach(c=>(byCat[c.category]??=[]).push(c));
  Object.values(byCat).forEach(a=>shuffle(a));
  const selected=[];const cats=shuffle(Object.keys(byCat));
  while(selected.length<length&&cats.some(c=>byCat[c].length)){
    for(const cat of cats){if(selected.length>=length)break;if(byCat[cat].length)selected.push(byCat[cat].pop())}
  }
  profile().drawn=[];profile().deck=shuffle(selected.map(c=>c.id));save();showEmpty();updateStats();$('status').textContent=`Tonight's ${selected.length}-card deck is ready.`
}
async function init(){
  cards=await fetch('cards.json').then(r=>r.json());loadState();renderAll();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('./service-worker.js');
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>switchView(t.dataset.view));
  $('drawBtn').onclick=draw;$('nextBtn').onclick=draw;$('skipBtn').onclick=()=>{currentCard=null;showEmpty();$('status').textContent='Card put away.'};
  $('favoriteBtn').onclick=toggleFavorite;$('resetBtn').onclick=()=>resetDeck();$('tonightBtn').onclick=()=>$('tonightDialog').showModal();
  $('buildTonightBtn').onclick=buildTonight;$('selectAllBtn').onclick=()=>{profile().packs=[...new Set(cards.map(c=>c.category))];save();resetDeck('All packs selected.');renderPacks()};
  $('clearFavoritesBtn').onclick=()=>{if(confirm('Clear this profile’s favourites?')){profile().favorites=[];save();renderFavorites();updateStats()}};
  $('themeBtn').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';save();renderAll();$('themeBtn').textContent=state.theme==='dark'?'☀️':'🌙'};
  $('profileForm').onsubmit=e=>{e.preventDefault();const name=$('profileName').value.trim();if(!name)return;const id=`p${Date.now()}`;state.profiles[id]={name,packs:[...defaultPacks],favorites:[],drawn:[],deck:[]};state.activeProfile=id;$('profileName').value='';save();renderAll()};
  $('themeBtn').textContent=state.theme==='dark'?'☀️':'🌙';
}
init();
