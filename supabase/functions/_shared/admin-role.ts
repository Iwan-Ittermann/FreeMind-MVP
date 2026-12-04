import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireUser } from "./require-user.ts";

/** True when the request carries a valid session whose user holds the admin role in user_roles. */
export async function callerIsAdmin(req: Request): Promise<boolean> {
  const uid = await requireUser(req);
  if (!uid) return false;
  const svc = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await svc.from("user_roles").select("id").eq("user_id", uid).eq("role", "admin").maybeSingle();
  return !!data;
}
