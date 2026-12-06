import { describe, expect, it } from "vitest";
import { nivelCodigo, puedeEditarCatalogo, sugerencia, verificarEscritura, SIN_PERMISO } from "@/lib/catalogo";

describe("Reglas del catálogo", () => {
  it("identifica los cinco niveles y auxiliares de más de ocho dígitos", () => {
    expect(["1", "11", "1105", "110505", "11050501", "11050501001"].map(nivelCodigo))
      .toEqual(["clase", "grupo", "cuenta", "subcuenta", "auxiliar", "auxiliar"]);
  });
  it("rechaza letras y longitudes que saltan los niveles definidos", () => {
    expect(["", "11A", "111", "11050", "1105050"].map(nivelCodigo)).toEqual([null, null, null, null, null]);
  });
  it("permite mantener cuentas a administradora y contador, no al revisor", () => {
    expect(puedeEditarCatalogo("administradora")).toBe(true);
    expect(puedeEditarCatalogo("contador")).toBe(true);
    expect(puedeEditarCatalogo("revisor_fiscal")).toBe(false);
    expect(puedeEditarCatalogo(null)).toBe(false);
  });
  it("detecta actualizaciones que RLS rechaza sin devolver error", () => {
    expect(() => verificarEscritura([])).toThrow(SIN_PERMISO);
    expect(() => verificarEscritura(null)).toThrow(SIN_PERMISO);
    expect(verificarEscritura([{ id: "guardada" }])).toEqual({ id: "guardada" });
  });
  it("separa las clases de orden 8 y 9 de las clasificaciones financieras", () => {
    expect(sugerencia("8")).toEqual({ naturaleza: "debito", clasificacion: null });
    expect(sugerencia("9")).toEqual({ naturaleza: "credito", clasificacion: null });
    expect(sugerencia("84").naturaleza).toBe("credito");
    expect(sugerencia("94").naturaleza).toBe("debito");
  });
});