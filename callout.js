// 지도 위에서 "여기를 누르세요!"를 크게 알려 주는 표시 (튜토리얼 단계에서 켠다)
map.callout = null; // 가리킬 사람 번호
function drawCallout(g, v) {
  if (map.callout === null || !map.pos[map.callout]) return;
  const p = map.pos[map.callout], t = performance.now() / 1000;
  const pulse = (Math.sin(t * 5) + 1) / 2, bob = Math.sin(t * 5) * 4;
  g.save();
  g.strokeStyle = '#e5242d'; g.lineWidth = 4 + pulse * 2;
  g.beginPath(); g.ellipse(p.x, p.y + 2, 24 + pulse * 5, 32 + pulse * 5, 0, 0, Math.PI * 2); g.stroke();
  const text = '👆 첫 확진자예요! 눌러 보세요', w = 214, h = 30;
  const bx = Math.max(6, Math.min(p.x - w / 2, g.canvas.width - w - 6)), by = Math.max(6, p.y - 80 + bob);
  g.fillStyle = '#e5242d';
  g.beginPath(); g.roundRect(bx, by, w, h, 15); g.fill();
  g.beginPath(); g.moveTo(p.x - 8, by + h - 1); g.lineTo(p.x + 8, by + h - 1); g.lineTo(p.x, by + h + 10); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, bx + w / 2, by + h / 2 + 1);
  g.restore();
}
// 그 사람을 누르면 표시를 끈다
$('village').addEventListener('click', ev => {
  if (map.callout !== null && personAt(ev, village) === map.callout) map.callout = null;
});
