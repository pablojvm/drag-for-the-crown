// Juezas y jueces invitados (#52). Personajes inventados: nunca famosos reales, para no poner críticas en boca de nadie.
// Algunas semanas viene alguien al jurado: en el taller corre el rumor (y la pista de en qué se fija), Supremme presenta,
// comenta a cada reina con el resto del jurado y mueve un poco la nota según cómo haya salido lo suyo. Lo usan la historia y el multijugador.
export type AreaInv = "reto" | "pasarela";
export interface Invitada {
  id: string; n: string; rol: string; e: string;
  /** Qué parte del trabajo valora, y en qué retos encaja (vacío: en cualquiera). */
  area: AreaInv; tipos: string[];
  /** En qué se fija, para la tarjeta. */
  mira: string;
  rumor: string; pista: string; entrada: string;
  top: string[]; mid: string[]; low: string[];
}
export const INVITADAS: Invitada[] = [
  {
    id: "remedios", n: "Remedios Tijeras", rol: "Modista jubilada", e: "🧵", area: "reto", tipos: ["diseno", "ball", "makeover"], mira: "la costura y los acabados",
    rumor: "¿Os habéis enterado? Dicen que esta semana viene Remedios Tijeras al jurado. Cincuenta años cosiendo.",
    pista: "Y dicen que lo primero que hace es darle la vuelta al bajo. Como vea un hilo suelto, te lo dice delante de todas.",
    entrada: "Buenas noches, hijas. Yo he venido con las gafas de cerca, así que no me escondáis nada.",
    top: ["{n}, le he dado la vuelta al bajo y está mejor que el mío. Y mira que me fastidia decirlo.", "Esto está cosido con cariño, {n}. Se nota en cada puntada.", "{n}, yo te habría contratado en mi taller. Y pagaba bien, ¿eh?", "Ni un hilo suelto, {n}. Casi me aburro de lo bien que está."],
    mid: ["{n}, de lejos muy bien. De cerca... no te acerques tanto.", "Hay buena mano, {n}, pero te ha faltado plancha.", "Correcto, {n}. Un par de alfileres más y lo tienes.", "{n}, la idea es buena. La cremallera, menos.", "Se puede llevar, {n}. Sentarse con eso, ya no sé.", "{n}, vas aprendiendo. Yo a tu edad también pinchaba al cliente."],
    low: ["{n}, hija, ¿eso es una costura o una cicatriz?", "He contado cuatro hilos sueltos, {n}. Y he parado de contar.", "{n}, la pistola de silicona no es una máquina de coser. Te lo digo con cariño.", "Eso no aguanta un baile, {n}. No aguanta ni un estornudo."],
  },
  {
    id: "chus", n: "Chus Taquilla", rol: "Estrella de la revista", e: "💃", area: "reto", tipos: ["rusical", "equipos", "talento"], mira: "el baile, la voz y las tablas",
    rumor: "Me ha dicho una de maquillaje que esta semana viene Chus Taquilla. ¡La de la revista!",
    pista: "Pues agarraos: esa mujer bajaba escaleras cantando y sin mirar. Como te vea dudar un paso, estás perdida.",
    entrada: "¡Público! Ay, perdón, la costumbre. En 1978 yo hacía esto mismo, dos funciones al día y con fiebre.",
    top: ["{n}, eso son tablas. Me he visto a mí en el 78, y yo en el 78 estaba divina.", "¡Qué poderío, {n}! Tú bajas una escalera y se cae el teatro.", "{n}, te has comido el escenario y no has dejado ni las migas.", "Eso no se ensaya, {n}. Eso se tiene o no se tiene, y tú lo tienes."],
    mid: ["Bien, {n}, pero en mi compañía te habría tenido un mes más ensayando.", "{n}, la cara estupenda. Los pies, a su aire.", "Has cumplido, {n}. Y cumplir es lo que hace el telón.", "{n}, tienes el ángel. Te falta el fuego.", "Simpática, {n}. Pero al gallinero no le ha llegado.", "{n}, has empezado de vedette y has acabado de acomodadora."],
    low: ["{n}, cariño, has bailado como quien busca las llaves.", "En mi época, {n}, por menos te cambiaban por la suplente.", "{n}, te he visto contar los pasos. Y te has saltado alguno.", "La música iba por un lado y tú, {n}, has cogido un taxi."],
  },
  {
    id: "pilu", n: "Pilu Prime Time", rol: "Reina de las mañanas", e: "🎤", area: "reto", tipos: ["snatch", "roast", "impro", "talkshow", "publicidad"], mira: "la comedia y los reflejos",
    rumor: "Notición: esta semana se sienta en el jurado Pilu Prime Time, la de las mañanas.",
    pista: "Se ríe altísimo, pero solo si le hace gracia de verdad. Y los silencios los lleva fatal: dice que en la tele un silencio es la muerte.",
    entrada: "¡Buenos días! Bueno, noches. Perdonad, llevo treinta años diciendo buenos días.",
    top: ["¡{n}! Me he reído tanto que he perdido una pestaña. La estoy buscando.", "{n}, tú te vienes a mi programa mañana mismo. A las ocho, con churros.", "Qué reflejos, {n}. Ni un silencio, ni uno. Eso es oficio.", "{n}, eso lo pones a las once de la mañana y se para España."],
    mid: ["{n}, me has sacado una sonrisa. Yo venía a por la carcajada.", "Tienes gracia, {n}, pero le das demasiadas vueltas antes de soltarla.", "Entretenida, {n}. Te vería... mientras plancho.", "{n}, el principio buenísimo. Luego he mirado el reloj.", "Vas bien, {n}, pero suelta el guion, que se te ve leyendo.", "{n}, eso funciona. Eso no se comenta en la pelu, pero funciona."],
    low: ["{n}, ha habido un silencio que casi doy paso a publicidad.", "Yo me río con un semáforo, {n}, y hoy no me he reído.", "{n}, eso en mi programa habría sido un ahora volvemos.", "Me has dado apuro, {n}. Del bueno no, del otro."],
  },
  {
    id: "greta", n: "Greta Van Pose", rol: "Modelo internacional", e: "🕶️", area: "pasarela", tipos: [], mira: "la pasarela: andar, pose y actitud",
    rumor: "Atención, que viene Greta Van Pose. Habla tres idiomas y ninguno bien.",
    pista: "Del reto ni se entera, pero en la pasarela no parpadea. Dice que se fija en cómo andas antes que en lo que llevas.",
    entrada: "Hello, bonsoir, buenas. Yo solo miro la caminata. Lo demás, whatever.",
    top: ["{n}, that walk! Yo he cerrado desfiles con menos.", "Magnifique, {n}. Has parado, has mirado y me has matado.", "{n}, tú no andas: tú facturas.", "Very, very, {n}. Y yo no digo very dos veces."],
    mid: ["{n}, nice. Pero nice es para los jerséis.", "El look sí, {n}. La actitud, un poquito au revoir.", "{n}, la pose bien. Llegar hasta la pose, regular.", "{n}, okay. En mi idioma okay no es un piropo.", "Bonita vuelta, {n}. Las otras dos, pas mal.", "{n}, has andado bien. Yo quería que anduvieras peligrosa."],
    low: ["{n}, oh là là... pero del malo.", "Has andado como si llegaras tarde al bus, {n}. Very triste.", "{n}, el vestido te llevaba a ti. Y tampoco sabía adónde.", "No, {n}. Es la misma palabra en los tres idiomas."],
  },
  {
    id: "amparo", n: "Doña Amparo", rol: "Vecina del plató", e: "🛍️", area: "reto", tipos: ["actuacion", "branding", "makeover", "talkshow", "publicidad", "talento"], mira: "el carisma y que se entienda",
    rumor: "No os lo vais a creer: esta semana viene de jueza Doña Amparo, la vecina del plató.",
    pista: "No entiende nada de drag, pero le encanta. Si te sigue y le caes bien, te adopta. Si se pierde, desconecta.",
    entrada: "Yo solo subía a decir que bajarais la música, y mira, me han puesto una silla y un vaso de agua.",
    top: ["{n}, yo no sé qué era eso, pero lo quiero ver otra vez.", "Qué salada eres, {n}. Te vienes un domingo a comer, que hago croquetas.", "{n}, a ti te entiendo todo. Y te creo todo, que es lo difícil.", "Se lo voy a contar a toda la escalera, {n}. Empezando por la del tercero."],
    mid: ["{n}, muy bien, hija. Aunque por la mitad me he perdido un poco.", "A mí me ha gustado, {n}, pero yo también aplaudo en los aviones.", "Mona, {n}. Te falta creértelo, que eso se nota desde el sofá.", "{n}, tú caes bien. Pero habla más alto, hija, que hay gente al fondo.", "Ni frío ni calor, {n}. Como el portal en abril.", "{n}, me ha gustado más el final. O a lo mejor es que ya te había cogido cariño."],
    low: ["{n}, hija, no me he enterado de nada. Y eso que me he puesto el audífono.", "Se me ha hecho larguito, {n}. Me ha dado tiempo a pensar en la cena.", "{n}, tú eres maja, pero eso no lo entiende ni tu madre.", "Yo te he aplaudido por educación, {n}. Que conste."],
  },
  {
    id: "kiko", n: "Kiko Bemol", rol: "Productor musical", e: "🎧", area: "reto", tipos: ["rusical", "equipos", "talento"], mira: "el ritmo y el playback",
    rumor: "¿Sabéis quién viene al jurado? Kiko Bemol, el productor. El de los eurotemazos.",
    pista: "Lo compara todo con un estribillo. Y si vas un segundo tarde lo nota: dicen que tiene un metrónomo en la cabeza.",
    entrada: "Qué pasa, reinas. Yo vengo a lo mío: que esto suba, que rompa y que tenga llave de cambio.",
    top: ["{n}, eso ha sido un estribillo de tres minutos. Temazo.", "Clavada, {n}. Te pongo un clic debajo y no se mueve ni uno.", "{n}, has hecho el cambio de tono con las caderas. Doce puntos.", "Eso rompe, {n}. Eso rompe en Cuenca y en Malmö."],
    mid: ["{n}, buena estrofa. Me he quedado esperando el estribillo.", "Tienes la canción, {n}, te falta la mezcla.", "{n}, vas a tempo, pero no me subes. Y yo vengo a subir.", "{n}, suena bien, pero no la tarareo de camino a casa.", "Buena base, {n}. Ahora súbele el volumen a todo lo demás.", "{n}, eso es una cara B. Digna, pero cara B."],
    low: ["{n}, ibas medio compás tarde. Y el otro medio, también.", "Eso es una maqueta, {n}. Y de las que se pierden.", "{n}, los labios decían una cosa y la canción otra. Se han separado.", "Cero puntos, {n}. Lo siento, me ha salido el jurado de dentro."],
  },
];
export const invitadaPorId = (id?: string | null) => INVITADAS.find((i) => i.id === id) || null;

