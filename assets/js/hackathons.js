/* Compact event entries open a self-contained project gallery on click.
   Without JavaScript, triggers lead to the original project submissions. */
(function () {
  'use strict';
  var data = document.getElementById('hackathon-gallery-data');
  var dialog = document.getElementById('hack-project-modal');
  if (!data || !dialog || !dialog.showModal) return;
  var projects;
  try { projects = JSON.parse(data.textContent); } catch (e) { return; }
  var image = dialog.querySelector('[data-hack-main-image]');
  var stage = image.parentElement;
  var caption = dialog.querySelector('[data-hack-caption]');
  var full = dialog.querySelector('[data-hack-full]');
  var source = dialog.querySelector('[data-hack-source]');
  var thumbs = dialog.querySelector('.hack-thumbnails');
  var closeButton = dialog.querySelector('.hack-dialog-close');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var project = null, selected = 0, request = 0, opener = null;
  var previousOverflow = '', outsideStart = false;

  function select(index) {
    selected = (index + project.images.length) % project.images.length;
    var item = project.images[selected], selection = selected, token = ++request;
    stage.setAttribute('aria-busy', 'true');
    stage.removeAttribute('data-load-error');
    var incoming = new Image();
    function commit() {
      if (token !== request || !dialog.open) return;
      image.src = item.src; image.alt = item.alt;
      caption.textContent = item.caption; full.href = item.src;
      source.href = item.source || project.source;
      source.textContent = (item.sourceLabel || project.sourceLabel || 'Original project') + ' ↗';
      dialog.querySelector('[data-hack-count]').textContent = String(selection + 1).padStart(2, '0') + ' / ' + String(project.images.length).padStart(2, '0');
      Array.prototype.forEach.call(thumbs.children, function (button, i) { button.setAttribute('aria-pressed', String(i === selection)); });
      stage.setAttribute('aria-busy', 'false');
      if (!reduced.matches && image.animate) image.animate([
        { opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }
      ], { duration: 240, easing: 'ease-out' });
    }
    incoming.onload = function () {
      if (incoming.decode) incoming.decode().then(commit, commit); else commit();
    };
    incoming.onerror = function () {
      if (token !== request) return;
      stage.setAttribute('aria-busy', 'false'); stage.setAttribute('data-load-error', 'true');
    };
    incoming.src = item.src;
  }
  function close() {
    if (!dialog.open) return;
    request++; dialog.close();
    document.body.style.overflow = previousOverflow;
    if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.focus({ preventScroll: true }); }
  }
  function open(chapter, trigger) {
    project = projects[chapter.getAttribute('data-hack')];
    if (!project) return;
    opener = trigger; previousOverflow = document.body.style.overflow;
    dialog.querySelector('[data-hack-event]').textContent = project.event;
    dialog.querySelector('#hack-dialog-title').textContent = chapter.querySelector('h3').textContent.trim().split('—')[0].trim();
    var result = chapter.querySelector('.hack-result');
    dialog.querySelector('[data-hack-recognition]').textContent = result ? result.textContent.replace(/^—\s*/, '') : 'Hackathon project';
    dialog.querySelector('[data-hack-project]').textContent = project.title;
    dialog.querySelector('#hack-dialog-summary').textContent = chapter.querySelector('.hack-intro').textContent;
    dialog.querySelector('[data-hack-note-title]').textContent = project.noteTitle;
    dialog.querySelector('[data-hack-note]').textContent = project.note;
    var links = dialog.querySelector('.hack-dialog-links');
    links.replaceChildren();
    chapter.querySelectorAll('.hack-actions a:not([data-hack-toggle])').forEach(function (link) { links.appendChild(link.cloneNode(true)); });
    thumbs.replaceChildren();
    project.images.forEach(function (item, i) {
      var button = document.createElement('button'); button.type = 'button';
      button.setAttribute('aria-pressed', 'false'); button.setAttribute('aria-label', project.labels[i]);
      var thumbnail = document.createElement('img'); thumbnail.src = item.src; thumbnail.alt = ''; thumbnail.decoding = 'async';
      var label = document.createElement('span'); label.textContent = project.labels[i];
      button.append(thumbnail, label);
      button.addEventListener('click', function () { select(i); });
      thumbs.appendChild(button);
    });
    image.removeAttribute('src'); image.alt = ''; caption.textContent = '';
    full.removeAttribute('href'); source.removeAttribute('href'); source.textContent = '';
    dialog.showModal(); document.body.style.overflow = 'hidden'; dialog.scrollTop = 0;
    opener.setAttribute('aria-expanded', 'true'); closeButton.focus({ preventScroll: true }); select(0);
  }
  document.querySelectorAll('[data-hack]').forEach(function (chapter) {
    var trigger = chapter.querySelector('[data-hack-toggle]');
    if (!trigger || !projects[chapter.getAttribute('data-hack')]) return;
    trigger.setAttribute('role', 'button'); trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault(); open(chapter, trigger);
    });
    trigger.addEventListener('keydown', function (event) { if (event.key === ' ') { event.preventDefault(); trigger.click(); } });
  });
  closeButton.addEventListener('click', close);
  dialog.querySelector('[data-hack-prev]').addEventListener('click', function () { select(selected - 1); });
  dialog.querySelector('[data-hack-next]').addEventListener('click', function () { select(selected + 1); });
  dialog.addEventListener('cancel', function (event) { event.preventDefault(); close(); });
  function outside(event) {
    var r = dialog.getBoundingClientRect();
    return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom;
  }
  dialog.addEventListener('pointerdown', function (event) { outsideStart = event.target === dialog && outside(event); });
  dialog.addEventListener('click', function (event) { if (outsideStart && event.target === dialog && outside(event)) close(); outsideStart = false; });
  dialog.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); select(selected + (event.key === 'ArrowRight' ? 1 : -1)); }
    if (event.key !== 'Tab') return;
    var controls = dialog.querySelectorAll('button, a[href]'), first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
})();
