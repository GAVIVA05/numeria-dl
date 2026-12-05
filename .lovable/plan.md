# NUMERIA — Parte A: preparación del Plan de cuentas

## Alcance y estado real

Esta preparación incorpora las precisiones de Vanessa en un único diseño. No aplica migraciones, no crea cuentas ni empresas y no modifica pantallas, autenticación, membresías o permisos existentes. La Parte B, Excel y los demás módulos quedan fuera.

La consulta actual de estructura encontró cinco tablas: `empresas`, `empresa_miembros`, `invitaciones`, `profiles` y `user_roles`, todas con RLS habilitada. No hay tablas de catálogo contable todavía. Esta consulta no es una prueba de acceso con usuarios reales.

## Catálogo flexible

El PUC del Decreto 2650 de 1993 será una plantilla de referencia para comerciantes, no un catálogo obligatorio ni una garantía de cumplimiento para todas las organizaciones. Servicios, fundaciones y otras organizaciones podrán adaptar su catálogo o usar otras plantillas posteriormente.

Aplicar la plantilla significa copiar una versión al catálogo de una empresa. Editar la copia nunca modifica el original ni otras empresas. Una empresa con cuentas existentes no será reemplazada: se mostrará cualquier conflicto y la operación se rechazará, sin sobrescribir información.

## Tablas propuestas — ninguna creada todavía

| Tabla nueva | Contenido y función |
|---|---|
| `plantillas_contables` | Identificador, nombre, referencia normativa, versión, estado publicado y fecha. Versiones publicadas inmutables; futuras revisiones serán versiones nuevas. |
| `plantilla_cuentas` | Plantilla y versión, código, nombre, cuenta superior y valores iniciales de configuración. Código único por versión. |
| `cuentas_contables` | Catálogo propio: empresa, identificador estable, código, nombre, cuenta superior, nivel, naturaleza, configuración, origen, versión de plantilla y fechas/usuarios de creación y modificación. |
| `cuenta_presentaciones` | Asignaciones de cada cuenta a informe, sección y orden de presentación. Una cuenta puede participar en más de un informe. |
| `cuenta_historial` | Registro exclusivo de cambios del catálogo: empresa, cuenta, usuario autenticado, fecha, operación, valores anteriores y nuevos. No sustituye la auditoría general B1. |

No se modificarán las cinco tablas actuales. Las referencias a empresas no usarán borrado en cascada: una empresa con catálogo no podrá eliminarse dejando pérdida de historial.

### Campos de `cuentas_contables`

| Campo | Regla prevista |
|---|---|
| `id`, `empresa_id` | UUID estable y empresa propietaria. |
| `codigo`, `nombre` | Código almacenado como texto numérico, sin pérdida de dígitos; nombre obligatorio. |
| `cuenta_superior_id` | Referencia a una cuenta de la misma empresa. El código superior se obtiene de esa referencia, no se duplica como dato editable. |
| `nivel` | Clase, grupo, cuenta, subcuenta o auxiliar; profundidad adicional derivada del árbol. |
| `naturaleza` | Débito o crédito. Sugerida por clasificación, nunca asumida como regla universal. |
| `clasificacion_financiera` | Activo, pasivo, patrimonio, ingresos, costos o gastos. Para cuentas de orden puede quedar sin clasificación financiera ordinaria. |
| `tipo_cuenta` | Financiera o de orden. |
| `configuracion_orden` | Para clases 8 y 9: deudora/ acreedora, derechos o responsabilidades contingentes, fiscal o control, e identificación de contrapartida cuando corresponda. No genera movimientos. |
| `permite_movimientos` | Sí/No; solo cuentas finales activas pueden admitirlos. |
| `exige_centro_costos`, `exige_tercero` | Sí/No, inicialmente No; serán obligatorios en los futuros comprobantes cuando estén activados. |
| `cuenta_bancaria`, `cuenta_impuestos`, `permite_conciliacion` | Sí/No, inicialmente No. Conciliación no implica necesariamente cuenta bancaria; se validará según su uso. |
| `activa` | Desactivación sin eliminación de historial. |
| `origen`, `plantilla_cuenta_id` | Plantilla, manual o futura importación; trazabilidad a la fuente sin sincronización posterior automática. |
| `created_at/by`, `updated_at/by` | Fecha y usuario verificado, registrados por la base de datos. |

### Presentación en informes

`cuenta_presentaciones` contendrá `empresa_id`, `cuenta_id`, `informe` (balance general, estado de resultados o flujo de efectivo), `grupo_presentacion` y `orden`.

Balance y resultados deben concordar con la clasificación. El flujo de efectivo admite clasificación operativa, inversión o financiación, pero el resultado futuro requerirá contexto de los movimientos: marcar una cuenta por sí sola no calcula correctamente un flujo. Las cuentas de orden no se mezclarán con saldos ordinarios; su presentación separada podrá configurarse después.

## Validaciones previstas en la base de datos

