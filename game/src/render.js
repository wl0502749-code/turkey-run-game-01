// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes (a running turkey, the chasing farmer, fences, hay bales, ovens,
// stuck carving knives, corn cobs), canvas text for the HUD and the panels. Text that
// holds a number is rebuilt only when the number changes, so a frame allocates nothing.
import { ESCAPE_DISTANCE, FIELD, FONT, LIVES, PALETTE, PX_PER_METRE, STAGES } from './config.js';
import { KIND_BALE, KIND_CORN, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 128, line: 34, bottom: 74 };

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('');
  const finalScoreLabel = cachedLabel('Score ');
  const finalDistanceLabel = cachedLabel('Distance ');
  const bestLabel = cachedLabel('Best escape ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, radius) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  /** The turkey, facing right: a fan of tail feathers, a brown body, a wing, a head with a beak and a red wattle, and two legs mid-stride. */
  function drawTurkey(turkey) {
    const cx = turkey.x + turkey.width / 2;
    const base = turkey.y + turkey.height;
    const bob = turkey.grounded ? Math.sin(turkey.runPhase) * 2 : 0;
    const bodyY = base - 24 + bob;
    // Tail fan, spread to the left.
    for (let i = 0; i < 4; i += 1) {
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.ellipse(cx - 26 - i * 2, bodyY - 8, 10, 26 - i * 3, -0.7 - i * 0.22, 0, Math.PI * 2);
      context.fill();
    }
    // Legs: alternating strides while running, tucked while airborne.
    context.strokeStyle = PALETTE.beak;
    context.lineWidth = 4;
    const stride = turkey.grounded ? Math.sin(turkey.runPhase) * 10 : 6;
    context.beginPath();
    context.moveTo(cx - 6, bodyY + 16);
    context.lineTo(cx - 6 + stride, base + 2);
    context.moveTo(cx + 8, bodyY + 16);
    context.lineTo(cx + 8 - stride, base + 2);
    context.stroke();
    // Body and wing.
    context.fillStyle = PALETTE.turkey;
    context.beginPath();
    context.ellipse(cx, bodyY, 30, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 4, bodyY + 2, 18, 12, -0.3, 0, Math.PI * 2);
    context.fill();
    // Neck, head, beak and wattle, all facing right.
    context.fillStyle = PALETTE.turkey;
    context.fillRect(cx + 16, bodyY - 34, 10, 24);
    context.fillStyle = PALETTE.head;
    circle(cx + 22, bodyY - 38, 11);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 30, bodyY - 40);
    context.lineTo(cx + 44, bodyY - 35);
    context.lineTo(cx + 30, bodyY - 32);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(cx + 30, bodyY - 28, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#222';
    circle(cx + 25, bodyY - 41, 2);
  }

  /** The farmer, chasing from behind with a pitchfork: overalls, a checked shirt, a straw hat. */
  function drawFarmer(x, runPhase) {
    const base = FIELD.groundY;
    const stride = Math.sin(runPhase * 1.15) * 12;
    // Legs.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(x + 14, base - 52);
    context.lineTo(x + 14 + stride, base);
    context.moveTo(x + 26, base - 52);
    context.lineTo(x + 26 - stride, base);
    context.stroke();
    // Body: shirt and overalls.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 4, base - 96, 36, 46);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 8, base - 66, 28, 20);
    // Arm reaching forward, holding a pitchfork.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(x + 34, base - 88);
    context.lineTo(x + 56, base - 72);
    context.stroke();
    context.strokeStyle = '#8a6a3b';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x + 50, base - 110);
    context.lineTo(x + 62, base - 40);
    context.stroke();
    context.beginPath();
    context.moveTo(x + 56, base - 112);
    context.lineTo(x + 52, base - 96);
    context.moveTo(x + 62, base - 112);
    context.lineTo(x + 58, base - 96);
    context.stroke();
    // Head and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    circle(x + 22, base - 108, 13);
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(x + 4, base - 124, 36, 6);
    context.fillRect(x + 10, base - 138, 24, 16);
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fenceWood;
    context.fillRect(item.x, item.y, 6, item.height);
    context.fillRect(item.x + item.width - 6, item.y, 6, item.height);
    context.fillRect(item.x, item.y + 8, item.width, 6);
    context.fillRect(item.x, item.y + 26, item.width, 6);
  }

  function drawBale(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#b89a3e';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, 0, Math.PI * 2);
    context.stroke();
  }

  function drawOven(item) {
    // A kitchen oven, door glowing: the thing the turkey is running from.
    context.fillStyle = PALETTE.ovenBody;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(item.x + 10, item.y + 18, item.width - 20, item.height - 28);
    context.fillStyle = PALETTE.ovenFire;
    context.fillRect(item.x + 16, item.y + 30, item.width - 32, 12);
    context.fillStyle = PALETTE.ovenBody;
    context.fillRect(item.x + item.width / 2 - 4, item.y - 14, 8, 14);
    context.fillStyle = PALETTE.ovenFire;
    circle(item.x + item.width / 2, item.y - 16, 4);
  }

  function drawKnife(item) {
    // A carving knife stuck point-down in the ground, handle up.
    const bladeTop = item.y + 18;
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(item.x, bladeTop);
    context.lineTo(item.x + item.width, bladeTop);
    context.lineTo(item.x + item.width / 2, item.y + item.height);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(item.x + item.width / 2 - 4, item.y, 8, 20);
  }

  function drawCorn(cob) {
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(cob.x + cob.width / 2, cob.y + cob.height / 2, cob.width / 3, cob.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(cob.x + cob.width / 2 - 4, cob.y + cob.height - 4);
    context.lineTo(cob.x - 4, cob.y + cob.height + 6);
    context.lineTo(cob.x + cob.width / 2 + 4, cob.y + cob.height - 4);
    context.closePath();
    context.fill();
  }

  function drawBackground(state) {
    const stage = STAGES[state.stage];
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun.
    context.fillStyle = '#fff3c4';
    circle(FIELD.width - 170, 90, 44);
    // Clouds drifting with the run.
    const scrollPx = state.distanceM * PX_PER_METRE;
    context.fillStyle = 'rgba(255, 250, 235, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const span = FIELD.width + 360;
      const x = ((i * 397 - scrollPx * 0.25) % span + span) % span - 180;
      const y = 60 + i * 34;
      context.beginPath();
      context.ellipse(x, y, 70, 20, 0, 0, Math.PI * 2);
      context.ellipse(x + 44, y + 6, 48, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills and trees.
    context.fillStyle = stage.far;
    for (let i = 0; i < 6; i += 1) {
      const span = FIELD.width + 400;
      const x = ((i * 331 - scrollPx * 0.5) % span + span) % span - 200;
      context.beginPath();
      context.arc(x, FIELD.groundY, 150, Math.PI, 0);
      context.fill();
    }
    // The stage's landmark: a farmhouse, a barn, the kitchen house, the forest.
    context.fillStyle = stage.hill;
    if (state.stage === 0) {
      context.fillRect(880, 420, 220, 200);
      context.fillStyle = '#a34d2d';
      context.beginPath();
      context.moveTo(860, 420);
      context.lineTo(990, 340);
      context.lineTo(1120, 420);
      context.closePath();
      context.fill();
      context.fillStyle = '#fff3c4';
      context.fillRect(940, 470, 40, 40);
      context.fillRect(1030, 470, 40, 40);
    } else if (state.stage === 1) {
      context.fillStyle = '#a34d2d';
      context.fillRect(860, 400, 260, 220);
      context.beginPath();
      context.moveTo(840, 400);
      context.lineTo(990, 320);
      context.lineTo(1140, 400);
      context.closePath();
      context.fill();
      context.fillStyle = '#5d3a1a';
      context.fillRect(950, 500, 80, 120);
    } else if (state.stage === 2) {
      context.fillStyle = '#7a5c3a';
      context.fillRect(820, 380, 320, 240);
      context.fillStyle = '#fff3c4';
      context.fillRect(880, 440, 70, 70);
      context.fillRect(1010, 440, 70, 70);
      context.fillStyle = PALETTE.ovenFire;
      context.fillRect(900, 560, 160, 14);
    } else {
      for (let i = 0; i < 5; i += 1) {
        const x = 840 + i * 70;
        context.fillStyle = '#2f4d22';
        context.beginPath();
        context.moveTo(x, 400);
        context.lineTo(x + 30, 300);
        context.lineTo(x + 60, 400);
        context.closePath();
        context.fill();
        context.fillStyle = '#5d3a1a';
        context.fillRect(x + 24, 400, 12, 60);
      }
    }
    // Ground.
    context.fillStyle = stage.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = 'rgba(0, 0, 0, 0.18)';
    context.fillRect(0, FIELD.groundY, FIELD.width, 6);
    // Grass tufts scrolling past.
    context.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    context.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const span = FIELD.width + 120;
      const x = ((i * 211 - scrollPx) % span + span) % span - 60;
      context.beginPath();
      context.moveTo(x, FIELD.groundY + 66);
      context.lineTo(x + 5, FIELD.groundY + 52);
      context.moveTo(x + 10, FIELD.groundY + 66);
      context.lineTo(x + 12, FIELD.groundY + 54);
      context.stroke();
    }
  }

  function drawField(state) {
    drawBackground(state);
    for (let i = 0; i < state.corns.length; i += 1) {
      const cob = state.corns[i];
      if (cob.active) drawCorn(cob);
    }
    for (let i = 0; i < state.obstacles.length; i += 1) {
      const item = state.obstacles[i];
      if (!item.active) continue;
      if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_BALE) drawBale(item);
      else if (item.kind === KIND_OVEN) drawOven(item);
      else if (item.kind === KIND_KNIFE) drawKnife(item);
    }
    // The farmer, when he is close enough to see.
    const farmerX = state.turkey.x - state.farmerGap - 60;
    if (farmerX > -120) drawFarmer(farmerX, state.turkey.runPhase);
    const turkey = state.turkey;
    if (turkey.invulnerable === 0 || Math.floor(turkey.invulnerable * 10) % 2 === 1) drawTurkey(turkey);
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(Math.floor(state.score)), 24, 18, 28, PALETTE.text, 'left');
    text(STAGES[state.stage].name, 24, 52, 20, PALETTE.muted, 'left');
    text(
      distanceLabel(`${Math.floor(state.distanceM)}m / ${ESCAPE_DISTANCE}m`),
      FIELD.width / 2,
      18,
      28,
      PALETTE.text,
      'center',
    );
    // Escape progress bar under the distance.
    const barWidth = 220;
    const barX = FIELD.width / 2 - barWidth / 2;
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.fillRect(barX, 54, barWidth, 10);
    context.fillStyle = PALETTE.good;
    context.fillRect(barX, 54, barWidth * Math.min(1, state.distanceM / ESCAPE_DISTANCE), 10);
    // Lives as hearts, top right.
    const firstHeart = FIELD.width - 24 - LIVES * 34;
    text('Lives', firstHeart - 14, 18, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      const x = firstHeart + life * 34;
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(0, 0, 0, 0.35)';
      context.beginPath();
      context.arc(x + 7, 28, 7, 0, Math.PI * 2);
      context.arc(x + 19, 28, 7, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(x, 32);
      context.lineTo(x + 26, 32);
      context.lineTo(x + 13, 48);
      context.closePath();
      context.fill();
    }
    // The farmer's gap: how close the chase is, bottom left.
    text('FARMER', 24, FIELD.height - 34, 18, PALETTE.danger, 'left');
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.fillRect(110, FIELD.height - 30, 200, 12);
    context.fillStyle = state.farmerGap < 90 ? PALETTE.danger : PALETTE.wattle;
    context.fillRect(110, FIELD.height - 30, 200 * Math.min(1, state.farmerGap / 320), 12);
  }

  function drawPanel(title, lines, prompt, titleColor) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, titleColor ?? PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + PANEL.top + i * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 24, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming and you are the dinner.',
    'Outrun the farmer, jump the fences, the hay and the oven,',
    'dodge the carving knives and grab the corn. Reach the',
    'forest 1200 m away and you are free.',
    '',
    'Space / Up / click to jump — twice for a double jump.',
    'P pauses.  M mutes.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits for no turkey.'];
  const CAUGHT_LINES = ['', '', ''];
  const ESCAPED_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[7] = bestLabel(`${best} m`);
      drawPanel('TURKEY RUN', TITLE_LINES, 'Press Space or click to run for your life');
      return;
    }
    drawHud(state);
    if (muted) text('Muted (M)', FIELD.width - 24, FIELD.height - 34, 18, PALETTE.muted, 'right');
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    else if (screen === SCREEN_OVER && state.over === 'caught') {
      CAUGHT_LINES[0] = finalScoreLabel(Math.floor(state.score));
      CAUGHT_LINES[1] = finalDistanceLabel(`${Math.floor(state.distanceM)} m of ${ESCAPE_DISTANCE} m`);
      CAUGHT_LINES[2] = bestLabel(`${best} m`);
      drawPanel('CAUGHT FOR DINNER', CAUGHT_LINES, 'Press Space or click to run again', PALETTE.danger);
    } else if (screen === SCREEN_OVER && state.over === 'escaped') {
      ESCAPED_LINES[0] = finalScoreLabel(Math.floor(state.score));
      ESCAPED_LINES[1] = finalDistanceLabel(`${ESCAPE_DISTANCE} m — the forest at last`);
      ESCAPED_LINES[2] = bestLabel(`${best} m`);
      drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
