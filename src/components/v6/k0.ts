/**
 * NEXO-V6-P1-R2 · Pose K0 del ratón, fuente única.
 *
 * `k0Pose` es autocontenida (sin referencias externas) porque se usa dos veces:
 *  1. Serializada en un <script> en línea que se ejecuta al analizar el HTML, antes
 *     de la primera pintura, para colocar el <img> servido en el HTML en su K0.
 *  2. Importada por el controlador cliente (`v6-motion.tsx`) como parada K0.
 * Así la pose previa a la hidratación y la del controlador son la misma cuenta.
 */

/** Natural size of /images/v6/nexo-v6-mouse-premium.webp (horizontal cut-out). */
export const PRODUCT_SRC = "/images/v6/nexo-v6-mouse-premium.webp";
export const PRODUCT_W = 1000;
export const PRODUCT_H = 576;
export const PRODUCT_ASPECT = PRODUCT_H / PRODUCT_W;

export type K0 = { desktop: boolean; x: number; y: number; w: number; r: number };

/** K0 in document coordinates (x, y = centre of the product; w = visual width). */
export function k0Pose(aspect: number): K0 | null {
  const root = document.querySelector("[data-v6-root]");
  const stage = root ? root.querySelector("[data-v6-stage]") : null;
  if (!stage) return null;
  const box = stage.getBoundingClientRect();
  if (box.height < 40) return null;
  const rad = function (deg: number) {
    return (Math.abs(deg) * Math.PI) / 180;
  };
  const bw = function (deg: number) {
    return Math.cos(rad(deg)) + aspect * Math.sin(rad(deg));
  };
  const bh = function (deg: number) {
    return aspect * Math.cos(rad(deg)) + Math.sin(rad(deg));
  };
  const top = box.top + window.scrollY;
  if (window.matchMedia("(min-width: 1024px)").matches) {
    // Rotated box fills up to 92% of the stage width / 80% of its height.
    const w0 = Math.min((box.width * 0.92) / bw(14), (box.height * 0.8) / bh(14), 600);
    return { desktop: true, x: box.left + box.width / 2, y: top + box.height / 2, w: w0, r: -14 };
  }
  // Below 1024px: right-aligned in the reserved stage, 30px from its edge.
  const w = Math.min((box.height * 0.9) / bh(12), (box.width * 0.62) / bw(12), 320);
  return { desktop: false, x: box.left + box.width - (w * bw(12)) / 2 - 30, y: top + box.height / 2, w: w, r: -12 };
}

/**
 * Inline boot script. Runs while the HTML is parsed (after the hero, so the stage
 * exists) and places the server-rendered product at K0 through a constructable
 * stylesheet: no DOM attribute changes, so hydration sees the exact server markup.
 * It keeps K0 in sync with font swaps and resizes until the controller takes over
 * (window.__v6K0.done), and shows the product only once the web fonts have settled,
 * so a late font swap cannot nudge a product already on screen. It only rewrites the
 * sheet when the rule changes and never hides the product again once shown, so font
 * events that a rewrite may trigger (WebKit re-checks failed local() fallbacks on
 * restyle) cannot feed back into another rewrite. Without support it does nothing
 * and the controller shows the product at hydration, as in R1.
 */
export function productBootScript(): string {
  return `(function(){try{
var w=window,d=document,f=d.fonts;
if(!w.matchMedia||w.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
if(typeof CSSStyleSheet!=="function"||!("adoptedStyleSheets" in d)||!CSSStyleSheet.prototype.replaceSync)return;
var A=${PRODUCT_ASPECT};var pose=(${k0Pose.toString()});
var sheet=new CSSStyleSheet();d.adoptedStyleSheets=d.adoptedStyleSheets.concat([sheet]);
var state={done:false,sheet:sheet,update:null},last="",settled=!f,frame=0;
function up(){if(state.done)return;var p=pose(A),css="";
if(p){if(!settled&&f.status==="loaded")settled=true;
var y=p.y-w.scrollY,s=p.w,h=s*A;
if(p.desktop){var t=Math.abs(p.r)*Math.PI/180;y=Math.max(y,72+s*(A*Math.cos(t)+Math.sin(t))/2);}
css="[data-v6-product][data-v6-product]{visibility:"+(settled?"visible":"hidden")+";width:"+s.toFixed(1)+"px;height:"+h.toFixed(1)+"px;transform:translate3d("+(p.x-s/2).toFixed(1)+"px,"+(y-h/2).toFixed(1)+"px,0) rotate("+p.r+"deg)}";}
if(css!==last){last=css;sheet.replaceSync(css);}}
function later(){if(!frame)frame=w.requestAnimationFrame(function(){frame=0;up();});}
state.update=up;w.__v6K0=state;up();
if(f){if(f.ready)f.ready.then(function(){settled=true;later();});if(f.addEventListener)f.addEventListener("loadingdone",later);}
w.addEventListener("resize",up);w.addEventListener("scroll",up,{passive:true});
}catch(e){}})();`;
}
