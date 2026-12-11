import type { ReactNode } from "react";

export function Badge({ children }: { children: ReactNode }) {
  return <span className="rz-badge">{children}</span>;
}
