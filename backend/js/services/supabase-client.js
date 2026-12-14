// Cliente ÚNICO do Supabase (singleton): todos os serviços importam este mesmo objeto.
// A versão da biblioteca está FIXADA (2.58.0) para o app não quebrar sozinho
// se uma versão nova mudar algo. Para atualizar, troque o número conscientemente.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";
import { SUPABASE_URL, SUPABASE_KEY } from "../config/supabase-config.js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,     // mantém o login no localStorage
    autoRefreshToken: true,   // renova o token antes de expirar
    detectSessionInUrl: true  // necessário para links de e-mail (confirmar cadastro / recuperar senha)
  }
});
