(function(){
  var S=window.SURAH, M=window.SITE;
  var pad=function(n){return String(n).padStart(3,'0')};
  var ayahEls=Array.prototype.slice.call(document.querySelectorAll('.ayah'));
  if(!ayahEls.length) return;

  /* ---------- settings ---------- */
  var reciterId=QS.get('q_reciter','alafasy');
  var tafsirId=QS.get('q_tafsir','muyassar');
  function reciter(){return M.reciters.filter(function(r){return r.id===reciterId})[0]||M.reciters[0]}
  var FONT=[1.5,1.75,2.0], FLABEL=['عادي','كبير','أكبر'];
  var fsz=QS.get('q_font',0)||0;
  function applyFont(){document.documentElement.style.setProperty('--qfs',FONT[fsz]+'rem');var b=document.getElementById('fsBtn');if(b)b.title='حجم الخط: '+FLABEL[fsz];}
  applyFont();
  var fsBtn=document.getElementById('fsBtn');
  if(fsBtn) fsBtn.addEventListener('click',function(){fsz=(fsz+1)%3;QS.set('q_font',fsz);applyFont();toast('حجم الخط: '+FLABEL[fsz]);});

  /* ---------- sheets ---------- */
  var scrim=document.getElementById('scrim');
  function openSheet(el){closeSheets();el.classList.add('on');scrim.classList.add('on');document.body.style.overflow='hidden';}
  function closeSheets(){document.querySelectorAll('.sheet.on').forEach(function(s){s.classList.remove('on')});if(scrim)scrim.classList.remove('on');document.body.style.overflow='';}
  if(scrim)scrim.addEventListener('click',closeSheets);
  document.querySelectorAll('[data-close]').forEach(function(b){b.addEventListener('click',closeSheets)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeSheets()});

  /* ---------- selection ---------- */
  var sel=null;
  function select(el){
    if(sel)sel.classList.remove('sel');
    sel=el; el.classList.add('sel');
    saveLast(+el.dataset.a);
  }
  ayahEls.forEach(function(el){
    el.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}});
    el.addEventListener('click',function(){
      select(el);
      var n=+el.dataset.a;
      document.getElementById('actRef').textContent='سورة '+S.name+' · الآية '+QS.ar(n);
      openSheet(document.getElementById('actSheet'));
    });
  });

  /* ---------- last read + bookmark ---------- */
  var saveTimer=null;
  function saveLast(a){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(function(){QS.set('q_last',{s:S.n,a:a,t:Date.now()})},600);
  }
  function marks(){return QS.get('q_marks',[])}
  function isMarked(a){return marks().some(function(m){return m.s===S.n&&m.a===a})}
  function toggleMark(a){
    var m=marks();
    var i=m.findIndex(function(x){return x.s===S.n&&x.a===a});
    if(i>-1){m.splice(i,1);toast('اتشالت العلامة');}else{m.push({s:S.n,a:a,t:Date.now()});toast('اتحفظت علامة عند الآية '+QS.ar(a));}
    QS.set('q_marks',m);
  }
  if('IntersectionObserver' in window){
    var seen={};
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting) seen[e.target.dataset.a]=e.intersectionRatio;
        else delete seen[e.target.dataset.a];
      });
      var keys=Object.keys(seen);
      if(keys.length){keys.sort(function(a,b){return +a-+b});saveLast(+keys[0]);}
    },{threshold:[0.3,0.6,1]});
    ayahEls.forEach(function(el){io.observe(el)});
  }

  /* ---------- audio ---------- */
  var audio=new Audio(); audio.preload='none';
  var cur=null, repeat=false, full=false;
  var player=document.getElementById('player');
  var pPlay=document.getElementById('pPlay'), pTitle=document.getElementById('pTitle'),
      pSub=document.getElementById('pSub'), bar=document.querySelector('.progress i'),
      pRepeat=document.getElementById('pRepeat'), pFull=document.getElementById('pFull');
  function ayahUrl(a){return 'https://everyayah.com/data/'+reciter().ayah+'/'+pad(S.n)+pad(a)+'.mp3'}
  function fullUrl(){var r=reciter();return r.full?r.full.server+pad(S.n)+'.mp3':null}
  function setIcon(playing){
    pPlay.innerHTML=playing
      ?'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
      :'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>';
  }
  function showPlayer(){
    player.classList.add('on');document.body.classList.add('has-player');
    pTitle.textContent='سورة '+S.name;
    pSub.textContent=reciter().name;
  }
  function highlight(a){
    ayahEls.forEach(function(el){el.classList.toggle('playing',+el.dataset.a===a)});
  }
  /* ---------- word by word: data, popover, timed highlight ---------- */
  var wdata=null,wload=null,timings=null,tload=null,win=null,pendingSeek=null;
  function loadWords(){
    if(wdata)return Promise.resolve(wdata);
    if(wload)return wload;
    wload=fetch('../data/words/'+pad(S.n)+'.json?v=14').then(function(r){
      if(!r.ok)throw new Error(r.status);return r.json();
    }).then(function(d){wdata=d||{};return wdata}).catch(function(){wdata=null;wload=null;return {}});
    return wload;
  }
  function loadTiming(){
    if(timings)return Promise.resolve(timings);
    if(tload)return tload;
    tload=fetch('../data/timing/'+pad(S.n)+'.json?v=14').then(function(r){
      if(!r.ok)throw new Error(r.status);return r.json();
    }).then(function(d){timings=d||{};return timings}).catch(function(){timings=null;tload=null;return {}});
    return tload;
  }
  var mdata=null, mload=null;
  function loadMeanings(){
    if(mdata)return Promise.resolve(mdata);
    if(mload)return mload;
    mload=fetch('../data/meanings/'+pad(S.n)+'.json?v=14').then(function(r){
      if(!r.ok)throw new Error(r.status);return r.json();
    }).then(function(d){mdata=d||{};return mdata}).catch(function(){mdata=null;mload=null;return {}});
    return mload;
  }
  var wcard=document.getElementById('wcard');
  if(!wcard){
    wcard=document.createElement('div');wcard.id='wcard';
    wcard.innerHTML='<div class="wh"><span class="ww"></span><button class="wx" aria-label="إغلاق">✕</button></div><div class="wb"></div>';
    document.body.appendChild(wcard);
    wcard.querySelector('.wx').addEventListener('click',function(){wcard.classList.remove('on')});
  }
  function esc(t){return String(t==null?'':t).replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
  var cardTafsir=tafsirId;
  function tafsirName(id){var t=M.tafsirs.filter(function(x){return x.id===id})[0];return t?t.name:id}
  function cardTafsirHtml(ay){
    var chips=M.tafsirs.map(function(t){
      return '<button class="tchip'+(t.id===cardTafsir?' on':'')+'" data-t="'+t.id+'">'+t.name+'</button>';
    }).join('');
    return '<div class="wt"><div class="wth"><span>تفسير الآية</span>'
      +'<button class="wfull" type="button">التفسير كامل</button></div>'
      +'<div class="wchips">'+chips+'</div>'
      +'<div class="wtxt" data-ay="'+ay+'"></div></div>';
  }
  function paintCardTafsir(ay){
    var box=wcard.querySelector('.wtxt'); if(!box)return;
    var t=M.tafsirs.filter(function(x){return x.id===cardTafsir})[0]||M.tafsirs[0];
    box.innerHTML='<span class="wload">جاري تحميل '+esc(t.name)+'…</span>';
    fetchTafsir(t,S.n).then(function(d){
      var txt=(d.ayat&&(d.ayat[String(ay)]||d.ayat[ay]))||'';
      if(!txt){box.innerHTML='<span class="wload">التفسير مش متوفر للآية دي في '+esc(t.name)+'.</span>';return}
      var short=txt.length>420?txt.slice(0,420).replace(/\s+\S*$/,'')+'…':txt;
      box.innerHTML='<span class="wsrc">'+esc(t.name)+'</span> '+esc(short);
    }).catch(function(){
      box.innerHTML='<span class="wload">مش قادر أجيب '+esc(t.name)+' دلوقتي. جرّب تفسير تاني.</span>';
    });
  }
  function meaningFor(ay,q){
    var list=(mdata&&mdata[ay])||[];
    for(var i=0;i<list.length;i++){
      var e=list[i];
      if(q>=e.q&&q<e.q+(e.n||1))return e;
    }
    return null;
  }
  function showWord(span){
    var ayahEl=span.closest('.ayah'); if(!ayahEl)return;
    var ay=+ayahEl.dataset.a, q=+span.dataset.q;
    document.querySelectorAll('.w.tapped').forEach(function(x){x.classList.remove('tapped')});
    span.classList.add('tapped');
    wcard.querySelector('.ww').textContent=span.textContent;
    wcard.querySelector('.wb').innerHTML='<div class="wr"><span class="wk">جاري…</span></div>';
    wcard.classList.add('on');
    Promise.all([loadWords(),loadMeanings()]).then(function(res){
      var d=res[0]||{}, list=d[ay]||[], info=list[q-1];
      var rows=[];
      if(info){
        var pos=info[0]||'', state=info[1]||'', root=info[2]||'', gloss=info[3]||'';
        if(pos)rows.push(['النوع',esc(pos)+(state?' · '+esc(state):'')]);
        if(root)rows.push(['الجذر','<span class="root">'+esc(root)+'</span>'
          +(gloss?' <button class="wmore" type="button">معنى الجذر</button>':'')]);
        if(gloss)rows.push(['','<span class="wgloss" hidden style="font-size:.88em;color:var(--muted)">'+esc(gloss)+'</span>']);
      }
      var html=rows.map(function(r){
        return '<div class="wr"'+(r[0]?'':' hidden data-gloss="1"')+'><span class="wk">'+r[0]+'</span><span class="wv">'+r[1]+'</span></div>';
      }).join('');
      var m=meaningFor(ay,q);
      if(m){
        html+='<div class="wmean"><div class="wmh">معنى الكلمة في الآية</div>'
          +'<div class="wmp">«'+esc(m.t)+'»</div>'
          +'<div class="wmt">'+esc(m.m)+'</div>'
          +'<div class="wmb">'+esc(m.b||'')+'</div></div>';
      }
      html+=cardTafsirHtml(ay);
      wcard.querySelector('.wb').innerHTML=html;
      paintCardTafsir(ay);
    });
  }
  if(wcard)wcard.addEventListener('click',function(e){
    if(e.target.closest('.wmore')){
      var g=wcard.querySelector('.wgloss');
      if(g){var row=g.closest('.wr'); if(row)row.hidden=false; g.hidden=!g.hidden;}
      return;
    }
    var chip=e.target.closest('.tchip');
    if(chip){
      cardTafsir=chip.dataset.t;
      wcard.querySelectorAll('.tchip').forEach(function(b){b.classList.toggle('on',b.dataset.t===cardTafsir)});
      var box=wcard.querySelector('.wtxt');
      paintCardTafsir(box?+box.dataset.ay:curAyah());
      return;
    }
    if(e.target.closest('.wfull')){
      var box2=wcard.querySelector('.wtxt');
      tafsirId=cardTafsir; QS.set('q_tafsir',tafsirId);
      renderTabs();
      wcard.classList.remove('on');
      openTafsir(box2?+box2.dataset.ay:curAyah());
    }
  });
  var textBox=document.querySelector('.ayah-text');
  if(textBox)textBox.addEventListener('click',function(e){
    var w=e.target.closest('.w');
    if(!w)return;
    e.preventDefault();e.stopPropagation();
    showWord(w);
  });
  document.addEventListener('click',function(e){
    if(wcard.classList.contains('on')&&!wcard.contains(e.target)&&!e.target.closest('.w'))wcard.classList.remove('on');
  });
  function ayahWords(a){
    var el=ayahEls.filter(function(x){return +x.dataset.a===a})[0];
    return el?Array.prototype.slice.call(el.querySelectorAll('.w')):[];
  }
  function paintWord(a,segments,t){
    var ws=ayahWords(a); if(!ws.length)return;
    var on=null;
    for(var i=0;i<segments.length;i++){
      if(t>=segments[i][1]&&t<=segments[i][2]){on=segments[i][0];break}
    }
    ws.forEach(function(el){el.classList.toggle('on',on!==null&&+el.dataset.q===on)});
  }
  function clearWords(){document.querySelectorAll('.ayah .w.on').forEach(function(x){x.classList.remove('on')})}
  function play(a){
    cur=a; full=false;
    showPlayer(); highlight(a); setIcon(true);
    pTitle.textContent='سورة '+S.name+' · آية '+QS.ar(a);
    var el=ayahEls.filter(function(x){return +x.dataset.a===a})[0];
    if(el&&!sel)select(el);
    saveLast(a);
    clearWords();
    audio.src=ayahUrl(a);
    audio.play().catch(function(){toast('مش قادر يشغّل الصوت، جرّب تاني')});
    loadTiming().then(function(T){
      var rec=T&&T[reciterId];
      var segs=rec&&rec.v&&rec.v[a];
      if(segs&&segs.length){
        win={segs:segs, s:segs[0][1], e:segs[segs.length-1][2]};
      }else{
        win=null;
      }
    });
  }
  audio.addEventListener('loadedmetadata',function(){
    if(pendingSeek!=null){try{audio.currentTime=Math.max(0,pendingSeek/1000-0.06)}catch(e){}pendingSeek=null}
  });
  function endOfAyah(){
    clearWords();
    if(repeat){win=null;audio.dataset.timed='';play(cur||1);return}
    if(cur&&cur<S.total)play(cur+1); else {setIcon(false);toast('خلصت السورة')}
  }
  function playFull(){
    var u=fullUrl();
    if(!u){toast('تسجيل السورة كاملة مش متاح للقارئ ده');return}
    full=true;cur=null;audio.src=u;audio.play().catch(function(){toast('مش قادر يشغّل الصوت')});
    showPlayer();highlight(null);setIcon(true);
    pTitle.textContent='سورة '+S.name+' كاملة';
  }
  function next(){
    if(full)return;
    var n=cur?cur+1:1;
    if(n>S.total){toast('خلصت السورة');pause();return}
    play(n);
  }
  function prev(){
    if(full)return;
    var n=cur?cur-1:1;
    if(n<1)n=1;
    play(n);
  }
  function pause(){audio.pause();setIcon(false)}
  pPlay.addEventListener('click',function(){ if(audio.paused){ if(!audio.src){play(cur||1)}else{audio.play().catch(function(){});setIcon(true)} } else {pause()} });
  document.getElementById('pNext').addEventListener('click',next);
  document.getElementById('pPrev').addEventListener('click',prev);
  pRepeat.addEventListener('click',function(){repeat=!repeat;pRepeat.classList.toggle('act',repeat);toast(repeat?'تكرار الآية: شغال':'تكرار الآية: مقفول')});
  if(pFull) pFull.addEventListener('click',playFull);
  audio.addEventListener('ended',function(){
    if(full){setIcon(false);return}
    if(repeat){audio.currentTime=0;audio.play();return}
    if(cur&&cur<S.total)play(cur+1); else {setIcon(false);toast('خلصت السورة')}
  });
  audio.addEventListener('timeupdate',function(){
    if(bar&&audio.duration)bar.style.width=(audio.currentTime/audio.duration*100)+'%';
    if(win&&cur&&audio.duration){
      var total=win.e-win.s;
      var ratio=(audio.duration*1000)/total;
      paintWord(cur,win.segs,audio.currentTime*1000*ratio+win.s);
    }
  });
  audio.addEventListener('pause',function(){setIcon(false)});
  audio.addEventListener('play',function(){setIcon(true)});
  audio.addEventListener('error',function(){if(audio.src){setIcon(false);toast('الملف الصوتي مش راضي يفتح، جرّب قارئ تاني')}});

  /* ---------- actions ---------- */
  function curAyah(){return sel?+sel.dataset.a:(cur||1)}
  function ayahText(el){
    var c=el.cloneNode(true);var n=c.querySelector('.num');if(n)n.remove();
    return c.textContent.replace(/\s+/g,' ').trim();
  }
  document.getElementById('actPlay').addEventListener('click',function(){closeSheets();play(curAyah())});
  document.getElementById('actTafsir').addEventListener('click',function(){closeSheets();openTafsir(curAyah())});
  document.getElementById('actCopy').addEventListener('click',function(){
    var a=curAyah(),t=ayahText(sel||ayahEls[0]);
    var payload='﴿'+t+'﴾\n[سورة '+S.name+' · الآية '+QS.ar(a)+']';
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(payload).then(function(){toast('اتنسخت الآية')},function(){toast('النسخ مش متاح')})}
    else toast('النسخ مش متاح في المتصفح ده');
    closeSheets();
  });
  document.getElementById('actShare').addEventListener('click',function(){closeSheets();shareImage(curAyah())});
  document.getElementById('actMark').addEventListener('click',function(){toggleMark(curAyah());closeSheets()});

  /* ---------- tafsir ---------- */
  var cache={};
  var tafsirSheet=document.getElementById('tafsirSheet');
  var tBody=document.getElementById('tafsirBody');
  var tRef=document.getElementById('tafsirRef');
  function renderTabs(){
    var box=document.getElementById('tafsirTabs');
    box.innerHTML='';
    M.tafsirs.forEach(function(t){
      var b=document.createElement('button');
      b.textContent=t.name;b.dataset.id=t.id;
      if(t.id===tafsirId)b.className='on';
      b.addEventListener('click',function(){
        tafsirId=t.id;QS.set('q_tafsir',t.id);
        box.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x.dataset.id===t.id)});
        loadTafsir(+tRef.dataset.a);
      });
      box.appendChild(b);
    });
  }
  function normalizeTafsir(d){
    if(!Array.isArray(d))return d;
    var out={intro:null,ayat:{}};
    d.forEach(function(item,i){
      var t=(item.text||'').trim();
      if(!t)return;
      if(item.ayah==null){if(i===0)out.intro=t;return}
      out.ayat[String(item.ayah)]=t;
    });
    return out;
  }
  function fetchTafsir(t,n){
    var key=t.id+':'+n;
    if(cache[key])return Promise.resolve(cache[key]);
    var urls=[];
    if(t.local)urls.push('../data/tafsir/'+t.id+'/'+pad(n)+'.json');
    else urls.push('https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/'+t.remote+'/'+n+'.json',
                   'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/'+t.remote+'/'+n+'.json');
    function timedFetch(u,ms){
      if(typeof AbortController==='undefined')return fetch(u);
      var c=new AbortController(),timer=setTimeout(function(){c.abort()},ms);
      return fetch(u,{signal:c.signal}).then(function(r){clearTimeout(timer);return r},
        function(e){clearTimeout(timer);throw e});
    }
    function tryNext(i){
      if(i>=urls.length)return Promise.reject(new Error('fail'));
      return timedFetch(urls[i],20000).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})
        .then(function(d){var n=normalizeTafsir(d);cache[key]=n;return n})
        .catch(function(){return tryNext(i+1)});
    }
    return tryNext(0);
  }
  function loadTafsir(a){
    var t=M.tafsirs.filter(function(x){return x.id===tafsirId})[0]||M.tafsirs[0];
    tRef.dataset.a=a;
    tRef.textContent='سورة '+S.name+' · الآية '+QS.ar(a);
    tBody.innerHTML='<div class="note">جاري التحميل…</div>';
    var hint=setTimeout(function(){
      if(tBody.querySelector('.note'))tBody.innerHTML='<div class="note">جاري التحميل… التفسير ده طويل شوية، استنى لحظة.</div>';
    },7000);
    fetchTafsir(t,a).then(function(d){
      clearTimeout(hint);
      var txt=(d.ayat&&(d.ayat[String(a)]||d.ayat[a]))||'';
      if(!txt){tBody.innerHTML='<div class="note">التفسير مش متوفر للآية دي في '+t.name+'.</div>';return}
      tBody.textContent=txt;
    }).catch(function(){
      clearTimeout(hint);
      tBody.innerHTML='<div class="note">مش قادر أجيب التفسير دلوقتي. جرّب تاني أو اختار تفسير تاني.</div>';
    });
  }
  function openTafsir(a){
    if(!tRef.dataset.a||+tRef.dataset.a!==a){renderTabs();}
    openSheet(tafsirSheet);
    loadTafsir(a);
  }
  renderTabs();
  var tBtn=document.getElementById('tafBtn');
  if(tBtn)tBtn.addEventListener('click',function(){openTafsir(curAyah())});

  /* ---------- share as image ---------- */
  function wrap(ctx,text,maxW){
    var words=text.split(' '),lines=[],line='';
    for(var i=0;i<words.length;i++){
      var test=line?line+' '+words[i]:words[i];
      if(ctx.measureText(test).width>maxW&&line){lines.push(line);line=words[i];}
      else line=test;
    }
    if(line)lines.push(line);
    return lines;
  }
  function shareImage(a){
    var el=ayahEls.filter(function(x){return +x.dataset.a===a})[0]||ayahEls[0];
    var text=ayahText(el);
    toast('جاري تجهيز الصورة…');
    var W=1080,H=1350;
    var c=document.createElement('canvas');c.width=W;c.height=H;
    var x=c.getContext('2d');
    if(document.fonts&&document.fonts.load){
      Promise.all([document.fonts.load('52px "Amiri Quran"'),document.fonts.load('700 46px Zain')]).catch(function(){}).then(draw);
    } else draw();
    function draw(){
      x.fillStyle='#FAF7F0';x.fillRect(0,0,W,H);
      x.strokeStyle='rgba(169,133,63,.5)';x.lineWidth=3;x.strokeRect(42,42,W-84,H-84);
      x.strokeStyle='rgba(169,133,63,.22)';x.lineWidth=1;x.strokeRect(58,58,W-116,H-116);
      x.textAlign='center';x.direction='rtl';
      x.fillStyle='#0E4A3F';x.font='700 48px Zain, sans-serif';
      x.fillText('سورة '+S.name,W/2,160);
      x.fillStyle='#A9853F';x.font='600 30px Zain, sans-serif';
      x.fillText('الآية '+QS.ar(a),W/2,212);
      x.fillStyle='#18211D';x.font='52px "Amiri Quran", serif';
      var lines=wrap(x,text,W-200);
      var lh=96,total=lines.length*lh;
      var y=Math.max(360,(H-230-total)/2+total/2+40);
      y=Math.min(y,H-260);
      var startY=y-(lines.length-1)*lh/2;
      lines.forEach(function(l,i){x.fillText(l,W/2,startY+i*lh)});
      x.strokeStyle='rgba(14,74,63,.25)';x.lineWidth=2;
      x.beginPath();x.moveTo(W/2-140,H-215);x.lineTo(W/2+140,H-215);x.stroke();
      x.fillStyle='#0E4A3F';x.font='700 34px Zain, sans-serif';
      x.fillText('أ. أحمد البياع',W/2,H-160);
      x.fillStyle='#6C7A72';x.font='500 26px "IBM Plex Sans Arabic", sans-serif';
      x.fillText('مدرس اللغة العربية · واتساب ٠١٠٢٥٢٣٨٤٨٨',W/2,H-118);
      c.toBlob(function(blob){
        var file=new File([blob],'ayah-'+S.n+'-'+a+'.png',{type:'image/png'});
        if(navigator.canShare&&navigator.canShare({files:[file]})){
          navigator.share({files:[file],title:'سورة '+S.name+' · آية '+QS.ar(a)}).catch(function(){});
        }else{
          var url=URL.createObjectURL(blob);var link=document.createElement('a');
          link.href=url;link.download='ayah-'+S.n+'-'+a+'.png';link.click();
          setTimeout(function(){URL.revokeObjectURL(url)},4000);
          toast('اتحمّلت الصورة');
        }
      },'image/png');
    }
  }

  /* ---------- jump + deep link ---------- */
  var jump=document.getElementById('jump');
  if(jump)jump.addEventListener('keydown',function(e){
    if(e.key!=='Enter')return;
    var v=jump.value.replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)});
    var n=parseInt(v,10);
    if(!n||n<1||n>S.total){toast('رقم آية غير صحيح (١ - '+QS.ar(S.total)+')');return}
    goTo(n);jump.value='';jump.blur();
  });
  function goTo(n){
    var el=ayahEls.filter(function(x){return +x.dataset.a===n})[0];
    if(!el)return;
    el.scrollIntoView({behavior:'smooth',block:'center'});
    select(el);
  }
  var h=location.hash.match(/^#a(\d+)$/);
  if(h)setTimeout(function(){goTo(+h[1])},350);
  var qp=new URLSearchParams(location.search).get('a');
  if(qp)setTimeout(function(){goTo(+qp)},350);
  window.addEventListener('hashchange',function(){var m=location.hash.match(/^#a(\d+)$/);if(m)goTo(+m[1])});
})();
