/**
 * Intro del portafolio (adaptación de InkSplash): se reproduce una vez por sesión.
 * El estado "vista" se aplica con una hoja de estilos adoptada, sin modificar
 * atributos de elementos renderizados por React (evita diferencias de hidratación).
 */
export const INTRO_KEY = "nds-pf-intro";
export const INTRO_SEEN_CSS = "[data-pf-curtain]{display:none!important}[data-pf-hero]{--pf-start:0ms!important}";

type IntroWindow = Window & { __ndsPfSheet?: CSSStyleSheet; __ndsPfIntro?: string };

export function markIntroSeen() {
  const w = window as IntroWindow;
  if (w.__ndsPfSheet || typeof CSSStyleSheet === "undefined") return;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(INTRO_SEEN_CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  w.__ndsPfSheet = sheet;
}

export function introState() {
  return (window as IntroWindow).__ndsPfIntro;
}

export function setIntroState(value: string) {
  (window as IntroWindow).__ndsPfIntro = value;
}

/** Se ejecuta durante el análisis del HTML, antes del primer pintado. */
export const INTRO_SCRIPT = `try{var w=window;if(sessionStorage.getItem(${JSON.stringify(INTRO_KEY)})){if(!w.__ndsPfSheet&&w.CSSStyleSheet){var s=new CSSStyleSheet();s.replaceSync(${JSON.stringify(INTRO_SEEN_CSS)});document.adoptedStyleSheets=document.adoptedStyleSheets.concat(s);w.__ndsPfSheet=s}}else{sessionStorage.setItem(${JSON.stringify(INTRO_KEY)},"1");w.__ndsPfIntro="playing"}}catch(e){}`;
