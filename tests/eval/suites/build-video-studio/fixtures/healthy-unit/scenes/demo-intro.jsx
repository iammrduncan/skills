export function DemoIntroScene({ cue }) {
  const showRoute = cue(0, "routes");
  const showRing = cue(0, "ring");
  return { showRoute, showRing };
}
