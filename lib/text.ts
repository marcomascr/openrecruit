import type { Field } from "./application";
import { heardNames, type Heard } from "./source";
import { links } from "./site";

// Everything an applicant reads while applying, in both languages. The Spanish needs review by a fluent speaker.

export type Locale = "en" | "es";

type Text = {
  path: string;
  /** Where the other language is, named in that language. */
  other: { locale: Locale; label: string };
  apply: {
    title: string;
    description: string;
    heading: string;
    intro: string;
    applied: string;
    signIn: string;
    needHeading: string;
    needs: [term: string, detail: string][];
  };
  form: {
    name: string;
    email: string;
    didYouMean: string;
    emailLocked: string;
    phone: string;
    zip: string;
    checking: string;
    zipUnknown: string;
    zipFailed: string;
    state: string;
    chooseState: string;
    languages: string;
    languageNames: { en: string; es: string };
    licensed: string;
    yes: string;
    no: string;
    noLicense: string;
    licenseNumber: string;
    optional: string;
    years: string;
    yearsHint: string;
    heard: string;
    heardNone: string;
    heardNames: Record<Heard, string>;
    submit: string;
    submitting: string;
    /** The privacy link goes between the two halves. */
    consent: [before: string, link: string, after: string];
  };
  errors: {
    name: string;
    zip: string;
    state: string;
    languages: string;
    licensed: string;
    years: (max: number) => string;
    licenseNumber: string;
    fix: (fields: string) => string;
    fields: Record<Field, string>;
    tooMany: string;
    notSaved: (email: string) => string;
  };
  email: Record<"empty" | "space" | "noAt" | "manyAt" | "noName" | "noDomain" | "noEnding" | "dots" | "format", string>;
  phone: Record<"empty" | "area" | "short" | "country", string>;
  received: {
    title: string;
    heading: string;
    intro: string;
    next: (state: string) => string;
    steps: string;
    opens: (agency: string) => string;
    orientation: string;
    changed: string;
    signIn: string;
  };
  guidance: Record<"state" | "contractor" | "local", (state: string) => string>;
};

