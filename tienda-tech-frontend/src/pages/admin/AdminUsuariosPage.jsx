import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  listarUsuarios,
  cambiarRolUsuario,
  eliminarUsuarios,
  contarPedidosDeUsuario,
} from "../../services/adminService";
import { useAuth } from "../../contexts/AuthContext";
import AdminUsuarioModal from "../../components/admin/AdminUsuarioModal";

export default function AdminUsuariosPage() {
  const { user, refreshProfile } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [aviso, setAviso] = useState(null); // { tipo: "ok" | "error", texto }

  const listar = () => {
    listarUsuarios()
      .then(setUsuarios)
      .catch(() => {})
      .finally(() => setCargando(false));
  };

  useEffect(() => {
    listar();
  }, []);

  // Tras guardar en el modal, refresca la lista (y el perfil propio si el
  // admin se editó a sí mismo, para que el sidebar muestre los cambios).
  const handleEditado = () => {
    if (usuarioEditando?.id === user?.id) refreshProfile();
    listar();
  };
  const filtrados = usuarios.filter((u) => {
    if (!busqueda) return true;
    const q = busqueda.toLowerCase();
    return (
      u.email?.toLowerCase().includes(q) ||
      u.profile?.name?.toLowerCase().includes(q) ||
      u.profile?.nombre?.toLowerCase().includes(q) ||
      u.profile?.telefono?.includes(q)
    );
  });

  const handleCambiarRol = async (userId, usuarioEmail, nuevoRol) => {
    if (!confirm(`¿Cambiar rol de "${usuarioEmail}" a "${nuevoRol}"?`)) return;
    try {
      await cambiarRolUsuario(userId, nuevoRol);
      listar();
    } catch { /* ignore */ }
  };

  // Eliminación: primero se cuenta los pedidos porque orders.usuario_id es
  // ON DELETE RESTRICT (el delete fallaría con un error 23503 crudo) y así el
  // admin recibe un mensaje claro. No se permite auto-eliminación.
  const handleEliminar = async (u) => {
    if (u.id === user?.id) return;
    if (
      !confirm(
        `¿Eliminar a "${u.email}"?\n\nEsta acción no se puede deshacer.`
      )
    )
      return;

    setAviso(null);
    setEliminandoId(u.id);
    try {
      const pedidos = await contarPedidosDeUsuario(u.id);
      if (pedidos > 0) {
        setAviso({
          tipo: "error",
          texto: `No se pudo eliminar a "${u.email}": tiene ${pedidos} ${
            pedidos === 1 ? "pedido" : "pedidos"
          } y no se puede eliminar. El historial de ventas se conserva.`,
        });
        return;
      }

      await eliminarUsuarios([u.id]);
      setAviso({ tipo: "ok", texto: `Usuario "${u.email}" eliminado.` });
      setTimeout(() => setAviso(null), 4000);
      listar();
    } catch (err) {
      setAviso({
        tipo: "error",
        texto: `No se pudo eliminar a "${u.email}": ${
          err?.message || "error inesperado"
        }`,
      });
    } finally {
      setEliminandoId(null);
    }
  };

  const getRol = (u) => u.profile?.rol || "cliente";

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Usuarios</h1>
          <div className="mt-4">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, email o teléfono..."
              className="field-input max-w-sm"
            />
          </div>
        </div>
      </div>

      {usuarioEditando && (
        <AdminUsuarioModal
          usuario={usuarioEditando}
          onClose={() => setUsuarioEditando(null)}
          onSaved={handleEditado}
        />
      )}

      {aviso && (
        <div
          className={`mt-4 rounded-lg px-3.5 py-2.5 text-sm ${
            aviso.tipo === "ok"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
          role="status"
        >
          {aviso.texto}
        </div>
      )}

      {cargando ? (
        <p className="mt-6 text-slate-500">Cargando usuarios...</p>
      ) : filtrados.length === 0 ? (
        <p className="mt-6 text-slate-500">No se encontraron usuarios.</p>
      ) : (
        <div className="mt-4 card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Teléfono</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Pedidos</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((u) => {
                  const rol = getRol(u);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="flex items-center gap-3 px-4 py-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                          {(u.profile?.name || u.profile?.nombre || u.email || "?")[0].toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-800">
                          {u.profile?.name || u.profile?.nombre || "—"}
                          {u.id === user?.id && (
                            <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                              Tú
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-slate-600">{u.profile?.telefono || "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          rol === "admin" ? "bg-purple-50 text-purple-700" : "bg-slate-100 text-slate-600"
                        }`}>
                          {rol}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Link to={`/admin/pedidos`} state={{ usuario: u.id }} className="text-sm text-brand-600 hover:underline">Ver pedidos</Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setUsuarioEditando(u)}
                            title="Editar usuario"
                            aria-label={`Editar usuario ${u.email}`}
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                            </svg>
                          </button>

                          {u.id !== user?.id && (
                            rol === "admin" ? (
                              <button
                                onClick={() => handleCambiarRol(u.id, u.email, "cliente")}
                                title="Quitar admin"
                                aria-label={`Quitar rol de admin a ${u.email}`}
                                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </button>
                            ) : (
                              <button
                                onClick={() => handleCambiarRol(u.id, u.email, "admin")}
                                title="Hacer admin"
                                aria-label={`Dar rol de admin a ${u.email}`}
                                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-brand-50 hover:text-brand-700"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                                </svg>
                              </button>
                            )
                          )}

                          {u.id !== user?.id && (
                            <button
                              onClick={() => handleEliminar(u)}
                              disabled={eliminandoId === u.id}
                              title="Eliminar usuario"
                              aria-label={`Eliminar usuario ${u.email}`}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {eliminandoId === u.id ? (
                                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                                </svg>
                              ) : (
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.277H7.518a2.25 2.25 0 01-2.244-2.277L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                </svg>
                              )}
                            </button>
                          )}

                          {u.id === user?.id && (
                            <span className="px-2 text-xs text-slate-400">Tu cuenta</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
