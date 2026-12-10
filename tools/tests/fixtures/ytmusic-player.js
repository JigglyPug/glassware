// A made-up YouTube Music page for tools/tests/mediatest.py: the app layout and the player page, which on the
// real site is fixed with a transform (a layer of its own) and opens by setting player-page-open on the layout.
// Enhanced lava's wax has to go inside the player page while it's open, or the page's art covers it.
document.addEventListener('DOMContentLoaded', () => {
  const lay = document.createElement('ytmusic-app-layout');
  const pp = document.createElement('ytmusic-player-page');
  pp.style.cssText = 'position:fixed;inset:0;z-index:2;will-change:transform;display:block';
  lay.append(pp);
  document.body.append(lay);
});
