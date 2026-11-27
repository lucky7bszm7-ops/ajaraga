/* Куда придёт её ответ. Впиши свой Telegram (без @) и/или номер WhatsApp (цифры, с кодом страны).
   Если оставить пустым, она увидит готовый текст и кнопку «Скопировать текст». */
var CONTACT={
 
};

(function(){
'use strict';
var reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function $(id){return document.getElementById(id);}
function h(tag,props,kids){
  var e=document.createElement(tag);
  if(props){for(var k in props){
    var v=props[k];
    if(k==='class')e.className=v;
    else if(k==='text')e.textContent=v;
    else if(k.slice(0,2)==='on')e.addEventListener(k.slice(2),v);
    else if(v===true)e.setAttribute(k,'');
    else if(v!==false&&v!=null)e.setAttribute(k,v);
  }}
  (kids||[]).forEach(function(c){
    if(c==null||c===false)return;
    e.appendChild(typeof c==='string'?document.createTextNode(c):c);
  });
  return e;
}
function cap1(s){return s.charAt(0).toUpperCase()+s.slice(1);}
function pad(n){return n<10?'0'+n:''+n;}

/* ---------- ready-made plans: two days, a few times each ---------- */
function plans(){
  var now=new Date(),start=now.getHours()<14?0:1,out=[];
  var slots=[[0,'16:30'],[0,'19:00'],[1,'14:00'],[1,'16:30'],[1,'19:00']];
  slots.forEach(function(sl){
    var off=start+sl[0];
    var d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+off);
    var word=off===0?'сегодня':(off===1?'завтра':d.toLocaleDateString('ru-RU',{weekday:'long'}));
    out.push({
      key:'p'+off+sl[1],
      l:cap1(word)+' в '+sl[1],
      c:d.toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'long'}),
      iso:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),
      full:d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}),
      time:sl[1]
    });
  });
  return out;
}
var PLANS=plans();
var PLACES=[
  {k:'park',l:'В парк',c:'',s:'в парк'},
  {k:'streets',l:'По улицам, без маршрута',c:'',s:'по улицам, без маршрута'},
  {k:'surprise',l:'Пусть будет сюрприз',c:'',s:'место — сюрприз'}
];
/* ---------- state ---------- */
var S={view:'ask',status:null,word:null,placeKey:null,place:null,choice:null,day:null,dayLabel:'',time:null,customVal:'',note:''};
var stage=$('stage');

function answerText(){
  var t;
  if(S.status==='yes'){
    t=(S.word||'Да')+'! '+cap1(S.dayLabel)+', '+S.time;
    if(S.place)t+=', '+S.place;
    t+='.';
  }else t='Подумаю.';
  if(S.note&&S.note.trim())t+=' '+S.note.trim();
  return 'Ответ на приглашение погулять: '+t;
}
function ready(){
  if(S.status==null)return false;
  if(S.status==='maybe')return true;
  if(S.choice==null)return false;
  if(S.choice==='custom')return !!(S.day&&S.time);
  return true;
}

/* ---------- the walking dots ---------- */
var track=$('track'),doneP=$('done'),dotA=$('dotA'),dotB=$('dotB');
var Lp=track.getTotalLength();
doneP.style.strokeDasharray=String(Lp);
var cur=0,target=0;
function placeDots(p,t){
  var s=16+p*(Lp-16);
  var pa=track.getPointAtLength(s),pb=track.getPointAtLength(Math.max(0,s-15));
  var ba=reduce?0:Math.sin(t*1.7)*0.9,bb=reduce?0:Math.sin(t*1.7+1.1)*0.9;
  dotA.setAttribute('cx',pa.x.toFixed(2));dotA.setAttribute('cy',(pa.y+ba).toFixed(2));
  dotB.setAttribute('cx',pb.x.toFixed(2));dotB.setAttribute('cy',(pb.y+bb).toFixed(2));
  doneP.style.strokeDashoffset=String(Lp-s);
}
function progress(){
  if(S.view==='done')return S.status==='yes'?1:0.1;
  if(S.status==null)return 0;
  if(S.status==='maybe')return 0.1;
  return S.choice==null?0.3:0.6;
}
var last=0;
function tick(now){
  var dt=Math.min(0.05,(now-(last||now))/1000);
  last=now;
  cur+=(target-cur)*Math.min(1,dt*2.6);
  if(Math.abs(target-cur)<0.0005)cur=target;
  placeDots(cur,now/1000);
  window.requestAnimationFrame(tick);
}
function setTarget(snap){
  target=progress();
  if(snap||reduce){cur=target;placeDots(cur,0);}
}
placeDots(0,0);
if(!reduce)window.requestAnimationFrame(tick);

