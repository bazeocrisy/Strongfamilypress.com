/* ==========================================================================
   Strong Family Press — script.js
   Vanilla JavaScript. No libraries, no build step.

   1. Full-screen mobile menu
   2. Header turns solid on scroll; mobile buy bar
   3. Forms open a pre-filled email to CONTACT_EMAIL
   4. Reveal-on-scroll
   ========================================================================== */

(function () {
  'use strict';

  // Change this one line if the business email changes.
  var CONTACT_EMAIL = 'contact@strongfamilypress.net';

  var root = document.documentElement;
  root.classList.add('js');

  /* ---------------- 1. Mobile menu ---------------- */
  var menuBtn = document.getElementById('menuBtn');
  var panel = document.getElementById('menuPanel');

  function setMenu(open) {
    if (!panel) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.querySelector('.menu-btn-label').textContent = open ? 'Close' : 'Menu';
    document.body.classList.toggle('menu-open', open);
    if (open) {
      panel.hidden = false;
      requestAnimationFrame(function () { panel.classList.add('is-open'); });
    } else {
      panel.classList.remove('is-open');
      setTimeout(function () { if (!panel.classList.contains('is-open')) panel.hidden = true; }, 350);
    }
  }

  if (menuBtn && panel) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }

  /* ---------------- 2. Header + buy bar ---------------- */
  var header = document.getElementById('siteHeader');
  var buyBar = document.getElementById('buyBar');
  var hero = document.getElementById('top');
  var closing = document.getElementById('contact');
  var heroOut = false, closingIn = false;

  function onScroll() {
    if (header) header.classList.toggle('is-solid', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function updateBar() {
    if (!buyBar) return;
    var show = heroOut && !closingIn;
    buyBar.classList.toggle('is-visible', show);
    buyBar.setAttribute('aria-hidden', show ? 'false' : 'true');
    var a = buyBar.querySelector('a');
    if (a) a.tabIndex = show ? 0 : -1;
  }

  if ('IntersectionObserver' in window) {
    if (hero) new IntersectionObserver(function (en) { heroOut = !en[0].isIntersecting; updateBar(); }, { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
    if (closing) new IntersectionObserver(function (en) { closingIn = en[0].isIntersecting; updateBar(); }).observe(closing);
  }

  /* ---------------- 3. Forms -> pre-filled email ---------------- */
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function messageFor(form) {
    return form.querySelector('.form-message') ||
      document.querySelector('.form-message[data-for="' + form.id + '"]');
  }

  function handleForm(form, subjectFor, intro) {
    if (!form) return;
    var msg = messageFor(form);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;

      Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (field) {
        var v = field.value.trim();
        var bad = !v || (field.type === 'email' && !isEmail(v));
        field.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad && !firstBad) firstBad = field;
      });

      if (firstBad) {
        msg.className = 'form-message is-error';
        msg.textContent = firstBad.type === 'email' && firstBad.value.trim()
          ? 'Please enter a valid email address.'
          : 'Please add your name and email.';
        firstBad.focus();
        return;
      }

      var lines = [intro, ''];
      Array.prototype.forEach.call(form.elements, function (el) {
        if (el.name && el.value.trim()) lines.push(el.name + ': ' + el.value.trim());
      });

      window.location.href = 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent(subjectFor(form)) +
        '&body=' + encodeURIComponent(lines.join('\n'));

      msg.className = 'form-message is-ok';
      msg.textContent = 'Your email app should now be open with the message ready — just press send. If nothing opened, write to ';
      var a = document.createElement('a');
      a.href = 'mailto:' + CONTACT_EMAIL;
      a.textContent = CONTACT_EMAIL;
      msg.appendChild(a);
      msg.appendChild(document.createTextNode('.'));
    });
  }

  handleForm(
    document.getElementById('assessmentForm'),
    function () { return 'Please send me the Strong Family Assessment'; },
    'Hi Christopher, please send me the complimentary Strong Family Assessment.'
  );

  handleForm(
    document.getElementById('speakingForm'),
    function (f) {
      var org = f.querySelector('#spOrg').value.trim();
      return 'Speaking enquiry' + (org ? ' — ' + org : '');
    },
    'Hi Christopher, I would like to ask about having you speak at our event.'
  );

  /* ---------------- 4. Reveal on scroll ---------------- */
  var reveals = document.querySelectorAll('.reveal');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!('IntersectionObserver' in window) || reduce) {
    Array.prototype.forEach.call(reveals, function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        // stagger siblings that enter together
        var i = Array.prototype.indexOf.call(el.parentNode.children, el);
        el.style.transitionDelay = Math.min(i, 6) * 70 + 'ms';
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(reveals, function (el) { io.observe(el); });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
