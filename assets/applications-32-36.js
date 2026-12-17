(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => [...root.querySelectorAll(s)];
  function setup(id, render) {
    const block = $('#demo-' + id);
    const buttons = all('.choices button', block);
    function select(i) {
      buttons.forEach((button, k) => button.setAttribute('aria-pressed', k === i));
      $('output',block).textContent = render(i,block);
    }
    buttons.forEach((button,i) => button.addEventListener('click', () => select(i)));
    select(0);
  }
  // × 希望得分最高，○ 希望 × 的得分最低。只在出现三连或棋盘填满时计分。
  const game = $('#demo-tree');
  const origin = 'OO.XXO.X.';
  const places = ['左上','上中','右上','中左','正中','中右','左下','下中','右下'];
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const free = b => Array.from(b, (v,i)=>v==='.'?i:-1).filter(i=>i>=0);
  const move = (b,i,v) => b.slice(0,i)+v+b.slice(i+1);
  const win = b => lines.find(row=>b[row[0]]!=='.' && row.every(i=>b[i]===b[row[0]]));
  function evaluate(b,turn,alpha=-Infinity,beta=Infinity) {
    const line=win(b);
    if(line)return b[line[0]]==='X'?1:-1;
    if(!b.includes('.'))return 0;
    const max=turn==='X';
    let value=max?-Infinity:Infinity;
    for(const i of free(b)){
      const score=evaluate(move(b,i,turn),max?'O':'X',alpha,beta);
      value=max?Math.max(value,score):Math.min(value,score);
      if(max)alpha=Math.max(alpha,value);
      else beta=Math.min(beta,value);
      if(beta<=alpha)break;
    }
    return value;
  }
  // 对照表列出全部结果，学生也可以让电脑尝试次优回应。
  function replies(first) {
    const b=move(origin,first,'X');
    return free(b).map(at=>({at,score:evaluate(move(b,at,'O'),'X')})).sort((a,b)=>a.score-b.score);
  }
  const scores=['输','平','赢'];
  const trText=(r)=>places[r.at]+'，'+(r.score===0?'平局':'你'+scores[r.score+1]);
  const tableBody=$('.grid-table tbody');
  let best=-Infinity;
  for(const i of free(origin)) {
    const [a,b]=replies(i);
    const row=tableBody.insertRow();
    const skip=a.score<=best;
    for(const label of [places[i],trText(a),trText(b)+(skip?'（可跳过）':''),['−1','0','+1'][a.score+1]])row.insertCell().textContent=label;
    if(skip)row.cells[2].className='omitted';
    best=Math.max(best,a.score);
  }
  const grid=$('.xo-board',game), info=$('.grid-who',game), options=$('.grid-options',game), report=$('output',game);
  const squares=Array.from(origin,(_,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.addEventListener('click',()=>{
      if(first===null){ first=i; choice=0; }
      else complete=true;
      renderGame();
    });
    grid.append(button);
    return button;
  });
  let first=null, choice=0, complete=false;
  function renderGame(){
    let board=origin,answer=null,last=null;
    options.replaceChildren();
    if(first===null){
      info.innerHTML='<h3>轮到你了</h3><p>三个空格都能下。点一个空格，电脑会接着走。</p>';
      report.textContent='先看一眼顶行和底行。如果双方都想连成三个，谁能更快一步？';
    }else{
      const list=replies(first);
      answer=list[choice].at;
      board=move(move(origin,first,'X'),answer,'O');
      if(complete && !win(board)){
        last=free(board)[0];
        board=move(board,last,'X');
      }
      info.innerHTML='<h3>你走了'+places[first]+'</h3><p>换个回应看结果</p>';
      list.forEach(({at},k)=>{
        const button=document.createElement('button');
        button.type='button';
        button.textContent='○ 走'+places[at]+(k?'':' · 最佳');
        button.setAttribute('aria-pressed',String(choice===k));
        button.addEventListener('click',()=>{choice=k;complete=false;renderGame();});
        options.append(button);
      });
    }
    const line=win(board);
    squares.forEach((cell,i)=>{
      const value=board[i];
      const active=value==='.' && !line;
      cell.disabled=!active;
      cell.className=(value==='.'?'empty':value)+(line?.includes(i)?' triple':'')+(i===first||i===answer||i===last?' recent':'');
      cell.textContent=active?places[i]:'';
      cell.setAttribute('aria-label',places[i]+(active?'，点击落子':value==='.'?'，空格':value==='X'?'，你的叉':'，电脑的圈')+(line?.includes(i)?'，三连':''));
    });
    if(first===null)return;
    if(line){
      report.textContent=board[line[0]]==='O'
        ? '电脑赢了。你走'+places[first]+'，电脑在右上落子，顶行三个 ○ 连成一线。试试它的另一种回应。'
        : '你赢了！电脑漏挡了斜线。右上、正中、左下连成了三个 ×。';
    }else if(complete){
      report.textContent='平局。最后一步落在'+places[last]+'，九格已满，双方都没能连成三个。'+(first===2?'你挡住了横线，电脑也挡住了斜线。':'电脑错过了在右上直接获胜的机会。');
    }else{
      const remaining=free(board)[0];
      report.textContent='你下'+places[first]+'，电脑下'+places[answer]+'。现在只剩'+places[remaining]+'。点一下这个空格，看看是你赢还是平局。';
    }
  }
  $('.grid-reset',game).addEventListener('click',()=>{first=null;choice=0;complete=false;renderGame()});
  renderGame();

  // 第 147 页的图与对弈共用棋盘和判胜函数。每个节点只比父节点多一手。
  const treeDialog = $('#xo-tree-view');
  const treeSvg = $('.xt-map',treeDialog);
  const rootGame = $('#v9-game-ppt-2');
  const switchers = all('.xt-switch button',treeDialog);
  const moveWords = {2:'右上',6:'左下',8:'右下'};
  const ink='#203e42', teal='#007874', rust='#b54b27', muted='#506c71', normal='#94aba9';
  const pointName=n=>['−1','0','+1'][n+1];
  const resultName=n=>['你输','平局','你赢'][n+1];
  const Xpos=[374,812,1250];
  const childX=(k,j)=>Xpos[k]+(j===0?-99:99);
  const records = new Map();
  const branches = [];
  const skipped = new Set();
  const boardValue = (board,p) => evaluate(board,p.length%2?'O':'X');
  function addNode(path,board,x,y,size){
    const n={path,board,x,y,size,score:boardValue(board,path),line:win(board)};
    records.set(path,n);
    if(path.length) branches.push({a:records.get(path.slice(0,-1)),b:n});
    return n;
  }
  addNode('',origin,812,72,112);
  let guaranteed=-Infinity;
  free(origin).forEach((at,k)=>{
    const b = move(origin,at,'X');
    const parent = addNode(String(at),b,Xpos[k],246,108);
    let minimum=Infinity;
    // 与教材表格一致，按右上、左下、右下的顺序查看仍然空着的格子。
    free(b).forEach((r,j)=>{
      const path=String(at)+r;
      const reply=move(b,r,'O');
      if(minimum<=guaranteed)skipped.add(path);
      const node=addNode(path,reply,childX(k,j),428,104);
      minimum=Math.min(minimum,node.score);
      if(!node.line && reply.includes('.')){
        const end=free(reply)[0];
        addNode(path+end,move(reply,end,'X'),node.x,606,104);
      }
    });
    guaranteed=Math.max(guaranteed,parent.score);
  });
  const optimal = [...records.values()].filter(n=>n.path.length===1).sort((a,b)=>b.score-a.score)[0];
  const finishPath=p=>[...records.keys()].filter(key=>key.startsWith(p)).pop();
  const principal=finishPath(optimal.path+replies(Number(optimal.path))[0].at);
  const textAt=(x,y,str,size=22,color=ink,weight=500,anchor='middle')=>
    '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+str+'</text>';
  const stroke=(d,color,width,dash='')=>
    '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
  const rect=(x,y,w,h,fill,r=0,edge='none',sw=0)=>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+sw+'"/>';
  function markXO(x,y,player,r=10){
    if(player==='X')return stroke('M'+(x-r)+' '+(y-r)+'l'+(2*r)+' '+(2*r)+'m0 '+(-2*r)+'l'+(-2*r)+' '+(2*r),teal,4.2);
    return '<circle cx="'+x+'" cy="'+y+'" r="'+(r*1.14)+'" fill="none" stroke="'+rust+'" stroke-width="4.2"/>';
  }
  function smallBoard(n,active) {
    const unit=n.size/3, x=n.x-n.size/2, y=n.y-n.size/2;
    const pos=i=>[x+(i%3+.5)*unit,y+(Math.floor(i/3)+.5)*unit];
    let res=rect(x-3,y-3,n.size+6,n.size+6,'#fff',7,active?teal:'#b8cdcb',active?3.8:1.8);
    if(n.path){
      const i=Number(n.path.slice(-1)),[a,b]=pos(i);
      res+=rect(a-unit/2,b-unit/2,unit,unit,n.board[i]==='X'?'#b5e6db':'#ffd4b8',3);
    }
    for(const i of [1,2]){
      res+=stroke('M'+(x+i*unit)+' '+y+'v'+n.size+'M'+x+' '+(y+i*unit)+'h'+n.size,'#b4c8c7',1.6);
    }
    Array.from(n.board).forEach((p,i)=>{if(p!=='.')res+=markXO(...pos(i),p,unit*.249);});
    if(n.line){
      const [a,b]=pos(n.line[0]),[c,d]=pos(n.line[2]);
      const sx=(c-a)*.174, sy=(d-b)*.174;
      res+=stroke('M'+(a-sx)+' '+(b-sy)+'L'+(c+sx)+' '+(d+sy),n.score===1?teal:rust,3.8);
    }
    return res;
  }
  function outcome(n){
    const color=[rust,'#225987',teal][n.score+1];
    const fill=['#fceae2','#e4effa','#dbf2eb'][n.score+1];
    const y=n.line && n.path.length===2?516:695;
    let out=rect(n.x-71,y-22,142,43,fill,8)+textAt(n.x,y+8,resultName(n.score)+'　'+pointName(n.score),23,color,700);
    if(n.path.length===2)out+=textAt(n.x,y+55,'顶行已连成三个',20,muted,500)+textAt(n.x,y+84,'对局结束',20,muted,500);
    return out;
  }
  function drawEdge(a,b,chosen,skip) {
    const y=a.y+a.size/2+5, end=b.y-b.size/2-11;
    const mid=(y+end)/2, color=skip?'#a39e97':chosen?teal:normal;
    const sign=Math.sign(b.x-a.x), bend=sign*11;
    const d=a.x===b.x?'M'+a.x+' '+y+'V'+end:
        'M'+a.x+' '+y+'V'+(mid-11)+'q0 11 '+bend+' 11H'+(b.x-bend)+'q'+bend+' 0 '+bend+' 11V'+end;
    return stroke(d,color,chosen?5:2.7,skip?'7 7':'')+
        '<path d="M'+(b.x-7)+' '+(end-4)+'h14l-7 11z" fill="'+color+'"/>';
  }
  function rowHeading(y,head,sub,player){
    let part=textAt(80,y+4,head,24,ink,650)+textAt(80,y+35,sub,19,muted);
    if(player)part+=markXO(80,y-37,player,11);
    return part;
  }
  function drawNode(n,chosen,skip){
    const p=n.path, len=p.length;
    const moveLabel=moveWords[p.slice(-1)];
    let tag=smallBoard(n,chosen);
    if(len===1) {
      tag+=textAt(n.x-112,n.y+8,moveLabel,25,teal,650);
      const options=branches.filter(e=>e.a===n).map(e=>pointName(e.b.score));
      tag+=textAt(n.x+77,n.y-4,'最低 '+pointName(n.score),24,ink,700,'start');
      tag+=textAt(n.x+77,n.y+28,options.join(' 和 '),19,muted,500,'start');
    }
    if(len>1){
      tag+=textAt(n.x+65,n.y+7,moveLabel,20,len===2?rust:teal,600,'start');
      if(n.line||!n.board.includes('.'))tag+=outcome(n);
    }
    const description=Array.from(p,(v,i)=>(i===1?'电脑走':'你走')+moveWords[v]).join('，')||'初始局面';
    return '<g data-path="'+p+'" data-board="'+n.board+'" data-score="'+n.score+'" tabindex="0" role="button" aria-label="'+description+'，局面分值 '+pointName(n.score)+'"'+
      (skip?' opacity=".28"':'')+'>'+tag+'</g>';
  }
  function userLine(){
    if(first===null)return '';
    const pair=String(first)+replies(first)[choice].at;
    return complete?finishPath(pair):pair;
  }
  let treeMode='all', trace=principal;
  // 窄屏把落点写到棋盘下方，同一行仍然能对照六种回应。
  const smallScreen=matchMedia('(max-width: 720px) and (orientation:portrait)');
  function compactTree(onPath,pruned,cut){
    const mini=new Map();
    for(const [p,n] of records){
      const k=free(origin).indexOf(Number(p[0]));
      const j=p.length>1?free(records.get(p[0]).board).indexOf(Number(p[1])):0;
      mini.set(p,{...n,x:p.length>1?50+200*k+100*j:p?100+200*k:300,
        y:[78,262,495,686][p.length],size:[110,100,76,76][p.length]});
    }
    let art=markXO(42,53,'X',12)+textAt(70,62,'你',26,ink,650,'start')
      +markXO(42,102,'O',12)+textAt(70,111,'电脑',26,ink,650,'start')
      +textAt(478,64,'先走右上',27,teal,700)+textAt(478,109,'可保平局',26,ink,600);
    for(const {a,b} of [...branches].sort((i,j)=>Number(onPath(i.b))-Number(onPath(j.b)))){
      const from=mini.get(a.path),to=mini.get(b.path);
      const delta=[0,77,47][a.path.length];
      art+=drawEdge({...from,y:from.y+delta},to,onPath(b),pruned(b));
    }
    for(const [p,n] of mini){
      const len=p.length, end=n.line||!n.board.includes('.');
      let label=smallBoard(n,onPath(n));
      if(len===1) {
        label+=textAt(n.x,n.y+87,'× '+moveWords[p],27,teal,700);
        label+=textAt(n.x,n.y+122,'最低 '+pointName(n.score),25,ink,550);
      }else if(len>1){
        label+=textAt(n.x,n.y+76,(len===2?'○ ':'× ')+moveWords[p.slice(-1)],23,len===2?rust:teal,650);
      }
      if(end) {
        const color=n.score===1?teal:n.score===-1?rust:'#225987';
        label+=rect(n.x-47,n.y+94,94,48,n.score===1?'#daf3e9':n.score===-1?'#fce4da':'#e2eefb',7);
        label+=textAt(n.x,n.y+127,scores[n.score+1]+' '+pointName(n.score),26,color,700);
        if(len===2)label+=textAt(n.x,n.y+181,'已结束',22,muted,500);
      }
      art+='<g data-path="'+p+'" data-board="'+n.board+'" data-score="'+n.score+'" tabindex="0" role="button" aria-label="'+
        (Array.from(p,(v,i)=>(i===1?'电脑走':'你走')+moveWords[v]).join('，')||'初始局面')+'，局面分值 '+pointName(n.score)+'"'+
        (pruned(n)?' opacity=".26"':'')+'>'+label+'</g>';
    }
    if(cut)for(const p of skipped){
      const x=mini.get(p).x;
      art+=stroke('M'+(x-11)+' 404l22 22m0 -22l-22 22',rust,5);
      art+=rect(x-46,582,92,42,'#faeae1',7)+textAt(x,611,'跳过',24,rust,650);
    }
    return art;
  }
  smallScreen.addEventListener('change',()=>{
    if(treeDialog.open)renderSearch(treeMode,trace);
  });

  function renderSearch(mode,path='') {
    treeMode=mode;
    trace=mode==='mine'?userLine():mode==='trace'?path:principal;
    const cut=mode==='prune';
    const onPath=n=>trace.startsWith(n.path);
    const pruned=n=>cut&&skipped.has(n.path.slice(0,2));
    let content='<title>井字棋的搜索树</title><desc>从上往下读落子顺序。三种首步各有两种回应。面对最优对手，走右上能保平，另两步会输。</desc>';
    treeSvg.setAttribute('viewBox',smallScreen.matches?'0 0 600 846':'0 0 1480 738');
    if(smallScreen.matches)content+=compactTree(onPath,pruned,cut);
    else {
    content+=rect(0,0,1480,738,'#fff',14);
    content+=rect(0,0,163,738,'#edf4f1',12);
    content+=rowHeading(62,'初始局面','还剩 3 格','')+rowHeading(252,'你先走','3 种选择','X')+rowHeading(435,'电脑回应','每步 2 种','O')+rowHeading(619,'你再走','只剩 1 格','X');
    [158,332,508].forEach(y=>{content+=stroke('M20 '+y+'H143','#b7ceca',1.6);});
    content+=markXO(245,49,'X',11)+textAt(270,57,'你',24,ink,650,'start')+markXO(352,49,'O',11)+textAt(378,57,'电脑',24,ink,650,'start');
    content+=textAt(230,99,'浅色格标出这一步新落的棋子',21,muted,500,'start');
    content+=textAt(974,58,'第一步走右上，可以保平',27,teal,700,'start');
    content+=textAt(974,101,'在 0、−1、−1 中取最大值 0',23,ink,500,'start');
    const sorted=[...branches].sort((a,b)=>Number(onPath(a.b))-Number(onPath(b.b)));
    for(const {a,b} of sorted)content+=drawEdge(a,b,onPath(b),pruned(b));
    for(const n of records.values())content+=drawNode(n,onPath(n),pruned(n));
    if(cut)for(const p of skipped){
      const n=records.get(p);
      content+=stroke('M'+(n.x-10)+' 325l20 20m0 -20l-20 20','#b04426',4.5);
      content+=rect(n.x-56,494,112,41,'#fcece3',7)+textAt(n.x,522,'可跳过',22,rust,650);
    }
    }
    treeSvg.innerHTML=content;
    switchers.forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
      b.hidden=b.dataset.mode==='mine'&&first===null;
    });
    let note='';
    if(cut)note='先算右上，已能保住 0 分。左下和右下都能被电脑一步击败，另两条灰色分支可跳过。只需检查 6 个结局中的 4 个。';
    else if(mode==='all')note='绿线是双方都走出最佳一步的路线。由下往上算，电脑取小，你取大。点击任意棋盘，查看走到这里的过程。';
    else if(!trace)note='从这个棋盘开始。你可以选右上、左下或右下。点击下方任意棋盘，沿绿线看它是怎样走到的。';
    else{
      const here=records.get(trace);
      const walk=Array.from(trace,(v,k)=>(k===1?'电脑走':'你走')+moveWords[v]).join(' → ');
      note=walk+'。';
      if(here.line||!here.board.includes('.'))note+='对局结束，'+resultName(here.score)+'，你的得分为 '+pointName(here.score)+'。';
      else if(trace.length===1)note+='看下面两种回应。电脑选对它更有利的那一步，你的得分就是 '+pointName(here.score)+'。';
      else note+='最后只剩'+moveWords[free(here.board)[0]]+'。填上这一格，'+['你会输','双方打平','你能连成三个'][here.score+1]+'。';
    }
    $('.xt-caption',treeDialog).textContent=note;
  }

  function focusTreePath(e){
    const node=e.target.closest('[data-path]');
    if(!node)return;
    const p=node.dataset.path;
    renderSearch('trace',p);
    if(e.type==='keydown')$('[data-path="'+p+'"]',treeSvg)?.focus({preventScroll:true});
  }
  treeSvg.addEventListener('click',focusTreePath);
  treeSvg.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();focusTreePath(e);}
  });
  switchers.forEach(b=>b.addEventListener('click',()=>{
    renderSearch(b.dataset.mode);
    if(b.dataset.mode!=='prune')scrollToBranch();
  }));
  function scrollToBranch(){
    const scroller=$('.xt-canvas',treeDialog);
    const i=Math.max(0,free(origin).indexOf(Number(trace[0])));
    const center=trace?Xpos[i]:812;
    scroller.scrollLeft=center/1480*treeSvg.clientWidth-scroller.clientWidth/2;
    scroller.scrollTop=0;
  }
  const graphicHash='#v9-game-tree';
  function showSearch(){
    renderSearch(first===null?'all':'mine');
    if(!treeDialog.open)treeDialog.showModal();
    scrollToBranch();
    document.documentElement.classList.add('xt-open');
  }
  $('.xt-launch').addEventListener('click',()=>{
    if(location.hash!==graphicHash)history.replaceState(null,'',graphicHash);
    showSearch();
  });
  $('.xt-exit',treeDialog).addEventListener('click',()=>treeDialog.close());
  treeDialog.addEventListener('click',e=>{if(e.target===treeDialog)treeDialog.close();});
  treeDialog.addEventListener('close',()=>{
    document.documentElement.classList.remove('xt-open');
    if(location.hash===graphicHash)history.replaceState(null,'','#v9-game-ppt-2');
  });


  setup('visits', i => {
    $('#rate').style.width = [50,200/3,100/3][i] + '%';
    $('#fraction').textContent = ['1 / 2','2 / 3','1 / 3'][i];
    return ['甲的胜率暂为 60%。乙只有两次记录，胜率暂为 50%。','如果乙第三次获胜，胜率变为 66.7%，暂时超过甲。','如果乙第三次落败，胜率变为 33.3%，低于甲。'][i];
  });
  const postings = {'谷歌':[1,2,3,4,5], '创始人':[3], '之父':[1,2,4,5], '社交':[5], '网站':[5], '项目':[4]};
  setup('query', (i,block) => {
    const terms = [['谷歌','创始人'],['谷歌','之父'],['社交','网站','项目']][i];
    const body = $('tbody',block);
    const docIds = [1,2,3,4,5];
    const hits = docIds.filter(id => terms.every(t=>postings[t].includes(id)));
    body.replaceChildren();
    for(const term of [...terms,'交集']) {
      const tr = body.insertRow();
      const th = document.createElement('th');
      th.scope = 'row'; th.textContent = term; tr.append(th);
      docIds.forEach(id => {
        const cell = tr.insertCell();
        const last = term === '交集';
        const match = (last ? hits : postings[term]).includes(id);
        cell.textContent = match ? (last ? '保留' : '●') : '—';
        if(match) cell.className = last ? 'kept' : 'hit';
        cell.setAttribute('aria-label',last ? (match?'保留':'排除') : (match?'出现':'未出现'));
      });
    }
    return hits.length ? '圆点表示出现过这个词。每行都有圆点的列是文档 ' + hits.join('、') + '。' : '没有一列同时有三个圆点。三个词都有记录，但交集为空。';
  });
  setup('rank', (i,block) => {
    const items = [[3,0],[1,2]];
    if(i===1) items.push([0,5]);
    const mean = [0,1].map(axis=>items.reduce((s,v)=>s+v[axis],0)/items.length);
    const num = v => Number.isInteger(v) ? String(v) : v.toFixed(2);
    $('.rank-history',block).textContent = (i===1?'外套、休闲裤、运动服 (0, 5)':'外套、休闲裤') + ' → 用户向量 ' + (i===1?'(4/3, 7/3)':'(2, 1)');
    all('.rates>div',block).forEach((r,k) => {
      $('i',r).style.width = mean[k]/3*100+'%';
      $('em',r).textContent = num(mean[k]) + ' 分';
    });
    return ['皮鞋暂时领先。这里的分数用于排序，不能当成购买概率。','运动服的第二个数较大，把平均值推向运动一侧。球鞋排到了第一。','去掉替朋友买的运动服，皮鞋又排到了第一。'][i];
  });
  const dialog = $('#app-zoom');
  const display = $('.enlarged',dialog);
  document.addEventListener('click',e=>{
    const trigger = e.target.closest('.app-lesson .zoom');
    if(!trigger) return;
    const media = trigger.firstElementChild;
    const copy = media.cloneNode(true);
    if(copy.matches('img')) copy.loading='eager';
    display.replaceChildren(copy);
    $(':scope>p',dialog).textContent = $('figcaption',trigger.parentElement).textContent;
    dialog.showModal();
  });
  $('.close',dialog).onclick = () => dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close();});
  dialog.addEventListener('close',()=>display.replaceChildren());
  for(const d of all('.app-lesson .task details')) {
    d.addEventListener('toggle', () => {
      if (!d.matches(':focus-within')) return;
      if (d.open) {
        d.closest('.study').scrollIntoView({block:'nearest'});
      } else {
        const page = d.closest('section');
        if(page.offsetHeight<=innerHeight) page.scrollIntoView({block:'start'});
        else d.closest('.study').scrollIntoView({block:'nearest'});
      }
    });
  }
  // A direct tree link opens over the same board as the in-page button.
  function alignTree() {
    if (location.hash === graphicHash) {
      rootGame.scrollIntoView({block:'start',behavior:'instant'});
      if (!treeDialog.open) showSearch();
    } else if (treeDialog.open) {
      treeDialog.close();
    }
  }
  addEventListener('load', alignTree);
  addEventListener('hashchange', alignTree);
  for (const panel of [treeDialog, dialog]) {
    panel.addEventListener('keydown', event => event.stopPropagation());
  }

  // The deck leaves button key events alone. Restore page turns after a trial or zoom.
  for (const page of all('.app-lesson')) {
    page.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(event.key)) return;
      if (event.target.closest('audio,input,select,textarea,[contenteditable]')) return;
      const {top, bottom} = page.getBoundingClientRect();
      if ((event.key === 'PageDown' && bottom > innerHeight + 2) ||
          (event.key === 'PageUp' && top < -2)) {
        // Let the browser scroll through a long answer before turning the page.
        event.stopPropagation();
        return;
      }
      if (!event.target.closest('button')) return;
      event.preventDefault();
      const forward = event.key === 'ArrowRight' || event.key === 'PageDown';
      page.querySelector(forward ? 'footer .course-next' : 'footer .course-prev').click();
    });
  }
})();

document.querySelectorAll('.app-lesson .compare').forEach(block=>{
  const buttons = [...block.querySelectorAll('.choices button')];
  const panels = [...block.querySelectorAll('figure')];
  function show(index) {
    panels.forEach((fig,i)=>{fig.hidden = i!==index});
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',index===i));
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>show(i)));
  show(0);
});
