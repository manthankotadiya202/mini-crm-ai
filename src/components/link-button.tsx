import Link from "next/link";

export function LinkButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  const styles =
    variant === "primary"
      ? "bg-evergreen text-white hover:bg-evergreen/90"
      : "border border-line bg-surface text-ink hover:bg-evergreen-soft";
  return (
    <Link href={href} className={`inline-block rounded-md px-4 py-2 font-medium ${styles}`}>
      {children}
    </Link>
  );
}
