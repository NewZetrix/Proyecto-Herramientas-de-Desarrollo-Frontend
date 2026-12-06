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
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => setUsuarioEditando(u)}
                            className="text-sm text-brand-600 hover:underline"
                          >
                            Editar
                          </button>
                          {u.id === user?.id ? (
                            <span className="text-xs text-slate-400">Tu cuenta</span>
                          ) : (
                            <>
                              {rol === "admin" ? (
                                <button
                                  onClick={() => handleCambiarRol(u.id, u.email, "cliente")}
                                  className="text-sm text-red-500 hover:underline"
                                >
                                  Quitar admin
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleCambiarRol(u.id, u.email, "admin")}
                                  className="text-sm text-brand-600 hover:underline"
                                >
                                  Hacer admin
                                </button>
                              )}
                              <button
                                onClick={() => handleEliminar(u)}
                                disabled={eliminandoId === u.id}
                                className="text-sm text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {eliminandoId === u.id ? "Eliminando..." : "Eliminar"}
                              </button>
                            </>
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
