/**
 * Runs before first paint so a stored theme never flashes the wrong palette.
 * A plain module, not a client one: the layout needs the string itself.
 */
export const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
