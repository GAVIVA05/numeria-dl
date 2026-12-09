# NUMERIA

Quiero desarrollar una aplicación web llamada Conta DafLu, un software contable en español para llevar la contabilidad de múltiples empresas colombianas desde una sola cuenta de usuario.



La aplicación debe funcionar en la nube y adaptarse a computadores, tabletas y celulares.



Primera fase: estructura y diseño funcional.



1. Crear una pantalla de inicio de sesión y un panel principal.

2. Permitir registrar varias empresas, cada una con razón social, NIT, dirección, moneda, periodo contable y configuración independiente.

3. Crear un menú lateral en español con estos módulos: Empresas, Plan de cuentas, Terceros, Comprobantes contables, Compras, Ventas, Inventario, Bancos, Impuestos e Informes.

4. Diseñar un panel de resumen con indicadores financieros y un selector de empresa.

5. Diseñar formularios limpios, profesionales y fáciles de utilizar, con tablas, filtros y opciones de exportación futuras.

6. Preparar una arquitectura que permita utilizar una base de datos PostgreSQL mediante Supabase.

7. Diseñar la aplicación para que los datos de cada empresa estén aislados y solo puedan ser consultados por usuarios autorizados.

8. No utilizar datos contables reales ni mostrar cifras ficticias como si fueran resultados contables reales.

9. No desarrollar todavía facturación electrónica DIAN ni cálculos tributarios automáticos.

10. Antes de implementar la base de datos definitiva, presentar la estructura propuesta y explicar cómo se protegerán los datos.



Primero construye y muestra la estructura visual y funcional. No implementes todos los módulos en una sola operación. Necesito avanzar por etapas, revisar cada resultado y validar el funcionamiento antes de continuar.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://numeria-dl.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/faf1b0de-b614-473b-b527-e2beb32e144b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
