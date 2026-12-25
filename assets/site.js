(function(){
  // Hero example: turn a message into a register entry
  var body=document.getElementById('reg'),n=214;
  document.querySelectorAll('.msg').forEach(function(m){m.addEventListener('click',function(){
    var r=body.insertRow(0);r.className='new';
    [String(++n),m.dataset.w,m.dataset.i,m.dataset.o,m.dataset.s].forEach(function(t,i){var c=r.insertCell();c.textContent=t;if(i===3)c.className='hide';if(i===4)c.className='s-new'});
    m.disabled=true;m.querySelector('b').textContent=m.dataset.done+' '+n;
    document.getElementById('live').textContent=m.dataset.done+' '+n;
  })});
  document.querySelectorAll('details.menu a').forEach(function(a){a.addEventListener('click',function(){a.closest('details').open=false})});
  // Demo request form
  var f=document.getElementById('demo');if(!f)return;
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=f.querySelector('button'),t=b.textContent,m=f.querySelector('.msgbox');
    m.textContent='';b.disabled=true;b.textContent=f.dataset.sending;
    fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}}).then(function(r){
      if(!r.ok)throw 0;f.hidden=true;var k=document.getElementById('ok');k.hidden=false;k.focus();
    }).catch(function(){m.textContent=f.dataset.fail;b.disabled=false;b.textContent=t});
  });
})();
