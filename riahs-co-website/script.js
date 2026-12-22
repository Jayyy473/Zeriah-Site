document.documentElement.classList.add('js');

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Give internal page changes a brief, gentle fade while preserving normal link behavior.
  if (!reduceMotion) {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin || (destination.pathname === window.location.pathname && destination.search === window.location.search)) return;
      event.preventDefault();
      document.body.classList.add('page-leaving');
      window.setTimeout(() => { window.location.href = destination.href; }, 180);
    });
  }

  // Subtle, decorative sprinkles on the page edges.
  const sprinkleLayer = document.querySelector('[data-sprinkles]');
  if (sprinkleLayer && !reduceMotion) {
    const colours = ['#f7a9c6', '#f4c8b5', '#e8c5d5', '#edcfae', '#c9d9cc'];
    for (let i = 0; i < 15; i += 1) {
      const sprinkle = document.createElement('span');
      sprinkle.className = 'sprinkle';
      sprinkle.style.left = (4 + Math.random() * 92) + '%';
      sprinkle.style.top = (Math.random() * 100) + '%';
      sprinkle.style.backgroundColor = colours[i % colours.length];
      sprinkle.style.animationDelay = (-Math.random() * 18) + 's';
      sprinkle.style.animationDuration = (14 + Math.random() * 15) + 's';
      sprinkle.style.setProperty('--sway', ((Math.random() - 0.5) * 110) + 'px');
      sprinkleLayer.appendChild(sprinkle);
    }
  }

  // Accessible mobile navigation.
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.site-nav');
  const closeMenu = () => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    navigation.classList.remove('is-open');
  };
  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      menuButton.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
      navigation.classList.toggle('is-open', !open);
    });
    navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', () => { if (window.innerWidth > 680) closeMenu(); });
  }

  // Reveal sections as they enter view; content stays visible without observer support.
  const revealItems = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(item => item.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => observer.observe(item));
  }

  // Manual and automatic image carousel on the homepage.
  const carousel = document.querySelector('[data-carousel]');
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('[data-carousel-slide]'));
    const dots = Array.from(carousel.querySelectorAll('[data-carousel-dot]'));
    const previous = carousel.querySelector('[data-carousel-prev]');
    const next = carousel.querySelector('[data-carousel-next]');
    let index = 0;
    let timer = null;
    const show = nextIndex => {
      if (!slides.length) return;
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.hidden = i !== index;
        slide.setAttribute('aria-hidden', String(i !== index));
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle('is-active', i === index);
        if (i === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    };
    const stop = () => { if (timer) window.clearInterval(timer); timer = null; };
    const start = () => {
      stop();
      if (!reduceMotion && slides.length > 1) timer = window.setInterval(() => show(index + 1), 5200);
    };
    if (previous) previous.addEventListener('click', () => { show(index - 1); start(); });
    if (next) next.addEventListener('click', () => { show(index + 1); start(); });
    dots.forEach(dot => dot.addEventListener('click', () => {
      const requested = Number(dot.getAttribute('data-carousel-dot'));
      if (Number.isInteger(requested)) show(requested);
      start();
    }));
    carousel.addEventListener('mouseenter', stop);
    carousel.addEventListener('mouseleave', start);
    carousel.addEventListener('focusin', stop);
    carousel.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    show(0);
    start();
  }

  // Keep the footer copyright year current.
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  // Product pages link to a preselected enquiry topic.
  const topicSelect = document.querySelector('#contact-topic');
  if (topicSelect) {
    const requested = new URLSearchParams(window.location.search).get('product');
    if (requested) {
      const option = Array.from(topicSelect.options).find(item => item.value.toLowerCase() === requested.toLowerCase());
      if (option) topicSelect.value = option.value;
    }
  }

  // There is no server-side form endpoint, so prepare an email in the visitor's mail app.
  const contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    contactForm.addEventListener('submit', event => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      const form = new FormData(contactForm);
      const name = String(form.get('name') || '').trim();
      const email = String(form.get('email') || '').trim();
      const topic = String(form.get('topic') || 'General enquiry');
      const message = String(form.get('message') || '').trim();
      const subject = 'Beaded Fairyland enquiry — ' + topic;
      const body = ['Hello Beaded Fairyland,', '', message, '', 'Name: ' + name, 'Email: ' + email, 'Enquiry: ' + topic].join('\n');
      const mailto = 'mailto:riah.dreamland@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      const status = document.querySelector('[data-form-status]');
      if (status) status.textContent = 'Your email app should open with the enquiry ready to send.';
      window.location.href = mailto;
    });
  }
})();
