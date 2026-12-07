import { useState, useEffect } from "react";
import { listarCategorias, crearCategoria, editarCategoria, eliminarCategoria } from "../../services/categoriasService";
import FormField from "../../components/ui/FormField";
import Button from "../../components/ui/Button";

function IconEditar({ className = "h-4 w-4" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
    </svg>
  );
}

function IconEliminar({ className = "h-4 w-4" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  );
}

export default function AdminCategoriasPage() {
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [nombre, setNombre] = useState("");
  const [editId, setEditId] = useState(null);
  const [editNombre, setEditNombre] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    listarCategorias()
      .then(setCategorias)
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    setGuardando(true);
    try {
      const cat = await crearCategoria({ nombre: nombre.trim() });
      setCategorias((prev) => [...prev, cat]);
      setNombre("");
    } catch { /* ignore */ }
    setGuardando(false);
  };

  const startEdit = (cat) => { setEditId(cat.id); setEditNombre(cat.nombre); };
  const cancelEdit = () => { setEditId(null); setEditNombre(""); };

  const handleGuardar = async (id) => {
    if (!editNombre.trim()) return;
    const updated = await editarCategoria(id, { nombre: editNombre.trim() });
    setCategorias((prev) => prev.map((c) => (c.id === id ? updated : c)));
    cancelEdit();
  };

  const handleEliminar = async (id, nombre) => {
    if (!confirm(`¿Eliminar categoría "${nombre}"?`)) return;
    await eliminarCategoria(id);
    setCategorias((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-800">Categorías</h1>

      <form onSubmit={handleCrear} className="mt-6 card flex items-end gap-4 p-6">
        <div className="flex-1">
          <FormField label="Nueva categoría" name="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <Button type="submit" disabled={guardando}>{guardando ? "..." : "Crear"}</Button>
      </form>

      {cargando ? (
        <p className="mt-6 text-slate-500">Cargando...</p>
      ) : categorias.length === 0 ? (
        <p className="mt-6 text-slate-500">No hay categorías.</p>
      ) : (
        <div className="mt-4 card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categorias.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    {editId === cat.id ? (
                      <input value={editNombre} onChange={(e) => setEditNombre(e.target.value)} className="field-input max-w-xs" autoFocus />
                    ) : (
                      <span className="font-medium text-slate-800">{cat.nombre}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {editId === cat.id ? (
                        <>
                          <button onClick={() => handleGuardar(cat.id)} className="text-sm text-brand-600 hover:underline">Guardar</button>
                          <button onClick={cancelEdit} className="text-sm text-slate-500 hover:underline">Cancelar</button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            title="Editar"
                            aria-label={`Editar ${cat.nombre}`}
                            className="inline-flex items-center justify-center rounded-md bg-brand-500 p-2 text-white transition-colors hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-300"
                          >
                            <IconEditar />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminar(cat.id, cat.nombre)}
                            title="Eliminar"
                            aria-label={`Eliminar ${cat.nombre}`}
                            className="inline-flex items-center justify-center rounded-md bg-red-500 p-2 text-white transition-colors hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-300"
                          >
                            <IconEliminar />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}