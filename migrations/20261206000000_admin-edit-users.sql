-- Edición de usuarios por parte de un admin de la app:
--   * perfil  -> auth.users.profile (JSONB)
--   * password -> auth.users.password (bcrypt)
--
-- InsForge no expone endpoint admin para editar usuarios (solo list/get/delete),
-- así que se replica el patrón de set_user_role: función SECURITY DEFINER que
-- valida el rol admin con get_user_role() y se llama desde el frontend con
-- insforge.database.rpc(). La API key nunca sale del backend.

-- pgcrypto aporta crypt() / gen_salt() para el hash bcrypt ($2a$), el mismo
-- formato que genera y verifica el backend de InsForge (bcryptjs, 10 rounds).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Merge de campos de perfil. `rol` se excluye a propósito: los cambios de rol
-- siguen pasando por set_user_role(), que valida los valores permitidos.
CREATE OR REPLACE FUNCTION public.admin_update_user_profile(p_user_id uuid, p_profile jsonb)
RETURNS void AS $$
BEGIN
  IF public.get_user_role() != 'admin' THEN
    RAISE EXCEPTION 'Only admins can update user profiles';
  END IF;

  IF p_profile IS NULL OR jsonb_typeof(p_profile) != 'object' THEN
    RAISE EXCEPTION 'Profile must be a JSON object';
  END IF;

  UPDATE auth.users
  SET profile = COALESCE(profile, '{}'::jsonb) || (p_profile - 'rol'),
      updated_at = NOW()
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User % not found', p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Cambia la contraseña de cualquier usuario sin pasar por el flujo de email
-- (SMTP está deshabilitado en esta instancia, el reset por correo no sirve).
-- Mínimo 6 caracteres, igual que la política configurada en insforge.toml.
CREATE OR REPLACE FUNCTION public.admin_set_user_password(p_user_id uuid, p_password text)
RETURNS void AS $$
BEGIN
  IF public.get_user_role() != 'admin' THEN
    RAISE EXCEPTION 'Only admins can change user passwords';
  END IF;

  IF p_password IS NULL OR length(p_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters';
  END IF;

  UPDATE auth.users
  SET password = crypt(p_password, gen_salt('bf', 10)),
      updated_at = NOW()
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User % not found', p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.admin_update_user_profile(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_password(uuid, text) TO authenticated;
