import { useTranslation } from "react-i18next";
import { passwordRules, PASSWORD_MIN_LENGTH } from "../lib/passwordPolicy";

type Props = {
  password: string;
  email?: string;
};

export function PasswordRequirements({ password, email = "" }: Props) {
  const { t } = useTranslation();
  const rules = passwordRules(password, email);
  const show = password.length > 0;

  return (
    <div className="mt-2 space-y-2">
      <p className="text-xs leading-relaxed text-white/55">{t("auth.passwordPolicy")}</p>
      {show ? (
        <ul className="grid gap-1 text-[11px] sm:grid-cols-2">
          {rules.map((rule) => (
            <li key={rule.id} className={rule.ok ? "text-emerald-200/90" : "text-white/45"}>
              {rule.ok ? "✓" : "○"}{" "}
              {t(`auth.passwordRule.${rule.id}`, { count: PASSWORD_MIN_LENGTH })}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
