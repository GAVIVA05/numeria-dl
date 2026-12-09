// Carga la plantilla 1993-ref-2 a Supabase vía REST (service role no disponible: usa publishable + RPC segura)
// Este script requiere ejecutarse con una clave con permisos de escritura; por defecto usa la publishable.
const fs = require("fs");
const path = require("path");

const env = Object.fromEntries(
  fs.readFileSync(path.join(__dirname, "../../.env"), "utf8")
    .split("\n").filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);

const URL = env.SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_PUBLISHABLE_KEY;
if (!URL || !KEY) { console.error("Faltan credenciales"); process.exit(1); }

const PLANTILLA_ID = "5a1e0000-0000-4000-8000-000000002651";

async function rest(table, method, body) {
  const res = await fetch(`${URL}/rest/v1/${table}`, {
    method,
    headers: {
      apikey: KEY, Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${table}: ${res.status} ${await res.text()}`);
  return res.json().catch(() => null);
}

// Parse the template SQL file
const sql = fs.readFileSync(path.join(__dirname, "plantilla-1993-ref-2.sql"), "utf8");
const rows = sql.split("\n").filter((l) => l.startsWith("('5a1e0000"));
const parse = (line) => {
  const vals = [];
  let cur = "", inStr = false;
  for (let i = 1; i < line.length; i++) {
    const c = line[i];
    if (inStr) {
      if (c === "'") { if (line[i + 1] === "'") { cur += "'"; i++; } else inStr = false; }
      else cur += c;
    } else if (c === "'") inStr = true;
    else if (c === ",") { vals.push(cur); cur = ""; }
    else if (c === ")") break;
    else cur += c;
  }
  vals.push(cur);
  return vals;
};

(async () => {
  const cuentas = rows.map((r) => {
    const [pid, codigo, nombre, sup, nat, motivo, movs, historica, nota, reconstruido] = parse(r);
    return {
      plantilla_id: pid, codigo, nombre, codigo_superior: sup || null,
      naturaleza: nat, motivo_excepcion: motivo || null,
      permite_movimientos: movs === "true", historica: historica === "true",
      nota_fuente: nota || null, codigo_reconstruido: reconstruido === "true",
    };
  });
  console.log("filas parseadas:", cuentas.length);

  // Plantilla header (insert if missing)
  const head = sql.split("\n").slice(0, 4).join(" ");
  const mHead = head.match(/values \('([^']+)',\s*'([^']+)',\s*'((?:[^']|'')*)',\s*'([^']+)',\s*'((?:[^']|'')*)',true,false\)/);
  if (!mHead) throw new Error("No se pudo interpretar el encabezado de la plantilla");
  const [, id, nombre, refNorm, version, descripcion] = mHead;
  await rest("plantillas_contables", "POST", [{
    id, nombre, referencia_normativa: refNorm, version, descripcion,
    es_referencia: true, publicada: false,
  }]);
  console.log("plantilla registrada:", id);

  for (let i = 0; i < cuentas.length; i += 500) {
    await rest("plantilla_cuentas", "POST", cuentas.slice(i, i + 500));
    console.log("cuentas cargadas:", Math.min(i + 500, cuentas.length));
  }

  // Publicar solo si el total cargado coincide
  const { createClient } = require("@supabase/supabase-js");
  const sb = createClient(URL, KEY);
  const { count, error } = await sb.from("plantilla_cuentas").select("codigo", { count: "exact", head: true }).eq("plantilla_id", PLANTILLA_ID);
  if (error) throw error;
  console.log("total en tabla:", count);
  if (count !== 2503) throw new Error(`Se esperaban 2503 cuentas, hay ${count}; no se publica`);
  const { error: errPub } = await sb.from("plantillas_contables").update({ publicada: true, publicada_en: new Date().toISOString() }).eq("id", PLANTILLA_ID);
  if (errPub) throw errPub;
  console.log("plantilla publicada");
})().catch((e) => { console.error("ERROR:", e.message); process.exit(1); });
