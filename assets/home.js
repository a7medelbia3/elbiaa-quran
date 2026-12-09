(function(){
  var grid=document.getElementById('surahs');
  var filter=document.getElementById('filter');
  var cards=grid?Array.prototype.slice.call(grid.children):[];

  // continue reading
  var last=QS.get('q_last',null);
  var box=document.getElementById('resume');
  if(last && box){
    var card=cards.filter(function(c){return +c.dataset.n===last.s})[0];
    var nm=card?card.dataset.name:'سورة '+QS.ar(last.s);
    box.innerHTML='<div class="resume card" id="resumeCard">'+
      '<div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M8 7h7M8 11h5"/></svg></div>'+
      '<div class="txt"><small>متابعة القراءة</small><b>'+nm+' · الآية '+QS.ar(last.a)+'</b></div>'+
      '<a class="go" href="'+QS.surahUrl(last.s,last.a)+'">فتح</a></div>';
    box.style.display='block';
  }

  if(filter){
    filter.addEventListener('input',function(){
      var q=filter.value.trim();
      var nq=q.replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)});
      cards.forEach(function(c){
        var hay=c.dataset.name+' '+c.dataset.en+' '+c.dataset.n;
        var hit=!q || hay.indexOf(q)>-1 || (nq && c.dataset.n===nq);
        c.style.display=hit?'':'none';
      });
    });
  }

  // saved marks
  var mk=QS.get('q_marks',[]);
  var mkBox=document.getElementById('marks');
  if(mkBox&&mk.length){
    mk.sort(function(a,b){return b.t-a.t});
    var html='<div class="sec-title"><h2>علاماتك</h2><span>'+QS.ar(mk.length)+' علامة</span></div><div class="surah-grid">';
    mk.slice(0,12).forEach(function(m){
      var c=cards.filter(function(x){return +x.dataset.n===m.s})[0];
      var nm=c?c.dataset.name:'سورة '+QS.ar(m.s);
      html+='<a class="surah-card" href="'+QS.surahUrl(m.s,m.a)+'"><span class="no">'+QS.ar(m.a)+'</span><span class="nm"><b>'+nm+'</b><small>الآية '+QS.ar(m.a)+'</small></span><span class="arw">‹</span></a>';
    });
    html+='</div>';
    mkBox.innerHTML=html;
  }

  // settings selects
  var rec=document.getElementById('reciter');
  var taf=document.getElementById('tafsir');
  var fs=document.getElementById('fontSize');
  if(rec){ rec.value=QS.get('q_reciter','alafasy'); rec.addEventListener('change',function(){QS.set('q_reciter',rec.value)}); }
  if(taf){ taf.value=QS.get('q_tafsir','muyassar'); taf.addEventListener('change',function(){QS.set('q_tafsir',taf.value)}); }
  var fsz=QS.get('q_font',0);
  if(fs){ fs.textContent='حجم الخط: '+['عادي','كبير','أكبر'][fsz]||'عادي';
    fs.addEventListener('click',function(){ fsz=(fsz+1)%3; QS.set('q_font',fsz); fs.textContent='حجم الخط: '+['عادي','كبير','أكبر'][fsz]; });
  }
})();