const en: Text = {
  path: links.apply,
  other: { locale: "es", label: "Aplicar en español" },
  apply: {
    title: "Apply as a Candidate",
    description: "Apply in one short form. Licensed electricians and people new to the trade are both welcome.",
    heading: "Apply as a candidate.",
    intro: "One short form. No resume needed.",
    applied: "Already applied?",
    signIn: "Sign in to update your information",
    needHeading: "What you’ll need",
    needs: [
      ["Contact details", "Your name, email, phone number, and ZIP code."],
      ["Languages", "Whether you speak English, Spanish, or both."],
      ["State license", "Tell us whether you have one. If you don’t, you can still apply, and we’ll show you where to get it."],
      ["Experience", "How many years you’ve done electrical work, with or without a license. New to the trade? Enter 0."],
    ],
  },
  form: {
    name: "Full name",
    email: "Email",
    didYouMean: "Did you mean",
    emailLocked: "You sign in with this address, so it can’t be changed here.",
    phone: "Phone",
    zip: "ZIP code",
    checking: "Checking…",
    zipUnknown: "We don’t have this ZIP code. Check it, or choose your state below.",
    zipFailed: "We couldn’t look that up. Choose your state below.",
    state: "State",
    chooseState: "Choose your state",
    languages: "Which languages do you speak?",
    languageNames: { en: "English", es: "Spanish" },
    licensed: "Do you have a state electrician license?",
    yes: "Yes",
    no: "No",
    noLicense: "You can still apply. After you submit, we’ll show you where to get licensed.",
    licenseNumber: "License number",
    optional: "(optional)",
    years: "Years of electrical experience",
    yearsHint: "New to the trade? Enter 0.",
    heard: "How did you hear about us?",
    heardNone: "Choose one",
    heardNames,
    submit: "Submit Application",
    submitting: "Submitting…",
    consent: ["By applying, you agree that we may contact you and share these details with electrical contractors who are hiring. See our", "Privacy Policy", "."],
  },
  errors: {
    name: "Enter your full name.",
    zip: "Enter a 5-digit ZIP code.",
    state: "We don’t have this ZIP code. Check it, or choose your state.",
    languages: "Choose at least one language.",
    licensed: "Choose yes or no.",
    years: (max) => `Enter a whole number from 0 to ${max}.`,
    licenseNumber: "Enter 60 characters or fewer.",
    fix: (fields) => `Please fix: ${fields}. If you don’t see a question, refresh the page.`,
    fields: {
      name: "full name",
      email: "email",
      phone: "phone",
      zip: "ZIP code",
      state: "state",
      languages: "languages you speak",
      licensed: "state license",
      licenseNumber: "license number",
      years: "years of experience",
    },
    tooMany: "Too many applications from this connection. Wait a minute and try again.",
    notSaved: (email) => `Your application was not saved. Try again${email && `, or email ${email}`}.`,
  },
  email: {
    empty: "Enter your email address.",
    space: "Remove the space from your email address.",
    noAt: "Add the @ and what follows, like name@example.com.",
    manyAt: "Use only one @ in your email address.",
    noName: "Add the part before the @.",
    noDomain: "Add the part after the @, like gmail.com.",
    noEnding: "Add the ending, like .com.",
    dots: "Remove the extra dot from your email address.",
    format: "Enter an email address like name@example.com.",
  },
  phone: {
    empty: "Enter your phone number.",
    area: "Start with a 3-digit area code.",
    short: "Enter all 10 digits, starting with the area code.",
    country: "Enter the full number, including the country code.",
  },
  received: {
    title: "Application Received",
    heading: "Application received.",
    intro: "Thank you. We’ll contact you by phone or email if there’s a match.",
    next: (state) => `Next: get licensed in ${state}`,
    steps: "See Licensing Steps",
    opens: (agency) => `Opens ${agency}. Requirements and fees are set by the licensing authority, not by us.`,
    orientation: "Start the Free Orientation",
    changed: "Something changed?",
    signIn: "Sign in to update your information",
  },
  guidance: {
    state: (state) => `${state} licenses electricians. The official page explains the experience, exams, and fees involved. Many people start as an apprentice or trainee while they build their hours.`,
    contractor: (state) => `${state} licenses electrical contractors at the state level. Rules for individual electricians can depend on your city or county, so check with your local building department too.`,
    local: (state) => `${state} has no statewide electrician license. Your city or county decides whether you need one, so contact your local building department. The license finder is a good place to start.`,
  },
};

