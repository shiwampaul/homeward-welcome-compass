import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AuthUser = { id: string; email: string; name: string };

/** The signed-in account, for showing its details. Access is decided by the route gate and the server. */
export function useAuthUser(): AuthUser | null {
  const [user, setUser] = useState<AuthUser | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user;
      if (!u) {
        setUser(null);
        return;
      }
      const meta = u.user_metadata as Record<string, unknown>;
      const name = meta["full_name"] ?? meta["name"];
      setUser({ id: u.id, email: u.email ?? "", name: typeof name === "string" ? name : "" });
    });
    return () => {
      active = false;
    };
  }, []);
  return user;
}
