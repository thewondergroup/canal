/* CANAL — site behaviour */
(function () {
  var header = document.querySelector('.header');
  var solidAlways = document.body.classList.contains('solid-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('solid', solidAlways || window.scrollY > 60);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var burger = document.querySelector('.burger');
  var menu = document.querySelector('.menu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      document.body.classList.toggle('locked', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Reveal on scroll
  var els = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  // Only play reels while they're on screen
  var vids = document.querySelectorAll('video[data-inview]');
  if ('IntersectionObserver' in window) {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); }
        else e.target.pause();
      });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { vo.observe(v); });
  }

  // Menus: today's date, and a photo that follows the cursor
  var today = document.querySelector('[data-today]');
  if (today) {
    try { today.textContent = 'Today’s menu · ' + new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()); } catch (e) {}
  }
  var rev = document.querySelector('[data-reveal]');
  if (rev && window.matchMedia && window.matchMedia('(hover:hover)').matches) {
    var fl = rev.querySelector('.mr-float'), fi = fl.querySelector('img'), tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function tick() { cx += (tx - cx) * .18; cy += (ty - cy) * .18; fl.style.left = cx + 'px'; fl.style.top = cy + 'px';
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .5 ? requestAnimationFrame(tick) : null; }
    rev.addEventListener('mousemove', function (e) { tx = e.clientX + 160; ty = e.clientY; if (!raf) raf = requestAnimationFrame(tick); });
    rev.querySelectorAll('.mr-row').forEach(function (r) {
      r.addEventListener('mouseenter', function (e) { fi.src = r.getAttribute('data-img'); if (!fl.classList.contains('on')) { cx = tx = e.clientX + 160; cy = ty = e.clientY; } fl.classList.add('on'); });
      r.addEventListener('mouseleave', function () { fl.classList.remove('on'); });
    });
  }

  // Christmas countdown
  var cd = document.querySelector('[data-countdown]');
  if (cd) {
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var today = Date.UTC(+o.year, +o.month - 1, +o.day), xmas = Date.UTC(+o.year, 11, 25);
      var days = Math.round((xmas - today) / 864e5);
      if (days > 1) cd.textContent = 'Christmas Day is ' + days + ' days away';
      else if (days === 1) cd.textContent = 'Christmas Day is tomorrow';
      else if (days === 0) cd.textContent = 'Merry Christmas';
    } catch (e) {}
  }

  // Groups: a format card fills in the enquiry form
  document.querySelectorAll('.format[data-guests]').forEach(function (a) {
    a.addEventListener('click', function () {
      var g = document.getElementById('f4'), t = document.getElementById('f6');
      if (g) g.value = a.getAttribute('data-guests');
      if (t) t.value = a.getAttribute('data-occasion');
    });
  });

  // Newsletter -> Klaviyo (same company + list the old Webflow site used)
  document.querySelectorAll('.signup').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = f.parentElement.querySelector('.msg');
      var email = (f.querySelector('input[type=email]').value || '').trim();
      var btn = f.querySelector('button');
      if (!email) return;
      if (btn) btn.disabled = true;
      fetch('https://a.klaviyo.com/client/subscriptions/?company_id=V47eDn', {
        method: 'POST',
        headers: { 'revision': '2023-08-15', 'content-type': 'application/json' },
        body: JSON.stringify({ data: { type: 'subscription', attributes: { custom_source: 'Canal Email Form',
          profile: { data: { type: 'profile', attributes: { email: email } } } },
          relationships: { list: { data: { type: 'list', id: 'VYVkN4' } } } } })
      }).then(function (r) {
        if (!r.ok) throw new Error('klaviyo ' + r.status);
        if (m) m.textContent = 'Splish, splash. You’re on the list.';
        f.reset();
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'newsletter_signup' });
        f.dispatchEvent(new CustomEvent('nl:done', { bubbles: true }));
      }).catch(function () {
        if (m) m.textContent = 'Sorry, that didn’t go through. Please try again, or email hello@canalrestaurant.com.';
      }).then(function () { if (btn) btn.disabled = false; });
    });
  });

  // Events enquiry -> email draft (Tripleseat link sits alongside)
  var enq = document.querySelector('#enquiry');
  if (enq) {
    enq.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(enq);
      var lines = ['Name: ' + d.get('name'), 'Email: ' + d.get('email'), 'Phone: ' + d.get('phone'),
        'Guests: ' + d.get('guests'), 'Date: ' + d.get('date'), 'Event: ' + d.get('type'), '', d.get('message') || ''];
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'enquiry_form_submit', enquiry_type: d.get('type') || '' });
      var m = enq.querySelector('.msg');
      if (m) m.textContent = 'Opening an email to hello@canalrestaurant.com…';
      window.location.href = 'mailto:hello@canalrestaurant.com?subject=' +
        encodeURIComponent('Event enquiry — ' + d.get('name')) + '&body=' + encodeURIComponent(lines.join('\n'));
    });
  }
})();


