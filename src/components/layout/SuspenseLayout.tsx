import { Suspense, type ReactNode } from "react";

export default function SuspenseLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}
