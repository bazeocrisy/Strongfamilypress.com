/* ==========================================================================
   Strong Family Press — script.js
   Vanilla JavaScript only. No libraries, no build step.

   1. Mobile navigation
   2. Header shadow + sticky "Buy now" bar on phones
   3. Forms -> open a pre-filled email to CONTACT_EMAIL
   4. Gentle reveal-on-scroll
   ========================================================================== */

(function () {
  'use strict';

  // Change this one line if the business email changes.
  var CONTACT_EMAIL = 'contact@strongfamilypress.net';

  document.documentElement.classList.add('js');

  /* ---------------- 1. Mobile navigation ---------------- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('primaryNav');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        setMenu(false);
      }
    });
  }

  /* ---------------- 2. Header + buy bar ---------------- */
  var header = document.getElementById('siteHeader');
  var buyBar = document.getElementById('buyBar');
  var hero = document.getElementById('top');
  var cta = document.getElementById('contact');
  var heroOut = false;
  var ctaIn = false;

  function updateBuyBar() {
    if (!buyBar) return;
    var show = heroOut && !ctaIn;
    buyBar.classList.toggle('is-visible', show);
    buyBar.setAttribute('aria-hidden', show ? 'false' : 'true');
    var link = buyBar.querySelector('a');
    if (link) link.tabIndex = show ? 0 : -1;
  }

  window.addEventListener('scroll', function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    if (hero) {
      new IntersectionObserver(function (entries) {
        heroOut = !entries[0].isIntersecting;
        updateBuyBar();
      }, { rootMargin: '-40% 0px 0px 0px' }).observe(hero);
    }
    if (cta) {
      new IntersectionObserver(function (entries) {
        ctaIn = entries[0].isIntersecting;
        updateBuyBar();
      }).observe(cta);
    }
  }

  /* ---------------- 3. Forms -> pre-filled email ---------------- */
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function handleForm(form, subjectFor, intro) {
    if (!form) return;
    var msg = form.querySelector('.form-message');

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
        msg.textContent = firstBad.type === 'email'
          ? 'Please enter a valid email address.'
          : 'Please fill in your name and email.';
        firstBad.focus();
        return;
      }

      var lines = [intro, ''];
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || !el.value.trim()) return;
        lines.push(el.name + ': ' + el.value.trim());
      });

      var href = 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent(subjectFor(form)) +
        '&body=' + encodeURIComponent(lines.join('\n'));

      window.location.href = href;

      msg.className = 'form-message is-ok';
      msg.innerHTML = '';
      msg.appendChild(document.createTextNode(
        'Your email app should now be open with your message ready. Just press send. ' +
        'If nothing opened, email us directly at '));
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
    'Hi Christopher, please send me the free Strong Family Assessment.'
  );

  handleForm(
    document.getElementById('speakingForm'),
    function (f) {
      var org = f.querySelector('#spOrg').value.trim();
      return 'Speaking inquiry' + (org ? ' — ' + org : '');
    },
    'Hi Christopher, I would like to ask about having you speak at our event.'
  );

  /* ---------------- 4. Reveal on scroll ---------------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    var targets = document.querySelectorAll('.section-head, .compare-card, .step, .phase, .buy-card, .author-photo, .talk-card, .assessment-card, .form-card');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(targets, function (el) {
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  /* Footer year */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
