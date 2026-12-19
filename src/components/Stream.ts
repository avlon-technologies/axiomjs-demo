import { component, each, html } from "axiomjs";
import { NO_FILTERS, type Filters, type Progress } from "../domain/queries";
import { STATUSES } from "../domain/types";
import { router } from "../router";
import { preferences } from "../state/app";

/** Replaces the filters just before a link opens the issue list. */
export const filterTo = (changes: Partial<Filters>) => () => {
  preferences.clearFilters();
  preferences.setFilters({ ...NO_FILTERS, ...changes });
};

const STAGE = 200;
const MIDDLE = 60;

/** The outline of one stage. Heights ease into those of the neighbors, so five stages read as one stream. */
function outline(heights: readonly number[], i: number): string {
  const here = heights[i]!;
  const before = heights[i - 1] ?? here;
  const after = heights[i + 1] ?? here;
  const x = i * STAGE + 1.5;
  const right = (i + 1) * STAGE - 1.5;
  const point = (at: number, height: number) => `${at},${(MIDDLE + height).toFixed(1)}`;
  const start = (before + here) / 2;
  const end = (here + after) / 2;
  const easeIn = (before + 3 * here) / 4;
  const easeOut = (3 * here + after) / 4;
  return [
    `M${point(x, -start)}`,
    `C${point(x + 25, -easeIn)} ${point(x + 50, -here)} ${point(x + 98.5, -here)}`,
    `C${point(right - 50, -here)} ${point(right - 25, -easeOut)} ${point(right, -end)}`,
    `L${point(right, end)}`,
    `C${point(right - 25, easeOut)} ${point(right - 50, here)} ${point(x + 98.5, here)}`,
    `C${point(x + 50, here)} ${point(x + 25, easeIn)} ${point(x, start)}Z`,
  ].join("");
}

/** Work by status, drawn as a stream whose width at each stage is the number of issues there. */
export const Stream = component<{ progress: Progress }>(function Stream(props) {
  return () => {
    const { counts } = props.progress;
    const most = Math.max(1, ...Object.values(counts));
    const heights = STATUSES.map(({ id }) => Math.max(1.5, (counts[id] / most) * 56));
    const path = (i: number) => outline(heights, i);
    return html`
      <div class="stream">
        <ul class="stream-stages">
          ${each(STATUSES, (status) => status.id, (status) => html`
            <li>
              <a href=${router.href("/issues")} data-status=${status.id} @click=${filterTo({ status: status.id })}>
                <strong>${props.progress.counts[status.id]}</strong> <span>${status.label}</span>
              </a>
            </li>
          `)}
        </ul>
        <svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
          <path data-status="backlog" d=${path(0)}></path>
          <path data-status="todo" d=${path(1)}></path>
          <path data-status="in-progress" d=${path(2)}></path>
          <path data-status="in-review" d=${path(3)}></path>
          <path data-status="done" d=${path(4)}></path>
        </svg>
      </div>
    `;
  };
});
