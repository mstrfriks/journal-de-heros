// Petit serveur de Journal de héros (fonction Supabase).
// Il garde le code secret de l'app et relaie trois demandes en lecture seule. Il n'enregistre rien.
// Les jetons Hevy repartent chiffrés vers l'appareil : illisibles sans le code secret de l'app.
const env = (k: string) => Deno.env.get(k) ?? "";
const ORIGINES = ["https://mstrfriks.github.io"]; // seul site autorisé à appeler ce serveur
const LECTURES: Record<string, string> = { seances: "workouts", exercices: "exercise_templates" };
const enc = new TextEncoder(), dec = new TextDecoder();

class Refus extends Error { constructor(public code: number, m: string) { super(m); } }

async function cle() {
  // Clé tirée du code secret : le changer chez Hevy déconnecte tout le monde, et c'est voulu.
  const secret = env("HEVY_CLIENT_SECRET");
  if (!secret || !env("HEVY_CLIENT_ID")) throw new Refus(500, "Serveur pas encore réglé");
  return crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", enc.encode("journal-de-heros/session/" + secret)), "AES-GCM", false, ["encrypt", "decrypt"]);
}
const b64 = (u: Uint8Array) => btoa(Array.from(u, (c) => String.fromCharCode(c)).join(""));
async function chiffrer(o: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cle(), enc.encode(JSON.stringify(o))));
  return b64(iv) + "." + b64(c);
}
async function dechiffrer(t: unknown) {
  const k = await cle();
  try {
    const [iv, c] = String(t).split(".").map((x) => Uint8Array.from(atob(x), (y) => y.charCodeAt(0)));
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, k, c)));
  } catch { throw new Refus(401, "Session invalide"); }
}

async function jetons(champs: Record<string, string>) {
  const r = await fetch("https://hevy.com/api/token", {
    method: "POST",
    body: new URLSearchParams({ ...champs, client_id: env("HEVY_CLIENT_ID"), client_secret: env("HEVY_CLIENT_SECRET") }),
  });
  if (r.status === 429) throw new Refus(429, "Trop de demandes");
  if (r.status >= 500) throw new Refus(502, "Hevy ne répond pas");
  if (!r.ok) throw new Refus(401, "Connexion refusée par Hevy");
  const j = await r.json();
  return { j, s: { a: j.access_token, r: j.refresh_token, x: Date.now() + (Number(j.expires_in) || 3600) * 1000 } };
}

async function traiter(q: Record<string, unknown>) {
  await cle(); // s'arrête ici tant que les secrets manquent
  if (q.action === "connexion") {
    if (typeof q.code !== "string" || !q.code || q.code.length > 2000) throw new Refus(400, "Code manquant");
    const { j, s } = await jetons({ grant_type: "authorization_code", code: q.code });
    return { session: await chiffrer(s), pseudo: j.username ?? "" };
  }
  const chemin = Object.hasOwn(LECTURES, String(q.action)) ? LECTURES[String(q.action)] : null;
  const page = Number(q.page);
  if (!chemin || !Number.isInteger(page) || page < 1 || page > 1000) throw new Refus(400, "Demande inconnue");
  let s = await dechiffrer(q.session), session: string | undefined;
  if (s.x - Date.now() < 60_000) {
    s = (await jetons({ grant_type: "refresh_token", refresh_token: s.r })).s;
    session = await chiffrer(s);
  }
  const taille = chemin === "workouts" ? 10 : 100;
  const r = await fetch(`https://api.hevyapp.com/v1/${chemin}?page=${page}&pageSize=${taille}`, { headers: { Authorization: `Bearer ${s.a}` } });
  // La session renouvelée repart même en cas d'erreur : l'ancien jeton ne marche plus.
  if (!r.ok) return { session, erreur: "Hevy a répondu " + r.status, code: [401, 403].includes(r.status) ? 401 : r.status === 429 ? 429 : 502 };
  return { session, donnees: await r.json() };
}

Deno.serve(async (req: Request) => {
  const o = req.headers.get("origin") ?? "", permis = ORIGINES.includes(o);
  const h: Record<string, string> = { "Content-Type": "application/json", "Cache-Control": "no-store", Vary: "Origin" };
  if (permis) Object.assign(h, { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST" });
  const rep = (c: number, j: unknown) => new Response(JSON.stringify(j), { status: c, headers: h });
  if (req.method === "OPTIONS") return new Response(null, { status: permis ? 204 : 403, headers: h });
  if (!permis) return rep(403, { erreur: "Origine refusée" });
  if (req.method !== "POST") return rep(405, { erreur: "Méthode refusée" });
  try {
    const { code, ...j } = await traiter(await req.json()) as Record<string, unknown> & { code?: number };
    return rep(code ?? 200, j);
  } catch (e) {
    if (e instanceof Refus) return rep(e.code, { erreur: e.message });
    console.error("Erreur interne", e instanceof Error ? e.name : "");
    return rep(500, { erreur: "Erreur du serveur" });
  }
});
