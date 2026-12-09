(function(){
  var root=document.documentElement;
  var btn=document.querySelector('[data-theme-toggle]');
  function apply(t){
    root.setAttribute('data-theme',t);
    var m=document.querySelector('meta[name=theme-color]');
    if(m) m.setAttribute('content', t==='dark'?'#0E1412':'#FAF7F0');
  }
  if(btn) btn.addEventListener('click',function(){
    var t=root.getAttribute('data-theme')==='dark'?'light':'dark';
    apply(t); try{localStorage.setItem('q_theme',t)}catch(e){}
  });
  window.toast=function(msg){
    var t=document.querySelector('.toast');
    if(!t){t=document.createElement('div');t.className='toast';t.innerHTML='<span></span>';document.body.appendChild(t);}
    t.querySelector('span').textContent=msg;t.classList.add('on');
    clearTimeout(window.__tt);window.__tt=setTimeout(function(){t.classList.remove('on')},1900);
  };
  window.QS={
    get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
    set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
    ar:function(n){return String(n).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})},
    surahUrl:function(n,a){return 'surah/'+String(n).padStart(3,'0')+'.html'+(a?'#a'+a:'')}
  };
})();
