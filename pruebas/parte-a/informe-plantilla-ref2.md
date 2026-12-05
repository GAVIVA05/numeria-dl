# Plantilla «PUC comerciantes Decreto 2650 (referencia histórica)» — versión 1993-ref-2

Solo en el borrador aislado. La plantilla preliminar 1993-ref-1 (387 cuentas) sigue intacta.

## Fuente
Texto compilado del Decreto 2650 de 1993 publicado por la CREG (incluye cambios de los Decretos 2894/1994, 2116/1996 y 95/1997):
https://gestornormativo.creg.gov.co/gestor/entorno/docs/decreto_2650_1993.htm — descargado el 1-dic-2026. No es el Diario Oficial original.
Extracción: extraer-puc.py → generar-plantilla.py → plantilla-1993-ref-2.sql.

## Contenido: 2.503 cuentas
- 9 clases, 52 grupos, 340 cuentas, 2.102 subcuentas.
- El conteo anterior de «2.507» era una estimación de un extractor defectuoso. La cifra verificada es 2.503.
- No se convierten en cuentas los rangos libres (p. ej. «7101 a 7199», «232001 a 232098»).
- Se omiten las cuentas que normas posteriores eliminaron: 3110, 311005, 311010 y 171072.
- Las 387 cuentas preliminares están todas incluidas.

## Cuentas históricas (ajustes por inflación)
- 165 cuentas tienen «inflación» en el nombre. Las 43 cuentas que dependen de ellas, como las subcuentas de 3405 y del grupo 47, también quedan marcadas. Total marcado: 208.
- El cálculo anterior de «166» contaba solo por nombre y era aproximado.
- Las cuentas históricas no admiten movimientos.

## Correcciones a la fuente
- 2320: la fuente muestra «002320». Se corrigió a 2320 «A CONTRATISTAS», del grupo 23.
- 9395: la fuente muestra solo «5 OTRAS CUENTAS DE ORDEN ACREEDORAS DE CONTROL», sin el código completo. El código **se reconstruyó** a partir de sus subcuentas (939505 a 939599). Queda marcado como reconstruido y **no** como transcripción literal confirmada.
- 125040 / 125095: en la fuente aparecían unidas en una sola línea. Se separaron.
- Las notas de vigencia de la fuente se guardan en nota_fuente.

## Criterios aplicados (no vienen literalmente del decreto)
- Naturaleza: se usa la de la clase. Las cuentas marcadas (DB) o (CR) toman esa marca, las preliminares conservan la que ya tenían y las demás heredan la de su cuenta superior. Si contradice la clase, se anota el motivo.
- Admite movimientos: solo las cuentas sin hijas que no son históricas.

## Pruebas (salida-ref2.txt, resultados-ref2.json): todas dieron el resultado esperado.
