import { profileInitials } from "../lib/profile";

type Props = {
  name: string;
  email?: string | null;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-lg",
};

export function UserAvatar({ name, email, size = "md" }: Props) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-2xl bg-white/16 font-semibold tracking-wide ${sizes[size]}`}
      aria-hidden
    >
      {profileInitials(name, email)}
    </span>
  );
}
