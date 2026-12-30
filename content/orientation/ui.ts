import type { Locale } from "@/lib/text";
import type { SectionId } from "./types";

// Buttons, labels and short messages in both languages. The text of each screen is in the en and es folders.

type Ui = {
  path: string;
  other: { locale: Locale; label: string };
  title: string;
  description: string;
  heading: string;
  intro: string[];
  facts: [term: string, detail: string][];
  sectionsHeading: string;
  sections: Record<SectionId, string>;
  minutes: (n: number) => string;
  soon: string;
  completed: string;
  start: string;
  resume: string;
  again: string;
  doneCount: (n: number, of: number) => string;
  notice: string;
  exit: string;
  progress: string;
  screenOf: (n: number, of: number) => string;
  back: string;
  next: string;
  finish: string;
  remember: string;
  flip: string;
  flipBack: string;
  usedFor: string;
  mistake: string;
  goodChoice: string;
  notBest: string;
  tryAnother: string;
  whichTool: (n: number, of: number) => string;
  matched: (name: string) => string;
  notThat: (name: string) => string;
  nextTool: string;
  allMatched: string;
  playAgain: string;
  done: { heading: (title: string) => string; body: string; saved: string; onDevice: string; toSections: string; sources: string };
  contact: {
    heading: string;
    why: string;
    name: string;
    submit: string;
    submitting: string;
    skip: string;
    saved: string;
    privacy: [before: string, link: string, after: string];
    tooMany: string;
    notSaved: string;
    fix: string;
  };
};

const en: Ui = {
  path: "/day-one",
  other: { locale: "es", label: "Español" },
  title: "Day One Ready",
  description: "A free online orientation for people who want to start as an electrician’s helper.",
  heading: "Day One Ready",
  intro: [
    "A free orientation for people who want to start as an electrician’s helper.",
    "Learn what the job is like, how to stay safe, and what people are talking about, before your first day.",
  ],
  facts: [
    ["Free", "No account needed."],
    ["About 90 minutes", "Six short sections. Stop and come back any time."],
    ["No experience needed", "Trade words are explained in plain English."],
  ],
  sectionsHeading: "The six sections",
  sections: {
    job: "What the job is like",
    safety: "Staying safe",
    tools: "Know your tools",
    materials: "Know your materials",
    language: "Jobsite language",
    "first-day": "Your first day",
  },
  minutes: (n) => `About ${n} minutes`,
  soon: "Coming soon",
  completed: "Completed",
  start: "Start",
  resume: "Continue",
  again: "Read again",
  doneCount: (n, of) => `${n} of ${of} sections completed`,
  notice:
    "This is a job orientation, not a school or a license program. It does not qualify you to do electrical work or promise you a job. Rules differ by state, city and employer. Always follow your supervisor and local rules.",
  exit: "All sections",
  progress: "Progress in this section",
  screenOf: (n, of) => `Screen ${n} of ${of}`,
  back: "Back",
  next: "Next",
  finish: "Finish section",
  remember: "Remember",
  flip: "Tap to see what it’s for",
  flipBack: "Tap to see the picture",
  usedFor: "Used for",
  mistake: "Common mistake",
  goodChoice: "Good choice.",
  notBest: "Not the best choice.",
  tryAnother: "You can tap another answer to see why.",
  whichTool: (n, of) => `Tool ${n} of ${of}`,
  matched: (name) => `Yes, that’s it: ${name}.`,
  notThat: (name) => `Not ${name}. Look again and try another.`,
  nextTool: "Next tool",
  allMatched: "You named all of them.",
  playAgain: "Play again",
  done: {
    heading: (title) => `Section completed: ${title}`,
    body: "Nice work. Take a break, or go back to any screen you want to see again.",
    saved: "Your progress is saved to your account.",
    onDevice: "Your progress is saved on this device.",
    toSections: "See all sections",
    sources: "Where this information comes from",
  },
  contact: {
    heading: "Want us to be able to reach you?",
    why: "We’ll use your name, phone number and ZIP code to save your progress and to contact you about helper jobs near you. This is not a job application.",
    name: "Full name",
    submit: "Save my details",
    submitting: "Saving…",
    skip: "Skip for now",
    saved: "Thank you. Your details are saved.",
    privacy: ["See our", "Privacy Policy", "."],
    tooMany: "Too many tries from this connection. Wait a minute and try again.",
    notSaved: "Your details were not saved. Try again, or skip this step.",
    fix: "Please check the marked answers.",
  },
};

