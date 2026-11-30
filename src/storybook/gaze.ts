import type { Encounter } from "./encounters";
import { encounterProgress } from "./encounters";
// Eye direction belongs to the authored art. This adds only a small rigid head inclination.
export function irinaVisitPose(visit: Encounter | null, reduced = false) {
  if (!visit || visit.targetId !== "irina") return { sprite: "irina", headTilt: 0 };
  const stage = encounterProgress(visit);
  const weight = stage.approach * stage.settle;
  const headTilt = reduced ? 0 : weight * ((visit.kind === "kiss" ? .006 : .018) + Math.sin(visit.elapsed * 2.2) * .002);
  return { sprite: visit.kind === "kiss" ? "irina-kiss" : "irina", headTilt };
}
