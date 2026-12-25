/* =====================================================
   modo_letra.js  (solo ALMA; se carga en el <head>)
   Las canciones abiertas desde letras.html llevan "?letra":
   se ven con el estilo del público (css/modo-letra.css), solo
   con la letra. El resto lo hace alma.js.
   Va en el <head> para que no se vea antes la versión normal.
   ===================================================== */
if (new URLSearchParams(location.search).has("letra")) {
    document.documentElement.classList.add("modo-letra");
}
