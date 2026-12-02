'use strict';

const tiers = ['N', 'R', 'SR', 'SSR', 'UR'];
const odds = [52, 26, 14, 7, 1];
const stats = ['体魄', '心智', '快乐', '名气', '运气', '外貌'];
const roster = [
  ['刘皇叔','SSR','桃园召集人','人齐了没有？齐了我就发下一条。',[87,39,81,62,99,75]],
  ['许哥','R','蓝线速写师','就差最后一笔。上一笔也是最后一笔。',[69,73,82,54,66,80]],
  ['tygg','SR','单耳情报员','收到。至于我收到了什么，先保密。',[66,91,68,93,72,59]],
  ['5-1','N','白发巡游者','怎么回事，我只离开了五分钟。',[52,74,62,63,58,70]],
  ['刘姐','SSR','深夜电台主播','都安静一下，这首歌我从头放。',[78,84,91,61,98,87]],
  ['夹心','R','闪光灯常客','等我拍一张，这次真的只拍一张。',[79,52,73,76,60,81]],
  ['香菜','UR','绿叶本体','香菜觉得你很不错哦。',[99,84,96,98,100,97]],
  ['老腊肉','SR','花束特派员','花拿着。我找这个角度找了半天。',[76,66,83,80,90,67]],
  ['🥚姐','N','夜景巡游者','灯还亮着，再绕一圈吧。',[58,71,65,52,68,74]],
  ['皱纹说','N','螺旋观察员','稍等，这个话题马上绕回来了。',[72,82,60,50,49,66]],
  ['01-','R','零号影像校对员','等一下，这一张的表情才算数。',[63,88,74,64,82,92]],
  ['群主','SSR','档案室掌灯人','钥匙我收着，你们随时回来。',[85,95,78,97,83,84]],
  ['老知青','SR','海堤守潮人','等潮水退下去，路就显出来了。',[83,90,72,64,79,77]],
  ['小羊','R','围巾缝补师','风大了，把另一条也带上。',[66,73,96,61,85,91]],
  ['uen','SR','星屑装订师','别急，蓝色这一页还没干。',[62,90,87,69,89,92]],
  ['文具盒','SSR','蓝夜绘图员','留一支没削的笔，明天用。',[76,97,75,84,86,95]],
  ['周伪人','N','浮标巡检员','今天的浪到肩膀，刚刚好。',[76,61,90,67,74,75]],
  ['番茄','N','夜市收摊员','我鬼混回来了。汤还热吗？',[68,66,92,63,77,70]],
  ['讲解石','R','石径讲解员','请沿左侧石径走，听完再往前。',[91,75,71,65,78,65]],
  ['颂美铃','SR','闭馆报铃员','最后一声留给还没走到门口的人。',[73,85,82,81,89,76]],
  ['原石铠','SSR','甲片修复师','这一片别磨亮，旧痕也是一页。',[97,88,72,91,76,85]],
  ['张老师','SR','夜校讲师','先下课。有问题的，我们再留五分钟。',[79,94,84,86,75,81]]
].map(([name, tier, role, quote, values], index) => ({
  id: index+1, serial: String(index+1).padStart(2,'0'), name, tier, role, quote, values,
  ...profiles[index],
  art: 'art/' + String(index+1).padStart(2,'0') + '.webp'
}));

const duration = months => {
  const years = Math.floor(months/12);
  const remainder = months%12;
  return [years && years+'岁', remainder && remainder+'个月'].filter(Boolean).join('') || '0个月';
};
const score = card => card.values.reduce((total,value)=>total+value,0);
const snapshotYear = card => card.born+Math.floor(card.age/12);
const rarityAt = value => value>=98?'UR':value>=92?'SSR':value>=83?'SR':value>=70?'R':'N';
const ranking = (card, measure) => {
  const value = measure(card);
  const other = roster.filter(entry=>entry.id!==card.id);
  return {
    rank: 1+other.filter(entry=>measure(entry)>value).length,
    percentile: Math.round(other.filter(entry=>measure(entry)<value).length/other.length*100)
  };
};

const levels = [
  {opens: 0, reward: 0}, {opens: 5, reward: 2}, {opens: 12, reward: 3},
  {opens: 22, reward: 4}, {opens: 36, reward: 5}, {opens: 55, reward: 6},
  {opens: 80, reward: 8}, {opens: 115, reward: 10}, {opens: 160, reward: 12},
  {opens: 220, reward: 15}
];
const themes = [
  {name: '午夜电台', ids: [5,9,3,10], color: 'violet', icon: '◉'},
  {name: '街角放映', ids: [2,6,8,4], color: 'blue', icon: '◫'},
  {name: '桃园来信', ids: [1,7,4,10], color: 'gold', icon: '✦'},
  {name: '海风寄存处', ids: [13,14,15,17], color: 'blue', icon: '◉'},
  {name: '档案室夜班', ids: [11,12,16,18], color: 'gold', icon: '✦'},
  {name: '闭馆以后', ids: [19,20,21,22], color: 'violet', icon: '◇'}
];
const rotationMinutes = 15;
const rotationMs = rotationMinutes * 60 * 1000;
const slot = () => Math.floor(Date.now() / rotationMs);
const themeAt = index => themes[index % themes.length];
const currentLevel = () => levels.filter(level => state.total >= level.opens).length;
const themeStock = () => state.lastTheme < slot();
const chestReward = () => levels.slice(state.levelClaimed, currentLevel()).reduce((sum, level) => sum + level.reward, 0);
let audio;

function playSound(kind, tier) {
  if (!state.sound) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audio ||= new Audio();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  const tune = kind === 'tear' ? [145, 210] : tier === 'UR' ? [392, 523, 659, 784, 1047]
    : tier === 'SSR' ? [330, 440, 587, 740] : [392, 587];
  for (const [index, frequency] of tune.entries()) {
    const from = audio.currentTime + index * (kind === 'tear' ? .035 : .058);
    const voice = audio.createOscillator();
    const gain = audio.createGain();
    voice.type = kind === 'tear' ? 'triangle' : 'sine';
    voice.frequency.value = frequency;
    gain.gain.setValueAtTime(.001, from);
    gain.gain.exponentialRampToValueAtTime(.075, from + .023);
    gain.gain.exponentialRampToValueAtTime(.001, from + .24);
    voice.connect(gain).connect(audio.destination);
    voice.start(from);
    voice.stop(from + .25);
  }
}

