(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var burger   = document.getElementById('burger');
  var drawer   = document.getElementById('drawer');
  var backdrop = document.getElementById('drawerBackdrop');
  var closeBtn = document.getElementById('drawerClose');

  if (burger && drawer && backdrop) {
    var FOCUSABLE = 'a[href], button:not([disabled])';
    var isOpen = false;

    var openDrawer = function () {
      if (isOpen) return;
      isOpen = true;
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
      burger.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      var first = drawer.querySelector(FOCUSABLE);
      if (first) first.focus();
    };

    var closeDrawer = function () {
      if (!isOpen) return;
      isOpen = false;
      drawer.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      burger.focus();
    };

    burger.addEventListener('click', openDrawer);
    backdrop.addEventListener('click', closeDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

    drawer.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeDrawer();
    });

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;

      if (e.key === 'Escape') { closeDrawer(); return; }
      if (e.key !== 'Tab') return;

      var items = drawer.querySelectorAll(FOCUSABLE);
      if (!items.length) return;
      var first = items[0];
      var last  = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    });

    var wide = window.matchMedia('(min-width: 721px)');
    var onWide = function (e) { if (e.matches) closeDrawer(); };
    if (wide.addEventListener) wide.addEventListener('change', onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  var revealables = document.querySelectorAll('.reveal');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    for (var i = 0; i < revealables.length; i++) revealables[i].classList.add('in');
  } else {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        obs.unobserve(e.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -60px 0px' });

    revealables.forEach(function (el) { obs.observe(el); });
  }


  var form = document.getElementById('formPartenariat');
  var formMsg = document.getElementById('formMessage');

  if (form && formMsg) {
    var ENDPOINT = 'https://allameo.app/api/contact';

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!form.reportValidity()) return;

      var bouton = form.querySelector('button[type="submit"]');
      var donnees = {};
      new FormData(form).forEach(function (v, k) { donnees[k] = v; });
      donnees.consentement = form.consentement.checked;
      donnees.source = 'allameo.com';

      bouton.disabled = true;
      formMsg.className = 'f-msg';
      formMsg.textContent = 'Envoi en cours…';

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(donnees)
      })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          formMsg.className = 'f-msg ok';
          formMsg.textContent = 'Message envoyé. Nous revenons vers vous sous deux jours ouvrés.';
        })
        .catch(function () {
          formMsg.className = 'f-msg ko';
          formMsg.innerHTML = "L'envoi a échoué. Écrivez-nous directement à " +
            '<a href="mailto:contact@allameo.com">contact@allameo.com</a>.';
        })
        .then(function () { bouton.disabled = false; });
    });
  }

  var toTop  = document.getElementById('toTop');
  var header = document.querySelector('.site-header');

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  if (toTop || header) {
    var ticking = false;

    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var y = window.scrollY || window.pageYOffset;
        if (toTop)  toTop.classList.toggle('is-visible', y > 600);
        if (header) header.classList.toggle('is-scrolled', y > 40);
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---- compte a rebours compact (en-tete et menu mobile) ---- */
  var pastilles = document.querySelectorAll('.cd-mini');
  if (pastilles.length) {
    var ouverture = new Date('2027-01-01T00:00:00+01:00').getTime();

    var majPastilles = function () {
      var reste = ouverture - Date.now();
      var texte;
      if (reste <= 0) {
        texte = 'ouvert';
      } else {
        var jours = Math.floor(reste / 86400000);
        if (jours >= 1) {
          texte = 'J-' + jours;
        } else {
          var heures = Math.floor(reste / 3600000);
          texte = heures >= 1 ? 'H-' + heures : 'imminent';
        }
      }
      for (var i = 0; i < pastilles.length; i++) {
        pastilles[i].textContent = texte;
      }
    };

    majPastilles();
    setInterval(majPastilles, 60000);
  }

  // Démo vidéo des fonctionnalités : une seule vidéo joue, celle du centre ; à sa fin, on passe à la suivante.
  var demo = document.querySelector('[data-demo]');

  if (demo) {
    var piste   = demo.querySelector('.demo-track');
    var diapos  = demo.querySelectorAll('.demo-slide');
    var onglets = demo.querySelectorAll('.demo-tab');
    var points  = demo.querySelectorAll('.demo-dot');
    var texte   = demo.querySelector('.demo-desc');
    var lecture = demo.querySelector('.demo-lecture');
    var barre   = demo.querySelector('.demo-tabs');
    var actif = 0;
    var enLecture = !reduceMotion;
    var visible = !('IntersectionObserver' in window);
    var cible = -1, cibleFin = 0, minuteurTexte;

    var video = function (i) { return diapos[i].querySelector('video'); };

    var joue = function () {
      for (var i = 0; i < diapos.length; i++) {
        var v = video(i);
        if (i === actif && enLecture && visible) {
          v.preload = 'auto';
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else if (!v.paused) {
          v.pause();
        }
      }
    };

    var majLecture = function () {
      lecture.classList.toggle('is-paused', !enLecture);
      lecture.setAttribute('aria-label', enLecture ? 'Mettre en pause' : 'Lancer la lecture');
    };

    var active = function (i) {
      if (i === actif) return;
      var avant = video(actif);
      avant.pause();
      try { avant.currentTime = 0; } catch (e) {}
      actif = i;
      for (var k = 0; k < diapos.length; k++) {
        diapos[k].classList.toggle('is-active', k === i);
        if (k === i) {
          onglets[k].setAttribute('aria-current', 'true');
          points[k].setAttribute('aria-current', 'true');
        } else {
          onglets[k].removeAttribute('aria-current');
          points[k].removeAttribute('aria-current');
        }
      }
      // En mobile, les onglets tiennent sur une ligne qui défile : on y recentre l'onglet actif.
      if (barre.scrollWidth > barre.clientWidth) {
        barre.scrollTo({
          left: onglets[i].offsetLeft - (barre.clientWidth - onglets[i].offsetWidth) / 2,
          behavior: reduceMotion ? 'auto' : 'smooth'
        });
      }
      clearTimeout(minuteurTexte);
      texte.classList.add('is-out');
      minuteurTexte = setTimeout(function () {
        texte.textContent = diapos[i].getAttribute('data-desc');
        texte.classList.remove('is-out');
      }, 180);
      joue();
    };

    var va = function (i, doux) {
      i = (i + diapos.length) % diapos.length;
      var d = diapos[i];
      cible = i;
      cibleFin = Date.now() + 1500;
      piste.scrollTo({
        left: d.offsetLeft + d.offsetWidth / 2 - piste.clientWidth / 2,
        behavior: doux && !reduceMotion ? 'smooth' : 'auto'
      });
      active(i);
    };

    // Le doigt fait défiler la rangée : la diapositive la plus proche du centre devient l'active.
    var attente = false;
    piste.addEventListener('scroll', function () {
      if (attente) return;
      attente = true;
      window.requestAnimationFrame(function () {
        attente = false;
        var centre = piste.scrollLeft + piste.clientWidth / 2, proche = 0, ecart = Infinity;
        for (var i = 0; i < diapos.length; i++) {
          var e = Math.abs(diapos[i].offsetLeft + diapos[i].offsetWidth / 2 - centre);
          if (e < ecart) { ecart = e; proche = i; }
        }
        if (cible >= 0 && Date.now() < cibleFin) {
          if (proche === cible) cible = -1;
          return;
        }
        cible = -1;
        active(proche);
      });
    }, { passive: true });

    Array.prototype.forEach.call(diapos, function (d, i) {
      onglets[i].addEventListener('click', function () { va(i, true); });
      points[i].addEventListener('click', function () { va(i, true); });
      d.addEventListener('click', function () {
        if (i !== actif) { va(i, true); return; }
        if (video(i).paused) { enLecture = true; majLecture(); joue(); }
      });
      video(i).addEventListener('ended', function () {
        if (i === actif && enLecture) va(i + 1, true);
      });
    });

    Array.prototype.forEach.call(demo.querySelectorAll('[data-pas]'), function (b) {
      b.addEventListener('click', function () { va(actif + Number(b.getAttribute('data-pas')), true); });
    });

    lecture.addEventListener('click', function () {
      enLecture = !enLecture;
      majLecture();
      joue();
    });

    if (!visible) {
      new IntersectionObserver(function (entrees) {
        visible = entrees[0].isIntersecting;
        joue();
      }, { threshold: .25 }).observe(piste);
    }

    window.addEventListener('resize', function () { va(actif, false); });

    diapos[0].classList.add('is-active');
    majLecture();
    joue();
  }
})();

