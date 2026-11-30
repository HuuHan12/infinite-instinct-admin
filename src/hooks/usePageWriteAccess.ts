import { useAuth } from "@/contexts/AuthContext";
import { canManageRoute } from "@/config/permissions";
export function usePageWriteAccess(path: string) {
  const { role, authStatus } = useAuth();
  return authStatus === "authenticated" && role !== null && canManageRoute(role, path);
}
