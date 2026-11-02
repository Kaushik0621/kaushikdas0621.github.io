/* A compact portrait card with direct contact and a useful QR on one surface. */
(function () {
  'use strict';
  var dialog = document.getElementById('avatar-modal');
  var trigger = document.querySelector('.portrait-trigger');
  if (!dialog || !trigger || !dialog.showModal) return;
  var host = dialog.querySelector('[data-profile-scene]');
  var closeButton = dialog.querySelector('.profile-close');
  var destination = dialog.querySelector('[data-profile-url]');
  var destinationText = dialog.querySelector('[data-profile-url-text]');
  var image = dialog.querySelector('.profile-qr-paper img');
  var download = dialog.querySelector('[data-profile-download]');
  var choices = dialog.querySelectorAll('[data-profile-connection]');
  var defaultChoice = dialog.querySelector('[data-profile-default]');
  var feedback = dialog.querySelector('[data-profile-feedback]');
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var connection = { label: 'LinkedIn', url: defaultChoice.dataset.url };
  var scene = null, scenePromise = null, sceneRequest = 0;
  var previousOverflow = '', closing = null, touch = null;

  function releaseScene() {
    sceneRequest++;
    if (scene) scene.dispose();
    scene = null; scenePromise = null;
  }
  function ensureScene() {
    if (scene) { scene.start(); return; }
    if (scenePromise) return;
    var request = ++sceneRequest;
    scenePromise = import('./profile-portrait.js').then(function (module) {
      return module.createPortraitScene(host);
    }).then(function (created) {
      if (request !== sceneRequest || !dialog.open || closing) { created.dispose(); return; }
      scene = created; scene.start();
    }).catch(function (error) {
      if (request === sceneRequest) console.warn('[profile] keeping the original portrait:', error);
    }).finally(function () { if (request === sceneRequest) scenePromise = null; });
  }
  function selectConnection(button) {
    var key = button.dataset.profileConnection;
    connection = { label: button.dataset.label, url: button.dataset.url };
    choices.forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); });
    image.src = 'assets/img/profile/' + key + '-qr.svg';
    image.alt = 'QR code linking directly to ' + connection.url;
    destination.href = connection.url;
    destinationText.textContent = 'Open ' + connection.label + (key === 'whatsapp' ? ' chat' : ' profile');
    download.href = 'assets/img/profile/' + key + '-qr.png';
    download.download = 'Kaushik-Das-' + connection.label + '-QR.png';
    feedback.textContent = '';
  }
  function openProfile() {
    if (dialog.open || closing) return;
    previousOverflow = document.body.style.overflow;
    selectConnection(defaultChoice);
    dialog.showModal(); document.body.style.overflow = 'hidden'; dialog.scrollTop = 0;
    trigger.setAttribute('aria-expanded', 'true');
    closeButton.focus({ preventScroll: true });
    ensureScene();
  }
  function closeProfile() {
    if (closing || !dialog.open) return;
    if (scene) scene.stop();
    var exit = !motion.matches && dialog.animate ? dialog.animate([{opacity:1},{opacity:0}], {duration:140,fill:'forwards'}) : null;
    closing = (exit ? exit.finished.catch(function () {}) : Promise.resolve()).then(function () {
      dialog.close(); releaseScene();
      if (exit) exit.cancel();
      document.body.style.overflow = previousOverflow;
      trigger.setAttribute('aria-expanded', 'false'); trigger.focus({preventScroll:true}); closing = null;
    });
  }
  async function copyLink(shared) {
    var current = connection;
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(current.url);
      feedback.textContent = shared ? 'Link copied — ready to share.' : 'Link copied.';
    } catch (error) {
      destinationText.textContent = current.url;
      var range = document.createRange(), selection = window.getSelection();
      range.selectNodeContents(destinationText); selection.removeAllRanges(); selection.addRange(range);
      feedback.textContent = 'Link selected. Copy it to share.';
    }
  }
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', openProfile);
  closeButton.addEventListener('click', closeProfile);
  dialog.addEventListener('cancel', function (event) { event.preventDefault(); closeProfile(); });
  var backdropDown = false;
  function outsideDialog(event) {
    var rect = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom);
  }
  dialog.addEventListener('pointerdown', function (event) { backdropDown = outsideDialog(event); }, {passive:true});
  dialog.addEventListener('click', function (event) {
    if (backdropDown && outsideDialog(event)) closeProfile();
    backdropDown = false;
  });
  choices.forEach(function (button) {
    button.addEventListener('click', function () { selectConnection(button); });
    var preload = new Image(); preload.src = 'assets/img/profile/' + button.dataset.profileConnection + '-qr.svg';
  });
  dialog.querySelector('[data-profile-copy]').addEventListener('click', function () { copyLink(false); });
  dialog.querySelector('[data-profile-share]').addEventListener('click', function () {
    if (!navigator.share) { copyLink(true); return; }
    navigator.share({title:'Connect with Kaushik Das',text:'Find me on '+connection.label+'.',url:connection.url}).then(function () {
      feedback.textContent = 'Connection shared.';
    }).catch(function (error) { if (error.name !== 'AbortError') copyLink(true); });
  });
  host.addEventListener('pointermove', function (event) {
    if (!scene || motion.matches || !fine.matches || event.pointerType === 'touch') return;
    var r = host.getBoundingClientRect();
    var x = Math.max(-1, Math.min(1, (event.clientX-r.left)/r.width*2-1));
    var y = Math.max(-1, Math.min(1, (event.clientY-r.top)/r.height*2-1));
    scene.setPointer(x,y);
    host.parentElement.style.setProperty('--portrait-light-x',(48+x*12)+'%');
    host.parentElement.style.setProperty('--portrait-light-y',(43+y*10)+'%');
  }, {passive:true});
  host.addEventListener('pointerleave', function () { if (scene) scene.setPointer(0,0); });
  host.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'touch') touch = {id:event.pointerId,x:event.clientX,y:event.clientY};
  }, {passive:true});
  host.addEventListener('pointerup', function (event) {
    if (touch && touch.id === event.pointerId && Math.abs(event.clientX-touch.x)+Math.abs(event.clientY-touch.y)<10 && scene) scene.pulseAt(event.clientX,event.clientY);
    touch = null;
  });
  host.addEventListener('pointercancel', function () { touch = null; });
  dialog.addEventListener('portrait:unavailable', function () { queueMicrotask(releaseScene); });
  dialog.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') return;
    var controls = Array.prototype.filter.call(dialog.querySelectorAll('a[href],button'), function (e) { return !e.disabled && e.getClientRects().length; });
    var first = controls[0], last = controls[controls.length-1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  window.addEventListener('pagehide', releaseScene);
  window.addEventListener('pageshow', function () { if (dialog.open) ensureScene(); });
})();
