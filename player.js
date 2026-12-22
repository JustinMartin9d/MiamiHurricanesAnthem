(() => {
  const panel = document.querySelector('#player');
  const mount = document.querySelector('#mount');
  const status = document.querySelector('#notice');
  const now = document.querySelector('#now');
  const close = document.querySelector('#close');
  let api, active, controller, timer, request = 0;

  function clear() {
    request++;
    clearTimeout(timer);
    active?.setAttribute('aria-expanded', 'false');
    active = null;
    controller?.destroy?.();
    controller = null;
    mount.replaceChildren();
    status.textContent = '';
  }

  function hide(restoreFocus = true) {
    const previous = active;
    clear();
    panel.hidden = true;
    document.body.classList.remove('playing');
    if (restoreFocus) previous?.focus({preventScroll:true});
  }

  function open(button) {
    if (active === button) {
      hide(false);
      return;
    }
    clear();
    const current = request;
    active = button;
    const record = button.closest('.record');
    const title = record.querySelector('h1,h3').textContent;
    const url = record.querySelector('a[href^="https://open.spotify.com/album/"]').href;
    const id = url.split('/').pop();
    now.href = url;
    now.textContent = title + ' · Open in Spotify ↗';
    status.textContent = 'Loading player…';
    panel.hidden = false;
    document.body.classList.add('playing');
    button.setAttribute('aria-expanded','true');
    if (button.matches(':focus-visible')) close.focus({preventScroll:true});

    const placeholder = document.createElement('div');
    mount.append(placeholder);
    if (api) {
      api.createController(placeholder, {uri:'spotify:album:' + id, width:'100%', height:152}, instance => {
        if (current !== request) {
          instance.destroy?.();
          return;
        }
        controller = instance;
        instance.addListener('ready', () => {
          if (current !== request) return;
          clearTimeout(timer);
          status.textContent = '';
          // Only request playback after the fan chooses a preview.
          instance.play();
        });
      });
      timer = setTimeout(() => {
        status.textContent = 'Player not loading? Choose a streaming service on the album.';
      }, 10000);
    } else {
      // Keep the native play control available even if the helper script was blocked.
      const frame = document.createElement('iframe');
      frame.src = 'https://open.spotify.com/embed/album/' + id;
      frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      mount.replaceChildren(frame);
      status.textContent = '';
    }
    const frame = mount.querySelector('iframe');
    if (frame) frame.title = 'Preview ' + title + ' on Spotify';
  }

  window.onSpotifyIframeApiReady = spotify => { api = spotify; };
  const script = document.createElement('script');
  script.src = 'https://open.spotify.com/embed/iframe-api/v1';
  script.async = true;
  document.head.append(script);

  for (const button of document.querySelectorAll('.preview')) {
    button.hidden = false;
    button.addEventListener('click', () => open(button));
  }
  close.addEventListener('click', () => hide());
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) hide();
  });
})();
