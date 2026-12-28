// Petit serveur de Iron Quest (fonction Supabase).
// Il garde le code secret de l'app et relaie quatre demandes en lecture seule, sans enregistrer les séances.
// Il gère aussi le classement : seuls le prénom, l'avatar, le rang, les scores et la place dans les quêtes y sont gardés.
// Et la sauvegarde de chaque compte (profil, mensurations, avancée déjà vue), chiffrée avant d'entrer dans la base.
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
  return { j, s: { a: j.access_token, r: j.refresh_token, x: Date.now() + (Number(j.expires_in) || 3600) * 1000, ...(j.username ? { n: String(j.username) } : {}) } };
}

// ---- Classement : une ligne par compte Hevy, sous forme d'empreinte
const empreinte = async (v: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("iron-quest/classement/" + env("HEVY_CLIENT_SECRET") + "/" + v))), (o) => o.toString(16).padStart(2, "0")).join("");
async function base(fonction: string, args: Record<string, unknown>) {
  const cleBase = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}").default ?? env("SUPABASE_SERVICE_ROLE_KEY");
  const h: Record<string, string> = { "Content-Type": "application/json", apikey: cleBase };
  if (!cleBase.startsWith("sb_")) h.Authorization = "Bearer " + cleBase; // ancien format de clé
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fonction}`, { method: "POST", headers: h, body: JSON.stringify(args) });
  if (!r.ok) { console.error("Base", fonction, r.status); throw new Refus(502, "Base indisponible"); }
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
    places: Array.isArray(m.places) && m.places.length === 5 && m.places.every((x) => Number.isInteger(x) && x >= 0 && x <= 20) ? m.places : null,
  };
}
async function classement(q: Record<string, unknown>) {
  if (q.action === "classement_quitter") {
    const s = await dechiffrer(q.session);
    if (s.u) await base("classement_quitter", { p_compte: await empreinte(s.u) }); // sans compte reconnu, rien n'a été partagé
    return {};
  }
  if (q.action !== "classement_partager") throw new Refus(400, "Demande inconnue");
  const m = q.membre == null ? null : membre(q.membre);
  return await avecCompte(q.session, async (compte) => ({ membres: await base("classement_partager", { p_compte: compte, p_membre: m }) }));
}

// Reconnaît le compte Hevy de la session, puis fait le travail demandé avec son empreinte.
async function avecCompte(t: unknown, travail: (compte: string) => Promise<Record<string, unknown>>) {
  const o = await ouvrir(t), s = o.s;
  let session = o.session;
  // Une session renouvelée repart même en cas d'erreur : l'ancien jeton ne marche plus.
  try {
    if (!s.u) {
      const r = await fetch("https://api.hevyapp.com/v1/user/info", { headers: { Authorization: `Bearer ${s.a}` } });
      const id = r.ok ? (await r.json()).data?.id : null;
      if (typeof id === "string" && id) s.u = "id:" + id;
      else if (r.status === 429) throw new Refus(429, "Trop de demandes");
      else if (![401, 403, 404].includes(r.status)) throw new Refus(502, "Hevy ne répond pas"); // surtout pas de doublon sur une simple panne
      else if (s.n) s.u = "pseudo:" + s.n.toLowerCase();
      else throw new Refus(409, "Compte Hevy non reconnu");
      session = await chiffrer(s);
    }
    return { session, ...await travail(await empreinte(s.u)) };
  } catch (e) {
    if (e instanceof Refus) return { session, erreur: e.message, code: e.code };
    console.error("Compte", e instanceof Error ? e.name : "");
    return { session, erreur: "Base indisponible", code: 502 };
  }
}

// ---- Sauvegarde : le plus récent gagne, mesure par mesure. « le » est l'heure de la modification.
type Objet = Record<string, unknown>;
const ZONES = ["cou", "poitrine", "taille", "hanches", "epaules", "bras", "cuisse", "mollet", "poids"];
const objet = (v: unknown) => (v && typeof v === "object" ? v : {}) as Objet;
const entier = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const heure = (v: unknown) => typeof v === "number" && v > 0 ? Math.min(Math.floor(v), Date.now()) : 0; // une horloge en avance ne gagne pas pour toujours
const mot = (v: unknown) => /^[a-z]{1,20}$/.test(String(v)) ? String(v) : "classique";
function propre(v: unknown) {
  const d = objet(v), p = objet(d.profil), w = objet(d.vus), prenom = texte(p.prenom, 14), mesures: Record<string, Objet> = {};
  for (const x of (Array.isArray(d.mesures) ? d.mesures : []).slice(0, 4000)) {
    const m = objet(x), l = ZONES.filter((z) => typeof m[z] === "number" && (m[z] as number) >= 10 && (m[z] as number) <= 250);
    if (/^\d{4}-\d\d-\d\d$/.test(String(m.date)) && l.length) mesures[String(m.date)] = { date: m.date, ...Object.fromEntries(l.map((z) => [z, m[z]])), le: heure(m.le) };
  }
  return {
    profil: prenom ? { prenom, poids: typeof p.poids === "number" && p.poids >= 30 && p.poids <= 250 ? p.poids : null, avatar: mot(p.avatar), ambiance: mot(p.ambiance), le: heure(p.le) } : null,
    mesures: Object.values(mesures).sort((a, b) => String(a.date) < String(b.date) ? -1 : 1),
    vus: { quetes: Object.fromEntries(Object.entries(objet(w.quetes)).filter(([k, n]) => k.length <= 40 && entier(n, 20)).slice(0, 10)), rang: entier(w.rang, 5) ? w.rang : null, le: heure(w.le) },
  };
}
type Sauvegarde = ReturnType<typeof propre>;
function fusionner(a: Sauvegarde, b: Sauvegarde): Sauvegarde { // a : déjà gardé, b : reçu
  const m = new Map(a.mesures.map((x) => [x.date, x]));
  for (const x of b.mesures) if (!m.has(x.date) || (x.le as number) > (m.get(x.date)!.le as number)) m.set(x.date, x);
  const note = (p: Sauvegarde["profil"]) => p ? [p.le, p.poids ? 1 : 0] : [-1, 0], [x, y] = [note(a.profil), note(b.profil)];
  return {
    profil: y[0] > x[0] || (y[0] === x[0] && y[1] > x[1]) ? b.profil : a.profil,
    mesures: [...m.values()].sort((p, q) => String(p.date) < String(q.date) ? -1 : 1),
    vus: b.vus.le > a.vus.le || !Object.keys(a.vus.quetes).length && a.vus.rang == null ? b.vus : a.vus,
  };
}
async function sauvegarde(q: Record<string, unknown>) {
  const recu = propre(q.donnees);
  return await avecCompte(q.session, async (compte) => {
    const marque = compte.slice(0, 16), t = await base("sauvegarde_lire", { p_compte: compte });
    let garde = propre(null);
    // illisible : on s'arrête plutôt que de l'écraser
    if (t) try { garde = propre(await dechiffrer(t)); } catch { throw new Refus(502, "Sauvegarde illisible"); }
    // l'appareil portait les données d'un autre compte : on ne mélange pas
    if (q.compte && q.compte !== marque) return { compte: marque, donnees: garde };
    const donnees = fusionner(garde, recu);
    if (!t || JSON.stringify(donnees) !== JSON.stringify(garde)) await base("sauvegarde_ecrire", { p_compte: compte, p_contenu: await chiffrer(donnees) });
    return { compte: marque, donnees };
  });
}

// Ouvre la session, en la renouvelant si besoin. Le compte déjà reconnu (u, n) est gardé.
async function ouvrir(t: unknown) {
  const s = await dechiffrer(t);
  if (s.x - Date.now() >= 60_000) return { s, session: undefined as string | undefined };
  const neuf = { ...s, ...(await jetons({ grant_type: "refresh_token", refresh_token: s.r })).s };
  return { s: neuf, session: await chiffrer(neuf) as string | undefined };
}

async function traiter(q: Record<string, unknown>) {
  await cle(); // s'arrête ici tant que les secrets manquent
  if (q.action === "sauvegarde") return await sauvegarde(q);
  if (String(q.action).startsWith("classement_")) return await classement(q);
  if (q.action === "connexion") {
    if (typeof q.code !== "string" || !q.code || q.code.length > 2000) throw new Refus(400, "Code manquant");
    const { j, s } = await jetons({ grant_type: "authorization_code", code: q.code });
    const pseudo = String(j.username ?? "");
    // prénom connu, sinon le pseudo : une panne ici ne doit pas empêcher la connexion
    const prenom = pseudo ? await base("prenom_connu", { p_pseudo: pseudo.toLowerCase() }).catch(() => null) : null;
    return { session: await chiffrer(s), pseudo: prenom || pseudo };
  }
  const chemin = Object.hasOwn(LECTURES, String(q.action)) ? LECTURES[String(q.action)] : null;
  const page = Number(q.page);
  if (!chemin || !Number.isInteger(page) || page < 1 || page > 1000) throw new Refus(400, "Demande inconnue");
  const suivi = chemin === "workouts/events";
  if (suivi && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(String(q.depuis))) throw new Refus(400, "Date invalide");
  const { s, session } = await ouvrir(q.session);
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
