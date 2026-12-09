(function(){
  var input=document.getElementById('q');
  var out=document.getElementById('results');
  var meta=document.getElementById('meta');
  var idx=null,loading=false,names=window.SURAH_NAMES||{};
  var textCache={};

  function norm(t){
    return t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
      .replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627')
      .replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647')
      .replace(/\u0624/g,'\u0648').replace(/\u0626/g,'\u064A').replace(/\u0621/g,'')
      .replace(/[\u0627\u0648\u064A]/g,'')
      .replace(/\s+/g,' ').trim();
  }
  function loadIdx(){
    if(idx)return Promise.resolve(idx);
    if(loading)return loading;
    meta.textContent='جاري تجهيز البحث…';
    loading=fetch('data/search.json?v=4').then(function(r){return r.json()}).then(function(d){idx=d;return d});
    return loading;
  }
  function getText(s){
    if(textCache[s])return Promise.resolve(textCache[s]);
    return fetch('data/text/'+String(s).padStart(3,'0')+'.json?v=4').then(function(r){return r.json()})
      .then(function(d){var m={};d.ayas.forEach(function(a){m[a.n]=a.t});textCache[s]=m;return m});
  }
  function digits(v){return v.replace(/[\u0660-\u0669]/g,function(d){return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)})}

  function run(q){
    q=(q||'').trim();
    if(!q){out.innerHTML='';meta.textContent='';return}
    var nq=norm(digits(q));
    if(nq.length<2){meta.textContent='اكتب حرفين على الأقل';out.innerHTML='';return}
    loadIdx().then(function(){
      var words=nq.split(' ').filter(Boolean);
      var hits=[];
      for(var i=0;i<idx.length;i++){
        var e=idx[i],t=e[2],ok=true;
        for(var w=0;w<words.length;w++){if(t.indexOf(words[w])<0){ok=false;break}}
        if(ok)hits.push(e);
        if(hits.length>=300)break;
      }
      meta.textContent=hits.length?(QS.ar(hits.length)+(hits.length>=300?'+':'')+' نتيجة'):'مفيش نتائج';
      if(!hits.length){out.innerHTML='<div class="empty">مفيش آية فيها «'+q+'». جرّب كلمة أقصر أو بدون تشكيل.</div>';return}
      var suras=[...new Set(hits.map(function(h){return h[0]}))];
      Promise.all(suras.map(getText)).then(function(){
        var html='';
        hits.slice(0,200).forEach(function(h){
          var s=h[0],a=h[1],t=(textCache[s]||{})[a]||'';
          var marked=mark(t,nq);
          html+='<a class="res" href="'+QS.surahUrl(s,a)+'"><div class="ref"><b>سورة '+(names[s]||s)+'</b><span>الآية '+QS.ar(a)+'</span></div><div class="txt">'+marked+'</div></a>';
        });
        out.innerHTML=html;
      });
    }).catch(function(){meta.textContent='مش قادر أحمّل فهرس البحث';});
  }
  function mark(text,nq){
    var words=nq.split(' ').filter(function(w){return w.length>1});
    if(words.length!==1)return text;
    var w=words[0];
    return text.split(/(\s+)/).map(function(tok){
      var bare=norm(tok);
      if(bare===w||(bare.length>2&&bare.indexOf(w)===0&&bare.length-w.length<=2))return '<mark>'+tok+'</mark>';
      return tok;
    }).join('');
  }
  var form=document.getElementById('searchForm');
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var q=input.value;
    var u=new URL(location.href);u.searchParams.set('q',q);history.replaceState(null,'',u);
    run(q);
  });
  document.querySelectorAll('.chips button').forEach(function(b){
    b.addEventListener('click',function(){input.value=b.textContent;form.dispatchEvent(new Event('submit'))});
  });
  var initial=new URLSearchParams(location.search).get('q');
  if(initial){input.value=initial;run(initial)}
  input.addEventListener('focus',function(){loadIdx()});
})();
