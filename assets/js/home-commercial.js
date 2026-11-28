(() => {
  const steps = [
    ['Appointment request captured', 'A patient calls in their preferred language. The front desk can follow up on the request and confirm the appointment.'],
    ['Clinical information ready for review', 'The care team can review draft notes and the triage brief with the source information in view.'],
    ['Claims checked before submission', 'Staff can review documentation and policy mismatches before submitting a pre-authorisation request.'],
  ];
  const stepButtons = [...document.querySelectorAll('[data-step]')];
  for (const button of stepButtons) {
    button.addEventListener('click', () => {
      const [title, copy] = steps[Number(button.dataset.step)];
      document.querySelector('[data-step-title]').textContent = title;
      document.querySelector('[data-step-copy]').textContent = copy;
      stepButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    });
  }

  const menu = document.querySelector('.pc-menu');
  menu.closest('header').dataset.enhanced = '';
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') === 'false'));
  });
  document.querySelectorAll('.pc-links a').forEach(link => {
    link.addEventListener('click', () => menu.setAttribute('aria-expanded', 'false'));
  });

  const dialog = document.querySelector('.pc-dialog');
  let opener;
  for (const link of document.querySelectorAll('[data-demo]')) {
    link.addEventListener('click', event => {
      if (typeof dialog.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      for (const checkbox of dialog.querySelectorAll('input[type="checkbox"]')) {
        if (link.dataset.demo) checkbox.checked = checkbox.value === link.dataset.demo;
      }
      dialog.showModal();
    });
  }
  dialog.querySelector('.pc-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus());

  const modules = {
    voice: 'Voice Booking',
    emr: 'Smart EMR',
    claims: 'Claims Auto-Adjudication',
    triage: 'ED Triage',
  };
  for (const form of document.querySelectorAll('.pc-demo-form')) {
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
      window.location.assign('https://wa.me/919582220608?text=' + encodeURIComponent(message));
    });
    form.querySelector('[type="submit"]').disabled = false;
  }
})();
