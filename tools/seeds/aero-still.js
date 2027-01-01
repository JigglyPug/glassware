// For Aero Bubble's look shot (tools/screens.py aero_look): the same sprites in the same places every capture.
// Random numbers come from a fixed seed, and the page's frame clock starts at the same moment.
(() => {
  let s = 20261231;
  Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
})();
