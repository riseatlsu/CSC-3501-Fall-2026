'use strict';
// The game map is painted with canvas shapes: no assets, frameworks, or build step needed.
let lastRobotFrameTime = null;
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function drawItem(item, time) {
  const cx = item.x * T + T / 2;
  const cy = item.y * T + T / 2 + Math.sin(time / 380 + item.x) * 3;
  ctx.save();
  ctx.shadowBlur = 27;
  ctx.shadowColor = item.type === 'key' ? '#f9ba6b' : '#71dabb';
  ctx.fillStyle = item.type === 'key' ? '#e9b56a' : '#78dbc4';
  ctx.beginPath();
  ctx.arc(cx, cy, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#1a333b';
  ctx.strokeStyle = '#1a333b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (item.type === 'battery') {
    roundRect(cx - 11, cy - 13, 22, 27, 4);
    ctx.fill();
    ctx.fillRect(cx - 4, cy - 17, 8, 5);
    ctx.fillStyle = '#9defd6';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 10);
    ctx.lineTo(cx - 7, cy + 3);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx - 4, cy + 11);
    ctx.lineTo(cx + 9, cy - 3);
    ctx.lineTo(cx + 2, cy - 3);
    ctx.closePath();
    ctx.fill();
}
else if (item.type === 'gear') {
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.fillRect(cx + Math.cos(a) * 11 - 3, cy + Math.sin(a) * 11 - 3, 7, 7);
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#79dbc1';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
}
else {
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 6, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 1, cy - 1);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.lineTo(cx + 10, cy + 15);
    ctx.moveTo(cx + 5, cy + 5);
    ctx.lineTo(cx + 2, cy + 8);
    ctx.stroke();
} ctx.restore(); }
function drawRobot(time) {
    const delta = lastRobotFrameTime === null ? 16 : Math.min(55, Math.max(0, time - lastRobotFrameTime));
    lastRobotFrameTime = time;
    const ease = 1 - Math.exp(-delta / 48);
    player.vx += (player.x - player.vx) * ease;
    player.vy += (player.y - player.vy) * ease;
    const cx = player.vx * T + T / 2, cy = player.vy * T + T / 2 + Math.sin(time / 280) * 1.7;
    ctx.save();
    ctx.fillStyle = '#07101588';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 26, 25, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c7b1a2';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy + 12);
    ctx.lineTo(cx - 20, cy + 23);
    ctx.moveTo(cx + 15, cy + 12);
    ctx.lineTo(cx + 20, cy + 23);
    ctx.stroke();
    ctx.fillStyle = '#879ea5';
    roundRect(cx - 30, cy - 4, 10, 22, 5);
    ctx.fill();
    roundRect(cx + 20, cy - 4, 10, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#edac64';
    roundRect(cx - 20, cy + 3, 40, 23, 8);
    ctx.fill();
    ctx.fillStyle = '#f9d77d';
    ctx.strokeStyle = '#26343c';
    ctx.lineWidth = 3;
    roundRect(cx - 23, cy - 22, 46, 40, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#173039';
    roundRect(cx - 14, cy - 9, 11, 12, 4);
    ctx.fill();
    roundRect(cx + 4, cy - 9, 11, 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#173039';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 7, .1, Math.PI - .1);
    ctx.stroke();
    ctx.strokeStyle = '#f9d77d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx, cy - 31);
    ctx.stroke();
    ctx.fillStyle = '#72dfc0';
    ctx.beginPath();
    ctx.arc(cx, cy - 33, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#f8d77d';
    ctx.textAlign = 'center';
    ctx.fillText('CHUCK', cx, cy - 42);
    ctx.restore();
}
function draw(time) {
    ChuckControls.update(time);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#102129';
    ctx.fillRect(0, 0, 910, 630);
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            const tx = x * T, ty = y * T;
            const wall = level().map[y][x] === '#';
            ctx.fillStyle = wall ? '#34464d' : (x + y) % 2 ? '#1c3038' : '#1e343c';
            ctx.fillRect(tx, ty, T, T);
            ctx.strokeStyle = '#29434b';
            ctx.lineWidth = 1;
            ctx.strokeRect(tx + .5, ty + .5, T - 1, T - 1);
            if (wall) {
                ctx.fillStyle = '#435960';
                ctx.fillRect(tx + 2, ty + 3, T - 4, 8);
                ctx.fillStyle = '#273941';
                ctx.fillRect(tx + 3, ty + 53, T - 6, 14);
                ctx.fillStyle = '#526a70';
                ctx.fillRect(tx + 9, ty + 15, 5, 5);
                ctx.fillRect(tx + T - 14, ty + T - 17, 5, 5);
            }
            else {
                if ((x * 7 + y * 11) % 8 === 0) {
                    ctx.fillStyle = '#345058';
                    ctx.fillRect(tx + 13, ty + 10, 22, 3);
                    ctx.fillRect(tx + 15, ty + 17, 15, 2);
                }
                if ((x + 4 * y) % 14 === 1) {
                    ctx.strokeStyle = '#2d5558';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(tx + 45, ty + 14);
                    ctx.lineTo(tx + 57, ty + 14);
                    ctx.lineTo(tx + 57, ty + 28);
                    ctx.stroke();
                }
                ctx.strokeStyle = '#2b4248';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(tx + 7, ty + 7, 1.5, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
    // Correctly solved operators switch the factory tile into a glowing completed circuit.
    for (const item of level().items) {
        if (!collected.has(item.id))
            continue;
        const tx = item.x * T, ty = item.y * T;
        ctx.fillStyle = 'rgba(96,217,177,.13)';
        ctx.fillRect(tx + 5, ty + 5, T - 10, T - 10);
        ctx.strokeStyle = '#70d6ad';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tx + 12, ty + 12, T - 24, T - 24);
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#a7f2d6';
        ctx.fillText('✓ OK', tx + T / 2, ty + T / 2 + 4);
    }
    // Goal gate at the bottom-right of each map.
    const ex = 11 * T, ey = 7 * T, ready = allItemsCollected();
    ctx.save();
    ctx.fillStyle = ready ? '#244d44' : '#4c3c31';
    ctx.fillRect(ex + 8, ey + 9, 54, 52);
    ctx.strokeStyle = ready ? '#83eec0' : '#e5a076';
    ctx.lineWidth = 5;
    ctx.strokeRect(ex + 12, ey + 12, 46, 44);
    ctx.fillStyle = ready ? '#83eec0' : '#e5a076';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = ready ? 20 : 8;
    ctx.fillRect(ex + 19, ey + 17, 32, 4);
    ctx.fillRect(ex + 19, ey + 47, 32, 4);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ready ? 'OPEN' : 'LOCK', ex + 35, ey + 36);
    ctx.restore();
    for (const item of level().items)
        if (!collected.has(item.id))
            drawItem(item, time);
    drawRobot(time);
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#62838a';
    ctx.fillText('SECTOR ' + pad(level().id) + ' / ACTIVE', 78, 37);
    requestAnimationFrame(draw);
}
