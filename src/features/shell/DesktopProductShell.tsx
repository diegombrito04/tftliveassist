import type { ReactNode } from "react";

interface DesktopProductShellProps {
  main: ReactNode;
  utility: ReactNode;
}

export function DesktopProductShell({ main, utility }: DesktopProductShellProps) {
  return (
    <main className="min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-[1880px] gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">{main}</div>
        <aside className="min-w-0 space-y-4 xl:sticky xl:top-4 self-start">{utility}</aside>
      </div>
    </main>
  );
}
