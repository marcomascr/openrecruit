/** The message under a field that needs fixing. The field points to it with aria-describedby. */
export function FieldError({ id, children, className = "" }: { id: string; children: React.ReactNode; className?: string }) {
  return (
    <p id={id} className={`mt-2 flex items-start gap-2 text-sm font-semibold ${className}`}>
      <span aria-hidden="true" className="mt-px flex size-4.5 shrink-0 items-center justify-center bg-black text-xs leading-none text-white">!</span>
      <span>{children}</span>
    </p>
  );
}
