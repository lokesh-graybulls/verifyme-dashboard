/* ============================================================
   Complete Your Profile · state machine
   v2 — dashboard shell, sidebar-driven step nav
   ============================================================ */
(function(){
'use strict';

/* ordered screens */
var ORDER = ['welcome','1.1','1.2','1.3','2.1','2.2','2.3','3','4','done'];

/* which sidebar sub-item lights up for each screen */
var SUB_FOR_SCREEN = {
  'welcome':'welcome',
  '1.1':'1.1','1.2':'1.1','1.3':'1.1',
  '2.1':'2.1','2.2':'2.1','2.3':'2.1',
  '3':'3','4':'4','done':'4'
};

/* counts for each subnav row, by current screen */
function countsForScreen(s){
  /* Personal & Address  → x/3, Documents → y/3 */
  var s1 = ({welcome:0, '1.1':1,'1.2':2,'1.3':3,'2.1':3,'2.2':3,'2.3':3,'3':3,'4':3,'done':3})[s];
  var s2 = ({welcome:0,'1.1':0,'1.2':0,'1.3':0,'2.1':1,'2.2':2,'2.3':3,'3':3,'4':3,'done':3})[s];
  return {s1:s1, s2:s2};
}

/* ---------- helpers ---------- */
function $(sel, root){return (root||document).querySelector(sel);}
function $$(sel, root){return Array.prototype.slice.call((root||document).querySelectorAll(sel));}

function setAutosave(stateName){
  var chip = $('#autosaveChip');
  if(!chip) return;
  chip.dataset.state = stateName;
  var t = $('.as-text', chip);
  if(stateName==='saving') t.textContent='Saving…';
  else t.textContent='All changes saved';
}
function bumpAutosave(){
  setAutosave('saving');
  clearTimeout(bumpAutosave._t);
  bumpAutosave._t = setTimeout(function(){ setAutosave('saved'); }, 700);
}

function toast(opts){
  var stack = $('#toastStack');
  if(!stack) return;
  var el = document.createElement('div');
  el.className = 'toast is-' + (opts.kind||'success');
  el.innerHTML =
    '<div class="t-ico"><svg class="ico"><use href="#i-'+(opts.icon||'check')+'"/></svg></div>' +
    '<div class="t-body"><div class="t-title"></div>' + (opts.sub?'<div class="t-sub"></div>':'') + '</div>';
  $('.t-title', el).textContent = opts.title||'';
  if(opts.sub) $('.t-sub', el).textContent = opts.sub;
  stack.appendChild(el);
  setTimeout(function(){
    el.classList.add('is-out');
    setTimeout(function(){ el.remove(); }, 240);
  }, opts.timeout||3000);
}

/* ---------- screen switch ---------- */
function showScreen(name){
  var target = document.querySelector('[data-screen="'+name+'"]');
  if(!target) return;
  $$('.screen').forEach(function(s){ s.classList.remove('is-active'); });
  target.classList.add('is-active');
  syncSidebar(name);
  syncProgress(target);
  window.scrollTo({top:0, behavior:'smooth'});
}

function syncSidebar(screen){
  var sub = SUB_FOR_SCREEN[screen] || 'welcome';
  $$('#profileSub .sub-item').forEach(function(el){
    var goTo = el.getAttribute('data-go');
    el.classList.remove('active');
    /* mark done sub-items based on current screen index */
    var thisIdx  = ORDER.indexOf(goTo);
    var curIdx   = ORDER.indexOf(SUB_FOR_SCREEN[screen]);
    if(thisIdx >= 0 && curIdx >= 0){
      el.classList.toggle('is-done', thisIdx < curIdx);
    }
    if(goTo === sub) el.classList.add('active');
  });
  /* update step counts */
  var c = countsForScreen(screen);
  var subs = $$('#profileSub .sub-item');
  if(subs[1]){
    var cnt1 = subs[1].querySelector('.cnt'); if(cnt1) cnt1.textContent = c.s1 + '/3';
    subs[1].classList.toggle('is-done', c.s1>=3 && screen!=='1.1' && screen!=='1.2' && screen!=='1.3');
  }
  if(subs[2]){
    var cnt2 = subs[2].querySelector('.cnt'); if(cnt2) cnt2.textContent = c.s2 + '/3';
    subs[2].classList.toggle('is-done', c.s2>=3 && screen!=='2.1' && screen!=='2.2' && screen!=='2.3');
  }
  /* welcome row is "done" once we've left it */
  if(subs[0]){
    subs[0].classList.toggle('is-done', screen!=='welcome');
  }
}

function syncProgress(target){
  var pct      = parseInt(target.getAttribute('data-pct')||'0', 10);
  var step     = target.getAttribute('data-step') || '';
  var stepName = target.getAttribute('data-step-name') || '';
  var t = $('#tprog');
  if(t){
    t.style.setProperty('--pct', pct + '%');
    $('#tprogPct').textContent = pct + '%';
    var curStep = $('#curStep'); if(curStep) curStep.textContent = step;
    var curName = $('#curStepName'); if(curName) curName.innerHTML = stepName;
  }
  var crumb = $('#crumbHere');
  if(crumb){
    var title = target.querySelector('.page-title, .done-title');
    crumb.textContent = title ? title.textContent : 'Complete verification';
  }
}

/* ---------- consent gating on welcome ---------- */
function syncStart(){
  var card = document.querySelector('[data-screen="welcome"]');
  if(!card) return;
  var req = $$('.checkbox-row[data-required="true"]', card);
  var ok = req.every(function(row){ return row.classList.contains('is-on'); });
  var btn = $('#startBtn', card);
  if(btn) btn.disabled = !ok;
}

/* ---------- delegated events ---------- */
document.addEventListener('click', function(e){
  /* checkbox toggle */
  var cb = e.target.closest('.checkbox-row');
  if(cb){
    cb.classList.toggle('is-on');
    var input = cb.querySelector('input');
    if(input) input.checked = cb.classList.contains('is-on');
    syncStart();
    bumpAutosave();
    e.preventDefault();
    return;
  }
  /* choice pill */
  var ch = e.target.closest('.choice');
  if(ch){
    var group = ch.closest('.choice-row');
    if(group) $$('.choice', group).forEach(function(c){ c.classList.remove('is-on'); });
    ch.classList.add('is-on');
    bumpAutosave();
    return;
  }

  /* sidebar My Profile parent toggle */
  var pp = e.target.closest('#profileParent');
  if(pp){
    e.preventDefault();
    var s = document.getElementById('profileSub');
    var open = s.classList.toggle('open');
    pp.classList.toggle('parent-open', open);
    return;
  }

  /* doc-state simulator */
  var sim = e.target.closest('[data-doc-sim]');
  if(sim){
    var parts = sim.getAttribute('data-doc-sim').split(':');
    var docId = 'doc' + parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
    var targetState = parts[1];
    var card = document.getElementById(docId);
    if(card){
      card.setAttribute('data-doc-state','verifying');
      var pill = card.querySelector('.state-pill');
      if(pill){ pill.className='state-pill is-verifying'; pill.querySelector('span:last-child').textContent='Verifying…'; }
      toast({kind:'warn', title:'Verifying '+parts[0]+'…', sub:'Cross-checking OCR against Step 1.', icon:'refresh'});
      setTimeout(function(){
        card.setAttribute('data-doc-state', targetState);
        if(pill){
          if(targetState==='matched'){ pill.className='state-pill is-matched'; pill.querySelector('span:last-child').textContent='Verified'; }
          else if(targetState==='mismatch'){ pill.className='state-pill is-mismatch'; pill.querySelector('span:last-child').textContent='Mismatch'; }
        }
        if(targetState==='matched'){
          toast({kind:'success', title:parts[0].charAt(0).toUpperCase()+parts[0].slice(1)+' verified', sub:'All fields matched Step 1.', icon:'check'});
        } else if(targetState==='mismatch'){
          toast({kind:'error', title:'OCR mismatch detected', sub:'See the highlighted fields below.', icon:'warn'});
        }
      }, 1300);
    }
    return;
  }
  /* replace document → back to idle */
  var rep = e.target.closest('.dp-replace');
  if(rep){
    var dc = rep.closest('.doc-card');
    if(dc){
      dc.setAttribute('data-doc-state','idle');
      var pill = dc.querySelector('.state-pill');
      if(pill){ pill.className='state-pill'; pill.querySelector('span:last-child').textContent='Awaiting upload'; }
    }
    return;
  }

  /* face match state */
  var faceGo = e.target.closest('[data-face-go]');
  if(faceGo){
    var fcard = document.querySelector('.face-card');
    if(fcard){
      fcard.setAttribute('data-face-state','capture');
      var enable = document.getElementById('faceEnable');
      if(enable) enable.style.display='none';
      toast({kind:'success', title:'Camera enabled', sub:'Frame your face inside the oval.', icon:'camera'});
    }
    return;
  }
  if(e.target.closest('#captureBtn')){
    var fcard2 = document.querySelector('.face-card');
    fcard2.setAttribute('data-face-state','verifying');
    var fp = document.getElementById('faceStatePill');
    if(fp){ fp.className='state-pill is-verifying'; fp.querySelector('.ds-text').textContent='Comparing…'; }
    toast({kind:'warn', title:'Comparing faces…', icon:'refresh'});
    setTimeout(function(){
      fcard2.setAttribute('data-face-state','matched');
      if(fp){ fp.className='state-pill is-matched'; fp.querySelector('.ds-text').textContent='97% match'; }
      var en = document.getElementById('faceEnable'); if(en) en.style.display='none';
      var co = document.getElementById('faceContinue'); if(co) co.style.display='inline-flex';
      toast({kind:'success', title:'Face match confirmed', sub:'97% similarity — above the 85% threshold.'});
    }, 1400);
    return;
  }
  /* liveness start */
  if(e.target.closest('#liveStart')){
    var lc = document.querySelector('.live-card');
    var btn = document.getElementById('liveStart');
    lc.setAttribute('data-live-state','recording');
    var lp = document.getElementById('livePill');
    if(lp){ lp.className='state-pill is-verifying'; lp.querySelector('.ds-text').textContent='Recording…'; }

    /* HUD label */
    var hudLbl = document.querySelector('#hudRec .rec-lbl');
    if(hudLbl) hudLbl.textContent = 'REC';

    /* light up signals progressively */
    var sigs = document.querySelectorAll('#liveSignals .ls-sig');
    sigs.forEach(function(s, i){
      setTimeout(function(){ s.classList.add('is-on'); }, 180 + i*180);
    });

    /* timer */
    var timerEl = document.getElementById('hudTimer');
    var t0 = Date.now();
    var tick = setInterval(function(){
      var s = Math.floor((Date.now()-t0)/1000);
      if(timerEl) timerEl.textContent = '00:0' + Math.min(s,9);
    }, 200);

    document.getElementById('liveHint').innerHTML = 'Hold steady — follow the prompts above';
    btn.disabled = true;

    var prompts = [
      {label:'Look straight ahead', icon:'eye'},
      {label:'Blink slowly',        icon:'eye'},
      {label:'Turn slightly left',  icon:'arrow-l'},
      {label:'Turn slightly right', icon:'arrow'}
    ];
    var segs    = document.querySelectorAll('.live-segs .seg');
    var prItems = document.querySelectorAll('#livePrompts li');
    var promptEl= document.getElementById('livePrompt');
    var setPrompt = function(i){
      if(!promptEl) return;
      promptEl.querySelector('.lp-text').textContent = prompts[i].label;
      var useEl = promptEl.querySelector('.lp-ico use');
      if(useEl) useEl.setAttribute('href', '#i-' + prompts[i].icon);
      prItems.forEach(function(li, idx){
        li.classList.remove('is-active');
        if(idx < i) li.classList.add('is-done');
        if(idx === i) li.classList.add('is-active');
      });
      segs.forEach(function(seg, idx){
        seg.classList.remove('is-active');
        if(idx < i) seg.classList.add('is-done');
        if(idx === i) seg.classList.add('is-active');
      });
    };

    var i = 0;
    setPrompt(0);
    var iv = setInterval(function(){
      i++;
      if(i >= prompts.length){
        clearInterval(iv);
        clearInterval(tick);
        /* mark all prompts done */
        prItems.forEach(function(li){ li.classList.remove('is-active'); li.classList.add('is-done'); });
        segs.forEach(function(seg){ seg.classList.remove('is-active'); seg.classList.add('is-done'); });
        lc.setAttribute('data-live-state','checking');
        if(lp) lp.querySelector('.ds-text').textContent = 'Analysing…';
        if(hudLbl) hudLbl.textContent = 'ANALYSING';
        if(promptEl) promptEl.querySelector('.lp-text').textContent = 'Analysing depth & motion…';
        setTimeout(function(){
          lc.setAttribute('data-live-state','done');
          if(lp){ lp.className='state-pill is-matched'; lp.querySelector('.ds-text').textContent='Live person ✓'; }
          if(hudLbl) hudLbl.textContent = 'PASS';
          if(promptEl) promptEl.querySelector('.lp-text').textContent = 'Verified · real person';
          document.getElementById('liveHint').innerHTML = '<strong>All checks passed.</strong> Wrapping up your profile…';
          toast({kind:'success', title:'Liveness confirmed', sub:'Profile fully verified.'});
          setTimeout(function(){ showScreen('done'); }, 1100);
        }, 1200);
        return;
      }
      setPrompt(i);
    }, 950);
    return;
  }

  /* go */
  var go = e.target.closest('[data-go]');
  if(go && !go.disabled){
    showScreen(go.getAttribute('data-go'));
    return;
  }
});

/* input change → autosave */
document.addEventListener('input', function(e){
  if(e.target.matches('.input, .select, .textarea')){
    bumpAutosave();
  }
});

/* boot */
syncSidebar('1.1');
syncStart();
var initial = document.querySelector('.screen.is-active');
if(initial) syncProgress(initial);

/* expose for debugging */
window.cpFlow = { show:showScreen, toast:toast };
})();
