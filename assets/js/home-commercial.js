(() => {
  for (const tablist of document.querySelectorAll('[role="tablist"]')) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    function select(tab) {
      for (const item of tabs) {
        const active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
        document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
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

  const dialog = document.querySelector('.pc-dialog');
  let opener;
  for (const link of document.querySelectorAll('[data-demo]')) {
    link.addEventListener('click', event => {
      if (!dialog || typeof dialog.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      for (const checkbox of dialog.querySelectorAll('input[type="checkbox"]')) {
        if (link.dataset.demo) checkbox.checked = checkbox.value === link.dataset.demo;
      }
      dialog.showModal();
    });
  }
  dialog?.querySelector('.pc-close').addEventListener('click', () => dialog.close());
  dialog?.addEventListener('close', () => {
    (opener?.getClientRects().length ? opener : menu)?.focus();
  });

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
    estimator.querySelector('[type="submit"]').disabled = false;
  }

  const shortcut = document.querySelector('.pc-float');
  if (shortcut) {
    const key = 'plexuscare-voice-shortcut-dismissed';
    try { shortcut.hidden = sessionStorage.getItem(key) === 'yes'; }
    catch { shortcut.hidden = false; }
    shortcut.querySelector('button').addEventListener('click', () => {
      shortcut.hidden = true;
      try { sessionStorage.setItem(key, 'yes'); } catch {}
    });
  }
})();
