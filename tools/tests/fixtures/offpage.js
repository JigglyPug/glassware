// Made-up pages for tools/tests/offtest.py, built before the script starts (as the real sites' posts and player are):
// a song on YouTube Music's open player page, a video on a YouTube watch page, a picture in a Reddit post and one in a
// Discord chat. The media gets the id gw-media.
document.addEventListener('DOMContentLoaded', () => {
  const site = location.hostname;
  let media;
  if (site === 'music.youtube.com') {
    const lay = document.createElement('ytmusic-app-layout'); lay.setAttribute('player-page-open', '');
    const pp = document.createElement('ytmusic-player-page'); pp.style.cssText = 'position:fixed;inset:0;z-index:2;will-change:transform;transform:translateY(40px);display:block';
    const si = document.createElement('div'); si.id = 'song-image'; si.style.cssText = 'width:420px;height:420px;margin:120px 0 0 160px';
    media = document.createElement('img'); media.src = 'https://media.example.net/centre.png'; media.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain';
    si.append(media); pp.append(si); lay.append(pp); document.body.append(lay);
  } else if (site === 'www.youtube.com') {
    const src = document.createElement('canvas'); src.width = 320; src.height = 180; let t = 0;
    setInterval(() => { const g = src.getContext('2d'); g.fillStyle = t++ % 2 ? '#e00000' : '#e00001'; g.fillRect(0, 0, 320, 180); }, 50);
    const box = document.createElement('div'); box.style.cssText = 'width:800px;height:450px;margin:80px 0 0 60px';
    media = document.createElement('video'); media.className = 'html5-main-video'; media.muted = true; media.autoplay = true; media.style.cssText = 'width:100%;height:100%;display:block';
    media.srcObject = src.captureStream(20); box.append(media); document.body.append(box); media.play().catch(() => {});
  } else {
    const discord = site === 'discord.com';
    const feed = document.createElement(discord ? 'div' : 'main'); feed.style.cssText = 'display:block;position:absolute;left:0;top:0;width:100%;padding:80px 0 0 200px;box-sizing:border-box;z-index:1';
    const post = document.createElement(discord ? 'li' : 'shreddit-post'); post.style.cssText = 'display:block;width:600px;min-height:700px;background:rgba(30,30,32,.5)';
    if (discord) post.id = 'chat-messages-1-2';
    const holder = discord ? document.createElement('div') : post; if (discord) { holder.id = 'message-accessories-2'; post.append(holder); }
    media = document.createElement('img'); media.src = 'https://media.example.net/centre.png'; media.style.cssText = 'display:block;margin:40px 0 0 150px;width:225px;height:400px';
    holder.append(media);
    if (discord) { const ol = document.createElement('ol'); ol.setAttribute('data-list-id', 'chat-messages'); ol.style.cssText = 'list-style:none;margin:0;padding:0'; ol.append(post); feed.append(ol); } else feed.append(post);
    document.body.append(feed);
  }
  media.id = 'gw-media';
});
