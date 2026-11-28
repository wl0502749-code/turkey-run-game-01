// The screenshot scenes behind ?shot=start|play|caught|escaped. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot (jump when the nearest
// obstacle is close enough that the run-up is gone, double-jump when still low over a tall
// one), so the frame is what a real run looks like and the same seed always gives the
// same frame. The caught scene's pilot jumps late, the way a hurried player does; the
// escaped scene's pilot jumps on time and reaches the forest.
import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED, KIND_CORN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 18;
const END_LIMIT_SECONDS = 900;
const SAMPLE = 1 / 30;

/** Look at the nearest obstacle ahead and decide whether to jump this step. */
function autopilot(state, reaction) {
  const turkey = state.turkey;
  let nearest = null;
  for (let i = 0; i < state.obstacles.length; i += 1) {
    const item = state.obstacles[i];
    if (!item.active) continue;
    if (item.x + item.width < turkey.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  if (nearest === null) return false;
  const gap = nearest.x - (turkey.x + turkey.width);
  const jumpDistance = state.speed * reaction;
  if (gap > jumpDistance || gap < -10) return false;
  if (turkey.grounded) return true;
  // Already airborne: spend the double jump only while falling toward a tall obstacle
  // the first jump will not clear, never right after take-off.
  if (turkey.jumps < 2 && turkey.vy > 0 && gap < 70 && turkey.y + turkey.height > nearest.y + 12) return true;
  return false;
}

function runFor(world, seconds, reaction) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state, reaction), false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
}

/**
 * Set `world` to the named scene (start, play, caught or escaped; any other name is start)
 * and return the screen to draw over it and the best distance to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, 0.18);
    // Frame the shot with an obstacle ahead of the turkey, so the run reads at a glance.
    const turkey = world.state.turkey;
    for (let i = 0; i < 3 / STEP && world.state.over === null; i += 1) {
      let framed = false;
      for (let j = 0; j < world.state.obstacles.length; j += 1) {
        const item = world.state.obstacles[j];
        if (item.active && item.x - (turkey.x + turkey.width) >= 250 && item.x - (turkey.x + turkey.width) <= 450) {
          framed = true;
          break;
        }
      }
      if (framed) break;
      world.step(STEP, autopilot(world.state, 0.18), false);
    }
    if (world.state.over !== null) return { screen: SCREEN_OVER, best: Math.floor(world.state.distanceM) };
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.distanceM) };
  }
  if (name === 'caught') {
    // A turkey that never jumps: three stumbles and the farmer closes in.
    runFor(world, END_LIMIT_SECONDS, 0);
    if (world.state.over === null) {
      // A lucky seed can survive the late pilot: end it the honest way, with the
      // farmer already on the turkey's tail.
      world.state.farmerGap = -1;
      world.step(STEP, false, false);
    }
    return { screen: SCREEN_OVER, best: Math.floor(world.state.distanceM) };
  }
  // Escaped: an on-time pilot runs the whole 1200 m.
  runFor(world, END_LIMIT_SECONDS, 0.18);
  if (world.state.over !== 'escaped') {
    // The pilot missed a jump somewhere: finish the run from just short of the forest
    // with the farmer held back, so the frame still shows a real escape.
    world.state.distanceM = 1196;
    world.state.farmerGap = 300;
    world.state.lives = 3;
    world.state.turkey.invulnerable = 3;
    world.step(STEP, false, false);
    runFor(world, 5, 0.18);
  }
  return { screen: SCREEN_OVER, best: Math.floor(world.state.distanceM) };
}
