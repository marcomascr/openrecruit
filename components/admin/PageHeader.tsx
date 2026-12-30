/** The bar at the top of an admin page. It stays in view on computers, and the menu bar does on phones. */
export function PageHeader({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-white px-4 py-2 sm:px-6 lg:sticky lg:top-0 lg:z-10">
      <h1 className="min-w-0 text-base font-semibold tracking-[-0.02em] wrap-anywhere">{title}</h1>
      {children}
    </header>
  );
}
