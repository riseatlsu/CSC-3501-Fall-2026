


'use client';

import type { GameObjects } from 'phaser';
import { useEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import { GAME_CONFIG } from '../game/config';
import { componentById } from '../game/content/components';
import { activeStage, createInitialSession, sessionReducer } from '../game/session';
import type { GpuComponentId } from '../game/types';
import { createGameplayViewModel } from '../game/ui-contract';
import { playSound } from '../lib/game-audio';
import AssemblyUI from './game/assembly-ui';
import { gpuSpriteUrl } from './game/gpu-artwork';
import MissionIntro from "./game/mission-intro";
import TrainingHub from './game/training-hub';
import processingBoard from './game/boards/processing-board-v2.png';
import hardwareBoard from './game/boards/hardware-board-v2.png';
import coolingBoard from './game/boards/cooling-board.png';
import HardwareDatabase from './game/hardware-database';


type Bridge = { destroy: (removeCanvas?: boolean) => void; events: { emit: (event: string, ...args: unknown[]) => void } };
type SocketLayout = { id: GpuComponentId; x: number; y: number; width: number; height: number };

const BOARD_WIDTH = 920;
const BOARD_HEIGHT = 560;

function createSocketLayout(ids: readonly GpuComponentId[]): SocketLayout[] {
  const columns = ids.length > 6 ? 4 : 3;
  const rows = Math.ceil(ids.length / columns);
  const width = columns === 4 ? 174 : 222;
  const height = 166;
  return ids.map((id, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    const count = Math.min(columns, ids.length - row * columns);
    const pitch = columns === 4 ? 194 : 246;
    return { id, x: BOARD_WIDTH / 2 + (col - (count - 1) / 2) * pitch,
      y: rows === 1 ? 286 : 184 + row * 194, width, height };
  });
}

// Rasterize the shared SVG sprites in the browser, then hand them to Phaser.
// A missing sprite never blocks the session or the keyboard install controls.
function loadArtwork(id: GpuComponentId): Promise<[GpuComponentId, HTMLImageElement | null]> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve([id, image]);
    image.onerror = () => resolve([id, null]);
    image.src = gpuSpriteUrl(id);
  });
}

export default function GpuGame() {
  const [screen, setScreen] = useState<
    'mission' | 'assembly' | 'training' | 'database'
  >('mission');

  if (screen === 'mission') {
    return (
      <MissionIntro
        onStart={() => setScreen('assembly')}
        onTraining={() => setScreen('training')}
        onDatabase={() => setScreen('database')}
      />
    );
  }

 if (screen === 'training') {
  return (
   <TrainingHub
      onBack={() => setScreen('mission')}
    />
  );
}

if (screen === 'database') {
  return (
    <HardwareDatabase
      onBack={() => setScreen('mission')}
    />
  );
}

  return (
  <GpuAssembly
    onBack={() => setScreen('mission')}
  />
);
}

