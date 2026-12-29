import { RefreshOnReturn } from "@/components/RefreshOnReturn";

// These screens are per-user and read the session cookie — never prerender them.
export const dynamic = "force-dynamic";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      {children}
      <RefreshOnReturn />
    </div>
  );
}
