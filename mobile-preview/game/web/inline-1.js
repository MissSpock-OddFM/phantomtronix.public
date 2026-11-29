/* Miss Spock R426: ONE entry lifecycle. The authentic PANELS boot is the
 * startup gate; the legacy ENTER splash is never put in front of or after it.
 * Preserve legacy entry ONLY if an older cartridge has no PANELS boot at all.
 */
(function () {
  'use strict';
  var start = document.getElementById('start');
  var enterButton = document.getElementById('enter');
  var boot = document.getElementById('panelsBoot');
  if (!start) return;
  function dismiss() {
    start.hidden = true;
    start.setAttribute('aria-hidden', 'true');
    try { window.focus(); } catch (_) {}
  }
  if (boot) {
    // No eager Enter focus, no second gate, no synthetic Enter click.
    // The real world starts in app.js, independently of this splash.
    start.hidden = true;
    start.setAttribute('aria-hidden', 'true');
    window.addEventListener('panels:boot-complete', dismiss, { once: true });
    return;
  }
  // Preserve historical behavior only if boot is absent; do not trap the user.
  start.hidden = false;
  start.removeAttribute('aria-hidden');
  start.addEventListener('click', dismiss);
  window.addEventListener('keydown', function (event) {
    if (!start.hidden && event.key === 'Enter') { event.preventDefault(); dismiss(); }
  });
  if (enterButton) enterButton.focus();
})();
