import { AppSidebar } from "@/components/app-sidebar";

// Shell for every signed-in page: sidebar on desktop, scrollable tab row on mobile.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex-1 bg-wash">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-6 md:flex-row md:py-10">
        <aside className="md:sticky md:top-6 md:h-fit md:w-52 md:shrink-0">
          <AppSidebar />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
