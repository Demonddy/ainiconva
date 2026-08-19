import { Link } from "react-router-dom";
import { HeartHandshake } from "lucide-react";

export function DonateCta() {
  return (
    <section className="glass rounded-[32px] p-5 sm:p-6">
      <p className="text-xs uppercase tracking-[0.16em] text-white/50">Support Ainiconva</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
        Fund our initiative to help you and a million others to gain freedom and control on their
        data. Als must serve only.
      </h2>
      <p className="mt-3 text-sm text-white/65">
        Kindly follow the steps so we don&apos;t lose the fund to the wrong network.
      </p>
      <Link
        className="glass-strong mt-4 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
        to="/donate"
      >
        <HeartHandshake className="h-4 w-4" />
        Fund the initiative
      </Link>
    </section>
  );
}
