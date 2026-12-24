import type { ReactNode } from "react";

export function Bar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="bar">
      <a href="#/" className="bar-back">
        一覧
      </a>
      <h1>{title}</h1>
      <div className="bar-right">{children}</div>
    </header>
  );
}
