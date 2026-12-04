import { useContext } from "react";
import { AuthContext } from "../providers/AuthProvider";
import type { AuthContextType } from "../types";

export default function useAuth(): AuthContextType {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return auth;
}
