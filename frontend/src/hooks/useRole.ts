import useAuth from "./useAuth";
import type { UseRoleReturn } from "../types";

export default function useRole(): UseRoleReturn {
  const { user, loading } = useAuth();
  return { role: user?.role ?? null, isLoading: loading };
}

