// Draws the before and after picture people can post. 1600 x 900, all in the browser.
const C = { goal: '#ffe45c', context: '#a9defc', audience: '#ffb9d6', tone: '#ffcb94', format: '#cdee86', rules: '#d8c9ff', check: '#9eeadb' };
const HAND = '"Shantell Sans", cursive', TEXT = '"Atkinson Next", sans-serif', INK = '#141b4d';

function wrap(g, text, width) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (let word of para.split(' ')) {
      while (g.measureText(word).width > width) { let n = word.length - 1; while (n > 1 && g.measureText(word.slice(0, n)).width > width) n--; if (line) { lines.push(line); line = ''; } lines.push(word.slice(0, n)); word = word.slice(n); }
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

export async function drawCard({ before, sections, score }) {
  await Promise.all([document.fonts.load(`600 40px ${HAND}`), document.fonts.load(`400 24px ${TEXT}`), document.fonts.load(`700 24px ${TEXT}`)]);
  const W = 1600, H = 900;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = cv.getContext('2d');
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#2337c6'; g.fillRect(0, 0, W, H);

  // White sheet
  const sx = 640, sy = 56, sw = 904, sh = 748;
  g.shadowColor = 'rgba(5,10,60,.5)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
  g.fillStyle = '#fff'; g.fillRect(sx, sy, sw, sh);
  g.shadowColor = 'transparent';

  // The prompt, at the biggest size that fits. Very long ones fade out at the bottom.
  const x = sx + 76, width = sw - 76 - 48, top = sy + 48, room = sh - 80;
  const layout = (size) => {
    const lh = size * 1.42, rows = []; let y = 0;
    for (const s of sections) {
      g.font = `700 ${size}px ${TEXT}`;
      if (s.part === 'goal') { for (const l of wrap(g, s.lines.join(' '), width)) { rows.push({ y, t: l, x: 0, mark: s.part, bold: true }); y += lh; } y += size * .55; continue; }
      let indent = 0;
      if (s.label) { indent = g.measureText(s.label).width + size * .75; rows.push({ y, t: s.label, x: 0, mark: s.part, bold: true }); }
      g.font = `400 ${size}px ${TEXT}`;
      if (s.list) { y += lh; for (const l of s.lines) { wrap(g, l, width - size * 1.1).forEach((t, i) => { rows.push({ y, t, x: size * 1.1, dot: i ? null : s.part }); y += lh; }); } } else {
        const words = s.lines.join(' ').replace(/\s+/g, ' ').split(' '); let line = '', at = indent;
        for (const w of words) { const n = line ? `${line} ${w}` : w; if (g.measureText(n).width > width - at) { rows.push({ y, t: line, x: at }); y += lh; line = w; at = 0; } else line = n; }
        rows.push({ y, t: line, x: at }); y += lh;
      }
      y += size * .55;
    }
    return { rows, height: y, lh };
  };
  let size = 30, L = layout(size);
  while (L.height > room && size > 18) L = layout(--size);
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh - 14); g.clip();
  for (const r of L.rows) {
    const y = top + r.y + size;
    g.font = `${r.bold ? 700 : 400} ${size}px ${TEXT}`;
    if (r.mark) { g.fillStyle = C[r.mark]; g.beginPath(); g.roundRect(x + r.x - 8, y - size * .98, g.measureText(r.t).width + 16, size * 1.32, 3); g.fill(); }
    if (r.dot) { g.fillStyle = C[r.dot]; g.strokeStyle = 'rgba(20,27,77,.3)'; g.beginPath(); g.rect(x + 2, y - size * .56, size * .36, size * .36); g.fill(); g.stroke(); }
    g.fillStyle = INK; g.fillText(r.t, x + r.x, y);
  }
  if (L.height > room) { const f = g.createLinearGradient(0, sy + sh - 130, 0, sy + sh - 20); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, '#fff'); g.fillStyle = f; g.fillRect(sx, sy + sh - 130, sw, 130); }
  g.restore();

  // Yellow pad with the messy words, every letter a little off
  g.save(); g.translate(56, 150); g.rotate(-.022);
  // Short requests get bigger handwriting
  const pw = 620, ph = 560;
  let hand = 56, lh = 88, rows;
  for (; ; hand -= 3, lh = Math.round(hand * 1.6)) { g.font = `500 ${hand}px ${HAND}`; rows = wrap(g, before, pw - 120); if (hand <= 35 || rows.length <= Math.floor((ph - 60) / lh) - 1) break; }
  g.shadowColor = 'rgba(5,10,60,.5)'; g.shadowBlur = 40; g.shadowOffsetY = 18;
  g.fillStyle = '#fff09a'; g.fillRect(0, 0, pw, ph); g.shadowColor = 'transparent';
  g.fillStyle = '#14206b'; g.fillRect(0, 0, pw, 36);
  g.fillStyle = '#8fb9e8'; for (let y = 36 + lh + 12; y < ph; y += lh) g.fillRect(0, y, pw, 2);
  g.fillStyle = '#ef7d7d'; g.fillRect(58, 36, 2.5, ph - 36);
  g.fillStyle = '#14206b'; g.font = `500 ${hand}px ${HAND}`;
  const max = Math.floor((ph - 60) / lh);
  if (rows.length > max) { rows = rows.slice(0, max); rows[max - 1] = `${rows[max - 1].replace(/\s*\S*$/, '')}...`; }
  rows.forEach((row, i) => { let cx = 78; [...row].forEach((ch, j) => { const r = Math.sin(i * 17.3 + j * 7.9); g.save(); g.translate(cx, 36 + lh * (i + 1) + r * 4); g.rotate(Math.sin(i * 5 + j * 3.1) * .07); g.fillText(ch, 0, 0); g.restore(); cx += g.measureText(ch).width; }); });
  g.restore();

  // Footer
  g.fillStyle = '#fff'; g.font = `700 34px ${HAND}`; g.fillText('Improviser', 60, 858);
  g.font = `400 26px ${TEXT}`; g.fillStyle = '#cfd6ff'; g.fillText('tahamaknoo.github.io/improviser', 262, 857);
  g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = `700 26px ${TEXT}`; g.fillText(`${score[0]} of ${score[2]} parts before, ${score[1]} of ${score[2]} after`, W - 56, 857);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
}
