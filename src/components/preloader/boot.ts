export const PRELOADER_CLASS = 'ng-preload'
export const PRELOADER_KEY = 'cambio-preloader'

/**
 * Pokreće se u <head> pre prvog crtanja: uvodni ekran se uključuje samo pri prvom otvaranju sajta u
 * ovoj kartici (sessionStorage) i ne uključuje se uz "smanji pokrete" ili bez JavaScript-a.
 * Rezerva: posle 9 sekundi klasa se uklanja i ako React ne stigne da se pokrene.
 */
export const preloaderBootScript = `(function(){try{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(sessionStorage.getItem('${PRELOADER_KEY}'))return;var d=document.documentElement;d.classList.add('${PRELOADER_CLASS}');setTimeout(function(){d.classList.remove('${PRELOADER_CLASS}')},9000)}catch(e){}})()`