/* ---------- views ---------- */
function opt(label,cap,on,fn){
  return h('button',{type:'button','class':'opt'+(on?' on':''),'aria-pressed':on?'true':'false',onclick:fn},[
    h('span',{'class':'mark','aria-hidden':'true'}),
    h('span',{'class':'lab',text:label}),
    cap?h('span',{'class':'cap',text:cap}):null
  ]);
}
function refresh(target){
  render(false);
  setTarget(false);
  var el=target?$(target):null;
  if(el&&el.scrollIntoView){try{el.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});}catch(e){}}
}
function chooseAnswer(status,word){
  var was=S.status;
  S.status=status;S.word=word;
  if(status==='maybe'){S.choice=null;S.day=null;S.dayLabel='';S.time=null;S.placeKey=null;S.place=null;}
  refresh(status==='yes'?(was!=='yes'?'when':null):'sendbtn');
}
function choosePlan(key,plan){
  var wasNone=S.choice==null;
  S.choice=key;
  if(plan){S.day=plan.iso;S.dayLabel=plan.full;S.time=plan.time;}
  else applyCustom(S.customVal);
  refresh(wasNone?'where':null);
}
function applyCustom(v){
  S.customVal=v||'';
  if(v&&v.length>=16){
    var y=+v.slice(0,4),m=+v.slice(5,7),d=+v.slice(8,10);
    S.day=v.slice(0,10);
    S.dayLabel=new Date(y,m-1,d).toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
    S.time=v.slice(11,16);
  }else{S.day=null;S.dayLabel='';S.time=null;}
}
function viewAsk(){
  var kids=[
    h('h1',{'class':'q',text:'Пойдёшь гулять?'}),
    h('p',{'class':'sub',text:'Без повода. Просто хочется пройтись.'}),
    h('div',{'class':'opts',role:'group','aria-label':'Ответ'},[
      opt('Да','',S.word==='Да',function(){chooseAnswer('yes','Да');}),
      opt('Конечно','',S.word==='Конечно',function(){chooseAnswer('yes','Конечно');}),
      opt('Подумаю','',S.word==='Подумаю',function(){chooseAnswer('maybe','Подумаю');})
    ])
  ];
  var btn=null;
  if(S.status==='yes'){
    var rows=PLANS.map(function(p){
      return opt(p.l,p.c,S.choice===p.key,function(){choosePlan(p.key,p);});
    });
    rows.push(opt('Другое время','своё',S.choice==='custom',function(){choosePlan('custom');}));
    kids.push(h('p',{'class':'when',id:'when',text:'Когда тебе удобно?'}));
    kids.push(h('div',{'class':'opts',role:'group','aria-label':'Когда'},rows));
    if(S.choice==='custom'){
      var inp=h('input',{type:'datetime-local',id:'cdt','aria-label':'День и время',value:S.customVal||'',oninput:function(e){applyCustom(e.target.value);btn.disabled=!ready();}});
      kids.push(h('div',{'class':'custom'},[h('label',{'class':'field',for:'cdt'},[h('span',{text:'День и время'}),inp])]));
    }
    if(S.choice!=null){
      var prow=PLACES.map(function(p){
        return opt(p.l,p.c,S.placeKey===p.k,function(){
          if(S.placeKey===p.k){S.placeKey=null;S.place=null;}else{S.placeKey=p.k;S.place=p.s;}
          refresh(null);
        });
      });
      kids.push(h('p',{'class':'when',id:'where',text:'Куда?'}));
      kids.push(h('div',{'class':'opts',role:'group','aria-label':'Куда'},prow));
    }
  }
  if(S.status!=null){
    btn=h('button',{type:'button','class':'primary',id:'sendbtn',disabled:!ready(),onclick:function(){send();}},['Отправить ответ']);
    var extra=[];
    var note=h('textarea',{id:'note',rows:'2',maxlength:'400',placeholder:'Пара слов, если хочется',oninput:function(e){S.note=e.target.value;}});
    note.value=S.note||'';
    extra.push(h('label',{'class':'field gap',for:'note'},[h('span',{text:'От тебя, по желанию'}),note]));
    extra.push(btn);
    kids.push(h('div',{'class':'after'},extra));
  }
  return kids;
}
function contactLinks(){
  var text=encodeURIComponent(answerText()),out=[];
  if(CONTACT.telegram)out.push({label:'Отправить в Telegram',href:'https://t.me/'+CONTACT.telegram.replace(/^@/,'')+'?text='+text});
  if(CONTACT.whatsapp)out.push({label:'Отправить в WhatsApp',href:'https://wa.me/'+CONTACT.whatsapp.replace(/\D/g,'')+'?text='+text});
  return out;
}
function viewDone(){
  var t=S.status==='yes'?'Договорились.':'Хорошо, подумай.';
  var sub=S.status==='yes'?'':'';
  var kids=[h('h1',{'class':'q',text:t}),h('p',{'class':'sub',text:sub})];
  if(S.status==='yes'&&S.dayLabel){
    kids.push(h('div',{'class':'ticket'},[h('p',{text:cap1(S.dayLabel)}),h('p',{text:S.time||''}),S.place?h('p',{'class':'small',text:cap1(S.place)}):null]));
  }
  var ta=h('textarea',{id:'fb',rows:'4',readonly:true,'aria-label':'Текст ответа'});
  ta.value=answerText();
  var cb=h('button',{type:'button','class':'primary alt',onclick:function(){
    function manual(){ta.focus();ta.select();cb.textContent='Выделено, скопируй вручную';}
    try{
    }catch(e){manual();}
  }},['Хорошо']);
  var btns=contactLinks().map(function(l,i){
    return h('a',{'class':'primary'+(i?' alt':''),href:l.href,target:'_blank',rel:'noopener',text:l.label});
  });
  btns.push(cb);
  kids.push(h('div',{'class':'fb'},[ta,h('div',{'class':'btns'},btns)]));
  kids.push(h('button',{type:'button','class':'link',onclick:function(){S.view='ask';render(true);setTarget(false);}},['Изменить ответ']));
  return kids;
}
var VIEWS={ask:viewAsk,done:viewDone};
function render(animate){
  var wrap=h('div',{'class':animate?'step':''},VIEWS[S.view]());
  stage.textContent='';
  stage.appendChild(wrap);
}
function go(view,quiet){
  S.view=view;
  render(!quiet);
  setTarget(!!quiet);
  if(!quiet){
    var hd=stage.querySelector('h1');
    if(hd){hd.tabIndex=-1;try{hd.focus({preventScroll:true});}catch(e){}}
  }
}

/* ---------- sending ---------- */
function send(){
  if(!ready())return;
  var links=contactLinks();
  go('done');
  if(links.length){try{window.open(links[0].href,'_blank','noopener');}catch(e){}}
}

/* ---------- boot ---------- */
render(false);
setTarget(true);
})();

