/** sessionStorage key: the splash already played in this session (Revisi 1 §2). */
export const SPLASH_KEY = "pelita:splash";

/**
 * Inline script in <head>, run before the first paint: marks <html> so CSS
 * hides the server-rendered splash when this session already saw it, or when
 * the pelita-splash=mati cookie turns it off (end-to-end tests).
 */
export const SPLASH_SKIP_SCRIPT =
  `try{if(sessionStorage.getItem("${SPLASH_KEY}")||document.cookie.indexOf("pelita-splash=mati")>=0)` +
  `document.documentElement.dataset.splash="skip"}catch(e){}`;
