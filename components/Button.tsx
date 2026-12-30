import Link from "next/link";

const base =
  "inline-flex min-h-12 items-center justify-center border px-6 text-[0.8125rem] font-medium uppercase tracking-[0.04em] transition-colors duration-200";

const styles = {
  primary: "border-black bg-black text-white hover:bg-white hover:text-black",
  secondary: "border-black bg-white text-black hover:bg-black hover:text-white",
  primaryOnDark: "border-white bg-white text-black hover:bg-transparent hover:text-white",
  secondaryOnDark: "border-white bg-transparent text-white hover:bg-white hover:text-black",
};

type Props = {
  href: string;
  variant?: keyof typeof styles;
  className?: string;
  children: React.ReactNode;
};

export function Button({ href, variant = "primary", className = "", children }: Props) {
  const cls = `${base} ${styles[variant]} ${className}`;
  return /^(mailto|https):/.test(href) ? (
    <a href={href} className={cls}>{children}</a>
  ) : (
    <Link href={href} className={cls}>{children}</Link>
  );
}
