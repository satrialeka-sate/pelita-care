import { Suspense } from "react";
import { BottomNav, BottomNavView } from "@/components/ui/bottom-nav";

// Main screens show the BottomNav; forms (with an ActionBar) live outside
// this route group (PRD 4). usePathname() is request data on dynamic routes,
// so it needs a Suspense boundary; the fallback is the same nav, no tab lit.
export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <Suspense fallback={<BottomNavView current={null} />}>
        <BottomNav />
      </Suspense>
    </>
  );
}
