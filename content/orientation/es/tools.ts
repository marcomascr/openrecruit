import type { Tool, ToolName } from "../types";

/** The English name comes first, because that is what people will hear on site. */
export const tools: Record<ToolName, Tool> = {
  "linemans-pliers": {
    name: "Lineman’s pliers (pinzas de electricista)",
    looks: "Pinzas pesadas de punta ancha y cuadrada, con filo cerca de la unión y dos mangos gruesos.",
    use: "Agarrar, torcer y cortar cable. Algunas personas las llaman “linesman” o “side-cutting pliers”.",
    mistake: "Creer que los mangos de goma lo protegen de una descarga. Los mangos comunes son solo para comodidad.",
  },
  "wire-strippers": {
    name: "Wire strippers (pelacables)",
    looks: "Pinzas delgadas con una fila de muescas redondas de distintos tamaños en las puntas planas.",
    use: "Quitar la cubierta de plástico de la punta de un cable sin dañar el metal de adentro.",
    mistake: "Usar la muesca del tamaño equivocado, que puede cortar el metal y debilitar el cable.",
  },
  "tape-measure": {
    name: "Tape measure (cinta métrica)",
    looks: "Una caja pequeña y cuadrada de donde sale una tira delgada de metal con marcas y un gancho en la punta.",
    use: "Medir largos y alturas, como a qué distancia del piso va una caja.",
    mistake: "Dejar que la cinta regrese de golpe. Puede cortarle los dedos y romper el gancho.",
  },
  "torpedo-level": {
    name: "Torpedo level (nivel torpedo)",
    looks: "Una barra corta de puntas angostas con ventanitas; cada una tiene líquido y una burbuja entre dos líneas.",
    use: "Revisar que algo esté derecho. Cuando la burbuja queda entre las líneas, lo está.",
    mistake: "Dejarlo caer o aventarlo a la bolsa. Después de un golpe fuerte, puede dejar de marcar bien.",
  },
  "conduit-bender": {
    name: "Conduit bender (dobladora de tubo)",
    looks: "Un mango largo de tubo con una pieza curva de metal abajo, que tiene una ranura y un apoyo para el pie.",
    use: "Doblar conduit de metal, el tubo que protege los cables, para que dé vuelta en las esquinas.",
    mistake: "Tomar el tamaño equivocado. Cada dobladora es para una medida de conduit, que viene marcada en la cabeza.",
  },
};
