/**
 * The small script that picks the look before the page paints, so it never
 * flashes the default first. It also follows the device's light or dark
 * setting when the person turned on "Match my device" (design direction,
 * Dec 19: light is the default, dark is a switch people turn on).
 *
 * Each look has a partner in the other mode, so following the device swaps a
 * light look for its dark partner and back. A colour-wheel look keeps both its
 * light and dark versions. The function is exposed as window.annaApplyLook so
 * the look picker re-runs the same rule after a change, and LookRoute re-runs
 * it after moving to another page. After each change it sets the theme-color
 * meta to the look's top bar colour, so the phone's status bar matches the look.
 *
 * The home page shows Stack Liquid, the first screen, until the person picks a
 * look or turns on Match my device; every other page starts on Stack Glass.
 */
import { CUSTOM_LOOK, CUSTOM_STORAGE_KEY, OLD_VAR_NAMES, OLD_VAR_RE, SAFE_VARS } from "./colourwheel";
import { STACK_DROP_KEY } from "./motion";
import { DEFAULT_LOOK, DEFAULT_STYLE, FIRST_SCREEN_LOOK, FIRST_SCREEN_PATH, DEVICE_STORAGE_KEY, LOOK_IDS, LOOK_PARTNER, LOOK_STORAGE_KEY, LOOKS, STYLE_IDS, STYLE_STORAGE_KEY, DENSITY_STORAGE_KEY } from "./looks";

/** JSON for inside a <script>: escapes the characters that could end the tag or break the line (CodeQL js/bad-code-sanitization). */
const unsafe: Record<string, string> = { "<": "\\u003C", ">": "\\u003E", "/": "\\u002F", "&": "\\u0026", "\u2028": "\\u2028", "\u2029": "\\u2029" };
export const scriptJson = (v: unknown): string => JSON.stringify(v).replace(/[<>/&\u2028\u2029]/g, (c) => unsafe[c]);

export function prePaintScript(): string {
  const dark = LOOK_IDS.filter((id) => LOOKS[id].dark);
  const j = scriptJson;
  return `(function(){var K=${j(LOOK_STORAGE_KEY)},C=${j(CUSTOM_STORAGE_KEY)},D=${j(DEVICE_STORAGE_KEY)},ids=${j(LOOK_IDS)},dark=${j(dark)},pair=${j(LOOK_PARTNER)},re=new RegExp(${j(SAFE_VARS.source)}),S=${j(STYLE_STORAGE_KEY)},styles=${j(STYLE_IDS)},Z=${j(DENSITY_STORAGE_KEY)},old=${j(OLD_VAR_NAMES)},oldRe=new RegExp(${j(OLD_VAR_RE.source)},"g");`
    // A colour-wheel look saved with the old colour names (before Dec 21, 2026) is read with the new ones.
    + `function mig(s){return s.replace(oldRe,function(_,p,n){return p+"--"+old[n]+":"})}`
    + `function q(){try{return window.matchMedia("(prefers-color-scheme: dark)")}catch(e){return null}}`
    + `function first(){try{return window.location.pathname===${j(FIRST_SCREEN_PATH)}}catch(e){return false}}`
    // Design system check 13: the phone's status bar and the browser bar take the look's top bar colour.
    + `function bar(){try{var c=window.getComputedStyle(document.documentElement).getPropertyValue("--header-bg").trim();if(!c)return;var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement("meta");m.setAttribute("name","theme-color");document.head.appendChild(m)}m.setAttribute("content",c)}catch(e){}}`
    + `function apply(){set();bar()}`
    + `function set(){try{var h=document.documentElement,v=localStorage.getItem(K),dev=localStorage.getItem(D)==="1",m=q(),pd=!!(dev&&m&&m.matches),st=localStorage.getItem(S);h.setAttribute("data-style",styles.indexOf(st)>-1?st:${j(DEFAULT_STYLE)});if(localStorage.getItem(Z)==="1")h.setAttribute("data-density","compact");else h.removeAttribute("data-density");`
    + `if(v===${j(CUSTOM_LOOK)}){var c=JSON.parse(localStorage.getItem(C)||"null");if(c&&typeof c.vars==="string"&&re.test(c.vars)){var s=mig(c.vars);if(dev&&(c.dark===true)!==pd&&typeof c.alt==="string"&&re.test(c.alt))s=mig(c.alt);h.setAttribute("data-look",v);h.setAttribute("style",s);return}v=null}`
    + `if(v===null&&!dev&&first())v=${j(FIRST_SCREEN_LOOK)};if(ids.indexOf(v)<0)v=${j(DEFAULT_LOOK)};if(dev&&(dark.indexOf(v)>-1)!==pd)v=pair[v];h.removeAttribute("style");h.setAttribute("data-look",v)}catch(e){}}`
    // Design step 19: the Home stack drops into place once a visit; after that it's simply there.
    + `try{if(window.sessionStorage.getItem(${j(STACK_DROP_KEY)}))document.documentElement.setAttribute("data-stack-played","1")}catch(e){}`
    + `apply();window.annaApplyLook=apply;var m=q();if(m){try{m.addEventListener("change",apply)}catch(e){}}})();`;
}
