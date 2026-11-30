(function (root) {
  'use strict';

  const TYPES = {
    entrance: ['Entrance', 'The starting point of this region. Follow the main route toward its guardian.'],
    combat: ['Combat', 'Defeat every enemy and work through the encounter’s lessons to restore this room.'],
    puzzle: ['Learning puzzle', 'Complete the room’s lessons correctly to restore its system and open the onward gate.'],
    safe: ['Repair station', 'Use this station once to restore your HP to full. Save it for when you need healing.'],
    boss: ['Guardian', 'Restore every required combat room and learning puzzle, then defeat this region’s guardian.'],
    treasure: ['Treasure', 'Open the memory cache to collect banked Data Shards and a repair potion.'],
    event: ['Story encounter', 'Help the traveller by solving the lesson. This side trip is not needed to reach the guardian.']
  };
  const DIRECTIONS = { north: 'North ↑', south: 'South ↓', east: 'East →', west: 'West ←' };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function section(parent, title) {
    const node = element('section', 'rm-section');
    node.append(element('h4', '', title));
    parent.append(node);
    return node;
  }

  function list(parent, items, ordered = false) {
    const node = element(ordered ? 'ol' : 'ul', 'rm-list');
    items.forEach(text => node.append(element('li', '', text)));
    parent.append(node);
    return node;
  }

  function direction(link) { return DIRECTIONS[link.direction] || String(link.direction || 'Exit'); }

  function outpost(container, run) {
    const guide = element('section', 'region-map rm-outpost');
    guide.append(element('p', 'rm-kicker', 'Current position · The outpost'));
    guide.append(element('h3', '', 'Prepare for the rescue'));
    guide.append(element('p', '', 'Walk to a station and interact to use it. This guide does not move your character.'));
    const stations = [
      ['Ember Forge · equipment', 'Spend banked Data Shards on permanent sword, vitality and supply upgrades. Purchases take effect on your next adventure.'],
      ['Rune Workshop · abilities', 'Improve ability charges, hints and your familiar. These permanent upgrades also take effect on your next adventure.'],
      ['Training Grounds · lessons', 'Practise individual concepts without risk or a time limit. Review explanations before returning to the wilds.'],
      ['The Archivist · journal', 'Revisit the lessons you have discovered. During an expedition, this journal also contains your connected region map.'],
      ['The Wilds Gate · portal', run ? 'Continue your suspended adventure, or retire it and begin again. Retiring keeps banked shards and permanent equipment, but removes run perks and supplies.' : 'Choose an adventure mode and begin the rescue. Practice mode prevents defeat; every mode lets you answer without a timer.']
    ];
    const grid = element('div', 'rm-guide-grid');
    stations.forEach(([title, text]) => {
      const card = element('article', 'rm-guide-card');
      card.append(element('h4', '', title), element('p', '', text));
      grid.append(card);
    });
    guide.append(grid);
    if (run) guide.append(element('p', 'rm-notice', 'An expedition is suspended. Its saved room is not your current outpost position. Continue through the portal to see its route map.'));
    container.replaceChildren(guide);
  }

  function mount(container, run, currentRoomId) {
    const rooms = run?.rooms || [];
    const byId = new Map(rooms.map(room => [room.id, room]));
    const current = byId.get(currentRoomId);
    if (!current) { outpost(container, run); return; }

    const cleared = new Set(run.cleared || []);
    const locked = (source, link) => !!link.requiresClear && !cleared.has(source);
    const links = id => (byId.get(id)?.connections || []).filter(link => byId.has(link.id));
    const entrance = rooms.find(room => room.type === 'entrance') || rooms[0];
    const boss = rooms.find(room => room.type === 'boss');

    // All navigation uses directed exits; geometric layout never supplies a direction.
    function route(from, to, allow = () => true) {
      const queue = [from], previous = new Map([[from, null]]);
      for (let i = 0; i < queue.length && !previous.has(to); i += 1) {
        const source = queue[i];
        for (const link of links(source)) {
          if (previous.has(link.id) || !allow(source, link)) continue;
          previous.set(link.id, { source, link });
          queue.push(link.id);
        }
      }
      if (!previous.has(to)) return null;
      const steps = [];
      for (let id = to; id !== from;) {
        const step = previous.get(id);
        steps.push(step);
        id = step.source;
      }
      return steps.reverse();
    }

    const reachable = new Set([current.id]);
    const openQueue = [current.id];
    for (let i = 0; i < openQueue.length; i += 1) {
      for (const link of links(openQueue[i])) {
        if (locked(openQueue[i], link) || reachable.has(link.id)) continue;
        reachable.add(link.id);
        openQueue.push(link.id);
      }
    }
    const requiredReach = new Set([entrance.id]);
    const requiredQueue = [entrance.id];
    for (let i = 0; i < requiredQueue.length; i += 1) {
      for (const link of links(requiredQueue[i])) {
        if (link.optional || byId.get(link.id).optional || requiredReach.has(link.id)) continue;
        requiredReach.add(link.id);
        requiredQueue.push(link.id);
      }
    }
    const optional = id => !!byId.get(id).optional || !requiredReach.has(id);
    const mainSteps = boss && (route(entrance.id, boss.id, (source, link) => !link.optional && !byId.get(link.id).optional) || route(entrance.id, boss.id));
    const mainIds = [entrance.id, ...(mainSteps || []).map(step => step.link.id)];
    const mainOrder = new Map(mainIds.map((id, index) => [id, index + 1]));

    // A spanning forest attaches side rooms to the main route exactly once. Extra
    // edges are retained separately, including cycles in older saved layouts.
    const neighbours = new Map(rooms.map(room => [room.id, []]));
    for (const room of rooms) {
      for (const link of links(room.id)) {
        if (!neighbours.get(room.id).includes(link.id)) neighbours.get(room.id).push(link.id);
        if (!neighbours.get(link.id).includes(room.id)) neighbours.get(link.id).push(room.id);
      }
    }
    const children = new Map(rooms.map(room => [room.id, []]));
    const assigned = new Set(mainIds), queue = mainIds.slice();
    const treeEdges = new Set();
    const indices = new Map(rooms.map((room, index) => [room.id, index]));
    const pairKey = (a, b) => [indices.get(a), indices.get(b)].sort((x, y) => x - y).join(':');
    mainIds.slice(1).forEach((id, index) => treeEdges.add(pairKey(mainIds[index], id)));
    for (let i = 0; i < queue.length; i += 1) {
      for (const id of neighbours.get(queue[i])) {
        if (assigned.has(id)) continue;
        assigned.add(id);
        queue.push(id);
        children.get(queue[i]).push(id);
        treeEdges.add(pairKey(queue[i], id));
      }
    }
    const detached = rooms.filter(room => !assigned.has(room.id));
    const missingRequired = rooms.filter(room => !room.optional && ['combat', 'puzzle'].includes(room.type) && !cleared.has(room.id));
    const orderedRequired = [...mainIds.map(id => byId.get(id)), ...rooms.filter(room => !mainOrder.has(room.id))].filter(room => missingRequired.includes(room));
    const objective = orderedRequired[0] || (boss && !cleared.has(boss.id) ? boss : null);
    const typeName = room => TYPES[room.type]?.[0] || room.type;
    const routeTo = id => route(current.id, id, (source, link) => !locked(source, link)) || route(current.id, id);
    const gateText = step => `Restore ${byId.get(step.source).name} to unlock its ${direction(step.link)} exit to ${byId.get(step.link.id).name}.`;
    const status = room => [
      ...(room.id === current.id ? ['You are here'] : []),
      ...(cleared.has(room.id) ? ['Restored'] : []),
      reachable.has(room.id) ? 'Available' : 'Blocked by a gate',
      ...(room.type === 'boss' && missingRequired.length ? ['Guardian challenge locked'] : [])
    ];

    const view = element('section', 'region-map');
    const heading = element('header', 'rm-heading');
    heading.append(element('p', 'rm-kicker', `${root.Bitbound?.REGIONS?.[run.region]?.name || 'Region'} · Route planner`));
    heading.append(element('h3', '', `You are here: ${current.name}`));
    const summary = element('div', 'rm-objective');
    summary.append(element('strong', '', 'Current objective'));
    if (objective) {
      summary.append(element('p', '', `${objective.type === 'boss' ? 'Challenge' : 'Restore'} ${objective.name}.`));
      const steps = routeTo(objective.id);
      if (objective.id === current.id) summary.append(element('p', '', objective.type === 'boss' ? 'Stay here and interact with the guardian to begin the encounter.' : `Stay here and complete this ${typeName(objective).toLowerCase()} before continuing.`));
      else if (steps?.length) {
        const first = steps[0];
        summary.append(element('p', '', `Next exit: ${direction(first.link)} ${byId.get(first.link.id).name}${locked(first.source, first.link) ? ' · Locked' : ' · Open'}.`));
        const gate = steps.find(step => locked(step.source, step.link));
        if (gate) summary.append(element('p', 'rm-warning', `First gate: ${gateText(gate)}`));
      } else summary.append(element('p', '', 'No directed route from this room is recorded. Inspect the connections below.'));
    } else {
      summary.append(element('p', '', run.status === 'victory' ? 'Ada is rescued. All three regions are restored!' : 'The guardian is defeated. Choose your offered boon to continue; any remaining side rooms are optional.'));
    }
    heading.append(summary);
    heading.append(element('p', 'rm-legend', 'Numbered rooms: main route · Dashed branches: optional · Restored: completed · Available: open route · Blocked: a gate remains.'));
    heading.append(element('p', 'rm-caption', 'Select a room for details and exit-by-exit directions. This is a connection diagram, not a compass layout; selecting a room never moves you.'));
    view.append(heading);

    const layout = element('div', 'rm-layout');
    const graph = element('div', 'rm-graph');
    graph.setAttribute('role', 'region');
    graph.setAttribute('aria-label', 'Connected room schematic');
    graph.tabIndex = 0;
    const schematic = element('div', 'rm-schematic');
    const details = element('section', 'rm-details');
    details.setAttribute('aria-label', 'Selected room details');
    details.tabIndex = 0;
    const detailAnnouncement = element('p', 'rm-announcement');
    detailAnnouncement.setAttribute('aria-live', 'polite');
    detailAnnouncement.setAttribute('aria-atomic', 'true');
    const buttons = new Map();

    function connection(parent, a, b) {
      const label = element('div', 'rm-connection');
      for (const [source, target] of [[a, b], [b, a]]) {
        for (const link of links(source).filter(item => item.id === target)) {
          const line = element('span', locked(source, link) ? 'rm-warning' : '');
          line.textContent = `${source === a ? 'Onward' : 'Return'}: ${direction(link)} · ${locked(source, link) ? 'Locked' : 'Open'}`;
          label.append(line);
        }
      }
      parent.append(label);
    }

    function card(id) {
      const room = byId.get(id);
      const button = element('button', `rm-node${id === current.id ? ' rm-current' : ''}${cleared.has(id) ? ' rm-restored' : ''}${reachable.has(id) ? '' : ' rm-blocked'}`);
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      if (id === current.id) button.setAttribute('aria-current', 'location');
      button.append(element('span', 'rm-node-kind', mainOrder.has(id) ? `Main ${String(mainOrder.get(id)).padStart(2, '0')} · ${typeName(room)}` : `${optional(id) ? 'Optional' : 'Required'} branch · ${typeName(room)}`));
      button.append(element('strong', '', room.name));
      button.append(element('span', 'rm-node-state', status(room).join(' · ')));
      button.addEventListener('click', () => select(id));
      buttons.set(id, button);
      return button;
    }

    function branches(parentId, parent) {
      const ids = children.get(parentId);
      if (!ids.length) return;
      const group = element('div', 'rm-branch-group');
      for (const id of ids) {
        const branch = element('div', 'rm-branch');
        connection(branch, parentId, id);
        branch.append(card(id));
        branches(id, branch);
        group.append(branch);
      }
      parent.append(group);
    }

    for (let i = 0; i < mainIds.length; i += 1) {
      const row = element('div', 'rm-route-row');
      const stop = element('div', 'rm-main-stop');
      if (i) connection(stop, mainIds[i - 1], mainIds[i]);
      stop.append(card(mainIds[i]));
      row.append(stop);
      branches(mainIds[i], row);
      schematic.append(row);
    }
    if (detached.length) {
      const group = section(schematic, 'Rooms outside the entrance’s connected route');
      detached.forEach(room => group.append(card(room.id)));
    }
    const extra = [];
    for (const room of rooms) {
      for (const link of links(room.id)) {
        if (!treeEdges.has(pairKey(room.id, link.id))) extra.push(`${room.name} — ${direction(link)} → ${byId.get(link.id).name} · ${locked(room.id, link) ? 'Locked; restore the source room' : 'Open'}${link.optional ? ' · Optional connection' : ''}`);
      }
    }
    if (extra.length) list(section(schematic, 'Additional connections'), extra);
    graph.append(schematic);
    layout.append(graph, details);
    view.append(detailAnnouncement, layout);
    container.replaceChildren(view);

    function reward(room) {
      const rewards = root.Bitbound?.BALANCE?.rewards;
      const collected = cleared.has(room.id);
      let text;
      if (room.type === 'safe') return collected ? 'Repair station already used; its one-time healing is spent.' : 'One full-HP repair, usable once this run.';
      if (room.type === 'entrance') return 'No room reward. This is your starting point.';
      if (rewards) {
        const amount = room.type === 'boss' ? rewards.boss[run.region] : room.type === 'combat' ? rewards.combat[run.region] : room.type === 'treasure' ? rewards.chest : rewards.puzzle;
        text = `${amount} banked Data Shards${room.type === 'treasure' ? ' + 1 repair potion' : ''}`;
      } else text = 'Banked Data Shards';
      if (room.type === 'boss') text += run.region === 2 ? '; rescuing Ada also grants the victory reward' : '; choose a temporary boon and unlock the next region';
      return `${collected ? 'Already collected: ' : 'On completion: '}${text}.`;
    }

    function select(id) {
      const room = byId.get(id);
      for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === id));
      details.replaceChildren();
      details.append(element('p', 'rm-kicker', `${typeName(room)} · ${mainOrder.has(id) ? `Main route ${mainOrder.get(id)} of ${mainIds.length}` : optional(id) ? 'Optional branch' : 'Required branch'}`));
      details.append(element('h3', '', room.name));
      details.append(element('p', 'rm-detail-status', status(room).join(' · ')));
      details.append(element('p', '', TYPES[room.type]?.[1] || 'Explore this room.'));
      if (optional(id)) details.append(element('p', '', 'This branch is off the main route. Its rewards and lessons can help you prepare.'));
      if (room.type === 'boss' && missingRequired.length) {
        list(section(details, 'Guardian challenge locked — restore these rooms'), missingRequired.map(item => item.name));
        details.append(element('p', 'rm-warning', 'This challenge requirement is separate from the exit gates. Reaching the guardian does not bypass it.'));
      }
      const foes = section(details, 'Enemies');
      if (room.enemies?.length) list(foes, room.enemies.map(name => `${name}${cleared.has(id) ? ' · defeated' : ''}`));
      else foes.append(element('p', '', 'No combat enemies.'));
      const lessons = section(details, 'Lessons');
      const journal = root.Education?.journal || [];
      if (room.kinds?.length) list(lessons, room.kinds.map(kind => journal.find(entry => entry.id === kind)?.title || kind));
      else lessons.append(element('p', '', 'No lesson challenge in this room.'));
      section(details, 'Reward').append(element('p', '', reward(room)));
      const travel = section(details, 'Route from your position');
      const steps = routeTo(id);
      if (id === current.id) travel.append(element('p', '', 'You are already here.'));
      else if (!steps) travel.append(element('p', '', 'No directed route is recorded from your current room.'));
      else {
        travel.append(element('p', 'rm-compass', steps.map(step => direction(step.link)).join(' · ')));
        list(travel, steps.map(step => `${byId.get(step.source).name}: ${direction(step.link)} ${byId.get(step.link.id).name}${locked(step.source, step.link) ? ' · Locked' : ''}`), true);
        const gate = steps.find(step => locked(step.source, step.link));
        travel.append(element('p', gate ? 'rm-warning' : '', gate ? `First blocked gate: ${gateText(gate)}` : 'Every exit on this route is open. Close the map and walk through the listed exits.'));
      }
      const exits = section(details, 'Exact exits from this room');
      list(exits, links(id).map(link => `${direction(link)} ${byId.get(link.id).name} · ${locked(id, link) ? 'Locked; restore this room first' : 'Open'}${link.optional ? ' · Optional branch connection' : ''}`));
      details.scrollTop = 0;
      detailAnnouncement.textContent = `Selected ${room.name}. ${status(room).join('. ')}. Room details and route updated.`;
    }
    select(current.id);
  }

  root.RegionMap = Object.freeze({ mount });
})(globalThis);