const storageKey = 'group-archive-v1';
const initial = () => ({tickets:10, total:0, spent:0, scraps:0, drought:0, rareDrought:0, counts:{}, favorites:[], claimed:[], daily:'', latest:[], latestNew:[], latestLabel:'标准包', latestFlipped:0, levelClaimed:1, lastTheme:-1, themeSlotMinutes:rotationMinutes, themeDraws:0, sound:false, history:[], mission:{day:'',best:0,cleared:false}, missionWins:0, openDay:'', dailyOpens:0});
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return initial();
    const record = {...initial(), ...saved};
    if (saved.themeSlotMinutes !== rotationMinutes && record.lastTheme >= 0) {
      record.lastTheme = record.lastTheme*2+1;
    }
    if (!saved.history && record.latest.length) {
      record.history = [{label:record.latestLabel, ids:record.latest, fresh:record.latestNew, at:null}];
    }
    return record;
  } catch {
    return initial();
  }
}
let state = load();
let saveWarning = false;
const main = document.querySelector('#main');
const dialog = document.querySelector('#modal');
const dialogContent = document.querySelector('#dialog-content');
const balance = document.querySelector('#balance');
let view = 'home';
let filter = '全部';
let opening = false;
let notification;
let returningFocus;
let activeMission;
let lineup = [];

const allCount = () => roster.filter(card => state.counts[card.id]).length;
const byId = id => roster.find(card => card.id === Number(id));
const missionDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'});
const missionDay = () => missionDate.format(new Date());
const dailyDrawLimit = 20;
const dailySupply = 5;
const dailyDraws = (record = state, day = missionDay()) => record.openDay===day ? record.dailyOpens : 0;
const remainingDraws = () => Math.max(0,dailyDrawLimit-dailyDraws());
const canOpenStandard = amount => !opening&&state.tickets>=amount&&remainingDraws()>=amount;

function resetTime() {
  const dayMs = 86400000;
  const until = Math.ceil((dayMs-(Date.now()+28800000)%dayMs)/1000);
  return [Math.floor(until/3600),Math.floor(until%3600/60),until%60].map(value=>String(value).padStart(2,'0')).join(':');
}

function openingLimit() {
  const left = remainingDraws();
  return `<div class="opening-limit"><span>今日已开 <b>${dailyDraws()} / ${dailyDrawLimit}</b></span><span>${left?'还可开 '+left+' 张':'今日已达上限'} · <time data-draw-reset>${resetTime()}</time> 后重置</span></div>`;
}

const assignments = [
  {title:'赶在涨潮前', attributes:[0,1], detail:'海堤的路标还没收齐，派三个人赶在涨潮前往返。'},
  {title:'夜间开馆', attributes:[2,3], detail:'档案室今晚延长开放，派三个人招呼从各处赶来的访客。'},
  {title:'临时放映', attributes:[1,5], detail:'街角的幕布刚挂好，派三个人把最后一场放映安排妥当。'},
  {title:'找回遗失物', attributes:[0,4], detail:'一辆晚班车掉了件东西，派三个人沿旧路线找回来。'},
  {title:'临街布展', attributes:[3,5], detail:'橱窗空出了一排位置，派三个人来完成这次布展。'},
  {title:'停电后的聚会', attributes:[2,4], detail:'临时停电，派三个人让来赴约的人还是能玩得开心。'}
];
const partnerBonus = 24;
const missionReward = 2;

function lineupScore(ids, mission) {
  const base = ids.reduce((sum,id)=>sum+mission.attributes.reduce((points,index)=>points+byId(id).values[index],0),0);
  const partners = ids.filter(id=>mission.partners.includes(id));
  const bonus = Math.max(0,partners.length-1)*partnerBonus;
  return {base,bonus,total:base+bonus};
}

