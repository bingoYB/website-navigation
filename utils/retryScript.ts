/**
 * Runs in <head>. Without one of its scripts a page looks finished but reacts
 * to nothing, and without a stylesheet it falls apart. Both happen on a poor
 * connection, and for a moment while a new version is being published. Fetch
 * the missing files again, past the browser's cache, then reload the page: at
 * most three times per tab.
 */
export const retryScript = `(()=>{
const own=/\\/_next\\/static\\/.+\\.(js|css)$/,failed=new Set;
const add=url=>{if(own.test(url))failed.add(url)};
const note=e=>add(e.target.src||e.target.href);
let left=20;
const check=async()=>{
for(const url of failed)try{if((await fetch(url,{cache:"reload"})).ok)failed.delete(url)}catch{}
if(failed.size){if(left--)setTimeout(check,3e3);return}
try{const n=Number(sessionStorage.retries)||0;if(n<3){sessionStorage.retries=n+1;location.reload()}}catch{}
};
addEventListener("error",note,true);
addEventListener("load",()=>{
removeEventListener("error",note,true);
for(const r of performance.getEntriesByType("resource"))if(r.responseStatus>399)add(r.name);
if(failed.size)check()
})
})()`;