/** Quién viene esta semana (o nadie). Ni en el estreno, ni en la Lalaparuza (sin críticas), ni dos semanas seguidas; cuatro como mucho. */
export function tocaInvitada(o: { ep: number; tipo: string; pasarela: boolean; usadas: { ep: number; id: string }[]; rnd: () => number }): string | null {
  if (o.ep < 2 || ["lalaparuza", "repescaStand", "repescaMakeover"].includes(o.tipo) || o.usadas.length >= 4) return null;
  const ult = o.usadas.length ? o.usadas[o.usadas.length - 1].ep : 0;
  if (ult && o.ep - ult < 2) return null;
  const C = INVITADAS.filter((i) => !o.usadas.some((u) => u.id === i.id) && (i.area === "pasarela" ? o.pasarela : i.tipos.includes(o.tipo)));
  if (!C.length || o.rnd() > 0.72) return null;
  // Quien es de ese reto va antes que Greta, que vale para cualquiera con pasarela
  const suyas = C.filter((i) => i.area === "reto"), L = suyas.length && o.rnd() < 0.75 ? suyas : C;
  return L[Math.floor(o.rnd() * L.length)].id;
}
/** Lo que mueve la nota: de -4 a +4 según cómo haya salido lo suyo (0 a 100). `foco`: a por todas (1,5) o ni caso (0,5). */
export function efectoInvitada(nota: number, foco = 1): number {
  const v = Math.max(-4, Math.min(4, Math.round(((nota - 62) / 8) * foco)));
  return v === 0 ? 0 : v; // (sin -0)
}
export const nivelInvitada = (ef: number): "top" | "mid" | "low" => (ef >= 2 ? "top" : ef <= -2 ? "low" : "mid");
/** Su comentario para cada reina, sin repetir frase. Siempre el mismo para la misma semana (`semilla`): en la sala lo ven todas igual. */
export function criticasInvitada(inv: Invitada, L: { key: string; nombre: string; ef: number }[], semilla: number, positivo = false): Record<string, string> {
  const usado: Record<string, number> = {}, out: Record<string, string> = {};
  L.forEach(({ key, nombre, ef }) => {
    const nv = positivo && nivelInvitada(ef) === "low" ? "mid" : nivelInvitada(ef), B = inv[nv];
    const i = (semilla + (usado[nv] || 0)) % B.length; usado[nv] = (usado[nv] || 0) + 1;
    out[key] = B[i].replace(/\{n\}/g, nombre).replace(/^./, (c) => c.toUpperCase());
  });
  return out;
}
/** «+3 a Pepa, -2 a Juana» para el veredicto (solo las que cambian). */
export const resumenInvitada = (L: { nombre: string; ef: number }[]) => L.filter((x) => x.ef).map((x) => `${x.ef > 0 ? "+" : "-"}${Math.abs(x.ef)} ${x.nombre}`).join(", ");
