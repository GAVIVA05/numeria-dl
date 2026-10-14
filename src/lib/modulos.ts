import {
  Building2, ListTree, Users, FileText, ShoppingCart, Receipt, Package, Landmark, Percent, BarChart3,
  type LucideIcon,
} from "lucide-react";

export type Modulo = { slug: string; nombre: string; icono: LucideIcon; descripcion: string; columnas: string[] };

export const MODULOS: Modulo[] = [
  { slug: "empresas", nombre: "Empresas", icono: Building2, descripcion: "Empresas registradas y su configuración.", columnas: [] },
  { slug: "plan-de-cuentas", nombre: "Plan de cuentas", icono: ListTree, descripcion: "Catálogo de cuentas por empresa (estructura PUC).", columnas: ["Código", "Nombre", "Naturaleza", "Nivel", "Estado"] },
  { slug: "terceros", nombre: "Terceros", icono: Users, descripcion: "Clientes, proveedores, empleados y otros terceros.", columnas: ["Identificación", "Nombre", "Tipo", "Ciudad", "Estado"] },
  { slug: "comprobantes", nombre: "Comprobantes contables", icono: FileText, descripcion: "Registro de comprobantes y movimientos contables.", columnas: ["Número", "Tipo", "Fecha", "Tercero", "Estado"] },
  { slug: "compras", nombre: "Compras", icono: ShoppingCart, descripcion: "Registro de compras y cuentas por pagar.", columnas: ["Documento", "Fecha", "Proveedor", "Valor", "Estado"] },
  { slug: "ventas", nombre: "Ventas", icono: Receipt, descripcion: "Registro de ventas y cuentas por cobrar.", columnas: ["Documento", "Fecha", "Cliente", "Valor", "Estado"] },
  { slug: "inventario", nombre: "Inventario", icono: Package, descripcion: "Productos, bodegas y movimientos de inventario.", columnas: ["Código", "Producto", "Bodega", "Existencia", "Unidad"] },
  { slug: "bancos", nombre: "Bancos", icono: Landmark, descripcion: "Cuentas bancarias y conciliaciones.", columnas: ["Banco", "Cuenta", "Tipo", "Cuenta contable", "Estado"] },
  { slug: "impuestos", nombre: "Impuestos", icono: Percent, descripcion: "Parametrización de impuestos (sin cálculos automáticos en esta fase).", columnas: ["Impuesto", "Tarifa", "Cuenta", "Aplica a", "Estado"] },
  { slug: "informes", nombre: "Informes", icono: BarChart3, descripcion: "Balance, estado de resultados, libros y auxiliares.", columnas: ["Informe", "Periodo", "Generado", "Formato", ""] },
];