function missionFor(day) {
  let seed = 2166136261;
  for (const digit of day) seed = Math.imul(seed ^ digit.charCodeAt(0),16777619)>>>0;
  const assignment = assignments[seed%assignments.length];
  const team = themes[(seed>>>8)%themes.length];
  const shuffle = list => {
    const result = [...list];
    for (let i=result.length-1;i>0;i--) {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      const j = Math.floor(seed/4294967296*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  };
  const partners = shuffle(team.ids).slice(0,2);
  const others = shuffle(roster.map(card=>card.id).filter(id=>!team.ids.includes(id))).slice(0,3);
  const ids = shuffle([...partners,...others]);
  const mission = {...assignment, day, ids, partners, team:team.name};
  const scores = [];
  for (let i=0;i<3;i++) {
    for (let j=i+1;j<4;j++) {
      for (let k=j+1;k<5;k++) scores.push(lineupScore([ids[i],ids[j],ids[k]],mission).total);
    }
  }
  return {...mission, target:scores.sort((a,b)=>b-a)[2]};
}

const achievements = [
  {id:'first', title:'开门见山', desc:'打开第一包', value:() => state.total, goal:1, reward:1},
  {id:'half', title:'半数到场', desc:'集齐 5 位群友', value:allCount, goal:5, reward:3},
  {id:'team', title:'全员到齐', desc:'集齐任意 10 位群友', value:allCount, goal:10, reward:10},
  {id:'full-roster', title:'十八席同桌', desc:'集齐任意 18 张不同卡牌', value:allCount, goal:18, reward:12},
  {id:'complete-archive', title:'全卷入册', desc:'集齐全部 '+roster.length+' 张卡牌', value:allCount, goal:roster.length, reward:15},
  {id:'rare', title:'闪了一下', desc:'获得任意 SSR 或 UR', value:() => roster.filter(card => ['SSR','UR'].includes(card.tier) && state.counts[card.id]).length, goal:1, reward:3},
  {id:'green', title:'香菜的青睐', desc:'抽中 UR 香菜', value:() => state.counts[7] || 0, goal:1, reward:5},
  {id:'fav', title:'有点偏心', desc:'收藏 3 张不同卡牌', value:() => state.favorites.length, goal:3, reward:2},
  {id:'ten', title:'十连出击', desc:'累计开出 10 张卡', value:() => state.total, goal:10, reward:3},
  {id:'theme', title:'换个频道', desc:'打开 3 个轮换主题包', value:() => state.themeDraws, goal:3, reward:3},
  {id:'mission', title:'出勤三次', desc:'在 3 个不同日期完成编组', value:() => state.missionWins, goal:3, reward:4},
  {id:'level', title:'档案室常客', desc:'达到 Lv. 5', value:currentLevel, goal:5, reward:4},
  {id:'scrap', title:'循环利用', desc:'用碎片兑换 2 次', value:() => state.spent, goal:2, reward:4}
];

function say(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(notification);
  notification = setTimeout(() => toast.classList.remove('visible'), 2600);
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    saveWarning = true;
    document.querySelector('footer span:last-child').textContent = '当前浏览器无法保存进度';
  }
}

function miniature(card, options = {}) {
  const {locked=false, badge='', active=true} = options;
  if (locked) return `<div class="mini locked"><span>档案 ${card.serial}</span><strong aria-hidden="true">?</strong><small>尚未发现</small></div>`;
  const contents = `<img src="${card.art}" alt=""><span class="rank">${card.tier}</span>${badge ? `<span class="mini-badge">${badge}</span>` : ''}<div class="mini-info"><small>${card.role}</small><strong>${card.name}</strong></div>`;
  return active ? `<button class="mini tier-${card.tier}" data-action="card" data-id="${card.id}" aria-label="查看 ${card.name} ${card.tier}">${contents}</button>` : `<div class="mini tier-${card.tier}">${contents}</div>`;
}

function home() {
  const featured = [roster[6],roster[0],roster[4]];
  const level = currentLevel();
  const start = levels[level-1].opens;
  const target = levels[level]?.opens;
  const chest = chestReward();
  return `<section class="hero" data-opening-day="${missionDay()}">
    <div class="hero-copy"><p class="hero-series">群像档案　/　第一辑</p><h1>拆一包，<br>遇见一生</h1><p class="hero-caption">从 ${roster.length} 份群友档案里抽出一张。<br>翻到那一刻，看看他们正在想什么。</p>
      <div class="open-controls"><button class="primary" data-action="draw" data-count="1" ${!canOpenStandard(1)?'disabled':''}>开一包</button>
      <button class="secondary" data-action="draw" data-count="10" ${!canOpenStandard(10)?'disabled':''}>十连开</button></div>
      <div class="hero-meta"><button class="text-btn" data-action="odds">掉率与保底</button>
      ${state.latest.length?'<button class="text-btn" data-action="last-pack">上次开包</button>':''}
      <button class="text-btn" data-action="history">开包日志</button></div>
      ${openingLimit()}
      ${!state.tickets&&remainingDraws()?'<button class="text-btn supply-link" data-view="market">到补给站领卡包</button>':''}
    </div>
    <div class="pack-stage"><button class="foil photo-foil ${opening?'tearing':''}" data-action="draw" data-count="1" aria-label="拆开一包，可向右拖动封条" ${!canOpenStandard(1)?'disabled':''}><img src="art/booster.webp" alt="" fetchpriority="high"><span class="foil-seal">点按或向右撕开 · 1 张</span></button></div>
  </section>
  <section class="level-panel" aria-label="开包等级">
    <div class="level-badge"><span>等级</span><b>Lv. ${level}</b></div>
    <div class="level-progress"><div><span>开包进度</span><span>${target ? state.total+' / '+target : '已达最高等级'}</span></div>
    <progress aria-label="距离下一级的开包进度" value="${target ? state.total-start : 1}" max="${target ? target-start : 1}"></progress></div>
    <button class="secondary chest" data-action="chest" ${!chest?'disabled':''}>${chest?'领取宝箱 · '+chest+' 包':'升级宝箱'}</button>
  </section>
  <section class="mission-banner"><div><h2>今日编组</h2><p>${state.mission.day===missionDay()&&state.mission.cleared?'今日已达标 · 最高 '+state.mission.best+' 分':'五选三，达标赢 '+missionReward+' 包'}</p></div><button class="primary" data-action="mission">进入编组</button></section>
  <section class="lower"><div class="section-heading"><h2>精选档案</h2><button class="text-btn" data-view="collection">打开图鉴</button></div>
  <div class="featured">${featured.map(card=>miniature(card)).join('')}</div></section>`;
}

function collection() {
  const list = roster.filter(card => filter === '全部' || (filter === '已收藏' ? state.favorites.includes(card.id) : filter === card.tier));
  return `<section class="panel"><div class="section-heading"><h1>角色图鉴</h1><span class="count">${allCount()} / ${roster.length}</span></div>
  <progress value="${allCount()}" max="${roster.length}" aria-label="图鉴完成度"></progress>
  <div class="filters" aria-label="筛选稀有度">${['全部','已收藏',...tiers].map(item=>`<button data-action="filter" data-filter="${item}" aria-pressed="${filter===item}">${item}</button>`).join('')}</div>
  <div class="collection-grid">${list.length?list.map(card=>miniature(card,{locked:!state.counts[card.id],badge:'×'+state.counts[card.id]})).join(''):'<p class="empty">收藏的卡片会显示在这里。</p>'}</div></section>`;
}

function awards() {
  const complete = achievements.filter(item => item.value() >= item.goal).length;
  return `<section class="panel"><div class="section-heading"><h1>奖杯</h1><span class="count">${complete} / ${achievements.length}</span></div>
  <div class="award-list">${achievements.map(item=>{
    const claimed = state.claimed.includes(item.id);
    const value = Math.min(item.goal,item.value());
    return `<article class="row"><div><h2>${item.title}</h2><p>${item.desc} <span>${value}/${item.goal}</span></p></div><button class="secondary" data-action="award" data-id="${item.id}" ${claimed||value<item.goal?'disabled':''}>${claimed?'已领取':'领取 '+item.reward+' 包'}</button></article>`;
  }).join('')}</div></section>`;
}

function rotationText() {
  const remaining = Math.ceil((rotationMs - Date.now() % rotationMs)/1000);
  return String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
}

function market() {
  const claimed = state.daily === missionDay();
  const theme = themeAt(slot());
  const stock = themeStock();
  const canClaim = stock&&!opening&&remainingDraws()>0;
  return `<section class="panel" data-opening-day="${missionDay()}"><div class="section-heading"><h1>补给站</h1></div>
    ${openingLimit()}
    <article class="theme theme-${theme.color}">
      <div class="theme-mark" aria-hidden="true">${theme.icon}</div>
      <div class="theme-info"><p>每 ${rotationMinutes} 分钟换批 · 每轮限开 1 张 <time id="rotation">${rotationText()}</time></p><h2>${theme.name}</h2>
        <p>${theme.ids.map(id=>byId(id).name).join(' · ')} 中抽取 1 张</p>
      </div>
      <button class="primary" data-action="theme" data-id="${slot()}" ${canClaim?'':'disabled'}>${!remainingDraws()?'今日已达上限':stock?'打开主题包':'本轮已开'}</button>
    </article>
    <div class="award-list"><article class="row"><div><h2>每日补给</h2><p>每天免费领取 ${dailySupply} 个标准包，按北京时间零点刷新</p></div><button class="primary" data-action="daily" ${claimed?'disabled':''}>${claimed?'今日已领':'免费领取'}</button></article>
    <article class="row"><div><h2>碎片兑换</h2><p>每抽到一张重复卡，获得 1 枚碎片。3 枚换 1 包。</p></div><button class="secondary" data-action="exchange" ${state.scraps<3?'disabled':''}>兑换 1 包</button></article></div>
  </section>`;
}

function render() {
  const pages = {home,collection,awards,market};
  balance.innerHTML = `<button class="sound-btn" data-action="sound" aria-pressed="${state.sound}" aria-label="开包音效">音效 ${state.sound?'开':'关'}</button><span title="剩余卡包">卡包 <b>${state.tickets}</b></span><span title="重复卡碎片">碎片 <b>${state.scraps}</b></span>`;
  document.querySelectorAll('.nav [data-view]').forEach(button => {
    if (button.dataset.view === view) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  main.innerHTML = pages[view]();
}

function openModal(title, html) {
  document.querySelector('#dialog-title').textContent = title;
  dialogContent.innerHTML = html;
  if (!dialog.open) {
    returningFocus = document.activeElement;
    dialog.showModal();
  }
  dialog.scrollTop = 0;
  dialog.querySelector('.close').focus();
}

function radar(ctx, centerX, centerY, radius, values, accent) {
  function polygon(scale, scores) {
    ctx.beginPath();
    for (let index = 0; index < 6; index++) {
      const angle = Math.PI/3*index-Math.PI/2;
      const size = radius*scale*(scores ? scores[index]/100 : 1);
      const x = centerX+Math.cos(angle)*size;
      const y = centerY+Math.sin(angle)*size;
      if (index === 0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.closePath();
  }
  ctx.strokeStyle = '#646c53';
  ctx.lineWidth = 1;
  for (const scale of [.25,.5,.75,1]) {
    polygon(scale);
    ctx.stroke();
  }
  for (let index = 0; index < 6; index++) {
    const angle = Math.PI/3*index-Math.PI/2;
    ctx.beginPath();
    ctx.moveTo(centerX,centerY);
    ctx.lineTo(centerX+Math.cos(angle)*radius,centerY+Math.sin(angle)*radius);
    ctx.stroke();
  }
  polygon(1,values);
  ctx.fillStyle = accent+'54';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
}

const accents = {N:'#e2dbc8',R:'#b4d8ef',SR:'#d4bce9',SSR:'#efd098',UR:'#e0ff9a'};

function rankButton(card, key, label, value) {
  return `<button class="rank-label" data-action="rank" data-id="${card.id}" data-metric="${key}" title="查看${label}排名">${value}</button>`;
}

function talentTier(card,index) {
  return tiers[Math.max(0,tiers.indexOf(card.tier)-index)];
}

function talentDetails(card,index) {
  const name = card.talents[index];
  if (!name) return;
  openModal(name,`<div class="talent-detail tier-${talentTier(card,index)}"><p>${talentTier(card,index)} · ${index===0?'专属天赋':card.role}</p><h3>${name}</h3><blockquote>${talentNotes[name]}</blockquote></div><div class="dialog-actions"><button class="secondary" data-action="card" data-id="${card.id}">返回角色档案</button></div>`);
}

function details(card) {
  const count = state.counts[card.id] || 0;
  const favorite = state.favorites.includes(card.id);
  const totalRank = ranking(card,score);
  const progress = Math.round(card.age/card.lifespan*100);
  openModal('群像档案 / '+card.serial,`<article class="detail tier-${card.tier}">
    <div class="detail-art">
      <img src="${card.art}" alt="${card.name}的角色图片">
      <div class="portrait-marks"><span class="portrait-id">GA · ${card.serial} / ${roster.length}</span><span class="rank">${card.tier}</span></div>
      <div class="portrait-name"><span>${card.role}</span><h3>${card.name}</h3><p>「${card.quote}」</p></div>
    </div>
    <section class="detail-copy">
      <div class="profile-heading"><div><span class="eyebrow">人物小传</span><p>${snapshotYear(card)} 年 · ${card.era}</p></div>${rankButton(card,'total','总分',`<strong>${score(card)}</strong><span>总分 · 第 ${totalRank.rank} 名</span>`)}</div>
      <p class="story">${card.story}</p>
      <dl class="profile-facts"><div><dt>出生</dt><dd>${card.born} 年</dd></div><div><dt>故乡</dt><dd>${card.place}</dd></div><div><dt>性别</dt><dd>${card.sex}</dd></div><div><dt>职业</dt><dd>${card.role}</dd></div></dl>
      <div class="life-strip"><div><span>抽中时</span><b>${duration(card.age)}</b></div><div><span>还能活</span><b>${duration(card.lifespan-card.age)}</b></div><div><span>总寿命</span>${rankButton(card,'life','寿命',duration(card.lifespan))}</div></div>
      <progress class="life-progress" value="${card.age}" max="${card.lifespan}" aria-label="已走过人生的 ${progress}%"></progress>
      <section class="wish"><h4>此刻的愿望</h4><p>「${card.wish}」</p></section>
      <section class="profile-attributes"><h4>六维属性</h4><div class="profile-stats"><canvas class="radar" width="176" height="176" aria-hidden="true"></canvas><div class="stats">${stats.map((label,i)=>`<button class="stat-row" data-action="rank" data-id="${card.id}" data-metric="${i}" title="查看${label}排名"><span>${label}</span><meter min="0" max="100" value="${card.values[i]}" aria-label="${label}"></meter><b>${card.values[i]}</b><small>${rarityAt(card.values[i])}</small></button>`).join('')}</div></div></section>
      <section class="profile-talents"><h4>天赋</h4><div>${card.talents.map((talent,i)=>`<button class="talent-token tier-${talentTier(card,i)}" data-action="talent" data-id="${card.id}" data-metric="${i}"><small>${talentTier(card,i)}</small> ${talent}</button>`).join('')}</div></section>
      <p class="fiction">群友同人档案 · 生平与数值均为虚构</p>
    </section></article><div class="dialog-actions">
    ${count?`<button class="secondary" data-action="favorite" data-id="${card.id}" aria-pressed="${favorite}">${favorite?'取消收藏':'收藏卡片'}</button>`:''}
    <button class="secondary" data-action="export" data-id="${card.id}">保存卡图</button>
    <button class="primary" data-action="share" data-id="${card.id}">分享卡片</button>
    ${state.latest.includes(card.id)?'<button class="text-btn" data-action="last-pack">返回开包</button>':''}
    </div>`);
  radar(dialogContent.querySelector('.radar').getContext('2d'),88,88,79,card.values,accents[card.tier]);
}

function showRanking(card,key) {
  const index = Number(key);
  const label = key==='total'?'卡片总分':key==='life'?'总寿命':stats[index];
  const measure = key==='total'?score:key==='life'?entry=>entry.lifespan:entry=>entry.values[index];
  const sorted = [...roster].sort((left,right)=>measure(right)-measure(left));
  const current = ranking(card,measure);
  openModal(label+' · 本辑排名',`<div class="ranking-head"><strong>${card.name} · 第 ${current.rank} 名</strong><span>高于本辑 ${current.percentile}% 的其他角色</span></div><ol class="ranking-list">${sorted.map(entry=>`<li class="${entry.id===card.id?'current':''}"><span>${ranking(entry,measure).rank}</span><b>${entry.name}</b><span>${key==='life'?duration(measure(entry)):measure(entry)+' 分'}</span></li>`).join('')}</ol><div class="dialog-actions"><button class="secondary" data-action="card" data-id="${card.id}">返回角色档案</button></div>`);
}

function showMission(focusId) {
  const day = missionDay();
  if (activeMission?.day!==day) {
    activeMission = missionFor(day);
    lineup = [];
  }
  const mission = activeMission;
  const own = state.mission.day===day ? state.mission : null;
  const [first,second] = mission.attributes;
  const current = lineupScore(lineup,mission);
  openModal('今日编组 · '+mission.title,`<section class="mission-board">
    <p>${mission.detail}</p>
    <p class="mission-rules">从五位候选中选三位。${stats[first]}和${stats[second]}计入本场积分，两位「${mission.team}」同队加 ${partnerBonus} 分。候选卡可免费使用。</p>
    <div class="mission-pool">${mission.ids.map(id=>{
      const card = byId(id);
      const picked = lineup.includes(id);
      const partner = mission.partners.includes(id);
      return `<button class="mission-card tier-${card.tier}" data-action="mission-pick" data-id="${id}" aria-pressed="${picked}" ${!picked&&lineup.length===3?'disabled':''}>
        <img src="${card.art}" alt=""><strong>${card.name}</strong>
        <span>${stats[first]} ${card.values[first]} · ${stats[second]} ${card.values[second]}</span>
        <small>${partner?'「'+mission.team+'」同队加成':'个人分 '+(card.values[first]+card.values[second])}</small>
      </button>`;
    }).join('')}</div>
    <div class="mission-score" aria-live="polite"><b>${lineup.length} / 3 人</b><span>属性 ${current.base} + 加成 ${current.bonus}</span><b>${current.total} / ${mission.target} 分</b></div>
    <p class="mission-record">${own?.cleared?'今日奖励已领取。':('今日首次达标奖励 '+missionReward+' 包。')} ${own?.best?'今日最高 '+own.best+' 分。':''}</p>
    <button class="primary" data-action="mission-submit" ${lineup.length===3?'':'disabled'}>派出小队</button>
  </section>`);
  if (focusId) dialogContent.querySelector('[data-action="mission-pick"][data-id="'+focusId+'"]')?.focus();
}

function submitMission() {
  if (activeMission?.day!==missionDay()) {
    showMission();
    say('今日编组已换题');
    return;
  }
  if (lineup.length!==3) return;
  const result = lineupScore(lineup,activeMission);
  const previous = state.mission.day===activeMission.day ? state.mission : {best:0,cleared:false};
  const success = result.total>=activeMission.target;
  const reward = success&&!previous.cleared;
  state.mission = {day:activeMission.day,best:Math.max(previous.best,result.total),cleared:previous.cleared||success};
  if (reward) {
    state.tickets += missionReward;
    state.missionWins++;
  }
  save();
  render();
  openModal(success?'编组达标':'再换个组合',`<div class="mission-verdict"><strong>${result.total} 分</strong><p>属性 ${result.base} + 同队加成 ${result.bonus} · 目标 ${activeMission.target}</p>
    <p>${reward?'获得 '+missionReward+' 个标准包。':success?'今日奖励已领取。':'调整成员，可以继续尝试。'}</p></div>
    <div class="dialog-actions"><button class="primary" data-action="mission">继续编组</button><button class="secondary" data-action="close">返回开卡</button></div>`);
}

function history() {
  openModal('开包日志',state.history.length?`<ol class="draw-log">${state.history.map((entry,index)=>{
    const pending = index===0 && state.latestFlipped < state.latest.length;
    const best = entry.ids.map(byId).reduce((leader,card)=>tiers.indexOf(card.tier)>tiers.indexOf(leader.tier)?card:leader);
    const when = entry.at ? new Date(entry.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}) : '更新前的最近一包';
    return `<li><div><strong>${entry.label} · ${entry.ids.length} 张</strong><small>${when}</small></div>
      ${pending?'<span>尚未揭晓</span>':`<span class="tier-${best.tier}">最高 ${best.tier} · ${best.name}${entry.fresh.some(Boolean)?' · '+entry.fresh.filter(Boolean).length+' 张新卡':''}</span>`}
      <button class="secondary" data-action="${pending?'last-pack':'history-entry'}" data-id="${index}">${pending?'继续揭卡':'回看'}</button></li>`;
  }).join('')}</ol>`:'<p>开一包后，这里会记录你的抽卡结果。</p>');
}

function historyEntry(index) {
  const entry = state.history[index];
  if (!entry) return;
  openModal('回看 · '+entry.label,`<div class="results-grid">${entry.ids.map((id,i)=>miniature(byId(id),{badge:entry.fresh[i]?'新卡':''})).join('')}</div>
    <div class="dialog-actions"><button class="secondary" data-action="history">返回开包日志</button></div>`);
}

function results() {
  openModal('本次开包 · '+state.latestLabel,`<div class="results-grid">${state.latest.map((id,index)=>miniature(byId(id),{badge:state.latestNew[index]?'新卡':''})).join('')}</div>
  <div class="dialog-actions"><button class="primary" data-action="draw" data-count="1" ${canOpenStandard(1)?'':'disabled'}>再开一包</button>
  ${canOpenStandard(10)?'<button class="secondary" data-action="draw" data-count="10">再开十包</button>':''}</div>`);
}

function reveal() {
  const index = state.latestFlipped;
  const count = state.latest.length;
  const back = '<span class="card-back-mark" aria-hidden="true">✳</span><span>群像档案</span>';
  if (index >= count) {
    results();
    return;
  }
  if (!dialog.open) openModal(state.latestLabel,'<div class="reveal"></div>');
  document.querySelector('#dialog-title').textContent = state.latestLabel;
  if (!dialogContent.querySelector('.reveal')) dialogContent.innerHTML = '<div class="reveal"></div>';
  dialogContent.querySelector('.reveal').innerHTML = `<p class="reveal-count">待揭第 ${index+1} 张 · 共 ${count} 张</p>
  <button class="card-back" data-action="flip" aria-label="翻开第 ${index+1} 张卡片">${back}</button>
  <div class="reveal-actions">${count>1?'<button class="text-btn" data-action="reveal-all">全部揭晓</button>':''}</div>`;
  dialogContent.querySelector('.card-back').focus();
}

function flip() {
  const index = state.latestFlipped;
  const card = byId(state.latest[index]);
  const panel = dialogContent.querySelector('.reveal');
  if (!card || !panel) return;
  state.latestFlipped++;
  save();
  playSound('flip',card.tier);
  const more = state.latestFlipped < state.latest.length;
  panel.innerHTML = `<p class="reveal-count" aria-live="polite">第 ${index+1} / ${state.latest.length} 张${state.latestNew[index]?' · 新卡入册':''}</p>
    <div class="flipped tier-${card.tier}">${miniature(card,{active:false,badge:state.latestNew[index]?'新卡':''})}
    <p class="flip-life">抽中时 ${duration(card.age)} · 还剩 ${duration(card.lifespan-card.age)}</p><p>「${card.wish}」</p></div>
    <div class="reveal-actions"><button class="primary" data-action="${more?'next-flip':'results'}">${more?'下一张':'查看结果'}</button>
    <button class="secondary" data-action="card" data-id="${card.id}">查看档案</button>
    ${more?'<button class="text-btn" data-action="reveal-all">全部揭晓</button>':''}</div>`;
  panel.querySelector('.primary').focus();
}

function pickStandard() {
  const roll = Math.random()*100;
  let cumulative = 0;
  let tier = tiers[odds.findIndex(weight => (cumulative+=weight) > roll)] || 'UR';
  if (state.drought >= 79) tier = 'UR';
  else if (state.rareDrought >= 14 && tiers.indexOf(tier) < 3) tier = 'SSR';
  state.drought = tier === 'UR' ? 0 : state.drought+1;
  state.rareDrought = tiers.indexOf(tier) >= 3 ? 0 : state.rareDrought+1;
  const pool = roster.filter(card => card.tier === tier);
  return pool[Math.floor(Math.random()*pool.length)];
}

function pickTheme(theme) {
  const pool = theme.ids.map(byId);
  const weights = pool.map(card => [48,30,18,8,2][tiers.indexOf(card.tier)]);
  const total = weights.reduce((sum, weight) => sum+weight,0);
  let roll = Math.random()*total;
  return pool[weights.findIndex(weight => (roll-=weight)<0)];
}

async function draw(amount, themeSlot) {
  const themed = Number.isInteger(themeSlot);
  const theme = themed ? themeAt(themeSlot) : null;
  const day = missionDay();
  const opened = dailyDraws(state,day);
  if (opening || ![1,10].includes(amount) || (themed&&amount!==1)) return;
  if (opened+amount>dailyDrawLimit) {
    say('今日可开 '+(dailyDrawLimit-opened)+' 张');
    return;
  }
  if (themed ? themeSlot !== slot() || !themeStock() : state.tickets < amount) return;
  opening = true;
  playSound('tear');
  const levelBefore = currentLevel();
  if (dialog.open) dialog.close();
  if (!themed) view = 'home';
  const fresh = [];
  state.latestLabel = theme ? theme.name : '标准包';
  state.latestFlipped = 0;
  if (themed) {
    state.lastTheme = themeSlot;
    state.themeDraws++;
  } else state.tickets -= amount;
  state.total += amount;
  state.openDay = day;
  state.dailyOpens = opened+amount;
  state.latest = Array.from({length:amount}, () => {
    const {id} = theme ? pickTheme(theme) : pickStandard();
    fresh.push(!state.counts[id]);
    if (state.counts[id]) state.scraps++;
    state.counts[id] = (state.counts[id] || 0)+1;
    return id;
  });
  state.latestNew = fresh;
  state.history = [{label:state.latestLabel,ids:state.latest,fresh,at:Date.now()},...state.history].slice(0,12);
  save();
  render();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise(resolve=>setTimeout(resolve,510));
  opening = false;
  render();
  reveal();
  if (saveWarning) say('当前浏览器无法保存进度');
  else if (currentLevel()>levelBefore) say('升到 Lv. '+currentLevel()+'，宝箱可领取');
}

async function share(card) {
  const url = new URL(location.href);
  url.hash = 'card-' + card.serial;
  try {
    if (navigator.share) await navigator.share({title:card.name+' · 群像档案',text:card.name+' · '+card.tier+'\n此刻的愿望「'+card.wish+'」\n还能活 '+duration(card.lifespan-card.age),url:url.href});
    else {
      await navigator.clipboard.writeText(url.href);
      say('卡片链接已复制');
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      openModal('分享卡片', '<p>复制下面的链接即可分享。</p><input class="share-field" aria-label="卡片链接" readonly>');
      const field = dialogContent.querySelector('input');
      field.value = url.href;
      field.select();
    }
  }
}

function wrapCanvas(ctx, text, x, y, width, lineHeight) {
  let line = '';
  for (const char of text) {
    if (line && ctx.measureText(line+char).width > width) {
      ctx.fillText(line,x,y);
      line = '';
      y += lineHeight;
    }
    line += char;
  }
  ctx.fillText(line,x,y);
  return y+lineHeight;
}

async function exportCard(card) {
  const pic = new Image();
  pic.src = card.art;
  try {
    await pic.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 900; canvas.height = 1420;
    const ctx = canvas.getContext('2d');
    const accent = accents[card.tier];
    const gradient = ctx.createLinearGradient(0,0,900,1420);
    gradient.addColorStop(0,'#334433'); gradient.addColorStop(1,'#101913');
    ctx.fillStyle = gradient; ctx.fillRect(0,0,900,1420);
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.strokeRect(21,21,858,1378);
    ctx.strokeStyle = '#6b7659'; ctx.lineWidth = 1; ctx.strokeRect(31,31,838,1358);
    ctx.fillStyle = accent; ctx.font = 'bold 25px sans-serif';
    ctx.fillText('群像档案   /   GA · '+card.serial+' / '+roster.length,52,77);
    ctx.textAlign = 'right'; ctx.fillText(card.tier,848,77); ctx.textAlign = 'left';
    const factor = Math.max(796/pic.naturalWidth,555/pic.naturalHeight);
    const sourceWidth = 796/factor;
    const sourceHeight = 555/factor;
    ctx.drawImage(pic,(pic.naturalWidth-sourceWidth)/2,(pic.naturalHeight-sourceHeight)/2,sourceWidth,sourceHeight,52,103,796,555);
    const overlay = ctx.createLinearGradient(0,380,0,658);
    overlay.addColorStop(0,'#10191300'); overlay.addColorStop(1,'#0c160edd');
    ctx.fillStyle = overlay; ctx.fillRect(52,380,796,278);
    ctx.fillStyle = accent; ctx.font = 'bold 24px sans-serif'; ctx.fillText(card.role,71,540);
    ctx.fillStyle = '#f6f1e3'; ctx.font = 'bold 69px serif'; ctx.fillText(card.name,68,608);
    ctx.font = '23px sans-serif'; ctx.fillText('「'+card.quote+'」',72,641,745);
    ctx.fillStyle = accent; ctx.font = 'bold 25px sans-serif';
    ctx.fillText('人物小传',52,710);
    ctx.textAlign = 'right';
    ctx.fillText(score(card)+' 分 · 本辑第 '+ranking(card,score).rank+' 名',848,710);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eae9d3'; ctx.font = '23px sans-serif';
    let y = wrapCanvas(ctx,card.born+' 年出生 · '+card.place+' · '+card.sex+' · '+snapshotYear(card)+' 年 / '+card.era,52,744,796,31);
    y = wrapCanvas(ctx,card.story,52,y+7,796,33);
    ctx.strokeStyle = '#798663'; ctx.beginPath(); ctx.moveTo(52,y+4);ctx.lineTo(848,y+4);ctx.stroke();
    y += 36;
    ctx.fillStyle = accent; ctx.font = 'bold 22px sans-serif';
    ctx.fillText('抽中时 '+duration(card.age),52,y);
    ctx.fillText('还能活 '+duration(card.lifespan-card.age),318,y);
    ctx.fillText('总寿命 '+duration(card.lifespan),584,y);
    ctx.fillStyle = '#627456';ctx.fillRect(52,y+13,796,5);
    ctx.fillStyle = accent;ctx.fillRect(52,y+13,796*card.age/card.lifespan,5);
    y += 55;
    ctx.fillText('此刻的愿望',52,y);
    ctx.fillStyle = '#f6eed7'; ctx.font = '24px sans-serif';
    y = wrapCanvas(ctx,'「'+card.wish+'」',52,y+36,796,34);
    ctx.fillStyle = accent; ctx.font = 'bold 22px sans-serif';
    ctx.fillText('六维属性',52,y+15);
    radar(ctx,737,y+100,72,card.values,accent);
    ctx.fillStyle = '#eae9d3';ctx.font = '22px sans-serif';
    stats.forEach((label,index) => {
      ctx.fillText(label+' '+card.values[index]+' '+rarityAt(card.values[index]),52+(index%3)*178,y+55+Math.floor(index/3)*36);
    });
    ctx.fillStyle = accent; ctx.font = 'bold 22px sans-serif';
    ctx.fillText('天赋',52,y+145);
    ctx.fillStyle = '#eae9d3'; ctx.font = '21px sans-serif';
    wrapCanvas(ctx,card.talents.map((talent,index)=>talentTier(card,index)+' '+talent).join(' / '),52,y+174,796,28);
    ctx.fillStyle = '#bfc8a7';ctx.font = '18px sans-serif';
    ctx.fillText('群友同人档案 · 生平与数值均为虚构',52,1366);
    const file = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
    if (!file) throw new Error('Could not generate PNG');
    const href = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = href; link.download = '群像档案-'+card.serial+'-'+card.name+'.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  } catch {
    say('卡图暂时无法保存');
  }
}

function readHash() {
  const match = /^#card-(\d{2})$/.exec(location.hash);
  const card = match && byId(match[1]);
  if (card) details(card);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button, .brand');
  if (!button || button.disabled) return;
  if (button.dataset.view || button.classList.contains('brand')) {
    event.preventDefault();
    if (opening) return;
    view = button.dataset.view || 'home';
    render();
    if (!button.closest('.nav') && !button.classList.contains('brand')) main.focus();
    return;
  }
  const {action, id, count} = button.dataset;
  const card = byId(id);
  switch (action) {
    case 'draw': draw(Number(count)); break;
    case 'theme': draw(1,Number(id)); break;
    case 'flip': flip(); break;
    case 'next-flip':
    case 'last-pack': reveal(); break;
    case 'reveal-all':
      state.latestFlipped = state.latest.length; save(); results(); break;
    case 'sound':
      state.sound = !state.sound; save(); render();
      document.querySelector('.sound-btn').focus();
      playSound('flip','R'); break;
    case 'chest': {
      const reward = chestReward();
      if (!reward) break;
      state.levelClaimed = currentLevel(); state.tickets += reward;
      save(); render(); say('升级宝箱开出 '+reward+' 包'); break;
    }
    case 'card': details(card); break;
    case 'rank': showRanking(card,button.dataset.metric); break;
    case 'talent': talentDetails(card,Number(button.dataset.metric)); break;
    case 'results': results(); break;
    case 'history': history(); break;
    case 'history-entry': historyEntry(Number(id)); break;
    case 'mission': showMission(); break;
    case 'mission-pick': {
      const selected = Number(id);
      if (activeMission?.day!==missionDay()||!activeMission.ids.includes(selected)) {
        showMission();
        break;
      }
      if (lineup.includes(selected)) lineup = lineup.filter(item=>item!==selected);
      else if (lineup.length<3) lineup = [...lineup,selected];
      showMission(selected);
      break;
    }
    case 'mission-submit': submitMission(); break;
    case 'close': dialog.close(); break;
    case 'odds':
      openModal('掉率与保底',`<p class="pity-progress">标准包 · 最迟再抽 <b>${15-state.rareDrought}</b> 张出 SSR 或以上，最迟再抽 <b>${80-state.drought}</b> 张出 UR。</p><div class="odds-grid">${tiers.map((tier,i)=>`<div class="tier-${tier}"><b>${tier}</b><span>${odds[i]}%</span></div>`).join('')}</div><ul class="rules"><li>连续 14 抽没出 SSR 或 UR，第 15 抽至少为 SSR。</li><li>连续 79 抽没出 UR，第 80 抽必出 UR。</li><li>保底仅计标准包。主题包按卡种加权，独立抽取。</li><li>标准包、十连和主题包合计每日最多揭出 ${dailyDrawLimit} 张，十连按 10 张计。卡包可以留到第二天。</li><li>重复卡计入图鉴，并额外给 1 枚碎片。</li></ul>`);
      break;
    case 'share': share(card); break;
    case 'export': exportCard(card); break;
    case 'favorite':
      if (!state.counts[id]) break;
      state.favorites = state.favorites.includes(card.id) ? state.favorites.filter(item=>item!==card.id) : [...state.favorites,card.id];
      save(); details(card); render(); dialogContent.querySelector('[data-action="favorite"]').focus();
      break;
    case 'filter':
      filter = button.dataset.filter; render();
      main.querySelector('[aria-pressed="true"]')?.focus();
      break;
    case 'daily':
      if (state.daily === missionDay()) break;
      state.daily = missionDay(); state.tickets+=dailySupply; save(); render(); say('已补给 '+dailySupply+' 包'); break;
    case 'exchange':
      if (state.scraps<3) break;
      state.scraps-=3; state.tickets++; state.spent++; save(); render(); say('已兑换 1 包'); break;
    case 'award': {
      const item = achievements.find(entry=>entry.id===id);
      if (!item || state.claimed.includes(id) || item.value()<item.goal) break;
      state.claimed.push(id); state.tickets+=item.reward; save(); render(); say('已领取 '+item.reward+' 包');
      break;
    }
  }
});

let gesture;
document.addEventListener('pointerdown', event => {
  const pack = event.target.closest('.foil');
  if (!pack || pack.disabled || !event.isPrimary) return;
  gesture = {pack, start:event.clientX, pointer:event.pointerId};
  pack.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove', event => {
  if (gesture?.pointer !== event.pointerId) return;
  gesture.pack.style.setProperty('--pull', Math.max(0,Math.min(100,event.clientX-gesture.start))+'px');
});
document.addEventListener('pointerup', event => {
  if (gesture?.pointer !== event.pointerId) return;
  const {pack,start} = gesture;
  gesture = undefined;
  pack.style.removeProperty('--pull');
  if (event.clientX-start>46) draw(1);
});
document.addEventListener('pointercancel', () => {
  gesture?.pack.style.removeProperty('--pull');
  gesture = undefined;
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  if (returningFocus?.isConnected) returningFocus.focus();
  else main.focus();
  if (/^#card-\d{2}$/.test(location.hash)) history.replaceState(null,'',location.pathname+location.search);
});
window.addEventListener('hashchange', readHash);
document.addEventListener('keydown', event => {
  if (!dialog.open || !dialogContent.querySelector('.reveal')) return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    dialogContent.querySelector('.card-back, .reveal-actions .primary')?.click();
  }
});
function refreshCountdown() {
  const openingDay = main.querySelector('[data-opening-day]');
  const themeButton = main.querySelector('[data-action="theme"]');
  if (!opening && ((openingDay && openingDay.dataset.openingDay!==missionDay()) ||
      (themeButton && Number(themeButton.dataset.id)!==slot()))) {
    render();
    return;
  }
  const time = document.querySelector('#rotation');
  if (time) time.textContent = rotationText();
  const reset = main.querySelector('[data-draw-reset]');
  if (reset) reset.textContent = resetTime();
}
setInterval(refreshCountdown,1000);
window.addEventListener('focus', () => {if (view==='market' && !dialog.open) render();});
render();
readHash();
