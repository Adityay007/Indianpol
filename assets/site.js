(function(){
  var d=document,$=function(s){return d.querySelector(s)},all=function(s){return [].slice.call(d.querySelectorAll(s))};
  // The 3D scene loads after the page itself is readable
  if($('#world')&&!(navigator.connection&&navigator.connection.saveData)){
    var go=function(){import('/assets/world.js').catch(function(){d.documentElement.classList.add('no3d')})};
    var idle=function(){window.requestIdleCallback?requestIdleCallback(go,{timeout:1200}):setTimeout(go,300)};
    if(d.readyState==='complete')idle();else addEventListener('load',idle);
  }
  var top=$('.top'),road=$('.road'),ride=$('.ride');
  function sc(){top.classList.toggle('on',scrollY>30);
    if(road){var r=road.getBoundingClientRect(),v=innerWidth>800,p=Math.min(1,Math.max(0,(innerHeight*.78-r.top)/(v?innerHeight*.55:r.height)));ride.style.transform=v?'translateX('+p*(r.width-92)+'px)':'translateY('+p*(r.height-60)+'px)';road.style.setProperty('--p',p)}}
  addEventListener('scroll',sc,{passive:true});addEventListener('resize',sc);sc();
  all('details.menu a').forEach(function(a){a.addEventListener('click',function(){a.closest('details').open=false})});
  // Time calculator
  var c=$('#calc');if(c){var u=function(){var a=+c.a.value,b=+c.b.value,h=Math.round(a*b*25/60);$('#av').textContent=a;$('#bv').textContent=b;$('#hrs').textContent=h;$('#days').textContent=Math.round(h/8)};c.addEventListener('input',u);u()}
  var f=$('#demo');if(!f)return;
  f.addEventListener('submit',function(e){e.preventDefault();var b=f.querySelector('button'),t=b.textContent,m=f.querySelector('.msgbox');m.textContent='';b.disabled=true;b.textContent=f.dataset.sending;
    fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;f.hidden=true;var k=$('#ok');k.hidden=false;k.focus()}).catch(function(){m.textContent=f.dataset.fail;b.disabled=false;b.textContent=t})});
})();
