(() => {
  const measurementId = 'G-W2VYPSD9GQ';
  const storageKey = 'monobuilt-analytics-consent';
  const disableKey = `ga-disable-${measurementId}`;
  const panel = document.getElementById('analytics-panel');
  const settings = document.getElementById('analytics-settings');
  const title = document.getElementById('analytics-title');
  const deniedConsent = {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  };
  let choice = null;
  let tagRequested = false;
  let openedFromFooter = false;

  function setPanelVisible(visible) {
    panel.hidden = !visible;
    settings.setAttribute('aria-expanded', String(visible));
  }

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function applyChoice(nextChoice) {
    choice = nextChoice;
    const granted = choice === 'granted';
    window[disableKey] = !granted;

    if (!granted) {
      if (tagRequested) gtag('consent', 'update', deniedConsent);
      if (tagRequested || choice === 'denied') {
        document.cookie = '_ga=; Max-Age=0; Path=/';
        document.cookie = `_ga_${measurementId.slice(2)}=; Max-Age=0; Path=/`;
      }
      return;
    }

    if (!tagRequested) {
      window.dataLayer = window.dataLayer || [];
      gtag('consent', 'default', deniedConsent);
    }
    gtag('consent', 'update', { ...deniedConsent, analytics_storage: 'granted' });
    if (tagRequested) return;

    gtag('js', new Date());
    gtag('set', { allow_ad_personalization_signals: false, allow_google_signals: false });
    gtag('config', measurementId, { cookie_domain: 'none' });

    const tag = document.createElement('script');
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    tagRequested = true;
    document.head.append(tag);
  }

  function storedChoice() {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved === 'granted' || saved === 'denied' ? saved : null;
    } catch {
      return choice;
    }
  }

  applyChoice(storedChoice());
  setPanelVisible(choice === null);
  settings.hidden = false;

  settings.addEventListener('click', () => {
    openedFromFooter = true;
    setPanelVisible(true);
    title.focus();
  });

  panel.querySelectorAll('[data-analytics-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextChoice = button.dataset.analyticsChoice;
      if (nextChoice !== choice) applyChoice(nextChoice);
      try {
        localStorage.setItem(storageKey, nextChoice);
      } catch {
        // Keep the choice for this page when browser storage is unavailable.
      }
      setPanelVisible(false);
      if (openedFromFooter) settings.focus();
      openedFromFooter = false;
    });
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    const saved = storedChoice();
    if (saved === choice) return;
    applyChoice(saved);
    if (!openedFromFooter) setPanelVisible(choice === null);
  });

  document.querySelectorAll('a[data-product-id]').forEach((link) => {
    const track = (event) => {
      if (choice !== 'granted' || event.defaultPrevented) return;
      const parameters = {
        send_to: measurementId,
        product_id: link.dataset.productId,
        link_url: link.href
      };

      // Give GA4 time to send before a same-tab navigation, even if the tag is still loading.
      if (event.type === 'click' && !link.target &&
          !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        const navigationTimeout = 400;
        let timeout;
        const navigate = () => {
          if (timeout === undefined) return;
          window.clearTimeout(timeout);
          timeout = undefined;
          window.location.assign(link.href);
        };
        timeout = window.setTimeout(navigate, navigationTimeout);
        parameters.event_callback = navigate;
        parameters.event_timeout = navigationTimeout;
      }

      gtag('event', link.dataset.productEvent || 'download_click', parameters);
    };
    link.addEventListener('click', track);
    link.addEventListener('auxclick', (event) => {
      if (event.button === 1) track(event);
    });
  });
})();