function GpuAssembly({
  onBack,
}: {
  onBack: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const bridge = useRef<Bridge | null>(null);
  const inputReadyAt = useRef(0);
  const [session, dispatch] = useReducer(sessionReducer, createInitialSession());
  const stage = activeStage(session);
  const view = createGameplayViewModel(session);
  const activeId = view.activeComponentId;
  const [selected, setSelected] = useState<GpuComponentId | null>(null);
  const [hint, setHint] = useState<{ title: string; message: string }>();
  const [muted, setMuted] = useState(false);
  const [flatView, setFlatView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [boardRevision, setBoardRevision] = useState(0);
  const motion = useRef(reducedMotion);
  const canDropAt = useRef<(x: number, y: number) => boolean>(() => false);
  const boardKey = `${stage.id}:${boardRevision}`;
  const [readyBoard, setReadyBoard] = useState<string>();

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      motion.current = preference.matches;
      setReducedMotion(preference.matches);
      bridge.current?.events.emit('motion');
    };
    preference.addEventListener('change', update);
    update();
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (muted) return;
    const buttonFor = (target: EventTarget | null) => target instanceof Element ? target.closest('button') : null;
    const click = (event: MouseEvent) => { if (buttonFor(event.target)) playSound('click'); };
    const over = (event: PointerEvent) => {
      const button = buttonFor(event.target);
      if (button && !button.contains(event.relatedTarget as Node | null)) playSound('hover-in');
    };
    document.addEventListener('click', click, true);
    document.addEventListener('pointerover', over);
    return () => { document.removeEventListener('click', click, true); document.removeEventListener('pointerover', over); };
  }, [muted]);

  useEffect(() => {
    if (muted) return;
    if (session.phase === 'FAILED') playSound('failure');
    if (session.phase === 'STAGE_COMPLETE' || session.phase === 'MISSION_COMPLETE') playSound('success');
  }, [session.phase, muted]);

  useEffect(() => {
     if (!host.current) return;
    const sockets = createSocketLayout(stage.componentIds);
    let game: Bridge | undefined;
    let mounted = true;
    void Promise.all([
  import('phaser'),
  Promise.all(stage.componentIds.map(loadArtwork)),
  Promise.all([
    document.fonts.load('400 16px Orbitron'),
    document.fonts.load('700 16px Orbitron')
  ]).catch(() => [])
]).then(([Phaser, artwork]) => {
      if (!mounted || !host.current) return;
      const layer = session.stageIndex;
      const accent = [0x20fff2, 0xffae53, 0xb69aff][layer] ?? 0x20fff2;
      const plate = [0x10232f, 0x102822, 0x23283b][layer] ?? 0x10232f;
      const boardTitle = ['SILICON DIE / PROCESSING', 'PCB / BOARD HARDWARE', 'THERMAL PLATE / COOLING'][layer] ?? 'GPU ASSEMBLY';
      class AssemblyScene extends Phaser.Scene {
        boxes = new Map<GpuComponentId, GameObjects.Rectangle>();
        titles = new Map<GpuComponentId, GameObjects.Text>();
        descriptions = new Map<GpuComponentId, GameObjects.Text>();
        frames = new Map<GpuComponentId, GameObjects.Graphics>();
        indicators = new Map<GpuComponentId, GameObjects.Rectangle>();
        icons = new Map<GpuComponentId, GameObjects.Image>();
        iconShadows = new Map<GpuComponentId, GameObjects.Container>();
        activeId: GpuComponentId = stage.componentIds[0];
        running = false;

preload() {
  this.load.image(
    'processing-board',
    typeof processingBoard === 'string'
      ? processingBoard
      : processingBoard.src
  );

  this.load.image(
    'hardware-board',
    typeof hardwareBoard === 'string'
      ? hardwareBoard
      : hardwareBoard.src
  );
  this.load.image(
  'cooling-board',
  typeof coolingBoard === 'string'
    ? coolingBoard
    : coolingBoard.src
);
}
        create() {
          // The canvas is transparent; the board can float above the workbench.
          const canvas = this.game.canvas;
          canvas.style.transformOrigin = '50% 50%';
          canvas.style.transform = 'var(--gpu-board-angle, none)';
          canvas.style.filter = 'drop-shadow(0 12px 12px #0009)';
          for (const [id, image] of artwork) {
            if (image) this.textures.addImage(`gpu-part-${id}`, image);
          }
          const g = this.add.graphics();
          // A thick substrate with a dark side wall and bright bevel.
          g.fillStyle(0x000000, .46).fillRoundedRect(49, 92, 836, 428, 18);
          g.fillStyle(0x090c19, 1).fillRoundedRect(42, 88, 836, 428, 18);
          g.lineStyle(2, 0x7547bc, .8).strokeRoundedRect(42, 88, 836, 428, 18);
          g.fillStyle(0x163c49, 1).fillRoundedRect(42, 79, 836, 428, 18);
          g.fillStyle(plate, 1).fillRoundedRect(42, 70, 836, 428, 18);
          // Multiple translucent strokes simulate bloom in both Canvas and WebGL.
          for (let w = 30; w >= 6; w -= 4) {
            g.lineStyle(w, 0x8c48ff, .035).strokeRoundedRect(42, 76, 836, 428, 18);
            g.lineStyle(w, accent, .045).strokeRoundedRect(42, 70, 836, 428, 18);
          }
          g.lineStyle(3, accent, 1).strokeRoundedRect(42, 70, 836, 428, 18);
          g.lineStyle(1, 0xe8ffff, .85).strokeRoundedRect(47, 75, 826, 418, 14);
          g.lineStyle(1, accent, .32).strokeRoundedRect(53, 81, 814, 406, 10);
          g.fillStyle(0xffffff, .055).fillRoundedRect(55, 82, 810, 24, 6);
          for (const x of [59, 861]) for (const y of [87, 481]) {
            g.fillStyle(0x08131c, 1).fillCircle(x, y, 7);
            g.lineStyle(2, accent, .7).strokeCircle(x, y, 7);
            g.lineBetween(x - 3, y, x + 3, y);
          }
          if (layer === 0 && this.textures.exists('processing-board')) {
  this.add.image(460, 284, 'processing-board')
    .setDisplaySize(820, 414);
}
if (layer === 1 && this.textures.exists('hardware-board')) {
  this.add.image(460, 284, 'hardware-board')
    .setDisplaySize(820, 414);
}
if (layer === 2 && this.textures.exists('cooling-board')) {
  this.add.image(460, 284, 'cooling-board')
    .setDisplaySize(820, 414);
}
          if (layer === 0) {
            // Bond pads around a simplified silicon die; no answer labels.
            for (let x = 82; x < 840; x += 13) {
              g.fillStyle(0xa98a51, .7).fillRect(x, 62, 7, 9);
              g.fillRect(x, 498, 7, 9);
            }
            for (let y = 110; y < 470; y += 13) {
              g.fillStyle(0xa98a51, .65).fillRect(34, y, 8, 7);
              g.fillRect(878, y, 8, 7);
            }
          } else if (layer === 1) {
            // PCB solder vias and gold edge fingers (decorative schematic).
            for (let x = 100; x < 820; x += 28) {
              g.lineStyle(1, accent, .38).strokeCircle(x, 88, 2);
              g.strokeCircle(x, 480, 2);
            }
            for (let x = 240; x < 650; x += 12) {
              g.fillStyle(0xb8934f, .85).fillRect(x, 498, 8, 13);
            }
          } else {
            for (let y = 102; y < 480; y += 10) {
              g.lineStyle(1, 0xa5b7c8, .09).lineBetween(68, y, 852, y);
            }
          }
          const edgeElectricity = this.add.graphics().setDepth(5);

const perimeter = [
  [60, 70], [860, 70],
  [878, 88], [878, 480],
  [860, 498], [60, 498],
  [42, 480], [42, 88],
  [60, 70]
];

const edgeLengths = perimeter.slice(1).map(([x, y], i) =>
  Math.hypot(x - perimeter[i][0], y - perimeter[i][1])
);

const totalEdgeLength = edgeLengths.reduce((a, b) => a + b, 0);

this.events.on('update', (time: number) => {
  edgeElectricity.clear();
  const hue = motion.current
  ? 180
  : (180 + time * .035) % 360;

const neonColor = Phaser.Display.Color.HSLToColor(
  hue / 360, 1, .60
).color;

// Continuous color-changing board glow
for (let width = 32; width >= 4; width -= 4) {
  edgeElectricity.lineStyle(width, neonColor, .065);
  edgeElectricity.strokeRoundedRect(42, 70, 836, 428, 18);
}

// Bright neon edge
edgeElectricity.lineStyle(4, neonColor, 1);
edgeElectricity.strokeRoundedRect(42, 70, 836, 428, 18);

// White-hot inner edge
edgeElectricity.lineStyle(1, 0xffffff, .85);
edgeElectricity.strokeRoundedRect(44, 72, 832, 424, 16);

if (motion.current) return;

  for (let pulse = 0; pulse < 4; pulse++) {
    for (let trail = 0; trail < 18; trail++) {
      let distance = (
        time * .65 + pulse * totalEdgeLength / 4
        - trail * 5 + totalEdgeLength
      ) % totalEdgeLength;

      let side = 0;

      while (side < edgeLengths.length - 1 &&
        distance > edgeLengths[side]) {
        distance -= edgeLengths[side++];
      }

      const ratio = distance / edgeLengths[side];
      const [ax, ay] = perimeter[side];
      const [bx, by] = perimeter[side + 1];

      const x = ax + (bx - ax) * ratio;
      const y = ay + (by - ay) * ratio;
      const glow = 1 - trail / 18;

      edgeElectricity.fillStyle(neonColor, glow * .15)
        .fillCircle(x, y, 12);

      edgeElectricity.fillStyle(neonColor, glow * .65)
        .fillCircle(x, y, 5);

      edgeElectricity.fillStyle(0xeaffff, glow)
        .fillCircle(x, y, 2);
    }
  }
});
          // Routed traces join neutral sockets to the central bus.
          for (const [index, socket] of sockets.entries()) {
            const isTopRow = socket.y < 280;
            const edge = socket.y + (isTopRow ? socket.height / 2 : -socket.height / 2);
            for (let i = -1; i <= 1; i++) {
              const x = socket.x + i * 17;
              const busY = 281 + i * 5;
              g.lineStyle(9, accent, .09).lineBetween(x, edge, x, busY);
              g.lineBetween(x, busY, 460, busY);
              g.lineStyle(4, accent, .22).lineBetween(x, edge, x, busY);
              g.lineBetween(x, busY, 460, busY);
              g.lineStyle(1, accent, .8).lineBetween(x, edge, x, busY);
              g.lineBetween(x, busY, 460, busY);
              g.fillStyle(accent, .8).fillCircle(x, busY, 2.5);
            }
            // Animated data pulse follows the actual L-shaped circuit trace.
            const signal = this.add.circle(socket.x, 281, 2.8, 0xeaffff).setDepth(2);
            const halo = this.add.circle(socket.x, 281, 8, accent, .35).setDepth(1);
            this.events.on('update', (time: number) => {
              signal.setVisible(!motion.current);
              halo.setVisible(!motion.current);
              if (motion.current) return;
              const progress = ((time + index * 230) % 1800) / 1800;
              const vertical = Math.abs(edge - 281);
              const horizontal = Math.abs(460 - socket.x);
              const distance = progress * (vertical + horizontal);
              const x = distance <= vertical ? socket.x : socket.x + Math.sign(460 - socket.x) * (distance - vertical);
              const y = distance <= vertical ? edge + Math.sign(281 - edge) * distance : 281;
              const glow = Math.sin(progress * Math.PI);
              signal.setPosition(x, y).setAlpha(glow);
              halo.setPosition(x, y).setAlpha(glow * .45).setScale(1 + glow * .5);
            });
            // Side contacts and mounting marks around each module.
            for (let p = 0; p < 6; p++) {
              const x = socket.x - 45 + p * 18;
              g.fillStyle(accent, .40).fillRect(x, socket.y - socket.height / 2 - 4, 6, 4);
              g.fillRect(x, socket.y + socket.height / 2, 6, 4);
            }
            const socketLeft = socket.x - socket.width / 2;
            const socketTop = socket.y - socket.height / 2;
           g.fillStyle(0x000000, .25).fillRoundedRect(socketLeft + 4, socketTop + 9, socket.width, socket.height, 6);
            g.fillStyle(0x244658, .40).fillRoundedRect(socketLeft - 3, socketTop - 3, socket.width + 6, socket.height + 9, 5);
            const box = this.add.rectangle(socket.x, socket.y, socket.width, socket.height, 0x0a1721, .65).setStrokeStyle(1, 0x35515f);
            const bevel = this.add.graphics();
            bevel.lineStyle(2, 0xc3fffb, .36).lineBetween(socketLeft + 5, socketTop + 2, socketLeft + socket.width - 5, socketTop + 2);
            bevel.lineBetween(socketLeft + 2, socketTop + 5, socketLeft + 2, socketTop + socket.height - 5);
            bevel.lineStyle(3, 0x000000, .8).lineBetween(socketLeft, socketTop + socket.height - 2, socketLeft + socket.width, socketTop + socket.height - 2);
            bevel.lineBetween(socketLeft + socket.width - 2, socketTop, socketLeft + socket.width - 2, socketTop + socket.height);
            const frame = this.add.graphics();
            this.drawFrame(frame, socket, 0x45616c, .58);
            this.add.text(socket.x - socket.width / 2 + 12, socket.y - socket.height / 2 + 11, `S-${String(index + 1).padStart(2, '0')}`, { fontFamily: 'Orbitron', fontSize: '11px', color: '#8ba6b3' });
            const indicator = this.add.rectangle(socket.x + socket.width / 2 - 15, socket.y - socket.height / 2 + 16, 7, 7, 0x42616e);
            const title = this.add.text(socket.x, socket.y + 41, 'LOCKED', { fontFamily: 'Orbitron', fontSize: '13px', fontStyle: 'bold', color: '#8ba6b3', align: 'center' }).setOrigin(.5);
            const description = this.add.text(socket.x, socket.y + 60, 'Awaiting previous module', { fontFamily: 'Orbitron', fontSize: '11px', color: '#8ba6b3', align: 'center', wordWrap: { width: socket.width - 14 } }).setOrigin(.5);
            // Neutral registration marks, independent of component identity.
            const marks = this.add.graphics();
            marks.lineStyle(1, 0x45616c, .35).strokeRect(socket.x - 49, socket.y - 39, 98, 65);
            marks.lineBetween(socket.x - 7, socket.y - 7, socket.x + 7, socket.y - 7);
            marks.lineBetween(socket.x, socket.y - 14, socket.x, socket.y);
            const key = `gpu-part-${socket.id}`;
            if (this.textures.exists(key)) {
              const shadow = this.add.container(socket.x, socket.y);

// Deep contact shadow
shadow.add(
  this.add.image(6, 8, key)
    .setDisplaySize(144, 90)
    .setTint(0x000000)
    .setAlpha(.65)
);

// Stacked layers for physical thickness
for (let depth = 16; depth >= 1; depth--) {
  shadow.add(
    this.add.image(0, -24 + depth, key)
      .setDisplaySize(140, 88)
      .setTint(depth > 8 ? 0x18303d : 0x547d8c)
  );
}

shadow.setAlpha(0);

// Elevated component surface
const icon = this.add.image(socket.x, socket.y - 24, key)
  .setDisplaySize(140, 88)
  .setAlpha(0);

this.iconShadows.set(socket.id, shadow);
this.icons.set(socket.id, icon);
            }
            this.boxes.set(socket.id, box); this.frames.set(socket.id, frame);
            this.titles.set(socket.id, title); this.descriptions.set(socket.id, description);
            this.indicators.set(socket.id, indicator);
          }
          this.add.text(44, 24, boardTitle, { fontFamily: 'Orbitron', fontSize: '18px', fontStyle: 'bold', color: '#b9d7df' });
          this.add.text(876, 27, `LAYER 0${layer + 1} / 03`, { fontFamily: 'Orbitron', fontSize: '12px', color: '#92cfc8' }).setOrigin(1, 0);
          this.add.text(44, 526, 'SCHEMATIC VIEW  /  NOT TO SCALE', { fontFamily: 'Orbitron', fontSize: '11px', color: '#91a9b5' });
          this.add.text(876, 526, 'GUIDED ASSEMBLY', { fontFamily: 'Orbitron', fontSize: '11px', color: '#91a9b5' }).setOrigin(1, 0);
 canDropAt.current = (x, y) => {
            const element = this.game.canvas;
            const rect = element.getBoundingClientRect();
            const css = getComputedStyle(element);
            const width = parseFloat(css.width) || element.clientWidth;
            const height = parseFloat(css.height) || element.clientHeight;
            if (!this.running || !width || !height || !rect.width || !rect.height) return false;
            // The CSS projection is affine and centered. Undo it before asking
            // Phaser for world coordinates so drag-and-drop follows the tilt.
            const matrix = css.transform === 'none' ? new DOMMatrix() : new DOMMatrix(css.transform);
            const local = new DOMPoint(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2)).matrixTransform(matrix.inverse());
            const localX = local.x + width / 2;
            const localY = local.y + height / 2;
            if (localX < 0 || localX > width || localY < 0 || localY > height) return false;
            const world = this.cameras.main.getWorldPoint(localX * BOARD_WIDTH / width, localY * BOARD_HEIGHT / height);
            return this.boxes.get(this.activeId)?.getBounds().contains(world.x, world.y) ?? false;
          };
        this.game.events.on('begin', () => {
  this.running = true;
  this.paintActive(this.activeId);
  this.focusActive();

  if (motion.current) return;

  const canvas = this.game.canvas;

  // Holographic board activation
  canvas.animate([
    {
      opacity: 0,
      translate: '0 45px',
      offset: 0
    },
    {
      opacity: .25,
      translate: '0 25px',
      offset: .2
    },
    {
      opacity: .85,
      translate: '0 -18px',
      offset: .6
    },
    {
      opacity: 1,
      translate: '0 -8px',
      offset: .8
    },
    {
      opacity: 1,
      translate: '0 0',
      offset: 1
    }
  ], {
    duration: 1300,
    easing: 'cubic-bezier(.2,.7,.3,1)'
  });

  // Energy activation flash
  this.cameras.main.flash(
    450, 65, 235, 255, false
  );
});
          this.game.events.on('motion', () => this.focusActive());
          this.game.events.on('correct', (completedId: GpuComponentId, nextId?: GpuComponentId) => {
            const component = componentById(completedId);
            const socket = sockets.find(item => item.id === completedId);
            const frame = this.frames.get(completedId);
            this.boxes.get(completedId)?.setFillStyle(0x143c39).setStrokeStyle(2, 0x20fff2, .95);
            if (socket && frame) this.drawFrame(frame, socket, 0x20fff2, 1);
            this.indicators.get(completedId)?.setFillStyle(0x20fff2);
            this.iconShadows.get(completedId)?.setAlpha(1);
            this.titles.get(completedId)?.setText(`✓ ${component.shortName}`).setColor('#85efce');
            this.descriptions.get(completedId)?.setText(component.name).setColor('#d0e7e6');
           const icon = this.icons.get(completedId);

if (icon) {
  const finalY = icon.y;
  const finalScaleX = icon.scaleX;
  const finalScaleY = icon.scaleY;
  const shadow = this.iconShadows.get(completedId);

  if (motion.current) {
    icon.setAlpha(1);
    shadow?.setAlpha(1);
  } else {
    shadow?.setAlpha(0);

    // Component materializes above the socket
    icon.setY(finalY - 65);
    icon.setScale(finalScaleX * 1.3, finalScaleY * 1.3);
    icon.setAlpha(0);

    // Component descends and snaps into place
    this.tweens.add({
      targets: icon,
      y: finalY,
      scaleX: finalScaleX,
      scaleY: finalScaleY,
      alpha: 1,
      duration: 450,
      ease: 'Back.easeOut',

      onComplete: () => {
        shadow?.setAlpha(1);

        // Electrical impact ring
        const ring = this.add.circle(
          icon.x, finalY, 42
        ).setStrokeStyle(4, 0x66fff5, 1)
         .setDepth(6);

        this.tweens.add({
          targets: ring,
          scale: 2,
          alpha: 0,
          duration: 400,
          ease: 'Quad.easeOut',
          onComplete: () => ring.destroy()
        });
      }
    });
  }
}
            if (nextId) { this.paintActive(nextId); this.focusActive(); }
            else {
              this.running = false; this.focusActive();
              if (!motion.current) this.cameras.main.flash(220, 85, 214, 190, false);
            }
          });
          this.game.events.on('wrong', () => {
            if (motion.current) return;
            const box = this.boxes.get(this.activeId);
            if (box) {
              this.tweens.killTweensOf(box);
              box.setAlpha(1);
              this.tweens.add({ targets: box, alpha: .55, yoyo: true, repeat: 2, duration: 75, onComplete: () => box.setAlpha(1) });
            }
            this.cameras.main.flash(120, 255, 80, 70, false);
          });
          if (mounted) setReadyBoard(boardKey);
        }
        drawFrame(g: GameObjects.Graphics, socket: SocketLayout, color: number, alpha: number) {
          const l = socket.x - socket.width / 2 + 4;
          const r = socket.x + socket.width / 2 - 4;
          const t = socket.y - socket.height / 2 + 4;
          const b = socket.y + socket.height / 2 - 4;
          g.clear();
          if (alpha >= .9) {
            for (let w = 26; w >= 4; w -= 3) {
              g.lineStyle(w, color, .055).strokeRoundedRect(l, t, r - l, b - t, 6);
            }
            g.lineStyle(2, color, 1).strokeRoundedRect(l, t, r - l, b - t, 6);
          }
          for (const [x, y, dx, dy] of [[l,t,1,1],[r,t,-1,1],[l,b,1,-1],[r,b,-1,-1]]) {
            g.lineStyle(12, color, alpha * .17).lineBetween(x, y, x + dx * 19, y);
            g.lineBetween(x, y, x, y + dy * 19);
            g.lineStyle(2, color, alpha).lineBetween(x, y, x + dx * 17, y);
            g.lineBetween(x, y, x, y + dy * 17);
          }
        }

        focusActive() {
          const camera = this.cameras.main;
          camera.zoomEffect.reset(); camera.panEffect.reset();
          if (motion.current || !this.running) { camera.setZoom(1).centerOn(460, 280); return; }
          const socket = sockets.find(item => item.id === this.activeId);
          if (!socket) return;
          // Keep the entire physical substrate and all sockets in frame.
          camera.zoomTo(1.035, 240);
          camera.pan(460 + (socket.x - 460) * .015, 280 + (socket.y - 280) * .015, 240);
        }

        paintActive(id: GpuComponentId) {
          this.activeId = id;
          const socket = sockets.find(item => item.id === id);
          const frame = this.frames.get(id);
          this.boxes.get(id)?.setStrokeStyle(3, 0xffd45c).setFillStyle(0x393324);
          if (socket && frame) this.drawFrame(frame, socket, 0xffd45c, 1);
          this.indicators.get(id)?.setFillStyle(0xffd45c);
          this.titles.get(id)?.setText('ACTIVE SOCKET').setColor('#ffe38a');
          this.descriptions.get(id)?.setText('Match the mission clue').setColor('#e2d8b2');
        }
      }
      // oxlint-disable-next-line react/react-compiler -- Phaser owns and mutates its scene instance outside React.
      game = new Phaser.Game({ type: Phaser.AUTO, transparent: true, parent: host.current, width: BOARD_WIDTH, height: BOARD_HEIGHT, render: { antialias: true, roundPixels: false }, scene: AssemblyScene, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH } }) as Bridge;
      bridge.current = game;
    });
    return () => {
      mounted = false;
      canDropAt.current = () => false;
      game?.destroy(true);
      bridge.current = null;
    };
  }, [boardKey, session.stageIndex, stage]);
  function installComponent(componentId: GpuComponentId) {
    if (session.phase !== 'SOCKET_ACTIVE' || !activeId || hint || session.installedIds.includes(componentId)) return;
    const now = performance.now();
    if (now < inputReadyAt.current) return;
    inputReadyAt.current = now + GAME_CONFIG.inputLockMs;

    const correct = componentId === activeId;
    dispatch({ type: 'SELECT_COMPONENT', componentId });
    if (!correct) {
      const rejected = componentById(componentId);
      setSelected(componentId);
      setHint({
        title: 'Placement rejected',
        message: `${rejected.name} returned to the tray. ${rejected.explanation} Active socket clue: ${componentById(activeId).clue}`,
      });
      bridge.current?.events.emit('wrong');
    } else {
      setSelected(null);
      bridge.current?.events.emit('correct', componentId, stage.componentIds[view.installedInStage + 1]);
    }
  }

  function restart() {
    setSelected(null);
    setHint(undefined);
    inputReadyAt.current = 0;
    setBoardRevision((revision) => revision + 1);
    dispatch({ type: 'RESTART' });
  }

  const hasSocket = session.phase === 'SOCKET_ACTIVE' && activeId !== null;
  const phaseAction = view.canStartStage
    ? {
        label: `Begin layer ${view.stageIndex + 1}`,
        disabled: readyBoard !== boardKey,
        run: () => {
          dispatch({ type: 'START_STAGE' });
          bridge.current?.events.emit('begin');
        },
      }
    : view.canContinue
      ? {
          label: view.isFinalStage ? 'Finish GPU' : 'Continue to next layer',
          run: () => dispatch({ type: 'NEXT_STAGE' }),
        }
      : view.isComplete ? { label: 'Rebuild GPU', run: restart } : undefined;

  const heading = view.isComplete ? 'GPU assembly complete'
    : view.canContinue ? 'Layer complete'
    : view.canStartStage ? stage.name : 'Active socket';
  const clue = view.isComplete
    ? 'The board delivers power and moves data between the host, GPU, and graphics memory. The processing layer runs parallel workloads and renders frames, while the cooling assembly carries heat away so the card can keep working.'
    : view.canContinue ? stage.completionMessage
    : view.canStartStage ? stage.introduction
    : activeId ? componentById(activeId).clue : '';
