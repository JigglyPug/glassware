// A stand-in for claude.ai's chat page, loaded with shot.js --init by tools/tests/handofftest.py (Etch's cases). The
// real claude.ai can't be reached from here. The test puts a line in front of this file that sets window.__CLAUDE_MODE:
//   ok        a message box, an upload button, a send button that comes on once the text is in and the images
//             have uploaded; sending moves to /chat/<id>, and the chat's answer arrives as JSON in a code block
//             (with a thinking block before it that holds a different draft, which must be ignored)
//   noinput   the same without the upload button's file input: images only go in by pasting
//   limit     the usage-limit notice under the message box, and no answer
//   signedout no message box, only a "Log in" button
// window.__sent holds what was sent: the text and the names and sizes of the images; window.__api every rename (PUT)
// and delete (DELETE) of a chat, with the chat's id.
(() => {
  if (location.hostname !== 'claude.ai') return;
  const MODE = window.__CLAUDE_MODE || 'ok';
  const ORG = '5d0c1b2a-3e4f-4a5b-8c6d-7e8f9a0b1c2d', CONV = '0b7f3c2e-1d4a-4c55-9e1f-6a2b8c9d0e11';
  const ANSWER = { captions: [
    { line: 1, who: 'brown shirt', text: 'US WATCHING IN HORROR', start: 0.4, end: 2.6, box: [0.1, 0.2, 0.3, 0.7], place: 'top', status: 'ok', note: '', choices: [] },
    { line: 2, who: 'green shirt', text: 'USER2', start: 2.7, end: 5.5, box: [0.5, 0.2, 0.3, 0.7], place: 'bottom', status: 'ok', note: '', choices: [] }] };
  let polls = 0;
  window.__sent = null;
  const _fetch = window.fetch.bind(window);
  let name = '';
  window.fetch = async (url, o) => {
    const u = String(url && url.url || url), method = (o && o.method) || 'GET';
    const json = v => new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } });
    if (u.includes('/chat_conversations/')) (window.__api = window.__api || []).push([method, u.split('/chat_conversations/')[1].split('?')[0], o && o.body ? JSON.parse(o.body) : null]);
    if (method === 'DELETE') return new Response(null, { status: 204 });
    if (method === 'PUT') { if (u.includes(CONV)) name = JSON.parse(o.body).name; return json({}); }
    if (u.endsWith('/chat_conversations/' + CONV)) return json({ uuid: CONV, name: name || 'A name Claude picked' });
    if (/\/api\/organizations$/.test(u)) return json([{ uuid: ORG, capabilities: ['chat'] }]);
    if (u.includes('/api/organizations/' + ORG + '/chat_conversations/' + CONV)) {
      polls++;
      const human = { sender: 'human', content: [{ type: 'text', text: (window.__sent || {}).text || '' }] };
      if (MODE === 'limit' || polls < 2) return json({ chat_messages: [human] });
      const draft = { type: 'thinking', thinking: '{"captions":[{"line":1,"text":"DRAFT","start":9,"end":10}]}' };
      const text = polls < 3 ? '```json\n{"captions": [' : 'Here they are.\n```json\n' + JSON.stringify(ANSWER) + '\n```';
      return json({ chat_messages: [human, { sender: 'assistant', content: [draft, { type: 'text', text }] }] });
    }
    return _fetch(url, o);
  };
  const build = () => {
    const end = document.getElementById('end') || document.body;
    if (MODE === 'signedout') { const b = document.createElement('button'); b.textContent = 'Log in'; end.append(b); return; }
    const wrap = document.createElement('div'); wrap.id = 'composer';
    const files = document.createElement('div'); files.className = 'files';
    const fs = document.createElement('fieldset');
    const ed = document.createElement('div'); ed.className = 'ProseMirror'; ed.contentEditable = 'true'; ed.style.minHeight = '40px';
    const send = document.createElement('button'); send.setAttribute('aria-label', 'Send message'); send.textContent = 'Send'; send.disabled = true;
    let uploading = 0, attached = [];
    const refresh = () => { send.disabled = !ed.textContent.trim() || uploading > 0; };
    const add = list => {
      for (const f of list) {
        attached.push({ name: f.name, size: f.size, type: f.type }); uploading++;
        const img = document.createElement('img'); img.src = URL.createObjectURL(f); img.width = 40; files.append(img);
        setTimeout(() => { uploading--; refresh(); }, 400);
      }
      refresh();
    };
    if (MODE !== 'noinput') {
      const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*,.pdf'; input.multiple = true; input.hidden = true;
      input.addEventListener('change', () => add([...input.files])); fs.append(input);
    }
    ed.addEventListener('paste', e => {
      const d = e.clipboardData; if (!d) return;
      if (d.files && d.files.length) { e.preventDefault(); add([...d.files]); return; }
      const t = d.getData('text/plain'); if (t) { e.preventDefault(); ed.textContent += t; refresh(); }
    });
    send.addEventListener('click', () => {
      window.__sent = { text: ed.textContent, files: attached.slice() };
      ed.textContent = ''; files.textContent = ''; refresh();
      history.pushState(null, '', '/chat/' + CONV);
    });
    fs.append(ed, send); wrap.append(files, fs);
    if (MODE === 'limit') { const n = document.createElement('div'); n.textContent = 'You are out of free messages until 9 PM'; wrap.append(n); }
    document.body.append(wrap);
  };
  if (document.body) build(); else addEventListener('DOMContentLoaded', build, { once: true });
})();
