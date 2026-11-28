(() => {
  for (const tablist of document.querySelectorAll('[role="tablist"]')) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    function select(tab) {
      for (const item of tabs) {
        const active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(item.getAttribute('aria-controls'));
        panel.hidden = !active;
        panel.setAttribute('aria-hidden', String(!active));
      }
    }
    for (const tab of tabs) tab.addEventListener('click', () => select(tab));
    tablist.addEventListener('keydown', event => {
      const current = tabs.indexOf(event.target);
      if (current < 0) return;
      const next = {
        ArrowRight: (current + 1) % tabs.length,
        ArrowLeft: (current + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(tabs[next]);
      tabs[next].focus();
    });
  }

  const languageGroup = document.querySelector('[data-call-languages]');
  if (languageGroup) {
    const sample = document.querySelector('[data-call-example]');
    const transcript = sample.querySelector('[data-call-transcript]');
    const translation = sample.querySelector('[data-call-translation]');
    const requestedTime = sample.querySelector('[data-call-time]');
    const aroundEleven = requestedTime.textContent;
    const calls = {
      bn: [transcript.textContent, translation.textContent, aroundEleven],
      kn: ['ನಾಳೆ ಬೆಳಿಗ್ಗೆ ೧೧ ಗಂಟೆಗೆ ಗೈನೆಕಾಲಜಿ ವೈದ್ಯರ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬೇಕು.', '“I need a gynaecology appointment tomorrow at 11 a.m.”', 'Tomorrow, 11 a.m.'],
      hi: ['कल सुबह ११ बजे के आसपास गायनेकोलॉजिस्ट को दिखाना है।', '“I’d like to consult a gynaecologist tomorrow around 11 a.m.”', aroundEleven],
      en: ['“Hi, I need a gynaecology slot for tomorrow around 11 a.m.”', '', aroundEleven],
    };
    const languageButtons = [...languageGroup.querySelectorAll('button')];
    let fade;
    for (const button of languageButtons) {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        const language = button.dataset.language;
        const [spoken, translated, time] = calls[language];
        for (const item of languageButtons) item.setAttribute('aria-pressed', String(item === button));
        transcript.lang = language;
        transcript.textContent = spoken;
        translation.textContent = translated;
        translation.hidden = !translated;
        requestedTime.textContent = time;
        fade?.cancel();
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          fade = sample.animate([{ opacity: .58 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
        }
      });
    }
    languageGroup.hidden = false;
  }

  const menu = document.querySelector('.pc-menu');
  menu.closest('header').dataset.enhanced = '';
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') === 'false'));
  });
  menu.closest('nav').addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  document.querySelectorAll('.pc-nav-panel a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  const dialogTemplate = document.getElementById('pc-demo-template');
  const demoSlot = document.querySelector('[data-demo-slot]');
  if (dialogTemplate && typeof window.HTMLDialogElement?.prototype.showModal === 'function') {
    const demoForm = demoSlot.querySelector('[data-contact-form]');
    let activeDialog;
    for (const link of document.querySelectorAll('[data-demo]')) {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (activeDialog) return;
        const dialog = dialogTemplate.content.firstElementChild.cloneNode(true);
        activeDialog = dialog;
        const module = link.dataset.demo;
        if (module) {
          for (const field of demoForm.querySelectorAll('input[name="module"]')) {
            field.checked = field.value === module;
          }
        }
        dialog.querySelector('.pc-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
          demoSlot.prepend(demoForm);
          dialog.remove();
          activeDialog = null;
          (link.getClientRects().length ? link : menu).focus();
        }, { once: true });
        dialog.append(demoForm);
        document.body.append(dialog);
        dialog.showModal();
      });
    }
  }

  const modules = {
    voice: 'Voice Booking',
    emr: 'Smart EMR',
    claims: 'Claims Auto-Adjudication',
    triage: 'ED Triage',
  };
  for (const form of document.querySelectorAll('[data-contact-form]')) {
    const contact = form.elements.contact;
    contact.addEventListener('input', () => contact.setCustomValidity(''));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const details = new FormData(form);
      for (const field of [form.elements.name, form.elements.org]) {
        if (field.value.trim()) continue;
        field.value = '';
        field.reportValidity();
        return;
      }
      const replyTo = details.get('contact').trim();
      const phoneDigits = replyTo.replace(/\D/g, '');
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo);
      const phone = /^\+?[\d\s().-]+$/.test(replyTo) && phoneDigits.length >= 7 && phoneDigits.length <= 15;
      if (!email && !phone) {
        contact.setCustomValidity('Enter a work email or a phone number.');
        contact.reportValidity();
        return;
      }
      const interest = details.getAll('module').map(key => modules[key]).join(', ') || 'Help me choose';
      const message = [
        'Hello PlexusCare, I’d like to book a live demo.',
        'Name: ' + details.get('name').trim(),
        'Hospital / clinic: ' + details.get('org').trim(),
        'Role: ' + details.get('role'),
        'Work email or phone: ' + replyTo,
        'Modules: ' + interest,
      ].join('\n');
      if (event.submitter?.value === 'email') {
        const subject = encodeURIComponent('PlexusCare demo request');
        window.location.assign('mailto:arup@plexus-care.com?subject=' + subject + '&body=' + encodeURIComponent(message.replace(/\n/g, '\r\n')));
      } else {
        window.location.assign('https://wa.me/919582220608?text=' + encodeURIComponent(message));
      }
    });
    for (const button of form.querySelectorAll('[type="submit"]')) button.disabled = false;
  }

  const estimator = document.querySelector('.pc-roi');
  if (estimator) {
    const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
    const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
    const result = estimator.querySelector('output');
    estimator.addEventListener('submit', event => {
      event.preventDefault();
      const inputs = new FormData(estimator);
      const hours = Number(inputs.get('claims')) * (Number(inputs.get('current')) - Number(inputs.get('target'))) / 60;
      if (hours <= 0) {
        result.textContent = 'These timings do not show a time saving.';
        return;
      }
      const rate = inputs.get('rate');
      result.textContent = number.format(hours) + ' staff hours per month' +
        (rate === '' ? '.' : ' · ' + rupees.format(hours * Number(rate)) + ' in estimated staff time.');
    });
    const calculate = estimator.querySelector('[type="submit"]');
    calculate.disabled = false;
    const presets = estimator.querySelector('[data-roi-presets]');
    for (const button of presets.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        estimator.elements.claims.value = button.dataset.claims;
        estimator.elements.current.value = button.dataset.current;
        estimator.elements.target.value = button.dataset.target;
        estimator.requestSubmit(calculate);
      });
    }
    presets.hidden = false;
  }

  const shortcutTemplate = document.getElementById('pc-shortcut-template');
  if (shortcutTemplate && 'IntersectionObserver' in window) {
    const heroLink = document.querySelector('[data-voice-hero]');
    const demoSection = document.getElementById('demo');
    const shortcut = shortcutTemplate.content.firstElementChild.cloneNode(true);
    const key = 'plexuscare-voice-shortcut-dismissed';
    try { if (sessionStorage.getItem(key) === 'yes') return; } catch {}
    const observer = new IntersectionObserver(() => {
      const pastHero = heroLink.getBoundingClientRect().bottom <= 0;
      const beforeDemo = demoSection.getBoundingClientRect().top >= window.innerHeight;
      if (pastHero && beforeDemo) {
        if (!shortcut.isConnected) document.body.append(shortcut);
      } else {
        shortcut.remove();
      }
    });
    observer.observe(heroLink);
    observer.observe(demoSection);
    shortcut.querySelector('button').addEventListener('click', () => {
      observer.disconnect();
      shortcut.remove();
      try { sessionStorage.setItem(key, 'yes'); } catch {}
    });
  }
})();
