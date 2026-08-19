import { Link } from "react-router-dom";

export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/45 ${className}`}>
      <Link className="underline-offset-2 hover:text-white/80 hover:underline" to="/privacy">
        Privacy Policy
      </Link>
      <a
        className="underline-offset-2 hover:text-white/80 hover:underline"
        href="https://github.com/Demonddy/ainiconva"
        rel="noreferrer"
        target="_blank"
      >
        Source
      </a>
    </nav>
  );
}
