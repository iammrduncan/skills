export function DemoIntroScene({ cue }) {
  const showRing = cue(0, "ring");
  const showSplit = cue(0, "partition");
  return { showRing, showSplit };
}
