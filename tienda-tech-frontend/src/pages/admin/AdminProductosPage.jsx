import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { listarProductos, eliminarProducto, getImageUrl, onImageError } from "../../services/productosService";
import { listarCategorias } from "../../services/categoriasService";
import { getImageUrl, onImageError } from "../../services/productosService";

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

export default function AdminProductosPage() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    Promise.all([listarProductos(), listarCategorias()])
      .then(([p, c]) => { setProductos(p); setCategorias(c); })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const categoriaNombre = (id) => categorias.find((c) => c.id === id)?.nombre ?? "—";

  const filtrados = productos.filter((p) =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  const handleEliminar = async (id, nombre) => {
    if (!confirm(`¿Eliminar "${nombre}"?`)) return;
    await eliminarProducto(id);
    setProductos((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-800">Productos</h1>
        <Link to="/admin/productos/nuevo" className="btn-primary">+ Nuevo producto</Link>
      </div>

      <div className="mt-4">
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre..."
          className="field-input max-w-sm"
        />
      </div>

      {cargando ? (
        <p className="mt-6 text-slate-500">Cargando productos...</p>
      ) : filtrados.length === 0 ? (
        <p className="mt-6 text-slate-500">No se encontraron productos.</p>
      ) : (
        <div className="mt-4 card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Precio</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="flex items-center gap-3 px-4 py-3">
                      <div className="h-10 w-10 shrink-0 rounded bg-brand-50 flex items-center justify-center overflow-hidden">
                        <img
                          src={getImageUrl(p.imagenes?.[0])}
                          alt=""
                          onError={onImageError}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <span className="font-medium text-slate-800">{p.nombre}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{categoriaNombre(p.categoria_id)}</td>
                    <td className="px-4 py-3 text-slate-600">S/ {Number(p.precio).toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${p.stock > 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/admin/productos/${p.id}/editar`}
                          title="Editar"
                          aria-label={`Editar ${p.nombre}`}
                          className="inline-flex items-center justify-center rounded-md bg-brand-500 p-2 text-white transition-colors hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-300"
                        >
                          <IconEditar />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleEliminar(p.id, p.nombre)}
                          title="Eliminar"
                          aria-label={`Eliminar ${p.nombre}`}
                          className="inline-flex items-center justify-center rounded-md bg-red-500 p-2 text-white transition-colors hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-300"
                        >
                          <IconEliminar />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}