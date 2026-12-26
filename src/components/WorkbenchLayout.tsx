import type { ReactNode } from 'react';

export interface WorkbenchLayoutProps {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
}

/**
 * Full-viewport 3-column workbench:
 *   left  = visual & spatial reference (1.1fr)
 *   center = atomic step tutor + pinned JIT chat (1.1fr)
 *   right = live shop calculator + memory tape (0.9fr)
 * It stacks into one column below 1024px.
 */
export function WorkbenchLayout({ left, center, right }: WorkbenchLayoutProps) {
  return (
    <div className="workbench">
      <section className="wb-col wb-left" aria-label="Visual and spatial reference">
        {left}
      </section>
      <section className="wb-col wb-center" aria-label="Atomic step tutor">
        {center}
      </section>
      <aside className="wb-col wb-right" aria-label="Live shop calculator and memory tape">
        {right}
      </aside>
    </div>
  );
}