return (
    <AssemblyUI
      {...view}
      onReturnToMission={() => {
  if (
    view.isComplete ||
    window.confirm(
      'Return to Mission? Your current assembly progress will be lost.'
    )
  ) {
    onBack();
  }
}}
      activeSocketLabel={heading}
      clue={clue}
      selectedComponentId={selected}
      selectedDefinition={selected ? componentById(selected).explanation : undefined}
      inputLocked={!hasSocket || !!hint}
      muted={muted}
      reducedMotion={reducedMotion}
      canvas={<div style={{
        position: 'relative', width: '100%', height: '100%',
        background: 'radial-gradient(ellipse at 48% 52%, #17334b 0%, #091423 52%, #040812 100%)',
        '--gpu-board-angle': flatView ? 'none' : 'matrix(.78, -.24, .40, .62, 0, 0)',
      } as CSSProperties}>
        <div ref={host} className="assembly-phaser-host" aria-label={`${stage.name} assembly diagram`} />
        <button type="button" aria-pressed={flatView} onClick={() => setFlatView(value => !value)} style={{
          position: 'absolute', top: 8, right: 8, zIndex: 3, minHeight: 44,
          border: '1px solid #387f89', background: '#081621', color: '#aafff5',
          fontSize: 12, boxShadow: '0 0 12px #20fff233', borderRadius: 6,
        }}>{flatView ? '3D view' : 'Flat view'}</button>
      </div>}
      phaseAction={phaseAction}
      hint={view.hasFailed ? {
        title: 'Assembly stopped',
        message: `${hint?.message ?? view.feedback} Your score reached zero. Restart to try again.`,
        actionLabel: 'Restart assembly',
        dismissible: false,
      } : hint}
      onSelectComponent={setSelected}
      onInstallSelected={() => { if (selected) installComponent(selected); }}
      canDropAt={(x, y) => canDropAt.current(x, y)}
      onDropComponent={installComponent}
      onDismissHint={() => {
        if (view.hasFailed) restart();
        else {
          inputReadyAt.current = 0;
          setHint(undefined);
        }
      }}
      onToggleMute={() => setMuted((value) => !value)}
    />
  );
}


