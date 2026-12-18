const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('public/extension/extractors.js', 'utf8');
const id = '444A61EE-5909-441C-99F0-C478F2939DA3';
const future = '2099-09-11T22:40:00Z';
const parent = {gameUUID:id, contenders:[{name:'Colorado Rockies'},{name:'Detroit Tigers'}]};
function market(description = 'Rockies vs Tigers: Total de Hits+Carreras+Errores') {
  return {gameUUID:'099636B3-7F0E-4D70-A107-B02110763E57', parentUUID:id, description,
    contenders:[{name:'Over'},{name:'Under'}], startTime:future,
    lines:{s:1,drvs:{0:{tot:{vp:25.5,hp:25.5,v:102,h:-132,s:1}}}}};
}
async function cris(games, response = {}) {
  const context = vm.createContext({URL, AbortSignal, setTimeout,
    location:{href:'https://be.betcris.do/sportsbook/game/'+id},
    document:{querySelectorAll:()=>[]},
    fetch:async()=>({ok:true,json:async()=>({status:200,games}),...response})});
  vm.runInContext(source, context);
  return JSON.parse(JSON.stringify(await context.scrapeBetcrisDOM()));
}
test('Betcris uses parent teams, never Over/Under', async()=>{
  const result = await cris([parent,market()]);
  assert.equal(result.games.length,1);
  assert.equal(result.games[0].away,'Colorado Rockies');
  assert.equal(result.games[0].home,'Detroit Tigers');
  assert.equal(result.games[0].over_odds,102);
});
test('Betcris rejects hits-only and player props', async()=>{
  const result=await cris([parent,market('Rockies vs Tigers: Total de Hits'),market('Rockies vs Tigers: Hits+Carreras+Carreras Impulsadas')]);
  assert.equal(result.games.length,0);
});
test('Betcris parses complete names when parent is absent',async()=>{
  assert.equal((await cris([market()])).games[0].home,'Tigers');
});
test('Betcris rejects suspended or mismatched lines',async()=>{
  const m=market();m.lines.drvs[0].tot.hp=26.5;
  assert.equal((await cris([parent,m])).games.length,0);
  m.lines.drvs[0].tot.hp=25.5;m.lines.drvs[0].tot.s=0;
  assert.equal((await cris([parent,m])).games.length,0);
});
test('Betcris parses the visible Over Ov / Under Un card', async()=>{
  const context = vm.createContext({URL, AbortSignal, setTimeout,
    location:{href:'https://be.betcris.do/sportsbook/game/x'},
    document:{body:{innerText:'Angels vs Nationals: Total de Hits+Carreras+Errores\nOver Ov 25.5 +104\nUnder Un 25.5 -135'},querySelectorAll:()=>[]},
    fetch:async()=>{throw new Error('API should not be needed')}});
  vm.runInContext(source, context);
  const result = await context.scrapeBetcrisDOM();
  assert.equal(result.games[0].away, 'Angels');
  assert.equal(result.games[0].home, 'Nationals');
  assert.equal(result.games[0].total, 25.5);
  assert.equal(result.games[0].over_odds, 104);
  assert.equal(result.games[0].under_odds, -135);
});
test('Betcris scans the whole league even when the open game already displays HCE', async()=>{
  const otherId = '3FEDA3C6-0491-480D-B361-C12A23D370F6';
  const calls = [];
  const context = vm.createContext({URL, AbortSignal, setTimeout,
    location:{href:'https://be.betcris.do/sportsbook/seclvlcat/AB8B6AA7-2297-44FF-874E-E0F967F11F69/game/'+id},
    document:{body:{innerText:'Rockies vs Tigers: Total de Hits+Carreras+Errores\nOver Ov 25.5 +102\nUnder Un 25.5 -132'},querySelectorAll:()=>[]},
    fetch:async(url, options)=>{
      const params = JSON.parse(options.body).o.BORequestData.BOParameters;
      calls.push({url,params});
      if (url.endsWith('scheduleGetLeagueView')) return {ok:true,json:async()=>({Games:[{gameUUID:id},{gameUUID:otherId}]})};
      const other = params.ParentUUID === otherId;
      const p = other ? {gameUUID:otherId,contenders:[{name:'Los Angeles Angels'},{name:'Washington Nationals'}]} : parent;
      const m = market();m.parentUUID = p.gameUUID;
      return {ok:true,json:async()=>({status:200,games:[p,m]})};
    }});
  vm.runInContext(source,context);
  const result=await context.scrapeBetcrisDOM();
  assert.equal(result.games.length,2);
  assert.equal(result.scannedCount,2);
  assert.equal(calls.filter(c=>c.url.endsWith('scheduleGetLeagueView')).length,1);
  assert.ok(result.games.some(g=>g.away==='Los Angeles Angels'));
});
test('Betcris reports API failure instead of unavailable market',async()=>{
  const result=await cris([],{ok:false,status:403});
  assert.equal(result.games.length,0);assert.match(result.errors[0],/403/);
});
test('BetOnline extracts RHE cards and ignores ordinary totals and live cards',async()=>{
  const text='Today, 6:40 PM\n\n1971 - \n\nColorado Rockies\n\nM. Adams -R\n\n1972 - \n\nDetroit Tigers\n\nF. Valdez -L\n\nTotal\n\nO 25.5\n\n+113\n\nU 25.5\n\n-145';
  const context=vm.createContext({setTimeout,location:{href:'https://www.betonline.ag/sportsbook/baseball/mlb'},
    document:{querySelectorAll:()=>[
      {href:'https://www.betonline.ag/sportsbook/baseball/mlb/game/1',innerText:text.replaceAll('25.5','8')},
      {href:'https://www.betonline.ag/sportsbook/baseball/r+h+e/game/2',innerText:text},
      {href:'https://www.betonline.ag/sportsbook/live/sport/baseball/3',innerText:text}]}});
  vm.runInContext(source,context);const result=await context.scrapeBetonlineDOM();
  assert.equal(result.games.length,1);assert.equal(result.games[0].total,25.5);
  assert.equal(result.games[0].away,'Colorado Rockies');
});
test('saving fails on HTTP errors and API rejection',async()=>{
  const context=vm.createContext({URL,AbortSignal,setTimeout,clearTimeout,importScripts:()=>{},
    chrome:{runtime:{onMessage:{addListener:()=>{}}}},
    fetch:async()=>({ok:false,status:500})});
  vm.runInContext(fs.readFileSync('public/extension/background.js','utf8'),context);
  await assert.rejects(context.saveGames('https://example.test',{}),/500/);
  context.fetch=async()=>({ok:true,json:async()=>({status:'error',message:'Rejected'})});
  await assert.rejects(context.saveGames('https://example.test',{}),/Rejected/);
  assert.equal(context.isBetonlineRheUrl('https://www.betonline.ag/sportsbook/baseball/mlb'),false);
  assert.equal(context.isBetonlineRheUrl('https://www.betonline.ag/sportsbook/baseball/r%2Bh%2Be'),true);
});
