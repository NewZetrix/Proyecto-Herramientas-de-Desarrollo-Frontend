import { useEffect, useState } from "react";
import {
  actualizarUsuario,
  cambiarPasswordUsuario,
} from "../../services/adminService";
import FormField from "../ui/FormField";
import Button from "../ui/Button";

// Modal de edición de un usuario desde el panel de Usuarios.
// Dos pestañas: datos del perfil (nombre, teléfono, dirección) y contraseña.
// La contraseña se cambia directamente vía RPC admin (SMTP deshabilitado, el
// flujo de email de reset no sirve en esta instancia).
export default function AdminUsuarioModal({ usuario, onClose, onSaved }) {
  const [pestana, setPestana] = useState("datos");

  const [form, setForm] = useState(() => ({
    nombre: usuario?.profile?.name || usuario?.profile?.nombre || "",
    telefono: (usuario?.profile?.telefono || "").replace(/\D/g, "").slice(0, 9),
    direccion: usuario?.profile?.direccion || "",
  }));
  const [password, setPassword] = useState({
    nueva: "",
    confirmar: "",
  });

  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [errorGeneral, setErrorGeneral] = useState("");
  const [cargando, setCargando] = useState(false);

  // Cierra con la tecla Escape.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!usuario) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nuevoValor =
      name === "telefono" ? value.replace(/\D/g, "").slice(0, 9) : value;
    setForm({ ...form, [name]: nuevoValor });
    setErrores({ ...errores, [name]: "" });
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPassword({ ...password, [name]: value });
    setErrores({ ...errores, [name]: "" });
  };

  const validarDatos = () => {
    const nuevosErrores = {};
    if (!form.nombre.trim()) nuevosErrores.nombre = "El nombre es obligatorio";
    if (form.telefono.trim() && !/^\d{9}$/.test(form.telefono.trim())) {
      nuevosErrores.telefono = "El teléfono debe tener exactamente 9 dígitos";
    }
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const validarPassword = () => {
    const nuevosErrores = {};
    if (!password.nueva) nuevosErrores.nueva = "Ingresa la nueva contraseña";
    else if (password.nueva.length < 6)
      nuevosErrores.nueva = "La contraseña debe tener al menos 6 caracteres";
    if (password.nueva !== password.confirmar)
      nuevosErrores.confirmar = "Las contraseñas no coinciden";
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const limpiarMensajes = () => {
    setMensaje("");
    setErrorGeneral("");
  };

  const guardarDatos = async (e) => {
    e.preventDefault();
    limpiarMensajes();
    if (!validarDatos()) return;

    setCargando(true);
    try {
      await actualizarUsuario(usuario.id, {
        name: form.nombre.trim(),
        telefono: form.telefono.trim(),
        direccion: form.direccion.trim(),
      });
      onSaved?.();
      setMensaje("Perfil actualizado correctamente");
      setTimeout(() => setMensaje(""), 3000);
    } catch (err) {
      setErrorGeneral(err?.message || "No se pudo actualizar el perfil");
    } finally {
      setCargando(false);
    }
  };

  const guardarPassword = async (e) => {
    e.preventDefault();
    limpiarMensajes();
    if (!validarPassword()) return;

    setCargando(true);
    try {
      await cambiarPasswordUsuario(usuario.id, password.nueva);
      setPassword({ nueva: "", confirmar: "" });
      setMensaje("Contraseña actualizada correctamente");
      setTimeout(() => setMensaje(""), 3000);
    } catch (err) {
      setErrorGeneral(err?.message || "No se pudo actualizar la contraseña");
    } finally {
      setCargando(false);
    }
  };

  const nombreUsuario =
    usuario.profile?.name || usuario.profile?.nombre || usuario.email;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Editar usuario ${nombreUsuario}`}
        className="relative w-full max-w-lg rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-slate-800">
              Editar usuario
            </h2>
            <p className="truncate text-sm text-slate-500">{usuario.email}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="ml-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex border-b border-slate-200 px-5">
          {[
            { id: "datos", label: "Datos" },
            { id: "password", label: "Contraseña" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setPestana(t.id);
                limpiarMensajes();
                setErrores({});
              }}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium ${
                pestana === t.id
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
          {errorGeneral && (
            <div className="mb-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorGeneral}
            </div>
          )}

          {mensaje && (
            <div className="mb-4 rounded-lg bg-green-50 px-3.5 py-2.5 text-sm text-green-700">
              {mensaje}
            </div>
          )}

          {pestana === "datos" ? (
            <form onSubmit={guardarDatos} className="space-y-4" noValidate>
              <FormField
                label="Nombre"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                error={errores.nombre}
                placeholder="Nombre completo"
                required
              />
              <div>
                <label className="field-label">Correo electrónico</label>
                <p className="mt-1 text-sm text-slate-600">{usuario.email}</p>
                <p className="mt-0.5 text-xs text-slate-400">El correo no se puede cambiar</p>
              </div>
              <FormField
                label="Teléfono"
                name="telefono"
                type="tel"
                inputMode="numeric"
                maxLength={9}
                value={form.telefono}
                onChange={handleChange}
                error={errores.telefono}
                placeholder="999888777"
              />
              <div>
                <label htmlFor="direccion" className="field-label">
                  Dirección
                </label>
                <textarea
                  id="direccion"
                  name="direccion"
                  value={form.direccion}
                  onChange={handleChange}
                  placeholder="Dirección completa"
                  rows={3}
                  className={`field-input ${errores.direccion ? "field-input-error" : ""}`}
                  aria-invalid={Boolean(errores.direccion)}
                  aria-describedby={errores.direccion ? "direccion-error" : undefined}
                />
                {errores.direccion && (
                  <p id="direccion-error" className="field-error">
                    {errores.direccion}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={cargando}>
                  {cargando ? "Guardando..." : "Guardar cambios"}
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={guardarPassword} className="space-y-4" noValidate>
              <p className="text-sm text-slate-500">
                Se cambiará la contraseña de <span className="font-medium text-slate-700">{usuario.email}</span>.
                El usuario deberá usar la nueva contraseña para iniciar sesión.
              </p>
              <FormField
                label="Nueva contraseña"
                name="nueva"
                type="password"
                autoComplete="new-password"
                value={password.nueva}
                onChange={handlePasswordChange}
                error={errores.nueva}
                placeholder="••••••••"
                required
              />
              <FormField
                label="Confirmar nueva contraseña"
                name="confirmar"
                type="password"
                autoComplete="new-password"
                value={password.confirmar}
                onChange={handlePasswordChange}
                error={errores.confirmar}
                placeholder="••••••••"
                required
              />

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={cargando}>
                  {cargando ? "Actualizando..." : "Actualizar contraseña"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
