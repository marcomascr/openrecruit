/** Heading and layout shared by every page other than the landing page. */
export function PageShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="wrap pt-36 pb-24 md:pt-48 md:pb-36">
      <h1 className="display max-w-[18ch]">{title}</h1>
      {intro && <p className="lead mt-8 max-w-2xl text-muted">{intro}</p>}
      <div className="mt-16 md:mt-24">{children}</div>
    </div>
  );
}

export function Clauses({ items }: { items: { title: string; body: React.ReactNode }[] }) {
  return (
    <div className="border-b border-line">
      {items.map((item) => (
        <section key={item.title} className="grid gap-3 border-t border-line py-8 md:grid-cols-12">
          <h2 className="text-lg font-medium tracking-[-0.02em] md:col-span-5">{item.title}</h2>
          <div className="max-w-2xl leading-relaxed text-muted md:col-span-7">{item.body}</div>
        </section>
      ))}
    </div>
  );
}
