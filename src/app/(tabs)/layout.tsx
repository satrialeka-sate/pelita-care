import { BottomNav } from "@/components/ui/bottom-nav";

// Main screens show the BottomNav; forms (with an ActionBar) live outside
// this route group (PRD 4).
export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <BottomNav />
    </>
  );
}