const es: Ui = {
  path: "/es/day-one",
  other: { locale: "en", label: "English" },
  title: "Listo para el primer día",
  description: "Una orientación gratis en línea para personas que quieren empezar como ayudante de electricista.",
  heading: "Listo para el primer día",
  intro: [
    "Una orientación gratis para personas que quieren empezar como ayudante de electricista.",
    "Conozca cómo es el trabajo, cómo cuidarse y de qué habla la gente en la obra, antes de su primer día.",
  ],
  facts: [
    ["Gratis", "No necesita una cuenta."],
    ["Unos 90 minutos", "Seis secciones cortas. Puede parar y volver cuando quiera."],
    ["Sin experiencia", "Explicamos las palabras del oficio, también en inglés."],
  ],
  sectionsHeading: "Las seis secciones",
  sections: {
    job: "Cómo es el trabajo",
    safety: "Cómo cuidarse",
    tools: "Conozca las herramientas",
    materials: "Conozca los materiales",
    language: "Palabras de la obra",
    "first-day": "Su primer día",
  },
  minutes: (n) => `Unos ${n} minutos`,
  soon: "Próximamente",
  completed: "Completada",
  start: "Empezar",
  resume: "Continuar",
  again: "Leer otra vez",
  doneCount: (n, of) => `${n} de ${of} secciones completadas`,
  notice:
    "Esta es una orientación laboral, no una escuela ni un programa para obtener una licencia. No lo autoriza a hacer trabajo eléctrico ni le promete un empleo. Las reglas cambian según el estado, la ciudad y el empleador. Siga siempre a su supervisor y las reglas locales.",
  exit: "Todas las secciones",
  progress: "Avance en esta sección",
  screenOf: (n, of) => `Pantalla ${n} de ${of}`,
  back: "Atrás",
  next: "Siguiente",
  finish: "Terminar sección",
  remember: "Recuerde",
  flip: "Toque para ver para qué sirve",
  flipBack: "Toque para ver el dibujo",
  usedFor: "Sirve para",
  mistake: "Error común",
  goodChoice: "Buena decisión.",
  notBest: "No es la mejor opción.",
  tryAnother: "Puede tocar otra respuesta para ver por qué.",
  whichTool: (n, of) => `Herramienta ${n} de ${of}`,
  matched: (name) => `Sí, es esa: ${name}.`,
  notThat: (name) => `No es ${name}. Mire otra vez y pruebe con otra.`,
  nextTool: "Siguiente herramienta",
  allMatched: "Reconoció todas.",
  playAgain: "Jugar otra vez",
  done: {
    heading: (title) => `Sección completada: ${title}`,
    body: "Buen trabajo. Tome un descanso o regrese a cualquier pantalla que quiera ver otra vez.",
    saved: "Su avance está guardado en su cuenta.",
    onDevice: "Su avance está guardado en este dispositivo.",
    toSections: "Ver todas las secciones",
    sources: "De dónde viene esta información (en inglés)",
  },
  contact: {
    heading: "¿Quiere que podamos comunicarnos con usted?",
    why: "Usaremos su nombre, teléfono y código postal para guardar su avance y para avisarle de trabajos de ayudante cerca de usted. Esto no es una solicitud de empleo.",
    name: "Nombre completo",
    submit: "Guardar mis datos",
    submitting: "Guardando…",
    skip: "Omitir por ahora",
    saved: "Gracias. Sus datos están guardados.",
    privacy: ["Consulte nuestra", "Política de Privacidad", " (en inglés)."],
    tooMany: "Demasiados intentos desde esta conexión. Espere un minuto e intente de nuevo.",
    notSaved: "Sus datos no se guardaron. Intente de nuevo u omita este paso.",
    fix: "Revise las respuestas marcadas.",
  },
};

export const ui: Record<Locale, Ui> = { en, es };
