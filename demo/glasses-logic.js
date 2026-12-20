// Your Light "did it happen?" checks. The camera or mic gives numbers; these decide when a baby step is done.
// Landmarks are MediaPipe's: hand 21 points, body 33 points, x/y from 0 to 1. aspect = width / height.

const gap = (a, b, aspect) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
const TIPS = [8, 12, 16, 20]; // index, middle, ring, little

/** Thumb touches each finger in order. A fist touches several at once, so it never counts. */
export function fingerTaps(goal = 8) {
  let count = 0, held = 0;
  return (hand, aspect = 1) => {
    if (!hand || count >= goal) { held = 0; return { count, seen: !!hand }; }
    const size = gap(hand[0], hand[9], aspect);
    const next = TIPS[count % 4];
    const near = gap(hand[4], hand[next], aspect) / size;
    const alone = TIPS.every(tip => tip === next || gap(hand[4], hand[tip], aspect) / size > near + 0.15);
    held = size > 0 && near < 0.35 && alone ? held + 1 : 0;
    if (held === 2) { count += 1; held = 0; }
    return { count, seen: true };
  };
}

/** Squats from the thigh's height on screen against the shin's: works facing the camera or side on. */
export function squats(goal = 5) {
  let count = 0, down = false;
  return body => {
    const side = body && [[23, 25, 27], [24, 26, 28]]
      .map(ids => ids.map(i => body[i]))
      .sort((a, b) => least(b) - least(a))[0];
    if (!side || least(side) < 0.5) return { count, seen: false };
    const [hip, knee, ankle] = side;
    const ratio = (knee.y - hip.y) / Math.max(ankle.y - knee.y, 0.01);
    if (!down && ratio < 0.65) down = true;
    else if (down && ratio > 0.9) { down = false; if (count < goal) count += 1; }
    return { count, seen: true };
  };
}
const least = points => Math.min(...points.map(p => p.visibility ?? 1));

/** Seconds of speaking: loud enough sound adds up, quiet does not take anything away. */
export function voiceSeconds(goal = 5, loud = 0.04) {
  let seconds = 0;
  return (level, dt) => {
    if (level > loud) seconds = Math.min(goal, seconds + Math.min(dt, 0.2));
    return { count: Math.floor(seconds + 1e-6), seen: true };
  };
}
