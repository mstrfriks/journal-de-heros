// Petit serveur de Iron Quest (fonction Supabase).
// Il garde le code secret de l'app et relaie quatre demandes en lecture seule, sans enregistrer les séances.
// Il gère aussi les groupes privés : seuls le prénom, l'avatar, le rang et les scores y sont gardés.
// Les jetons Hevy repartent chiffrés vers l'appareil : illisibles sans le code secret de l'app.
const env = (k: string) => Deno.env.get(k) ?? "";
const ORIGINES = ["https://mstrfriks.github.io"]; // seul site autorisé à appeler ce serveur
const LECTURES: Record<string, string> = { seances: "workouts", exercices: "exercise_templates", changements: "workouts/events" };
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

// ---- Groupes privés
const code = () => b64(crypto.getRandomValues(new Uint8Array(24))).replaceAll("+", "-").replaceAll("/", "_");
async function empreinte(v: unknown) {
  if (typeof v !== "string" || !/^[\w-]{32}$/.test(v)) throw new Refus(400, "Code invalide");
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(v))), (o) => o.toString(16).padStart(2, "0")).join("");
}
async function base(fonction: string, args: Record<string, unknown>) {
  const cleBase = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
  const h: Record<string, string> = { "Content-Type": "application/json", apikey: cleBase };
  if (!cleBase.startsWith("sb_")) h.Authorization = "Bearer " + cleBase; // ancien format de clé
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fonction}`, { method: "POST", headers: h, body: JSON.stringify(args) });
  if (!r.ok) { console.error("Base", fonction, r.status); throw new Refus(502, "Groupe indisponible"); }
  return r.status === 204 ? null : await r.json();
}
const texte = (v: unknown, max: number) => typeof v === "string" ? Array.from(v.trim()).slice(0, max).join("") : "";
function membre(v: unknown) {
  const m = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, prenom = texte(m.prenom, 14);
  if (!prenom) throw new Refus(400, "Prénom manquant");
  const n = (k: string, pas: number) => typeof m[k] === "number" && (m[k] as number) >= 0 && (m[k] as number) <= 999 ? Math.round((m[k] as number) * pas) / pas : null;
  const rang = Number(m.rang);
  return {
    prenom, avatar: /^[a-z]{1,20}$/.test(String(m.avatar)) ? m.avatar : "classique", rang: Number.isInteger(rang) && rang >= 0 && rang <= 5 ? rang : 0,
    squat: n("squat", 10), couche: n("couche", 10), terre: n("terre", 10), militaire: n("militaire", 10), pull: n("pull", 1),
  };
}
async function groupe(q: Record<string, unknown>) {
  if (q.action === "groupe_quitter") { await base("groupe_quitter", { p_jeton: await empreinte(q.jeton) }); return {}; }
  await dechiffrer(q.session); // il faut être passé par Hevy
  if (q.action === "groupe_creer") {
    const nom = texte(q.nom, 30), invitation = code(), jeton = code();
    if (!nom) throw new Refus(400, "Nom manquant");
    return { invitation, jeton, groupe: await base("groupe_creer", { p_nom: nom, p_invitation: await empreinte(invitation), p_jeton: await empreinte(jeton), p_membre: membre(q.membre) }) };
  }
  if (q.action === "groupe_apercu") {
    const g = await base("groupe_apercu", { p_invitation: await empreinte(q.invitation) });
    if (!g) throw new Refus(404, "Groupe introuvable");
    return { groupe: g };
  }
  if (q.action === "groupe_rejoindre") {
    const jeton = code(), g = await base("groupe_rejoindre", { p_invitation: await empreinte(q.invitation), p_jeton: await empreinte(jeton), p_membre: membre(q.membre) });
    if (!g) throw new Refus(404, "Groupe introuvable");
    if (g.plein) throw new Refus(409, "Groupe complet");
    return { jeton, groupe: g };
  }
  if (q.action === "groupe_actualiser") {
    const g = await base("groupe_actualiser", { p_jeton: await empreinte(q.jeton), p_membre: q.membre == null ? null : membre(q.membre) });
    if (!g) throw new Refus(404, "Groupe introuvable");
    return { groupe: g };
  }
  throw new Refus(400, "Demande inconnue");
}

async function traiter(q: Record<string, unknown>) {
  await cle(); // s'arrête ici tant que les secrets manquent
  if (String(q.action).startsWith("groupe_")) return await groupe(q);
  if (q.action === "connexion") {
    if (typeof q.code !== "string" || !q.code || q.code.length > 2000) throw new Refus(400, "Code manquant");
    const { j, s } = await jetons({ grant_type: "authorization_code", code: q.code });
    return { session: await chiffrer(s), pseudo: j.username ?? "" };
  }
  const chemin = Object.hasOwn(LECTURES, String(q.action)) ? LECTURES[String(q.action)] : null;
  const page = Number(q.page);
  if (!chemin || !Number.isInteger(page) || page < 1 || page > 1000) throw new Refus(400, "Demande inconnue");
  const suivi = chemin === "workouts/events";
  if (suivi && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(String(q.depuis))) throw new Refus(400, "Date invalide");
  let s = await dechiffrer(q.session), session: string | undefined;
  if (s.x - Date.now() < 60_000) {
    s = (await jetons({ grant_type: "refresh_token", refresh_token: s.r })).s;
    session = await chiffrer(s);
  }
  const taille = chemin === "exercise_templates" ? 100 : 10, filtre = suivi ? "&since=" + encodeURIComponent(String(q.depuis)) : "";
  const r = await fetch(`https://api.hevyapp.com/v1/${chemin}?page=${page}&pageSize=${taille}${filtre}`, { headers: { Authorization: `Bearer ${s.a}` } });
  // Un refus sur les changements ne déconnecte pas : l'app relit alors tout, et cette lecture-là tranche.
  // La session renouvelée repart même en cas d'erreur : l'ancien jeton ne marche plus.
  if (!r.ok) return { session, erreur: "Hevy a répondu " + r.status, code: !suivi && [401, 403].includes(r.status) ? 401 : r.status === 429 ? 429 : 502 };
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
