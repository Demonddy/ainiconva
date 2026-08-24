import { useAuth } from "./useAuth";

/** True only for accounts listed in private.app_admins (after gate check completes). */
export function useIsOperator() {
  const { isAdmin, adminReady } = useAuth();
  return isAdmin && adminReady;
}
