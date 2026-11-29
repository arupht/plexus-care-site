(() => {
  function cycleWorkflow(tablist, tabs, select) {
    const consoleCard = tablist.closest('.pc-visual');
    const controls = consoleCard.querySelector('[data-workflow-cycle]');
    const toggle = controls.querySelector('button');
    const progress = controls.querySelector('.pc-cycle-track span');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let cycling = true;
    let inView = false;
    let hovering = false;
    let animation;

    function advance() {
      const current = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');
      if (animation?.playState === 'finished') select(tabs[(current + 1) % tabs.length]);
      animation = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 6000, fill: 'both' });
      animation.onfinish = advance;
    }

    function sync() {
      controls.hidden = reduced.matches;
      consoleCard.toggleAttribute('data-motion-idle', !inView || document.hidden || reduced.matches);
      const focused = consoleCard.contains(document.activeElement);
      if (cycling && inView && !hovering && !focused && !document.hidden && !reduced.matches) {
        if (!animation) advance();
        else if (animation.playState === 'paused') animation.play();
      } else if (animation?.playState === 'running') {
        animation.pause();
      }
    }

    function setCycling(enabled) {
      cycling = enabled;
      animation?.cancel();
      animation = null;
      toggle.textContent = cycling ? 'Pause auto-cycle' : 'Resume auto-cycle';
      sync();
    }

    toggle.addEventListener('click', () => setCycling(!cycling));
    consoleCard.addEventListener('click', event => {
      if (cycling && !controls.contains(event.target)) setCycling(false);
    });
    tablist.addEventListener('keydown', event => {
      if (cycling && event.target.getAttribute('role') === 'tab' &&
          ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) setCycling(false);
    });
    consoleCard.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') hovering = true;
      sync();
    });
    consoleCard.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const bounds = consoleCard.getBoundingClientRect();
      consoleCard.style.setProperty('--pc-spot-x', `${event.clientX - bounds.left}px`);
      consoleCard.style.setProperty('--pc-spot-y', `${event.clientY - bounds.top}px`);
    });
    consoleCard.addEventListener('pointerleave', () => { hovering = false; sync(); });
    consoleCard.addEventListener('focusin', sync);
    consoleCard.addEventListener('focusout', () => requestAnimationFrame(sync));
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .15;
      sync();
    }, { threshold: .15 }).observe(consoleCard);
    sync();
  }

  for (const tablist of document.querySelectorAll('[role="tablist"]')) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const workflow = tablist.closest('.pc-visual');
    const step = workflow?.querySelector('[data-console-step]');
    const module = workflow?.querySelector('[data-console-module]');
    const pager = tablist.closest('.pc-tour-shell')?.querySelector('[data-tour-pager]');
    const tourStep = pager?.querySelector('[data-tour-step]');
    const previousScreen = pager?.querySelector('[data-tour-previous]');
    const nextScreen = pager?.querySelector('[data-tour-next]');
    function select(tab) {
      for (const item of tabs) {
        const active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(item.getAttribute('aria-controls'));
        panel.hidden = !active;
        panel.setAttribute('aria-hidden', String(!active));
      }
      if (step) {
        step.textContent = `Step ${tabs.indexOf(tab) + 1}/${tabs.length}`;
        module.textContent = tab.textContent.trim();
      }
      if (pager) {
        const index = tabs.indexOf(tab);
        tourStep.textContent = `Screen ${index + 1} of ${tabs.length}`;
        previousScreen.setAttribute('aria-disabled', String(index === 0));
        nextScreen.setAttribute('aria-disabled', String(index === tabs.length - 1));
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
    if (tablist.classList.contains('pc-steps') && 'IntersectionObserver' in window) {
      cycleWorkflow(tablist, tabs, select);
    }
    if (pager) {
      for (const [control, movement] of [[previousScreen, -1], [nextScreen, 1]]) {
        control.addEventListener('click', () => {
          const active = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');
          const destination = tabs[active + movement];
          if (destination) select(destination);
        });
      }
      pager.hidden = false;
    }
  }

  for (const screen of document.querySelectorAll('.pc-tour-screen')) {
    const callouts = screen.querySelector('.pc-tour-hotspots');
    const insight = screen.querySelector('[data-tour-insight]');
    const buttons = [...callouts.querySelectorAll('[data-tour-hotspot]')];
    const instruction = insight.textContent;
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const selected = button.getAttribute('aria-pressed') !== 'true';
        for (const item of buttons) {
          const active = selected && item === button;
          item.setAttribute('aria-pressed', String(active));
          document.getElementById(item.dataset.tourHotspot).toggleAttribute('data-tour-highlight', active);
        }
        insight.textContent = selected ? button.dataset.tourNote : instruction;
      });
    }
    callouts.hidden = false;
    insight.hidden = false;
  }

  const languageGroup = document.querySelector('[data-call-languages]');
  if (languageGroup) {
    const voicePanel = languageGroup.closest('[role="tabpanel"]');
    const playSample = voicePanel.querySelector('[data-sample-play]');
    const sample = document.querySelector('[data-call-example]');
    const transcript = sample.querySelector('[data-call-transcript]');
    const translation = sample.querySelector('[data-call-translation]');
    const requestedTime = sample.querySelector('[data-call-time]');
    const aroundEleven = requestedTime.textContent;
    const fields = Object.fromEntries([...sample.querySelectorAll('[data-call-field]')].map(field => [field.dataset.callField, field]));
    const phaseTimes = [0, 1280, 2530];
    const calls = {
      bn: [
        [['কাল সকাল ১১টার দিকে', 'slot'], ['গাইনির ডাক্তার', 'department'], ['দেখাতে চাই।']],
        translation.textContent, aroundEleven,
      ],
      kn: [
        [['ನಾಳೆ ಬೆಳಿಗ್ಗೆ ೧೧ ಗಂಟೆಗೆ', 'slot'], ['ಗೈನೆಕಾಲಜಿ ವೈದ್ಯರ', 'department'], ['ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬೇಕು.']],
        '“I need a gynaecology appointment tomorrow at 11 a.m.”', 'Tomorrow, 11:00 AM',
      ],
      hi: [
        [['कल सुबह ११ बजे के आसपास', 'slot'], ['गायनेकोलॉजिस्ट को', 'department'], ['दिखाना है।']],
        '“I’d like to consult a gynaecologist tomorrow around 11 a.m.”', aroundEleven,
      ],
      en: [
        [['“Hi, I need a gynaecology slot', 'department'], ['for tomorrow'], ['around 11 a.m.”', 'slot']],
        '', aroundEleven,
      ],
    };
    const languageButtons = [...languageGroup.querySelectorAll('button')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let language = transcript.lang;
    let phraseNodes = [];
    let timers = [];
    let stopAudio;
    let fade;

    function renderTranscript() {
      const [phrases, translated, time] = calls[language];
      phraseNodes = phrases.map(([spoken]) => {
        const span = document.createElement('span');
        span.textContent = spoken;
        return span;
      });
      transcript.lang = language;
      transcript.replaceChildren(...phraseNodes.flatMap((node, index) => index ? [' ', node] : [node]));
      translation.textContent = translated;
      translation.hidden = !translated;
      requestedTime.textContent = time;
    }

    function stopSample(completed = false) {
      timers.forEach(clearTimeout);
      timers = [];
      stopAudio?.();
      stopAudio = undefined;
      delete voicePanel.dataset.playing;
      delete voicePanel.dataset.samplePhase;
      playSample.textContent = 'Play Voice Sample';
      for (const node of phraseNodes) delete node.dataset.callHighlight;
      if (!completed) {
        for (const field of Object.values(fields)) delete field.dataset.callReady;
      }
    }

    function launchAudio(phrases) {
      const engine = window.speechSynthesis;
      const voices = engine?.getVoices().filter(voice =>
        voice.localService && voice.lang.toLowerCase().split(/[-_]/)[0] === language) ?? [];
      const voice = voices.find(candidate => candidate.lang.toLowerCase() === language + '-in') ?? voices[0];
      if (voice && typeof SpeechSynthesisUtterance === 'function') {
        const speech = new SpeechSynthesisUtterance(phrases.map(([spoken]) => spoken).join(' ').replace(/[“”]/g, ''));
        speech.voice = voice;
        speech.lang = voice.lang;
        speech.rate = 1.12;
        speech.volume = .7;
        engine.speak(speech);
        return () => engine.cancel();
      }

      const Audio = window.AudioContext ?? window.webkitAudioContext;
      if (!Audio) return;
      let audio;
      try {
        audio = new Audio();
        const notes = audio.createOscillator();
        const level = audio.createGain();
        const start = audio.currentTime + .04;
        notes.type = 'sine';
        level.gain.value = 0;
        for (const [index, position] of phaseTimes.entries()) {
          const when = start + position / 1000;
          notes.frequency.setValueAtTime([227, 262, 294][index], when);
          level.gain.setValueAtTime(0, when);
          level.gain.linearRampToValueAtTime(.028, when + .045);
          level.gain.linearRampToValueAtTime(0, when + .22);
        }
        notes.connect(level).connect(audio.destination);
        notes.start(start);
        notes.stop(start + 3);
        audio.resume().catch(() => {});
        return () => audio.close().catch(() => {});
      } catch {
        audio?.close().catch(() => {});
      }
    }

    function showPhase(index) {
      const [phrases] = calls[language];
      const priorField = phrases[index - 1]?.[1];
      if (priorField) fields[priorField].dataset.callReady = '';
      voicePanel.dataset.samplePhase = String(index + 1);
      for (const [position, node] of phraseNodes.entries()) {
        node.toggleAttribute('data-call-highlight', position === index);
      }
    }

    playSample.addEventListener('click', () => {
      if (timers.length) {
        stopSample();
        return;
      }
      stopSample();
      voicePanel.dataset.playing = '';
      playSample.textContent = 'Stop Voice Sample';
      showPhase(0);
      const [phrases] = calls[language];
      stopAudio = launchAudio(phrases);
      timers = [
        ...phaseTimes.slice(1).map((time, index) => setTimeout(() => showPhase(index + 1), time)),
        setTimeout(() => showPhase(phraseNodes.length), 3450),
        setTimeout(() => { fields.abdm.dataset.callReady = ''; }, 3670),
        setTimeout(() => stopSample(true), 4000),
      ];
    });

    new MutationObserver(() => {
      if (voicePanel.hidden && timers.length) stopSample();
    }).observe(voicePanel, { attributeFilter: ['hidden'] });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && timers.length) stopSample();
    });

    for (const button of languageButtons) {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        stopSample();
        language = button.dataset.language;
        for (const item of languageButtons) item.setAttribute('aria-pressed', String(item === button));
        renderTranscript();
        fade?.cancel();
        if (!reduced.matches) {
          fade = sample.animate([{ opacity: .58 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
        }
      });
    }
    renderTranscript();
    languageGroup.hidden = false;
    playSample.hidden = false;

    const tilePlay = document.querySelector('[data-sample-from-tile]');
    tilePlay?.addEventListener('click', () => {
      if (voicePanel.hidden) document.getElementById('tab-voice').click();
      playSample.focus({ preventScroll: true });
      voicePanel.scrollIntoView({ block: 'center', behavior: 'instant' });
      if (!timers.length) playSample.click();
    });
    if (tilePlay) tilePlay.hidden = false;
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

  const sampleReview = document.querySelector('[data-tour-review]');
  if (sampleReview) {
    const button = sampleReview.querySelector('button');
    const status = sampleReview.querySelector('[role="status"]');
    button.addEventListener('click', () => {
      const signed = button.getAttribute('aria-pressed') === 'false';
      button.setAttribute('aria-pressed', String(signed));
      status.textContent = signed ? 'Sample note · Signed in this preview' : 'Sample note · Awaiting review';
    });
    sampleReview.hidden = false;
  }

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
        const selectedModules = link.dataset.demo.split(' ').filter(Boolean);
        if (selectedModules.length) {
          for (const field of demoForm.querySelectorAll('input[name="module"]')) {
            field.checked = selectedModules.includes(field.value);
          }
        }
        const role = demoForm.elements.role;
        const previousRole = role.value;
        const suggestedRole = link.dataset.demoRole;
        if (suggestedRole) role.value = suggestedRole;
        const segment = link.dataset.demoSegment;
        const context = link.dataset.voiceEstimate || link.dataset.demoContext || (segment && 'Tailored demo · ' + segment);
        if (context) {
          const summary = dialog.querySelector('[data-pilot-context]');
          summary.textContent = context;
          summary.hidden = false;
          demoForm.dataset.pilotEstimate = context;
        }
        dialog.querySelector('.pc-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
          if (suggestedRole && role.value === suggestedRole) role.value = previousRole;
          delete demoForm.dataset.pilotEstimate;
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
      const messageLines = [
        'Hello PlexusCare, I’d like to book a live demo.',
        'Name: ' + details.get('name').trim(),
        'Hospital / clinic: ' + details.get('org').trim(),
        'Role: ' + details.get('role'),
        'Work email or phone: ' + replyTo,
        'Modules: ' + interest,
      ];
      if (form.dataset.pilotEstimate) messageLines.push(form.dataset.pilotEstimate);
      const message = messageLines.join('\n');
      if (event.submitter?.value === 'email') {
        const subject = encodeURIComponent('PlexusCare demo request');
        window.location.assign('mailto:arup@plexus-care.com?subject=' + subject + '&body=' + encodeURIComponent(message.replace(/\n/g, '\r\n')));
      } else {
        window.location.assign('https://wa.me/919582220608?text=' + encodeURIComponent(message));
      }
    });
    for (const button of form.querySelectorAll('[type="submit"]')) button.disabled = false;
  }

  const voiceEstimator = document.querySelector('.pc-voice-roi');
  if (voiceEstimator) {
    const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
    const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
    const fields = voiceEstimator.elements;
    const presets = voiceEstimator.querySelector('[data-voice-presets]');
    const empty = voiceEstimator.querySelector('[data-voice-empty]');
    const results = voiceEstimator.querySelector('[data-voice-results]');
    const revenueRow = results.querySelector('[data-revenue]');
    const values = Object.fromEntries([...results.querySelectorAll('[data-result]')].map(node => [node.dataset.result, node]));
    const request = voiceEstimator.querySelector('[data-voice-request]');
    const requestLink = request.querySelector('a');
    function calculateVoice() {
      const valid = voiceEstimator.checkValidity();
      empty.hidden = valid;
      results.hidden = request.hidden = !valid;
      if (!valid) return;
      const calls = fields.calls.valueAsNumber;
      const missed = fields.missed.valueAsNumber;
      const conversion = fields.conversion.valueAsNumber;
      const value = Number(fields.value.value);
      const captured = calls * missed / 100;
      const booked = Math.round(captured * conversion / 100);
      const hours = Math.round(calls * 3.5 / 60);
      const revenue = rupees.format(booked * value);
      values.captured.textContent = number.format(captured);
      values.booked.textContent = number.format(booked);
      values.hours.textContent = number.format(hours);
      values.revenue.textContent = revenue;
      revenueRow.hidden = value <= 0;
      requestLink.dataset.voiceEstimate =
        `Illustrative Voice pilot estimate: ${number.format(calls)} inbound calls/mo, ${number.format(missed)}% missed, ${number.format(conversion)}% conversion. ${number.format(captured)} calls captured, ${number.format(booked)} additional bookings and ${number.format(hours)} staff hours saved per month.` +
        (value > 0 ? ` Average enquiry value: ${rupees.format(value)}. Estimated monthly revenue retained: ${revenue}.` : '');
    }
    voiceEstimator.addEventListener('input', calculateVoice);
    voiceEstimator.addEventListener('submit', event => {
      event.preventDefault();
      calculateVoice();
    });
    for (const button of presets.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        fields.calls.value = button.dataset.calls;
        fields.missed.value = button.dataset.missed;
        fields.value.value = button.dataset.value;
        calculateVoice();
      });
    }
    presets.hidden = false;
    voiceEstimator.querySelector('[type="submit"]').disabled = false;
    calculateVoice();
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

  const mobileActions = document.querySelector('.pc-mobile-actions');
  if (mobileActions && 'IntersectionObserver' in window) {
    const footer = document.querySelector('footer');
    const smallScreen = matchMedia('(max-width: 767px)');
    let nearFooter = footer.getBoundingClientRect().top <= window.innerHeight + 12;
    const refreshMobileActions = () => { mobileActions.hidden = !smallScreen.matches || nearFooter; };
    new IntersectionObserver(([entry]) => {
      nearFooter = entry.isIntersecting;
      refreshMobileActions();
    }, { rootMargin: '0px 0px 12px 0px' }).observe(footer);
    smallScreen.addEventListener('change', refreshMobileActions);
    refreshMobileActions();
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