const es: Text = {
  path: links.applySpanish,
  other: { locale: "en", label: "Apply in English" },
  apply: {
    title: "Solicitud para candidatos",
    description: "Presente su solicitud con un formulario corto. Aceptamos electricistas con licencia y personas nuevas en el oficio.",
    heading: "Presente su solicitud.",
    intro: "Un formulario corto. No necesita currículum.",
    applied: "¿Ya presentó su solicitud?",
    signIn: "Inicie sesión para actualizar sus datos (en inglés)",
    needHeading: "Lo que necesita",
    needs: [
      ["Datos de contacto", "Su nombre, correo electrónico, teléfono y código postal."],
      ["Idiomas", "Si habla inglés, español o ambos."],
      ["Licencia estatal", "Díganos si tiene una. Si no la tiene, igual puede presentar su solicitud y le mostraremos dónde obtenerla."],
      ["Experiencia", "Cuántos años ha trabajado en electricidad, con o sin licencia. ¿Es nuevo en el oficio? Escriba 0."],
    ],
  },
  form: {
    name: "Nombre completo",
    email: "Correo electrónico",
    didYouMean: "¿Quiso decir",
    emailLocked: "Usa este correo para iniciar sesión, así que no se puede cambiar aquí.",
    phone: "Teléfono",
    zip: "Código postal (ZIP)",
    checking: "Buscando…",
    zipUnknown: "No encontramos este código postal. Revíselo o elija su estado abajo.",
    zipFailed: "No pudimos buscarlo. Elija su estado abajo.",
    state: "Estado",
    chooseState: "Elija su estado",
    languages: "¿Qué idiomas habla?",
    languageNames: { en: "Inglés", es: "Español" },
    licensed: "¿Tiene licencia estatal de electricista?",
    yes: "Sí",
    no: "No",
    noLicense: "Igual puede presentar su solicitud. Después de enviarla, le mostraremos dónde obtener la licencia.",
    licenseNumber: "Número de licencia",
    optional: "(opcional)",
    years: "Años de experiencia eléctrica",
    yearsHint: "¿Es nuevo en el oficio? Escriba 0.",
    heard: "¿Cómo se enteró de nosotros?",
    heardNone: "Elija una opción",
    heardNames: { indeed: "Indeed", ziprecruiter: "ZipRecruiter", facebook: "Facebook", friend: "Amigo o compañero de trabajo", school: "Escuela", flyer: "Volante", other: "Otro" },
    submit: "Enviar solicitud",
    submitting: "Enviando…",
    consent: [
      "Al enviar su solicitud, usted acepta que podamos comunicarnos con usted y compartir estos datos con contratistas eléctricos que están contratando. Consulte nuestra",
      "Política de Privacidad",
      " (en inglés).",
    ],
  },
  errors: {
    name: "Escriba su nombre completo.",
    zip: "Escriba un código postal de 5 dígitos.",
    state: "No encontramos este código postal. Revíselo o elija su estado.",
    languages: "Elija al menos un idioma.",
    licensed: "Elija sí o no.",
    years: (max) => `Escriba un número entero de 0 a ${max}.`,
    licenseNumber: "Escriba 60 caracteres o menos.",
    fix: (fields) => `Por favor corrija: ${fields}. Si no ve alguna pregunta, actualice la página.`,
    fields: {
      name: "nombre completo",
      email: "correo electrónico",
      phone: "teléfono",
      zip: "código postal",
      state: "estado",
      languages: "idiomas que habla",
      licensed: "licencia estatal",
      licenseNumber: "número de licencia",
      years: "años de experiencia",
    },
    tooMany: "Se enviaron demasiadas solicitudes desde esta conexión. Espere un minuto e intente de nuevo.",
    notSaved: (email) => `Su solicitud no se guardó. Intente de nuevo${email && ` o escriba a ${email}`}.`,
  },
  email: {
    empty: "Escriba su correo electrónico.",
    space: "Quite el espacio de su correo electrónico.",
    noAt: "Agregue la @ y lo que sigue, como nombre@example.com.",
    manyAt: "Use solo una @ en su correo electrónico.",
    noName: "Agregue la parte antes de la @.",
    noDomain: "Agregue la parte después de la @, como gmail.com.",
    noEnding: "Agregue la terminación, como .com.",
    dots: "Quite el punto de más de su correo electrónico.",
    format: "Escriba un correo electrónico como nombre@example.com.",
  },
  phone: {
    empty: "Escriba su número de teléfono.",
    area: "Empiece con un código de área de 3 dígitos.",
    short: "Escriba los 10 dígitos, empezando con el código de área.",
    country: "Escriba el número completo, con el código de país.",
  },
  received: {
    title: "Solicitud recibida",
    heading: "Solicitud recibida.",
    intro: "Gracias. Nos comunicaremos con usted por teléfono o correo electrónico si hay una oportunidad para usted.",
    next: (state) => `Siguiente paso: obtenga su licencia en ${state}`,
    steps: "Ver los pasos",
    // Agency names stay in English, because that is what their pages say.
    opens: (agency) => `Abre el sitio de ${agency.replace(/^the /, "")}, que puede estar en inglés. Los requisitos y costos los fija la autoridad que otorga las licencias, no nosotros.`,
    orientation: "Empezar la orientación gratis",
    changed: "¿Cambió algo?",
    signIn: "Inicie sesión para actualizar sus datos (en inglés)",
  },
  guidance: {
    state: (state) => `${state} otorga licencias a electricistas. La página oficial explica la experiencia, los exámenes y los costos. Muchas personas empiezan como aprendices mientras acumulan sus horas.`,
    contractor: (state) => `${state} otorga licencias estatales a contratistas eléctricos. Las reglas para cada electricista pueden depender de su ciudad o condado, así que consulte también con el departamento de construcción local.`,
    local: (state) => `${state} no tiene una licencia estatal de electricista. Su ciudad o condado decide si necesita una, así que comuníquese con el departamento de construcción local. El buscador de licencias es un buen punto de partida.`,
  },
};

export const text: Record<Locale, Text> = { en, es };
