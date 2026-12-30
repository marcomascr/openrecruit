import type { PictureName, ToolName } from "../types";

/** What each scene shows, for people who can't see it. Tools are described in tools.ts. */
export const scenes: Record<Exclude<PictureName, ToolName>, string> = {
  "early-start": "Una camioneta de trabajo con una escalera en el techo, estacionada al amanecer.",
  "morning-meeting": "Una persona a cargo, con una tabla de notas, habla con tres trabajadores con cascos y chalecos.",
  house: "Una casa nueva con la estructura de madera a la vista y todavía sin paredes.",
  office: "Un pasillo de oficina sin un panel del cielo raso, con tubos a la vista arriba y una escalera abajo.",
  factory: "El piso de una fábrica con máquinas grandes, tubos gruesos arriba y un pasillo marcado.",
  crew: "Cuatro trabajadores con cascos, chalecos y lentes de seguridad, uno al lado del otro.",
  "supply-cart": "Un ayudante empuja un carrito cargado con cajas y un carrete de cable.",
  "closed-panel": "Un panel eléctrico cerrado en una pared, con una mano levantada enfrente que significa alto.",
  "clean-up": "Un trabajador barre sobrantes en un montón junto a un bote de basura.",
  heat: "Un trabajador toma agua bajo la sombra de un toldo mientras brilla el sol afuera.",
  ladder: "Un trabajador en una escalera de tijera, con los dos pies en un escalón, trabaja cerca del techo.",
  "team-lift": "Dos trabajadores levantan juntos una caja grande, uno de cada lado, con las rodillas dobladas.",
  hearing: "Un trabajador de rodillas en un espacio estrecho usa protección para los oídos, lentes de seguridad y guantes.",
};
