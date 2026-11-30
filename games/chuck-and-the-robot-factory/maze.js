'use strict';
// Factory map generation and persisted collectible positions.
// Each sector gets a randomized, fully connected maze and uniquely located items.
// Layouts are persisted alongside progress so a page refresh never moves an item.
function shuffleCopy(values) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
function reachableTiles(map) {
    const seen = new Set();
    const queue = [[1, 1]];
    if (map[1]?.[1] !== '.')
        return seen;
    seen.add('1,1');
    for (let n = 0; n < queue.length; n++) {
        const [x, y] = queue[n];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
            if (map[ny]?.[nx] !== '.' || seen.has(key))
                continue;
            seen.add(key);
            queue.push([nx, ny]);
        }
    }
    return seen;
}
function generateMaze(sectorId) {
    const tiles = Array.from({ length: H }, () => Array(W).fill('#'));
    const visited = new Set(['1,1']);
    const stack = [[1, 1]];
    tiles[1][1] = '.';
    // Randomized depth-first maze carving, connecting every odd-numbered cell.
    while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const neighbors = shuffleCopy([[2, 0], [-2, 0], [0, 2], [0, -2]])
            .map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2])
            .filter(([nx, ny]) => nx > 0 && nx < W - 1 && ny > 0 && ny < H - 1
            && !visited.has(`${nx},${ny}`));
        if (!neighbors.length) {
            stack.pop();
            continue;
        }
        const [nx, ny, mx, my] = neighbors[0];
        tiles[my][mx] = '.';
        tiles[ny][nx] = '.';
        visited.add(`${nx},${ny}`);
        stack.push([nx, ny]);
    }
    // Optional extra passages make early levels easier and later levels mazier.
    const bridges = [];
    for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
            if (tiles[y][x] !== '#')
                continue;
            const horizontal = x % 2 === 0 && y % 2 === 1
                && tiles[y][x - 1] === '.' && tiles[y][x + 1] === '.';
            const vertical = y % 2 === 0 && x % 2 === 1
                && tiles[y - 1][x] === '.' && tiles[y + 1][x] === '.';
            if (horizontal || vertical)
                bridges.push([x, y]);
        }
    }
    const extraPassages = Math.max(4, 9 - sectorId);
    shuffleCopy(bridges).slice(0, extraPassages)
        .forEach(([x, y]) => { tiles[y][x] = '.'; });
    return tiles.map(row => row.join(''));
}
function generateLayout(l) {
    const map = generateMaze(l.id);
    const available = shuffleCopy([...reachableTiles(map)])
        .map(key => key.split(',').map(Number))
        .filter(([x, y]) => !(x === 1 && y === 1) && !(x === 11 && y === 7));
    if (available.length < l.items.length) {
        throw new Error(`Not enough reachable floor tiles for sector ${l.id}`);
    }
    // Try to spread collectibles out; fall back to any unused tile if necessary.
    const selected = [];
    for (let i = 0; i < l.items.length; i++) {
        let index = available.findIndex(([x, y]) => selected.every(([px, py]) => Math.abs(x - px) + Math.abs(y - py) >= 3));
        if (index < 0)
            index = 0;
        selected.push(available.splice(index, 1)[0]);
    }
    const positions = {};
    l.items.forEach((item, index) => {
        positions[item.id] = { x: selected[index][0], y: selected[index][1] };
    });
    return { map, positions };
}
function validSavedLayout(l, layout) {
    if (!layout || !Array.isArray(layout.map) || layout.map.length !== H ||
        !layout.map.every(row => typeof row === 'string' && row.length === W && /^[#.]+$/.test(row)) ||
        layout.map[1][1] !== '.' || layout.map[7][11] !== '.' ||
        !layout.positions || typeof layout.positions !== 'object')
        return false;
    for (let x = 0; x < W; x++) {
        if (layout.map[0][x] !== '#' || layout.map[H - 1][x] !== '#')
            return false;
    }
    for (const row of layout.map)
        if (row[0] !== '#' || row[W - 1] !== '#')
            return false;
    const accessible = reachableTiles(layout.map);
    if (!accessible.has('11,7'))
        return false;
    const occupied = new Set(['1,1', '11,7']);
    for (const item of l.items) {
        const pos = Object.prototype.hasOwnProperty.call(layout.positions, item.id)
            ? layout.positions[item.id] : null;
        if (!pos || !Number.isInteger(pos.x) || !Number.isInteger(pos.y))
            return false;
        const key = `${pos.x},${pos.y}`;
        if (!accessible.has(key) || occupied.has(key))
            return false;
        occupied.add(key);
    }
    return true;
}
function ensureLevelLayout(l, fresh = false) {
    const existing = savedLayouts[l.id];
    let layout = !fresh && validSavedLayout(l, existing) ? existing : null;
    if (!layout) {
        // A replay intentionally rolls a new maze, without changing completed history.
        for (let attempt = 0; attempt < 8; attempt++) {
            layout = generateLayout(l);
            if (JSON.stringify(layout) !== JSON.stringify(existing))
                break;
        }
        savedLayouts[l.id] = layout;
    }
    l.map = [...layout.map];
    l.items = l.items.map(item => ({
        ...item,
        x: layout.positions[item.id].x,
        y: layout.positions[item.id].y
    }));
}