1. Código único por empresa; el mismo código es válido en empresas distintas.
2. Códigos numéricos de 1, 2, 4, 6 u 8 o más dígitos. Sin conversión a número.
3. Clases sin superior; grupo bajo clase, cuenta bajo grupo, subcuenta bajo cuenta. Para auxiliares largos se identifica explícitamente el padre: debe existir, pertenecer a la misma empresa, ser más corto y ser prefijo del hijo. No se asumirá que todos los auxiliares crecen de dos en dos.
4. Prohibir ciclos, referencias entre empresas y cambio de empresa de una cuenta.
5. Una cuenta con hijos no admite movimientos. Añadir un hijo a una cuenta sin movimientos desactiva su capacidad de movimiento en la misma transacción; si ya tiene movimientos, se rechaza, sin trasladarlos.
6. Sin borrado desde la aplicación ni borrado ordinario de cuentas o historial en la base de datos. Se usa desactivación. Referencias futuras a comprobantes impedirán borrados accidentales.
7. Código y naturaleza quedan bloqueados cuando haya movimientos. Reestructurar ramas con movimientos también se rechaza; en ramas sin movimientos se valida toda la descendencia y se registra el cambio.
8. Cambios de naturaleza, clasificación y presentación se validan juntos. Las excepciones justificadas, como cuentas correctoras, no se bloquearán solamente por la clase; requerirán motivo registrado.
9. Cambiar requisitos en una cuenta no reescribe registros históricos. Las exigencias de tercero, centro de costos, cuenta activa y misma empresa se comprobarán al incorporar comprobantes; todavía no se declararán operativas.
10. Aplicación de plantilla atómica: validar todo antes de copiar, sin duplicados ni sobrescrituras, y serializar operaciones concurrentes sobre la misma empresa.
11. El historial se genera automáticamente con los cambios; si falla su registro, falla también el cambio. No se permite editarlo ni borrarlo desde las cuentas de aplicación.

## Acceso sin alterar roles actuales

- Administradora: consulta y mantenimiento de catálogos.
- Contador: consulta y mantenimiento únicamente en empresas donde tenga ese perfil.
- Revisor fiscal: consulta únicamente en empresas autorizadas; sin escritura.
- Sin sesión o sin pertenencia: sin acceso.
- Plantillas publicadas: lectura autenticada; sin edición ordinaria. Nueva versión solo mediante procedimiento autorizado futuro.
- Historial: consulta por administradora y usuarios autorizados de su empresa; escritura exclusiva por los registros automáticos.

### Detalles técnicos

Cada nueva tabla pública tendrá GRANT explícitos, RLS y políticas acordes con esas acciones. Se reutilizarán `has_role`, `empresa_miembros` y `es_miembro`; no se cambiarán sus asignaciones. El permiso de escritura comprobará específicamente el perfil contador, no solo la pertenencia.

Referencias compuestas `(empresa_id, cuenta_id)` impedirán relaciones cruzadas. Validaciones dependientes de otras filas usarán triggers; duplicados se impedirán con índices únicos. La protección cubre los roles de aplicación, no garantiza inmutabilidad frente a un propietario con privilegios administrativos de la base de datos.

La implementación se entregará en una migración aditiva aplicada mediante el servicio de migraciones, con la versión de plantilla y sus filas incluidas. Antes de cargarla se verificará la fuente y cobertura del catálogo; no se presentará una selección parcial como PUC completo.

Los módulos futuros referenciarán el UUID de cuenta y empresa, no dependerán del nombre ni de códigos embebidos en las pantallas. No habrá simulación de movimientos ni un indicador editable que sustituya los movimientos reales para decidir si una cuenta está utilizada.

## Ejemplo conceptual — Demostración, no insertado

| Código | Superior | Nombre | Naturaleza | Clasificación | Movimientos |
|---|---|---|---|---|---|
| 1 | — | Activo | Débito | Activo | No |
| 11 | 1 | Disponible | Débito | Activo | No |
| 1105 | 11 | Caja | Débito | Activo | No |
| 110505 | 1105 | Caja general | Débito | Activo | No |
| 11050501 | 110505 | Caja sede principal | Débito | Activo | No |
| 11050501001 | 11050501 | Caja punto de atención | Débito | Activo | Sí |

La última cuenta muestra un auxiliar de 11 dígitos con superior explícito de 8. Puede exigir centro de costos y presentarse en activo corriente; las marcas de banco, impuesto y conciliación se configuran de forma independiente.

## Pruebas y resultados reales

**Ejecutado ahora:** consulta de estructura actual; cinco tablas existentes, ninguna tabla contable creada. No se insertaron datos ni se probaron las nuevas reglas porque no están implementadas.

**Tras aprobar la construcción:** ejecutar pruebas en entorno aislado con el esquema equivalente y fixtures marcados como Demostración, sin usuarios ni empresas reales. Probar copias independientes e inmutabilidad de plantilla, duplicados y concurrencia, auxiliares largos, ciclos, referencias cruzadas, cambios de naturaleza y árbol, registro/protección de historial y acceso de administradora, contador, revisor y usuario ajeno.

Las reglas que dependen de movimientos reales quedarán pendientes hasta existir comprobantes; no se anunciarán aprobadas usando un indicador ficticio. Se conservarán los tests y se informará para cada caso si pasó, falló o no pudo ejecutarse. Si no se dispone de entorno aislado, se detendrá esa verificación antes de tocar datos reales.

## Créditos y siguiente autorización

Estos ajustes encajan en la misma Parte A; no requieren rehacer logo, colores, login ni pantallas existentes. No se han comprado créditos, activado pagos ni publicado. El trabajo de Lovable consume los créditos del plan: no se puede prometer un costo exacto por adelantado. Si requiere compra, suscripción o créditos adicionales, se pedirá autorización antes.

La aprobación de este plan autorizará construir y verificar solo la Parte A. No autorizará Parte B, módulos adicionales ni publicación. Al terminar se entregará el inventario real de tablas y validaciones, junto con resultados y pendientes, para revisión de Vanessa.
## Requisito para la Parte B: mensajes de permisos
Cuando un usuario intente una acción sin autorización (crear, editar, desactivar, aplicar plantilla), la pantalla debe mostrar
un mensaje claro: «No tiene permisos para realizar esta acción en esta empresa». Incluye el caso en que la base de datos
no cambia ninguna fila sin devolver error (revisor o persona ajena): la pantalla debe detectarlo y avisar.
No se modifican las reglas de seguridad existentes; el mensaje es solo informativo.
