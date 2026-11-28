// The game's rules and state, with no drawing and no browser in it: the turkey runs on its
// own, the player only jumps; fences, hay bales, ovens and stuck carving knives scroll in
// from the right and must be jumped, corn is worth points, and the farmer chases from
// behind. Every stumble lets the farmer close in; at 1200 m the turkey reaches the forest
// and escapes. step() advances one fixed step and returns what happened as bit flags, so
// the caller can react (and play sounds) without the world knowing about screens or audio.
// Nothing here allocates after createWorld returns.
import {
  CORN,
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  OBSTACLE,
  POOL_SIZE,
  PX_PER_METRE,
  RUN,
  STAGES,
  TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_BALE = 1;
export const KIND_OVEN = 2;
export const KIND_KNIFE = 3;
export const KIND_CORN = 4;

export const EVENT_CORN = 1;
export const EVENT_DODGE = 2;
export const EVENT_HIT = 4;
export const EVENT_STAGE = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;

const OBSTACLE_KINDS = [KIND_FENCE, KIND_BALE, KIND_OVEN, KIND_KNIFE];

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function stageIndexFor(distanceM) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distanceM >= STAGES[i].at) index = i;
  }
  return index;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    grounded: true,
    jumps: 0,
    runPhase: 0,
    invulnerable: 0,
    stumble: 0,
  };
  const obstacles = [];
  const corns = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, scored: false });
    corns.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0 });
  }
  const state = {
    turkey,
    obstacles,
    corns,
    score: 0,
    lives: LIVES,
    distanceM: 0,
    farmerGap: FARMER.startGap,
    stage: 0,
    speed: RUN.startSpeed,
    elapsed: 0,
    obstacleTimer: 1.2,
    cornTimer: 0.9,
    over: null,
  };

  function reset() {
    turkey.x = TURKEY.x;
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.jumps = 0;
    turkey.runPhase = 0;
    turkey.invulnerable = 0;
    turkey.stumble = 0;
    for (const item of obstacles) item.active = false;
    for (const item of corns) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.distanceM = 0;
    state.farmerGap = FARMER.startGap;
    state.stage = 0;
    state.speed = RUN.startSpeed;
    state.elapsed = 0;
    state.obstacleTimer = 1.2;
    state.cornTimer = 0.9;
    state.over = null;
  }

  function freeObstacle() {
    for (let i = 0; i < obstacles.length; i += 1) if (!obstacles[i].active) return obstacles[i];
    return null;
  }

  function freeCorn() {
    for (let i = 0; i < corns.length; i += 1) if (!corns[i].active) return corns[i];
    return null;
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    // Ovens only appear from the Barnyard on; knives from the Kitchen on.
    let kind = OBSTACLE_KINDS[Math.floor(random() * OBSTACLE_KINDS.length)];
    if (kind === KIND_OVEN && state.stage < 1) kind = KIND_FENCE;
    if (kind === KIND_KNIFE && state.stage < 2) kind = KIND_BALE;
    const size = OBSTACLE[kind === KIND_FENCE ? 'fence' : kind === KIND_BALE ? 'bale' : kind === KIND_OVEN ? 'oven' : 'knife'];
    item.active = true;
    item.kind = kind;
    item.width = size.width;
    item.height = size.height;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - item.height;
    item.scored = false;
  }

  function spawnCornRow() {
    // A row of three cobs: low enough to grab on the run, or arced to reward a jump.
    const arc = random() < 0.5;
    const baseX = FIELD.width + 40;
    for (let i = 0; i < 3; i += 1) {
      const cob = freeCorn();
      if (cob === null) return;
      cob.active = true;
      cob.kind = KIND_CORN;
      cob.width = CORN.size;
      cob.height = CORN.size;
      cob.x = baseX + i * 44;
      cob.y = arc
        ? FIELD.groundY - CORN.size - (i === 1 ? 110 : 55)
        : FIELD.groundY - CORN.size - 8;
    }
  }

  function obstacleInterval() {
    return Math.max(
      OBSTACLE.minInterval,
      OBSTACLE.interval - state.stage * 0.09 + random() * OBSTACLE.intervalJitter,
    );
  }

  /** The turkey jumps (or double-jumps in the air). Returns true when a jump happened. */
  function jump() {
    if (state.over !== null) return false;
    if (turkey.grounded) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.jumps = 1;
      return true;
    }
    if (turkey.jumps < 2) {
      turkey.vy = TURKEY.doubleJumpVelocity;
      turkey.jumps = 2;
      return true;
    }
    return false;
  }

  /**
   * One fixed step. `wantJump` is true on the step the player pressed jump.
   * With `harmless` set (the title screen's backdrop) the world scrolls but nothing
   * touches the turkey, nothing scores and the farmer never catches it.
   */
  function step(dt, wantJump, harmless) {
    let events = 0;
    if (state.over !== null) return events;
    state.elapsed += dt;

    if (wantJump) jump();
    const stumbling = turkey.stumble > 0;
    const speed = state.speed * (stumbling ? 0.55 : 1);
    const distanceDelta = (speed * dt) / PX_PER_METRE;
    state.distanceM += distanceDelta;
    if (!harmless) state.score += Math.floor(distanceDelta * 10) / 10;

    // The run gets faster as the stages pass.
    state.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + RUN.speedPerStage * state.stage);

    const stage = stageIndexFor(state.distanceM);
    if (stage !== state.stage) {
      state.stage = stage;
      if (!harmless) events |= EVENT_STAGE;
    }

    // Gravity and landing.
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    turkey.runPhase += (speed * dt) / 24;
    if (turkey.y >= FIELD.groundY - TURKEY.height) {
      turkey.y = FIELD.groundY - TURKEY.height;
      turkey.vy = 0;
      turkey.grounded = true;
      turkey.jumps = 0;
    } else {
      turkey.grounded = false;
    }
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (turkey.stumble > 0) turkey.stumble = Math.max(0, turkey.stumble - dt);

    // Spawning.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval();
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornRow();
      state.cornTimer += CORN.interval + random() * CORN.intervalJitter;
    }

    // Scrolling and collisions.
    const scroll = speed * dt;
    for (let i = 0; i < obstacles.length; i += 1) {
      const item = obstacles[i];
      if (!item.active) continue;
      item.x -= scroll;
      if (item.x + item.width < -60) {
        item.active = false;
        continue;
      }
      if (!item.scored && item.x + item.width < turkey.x) {
        item.scored = true;
        if (!harmless) {
          state.score += OBSTACLE.dodgePoints;
          events |= EVENT_DODGE;
        }
      }
      if (harmless || !overlaps(item, turkey)) continue;
      if (turkey.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        turkey.invulnerable = TURKEY.invulnerable;
        turkey.stumble = TURKEY.stumble;
        state.farmerGap = Math.max(FARMER.catchGap, state.farmerGap - FARMER.hitCloses);
        events |= EVENT_HIT;
        if (state.lives === 0) {
          state.over = 'caught';
          events |= EVENT_CAUGHT;
          return events;
        }
      }
    }
    for (let i = 0; i < corns.length; i += 1) {
      const cob = corns[i];
      if (!cob.active) continue;
      cob.x -= scroll;
      if (cob.x + cob.width < -60) {
        cob.active = false;
        continue;
      }
      if (harmless || !overlaps(cob, turkey)) continue;
      cob.active = false;
      if (!harmless) {
        state.score += CORN.points;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cornOpens);
        events |= EVENT_CORN;
      }
    }

    // The farmer: a clean run slowly opens the gap; a stumble lets him close in.
    if (!harmless) {
      if (stumbling) state.farmerGap = Math.max(FARMER.catchGap, state.farmerGap - 26 * dt);
      else state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSecond * dt);
      if (state.farmerGap <= FARMER.catchGap) {
        state.over = 'caught';
        events |= EVENT_CAUGHT;
        return events;
      }
    }

    // The forest: 1200 m and the turkey is free.
    if (!harmless && state.distanceM >= ESCAPE_DISTANCE) {
      state.over = 'escaped';
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step, jump };
}
