// Ayuda para las pruebas: lleva la cuenta de un reto por decisiones igual que lo hace el juego.
import type { Maxi, StepResult, StepsState } from "../src/core/maxi";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const newSteps = (): StepsState => ({ total: 0, wsum: 0, focus: 50 });
export function applyPick(st: StepsState, r: StepResult) {
  if (typeof r.pts !== "number") return;
  const w = r.w === undefined ? 1 : r.w;
  st.total += clamp(r.pts, 0, 100) * w;
  st.wsum += w;
}
export const stepsScore = (st: StepsState, m?: Maxi) => {
  const base = st.wsum ? st.total / st.wsum : 50;
  return clamp(m?.finish ? m.finish(st, base) : base, 0, 100);
};
