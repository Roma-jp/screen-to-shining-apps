// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/account",
      hooks: { session: { create: { before: async ({user}) => {
        if (!user.email) return;
        const {supabaseAdmin} = await import("@/integrations/supabase/client.server");
        const {error} = await supabaseAdmin.rpc("accept_admin_invitation", {_email:user.email, _user_id:user.id});
        if(error) throw new Error("Administrator invitation could not be applied.");
      } } } },
    });
  }
  return instance;
}