/* Contact WhatsApp, injecte sur toutes les pages depuis ce fichier plutot que recopie
   dans les 61 fichiers HTML : une seule source a maintenir si le lien change. */
(function () {
  var LIEN = 'https://wa.me/message/TDK4Y4DHAIBML1';
  var GLYPHE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
    + '<path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38'
    + 'c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15'
    + 'c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.19-.31a8.26 8.26 0 01-1.26-4.38'
    + 'c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.23 3.7 8.23 8.24 0 4.54-3.69 8.24-8.23 8.24z'
    + 'm4.52-6.16c-.25-.12-1.47-.72-1.7-.8-.22-.08-.39-.12-.55.12-.16.25-.64.8-.78.97'
    + '-.14.16-.28.18-.53.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72'
    + '-.14-.25-.02-.38.11-.5.11-.11.25-.28.37-.42.12-.14.16-.25.25-.41.08-.17.04-.31'
    + '-.04-.43-.08-.12-.55-1.33-.75-1.82-.2-.47-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.31'
    + '-.22.25-.84.82-.84 2 0 1.18.86 2.32.98 2.48.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4'
    + '1.37.51.58.18 1.1.16 1.52.1.46-.07 1.52-.62 1.73-1.22.21-.6.21-1.11.15-1.22'
    + '-.06-.11-.23-.18-.48-.3z"/></svg>';

  function lien(classe, libelle) {
    var a = document.createElement('a');
    a.href = LIEN;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'Nous écrire sur WhatsApp');
    a.innerHTML = GLYPHE + (libelle ? '<span>' + libelle + '</span>' : '');
    if (classe) { a.className = classe; }
    return a;
  }

  document.body.appendChild(lien('wa-flottant', ''));

  /* En desktop, juste avant le bouton de préinscription pour ne pas lui voler la place. */
  var liste = document.querySelector('.site-header .nav ul');
  if (liste && liste.lastElementChild) {
    var li = document.createElement('li');
    li.className = 'wa-entete';
    li.appendChild(lien('', 'WhatsApp'));
    liste.insertBefore(li, liste.lastElementChild);
  }
})();