// Cookie consent: banner + choices (Google Consent Mode v2 defaults are set inline in <head> before GTM)
(function(){
  var KEY='cn_consent',box=document.getElementById('cc');if(!box)return;
  var main=box.querySelector('.cc-main'),pref=box.querySelector('.cc-pref'),ca=document.getElementById('cc-a'),cm=document.getElementById('cc-m');
  function get(){try{var c=JSON.parse(localStorage.getItem(KEY)||'null');if(c&&c.v===1&&Date.now()-c.t<15552000000)return c}catch(e){}return null}
  function gt(){window.dataLayer=window.dataLayer||[];window.dataLayer.push(arguments)}
  function clear(re){document.cookie.split(';').forEach(function(k){var n=k.split('=')[0].trim();if(!re.test(n))return;
    var d=location.hostname.split('.'),gone='=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';document.cookie=n+gone;
    while(d.length>1){document.cookie=n+gone+';domain=.'+d.join('.');d.shift()}})}
  function apply(a,m){
    gt('consent','update',{analytics_storage:a?'granted':'denied',ad_storage:m?'granted':'denied',ad_user_data:m?'granted':'denied',ad_personalization:m?'granted':'denied'});
    try{localStorage.setItem(KEY,JSON.stringify({v:1,t:Date.now(),a:a,m:m}))}catch(e){}
    if(!a)clear(/^(_ga|_gid|_gat|_clck|_clsk|CLID|ANONCHK|MR|MUID|SM)/);if(!m)clear(/^(_fbp|_fbc)/);
    window.dataLayer.push({event:'consent_update',consent_analytics:a,consent_marketing:m});
    box.hidden=true;
  }
  function open(){var c=get();ca.checked=!!(c&&c.a);cm.checked=!!(c&&c.m);main.hidden=false;pref.hidden=true;box.hidden=false;var b=box.querySelector('.cc-go');if(b)b.focus()}
  box.addEventListener('click',function(e){var b=e.target.closest('[data-cc]');if(!b)return;var k=b.getAttribute('data-cc');
    if(k==='accept')apply(true,true);else if(k==='reject')apply(false,false);
    else if(k==='choose'){main.hidden=true;pref.hidden=false}else if(k==='back'){pref.hidden=true;main.hidden=false}
    else if(k==='save')apply(ca.checked,cm.checked)});
  document.addEventListener('click',function(e){var o=e.target.closest('[data-cc-open]');if(o){e.preventDefault();open()}});
  if(!get())box.hidden=false;
})();

// Newsletter popup: once per visitor, after the cookie choice, after 25s or half a page
(function(){
  var box=document.getElementById('nlp');if(!box)return;
  var K='cn_nlp',DAY=864e5;
  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  var st=get(K);
  if(st==='done'||(st&&Date.now()-(+st)<30*DAY))return;
  var shown=false,t0=Date.now();
  function ready(){return !!get('cn_consent')&&document.getElementById('cc').hidden}
  function show(){if(shown||!ready())return;shown=true;box.hidden=false;requestAnimationFrame(function(){box.classList.add('on')});
    window.dataLayer=window.dataLayer||[];window.dataLayer.push({event:'newsletter_popup_view'})}
  function close(){box.classList.remove('on');set(K,String(Date.now()));setTimeout(function(){box.hidden=true},400)}
  box.querySelector('.nlp-x').addEventListener('click',close);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&shown&&!box.hidden)close()});
  box.addEventListener('nl:done',function(){set(K,'done');setTimeout(close,2200);set(K,'done')});
  document.addEventListener('nl:done',function(e){if(!box.contains(e.target))set(K,'done')});
  setInterval(function(){if(!shown&&Date.now()-t0>25000)show()},1000);
  window.addEventListener('scroll',function(){if(!shown&&scrollY>(document.body.scrollHeight-innerHeight)*0.5&&Date.now()-t0>6000)show()},{passive:true});
})();

// Ad bookings: visitors who land from a tagged Meta ad get that campaign's SevenRooms tracking code on every Book link
(function () {
  // utm_campaign on the ad -> tracking code created in SevenRooms
  var CODES = {
    christmas: 'canal-christmas',
    christmas_reels: 'canal-christmas',
    christmas_statics: 'canal-christmas',
    general_awareness: 'canal-general-awareness'
  };
  var KEY = 'cn_book_tag', code = null;
  var q = new URLSearchParams(location.search), c = q.get('utm_campaign');
  if (q.get('utm_medium') === 'meta_ads' && c && Object.prototype.hasOwnProperty.call(CODES, c)) {
    code = CODES[c];
    try { sessionStorage.setItem(KEY, code); } catch (e) {}
  } else {
    try { code = sessionStorage.getItem(KEY); } catch (e) {}
  }
  if (!code) return;
  document.querySelectorAll('a[href*="sevenrooms.com"]').forEach(function (a) {
    try {
      var u = new URL(a.href);
      if (u.hostname !== 'www.sevenrooms.com' || u.pathname.indexOf('/canalrestaurant/') < 0) return;
      u.searchParams.set('tracking', code);
      a.href = u.toString();
    } catch (e) {}
  });
})();
