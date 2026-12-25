/* =====================================================
   alma.js
   Lo que ALMA hace distinto de acordes / cantoralNSB.
   Se carga el ÚLTIMO: así los demás .js son copias idénticas
   de los otros cancioneros y se pueden sincronizar sin más.
   Vale para index.html, jml.html y las canciones.
   ===================================================== */

const MODO_LETRA = document.documentElement.classList.contains("modo-letra");

/* =====================================================
   1. ACORDES: VISIBLES DE ENTRADA
   =====================================================
   ALMA es para tocar: la primera vez se ven los acordes (🎸).
   Después manda lo que se elija con el botón del índice.
   En modo letra se ocultan siempre, sin tocar esa preferencia. */

if (MODO_LETRA) {
    window.leerPreferencia = nombre => nombre === "mostrarAcordes" ? "0" : null;
} else {
    try {
        if (localStorage.getItem(clavePreferencia("mostrarAcordes")) === null) {
            guardarPreferencia("mostrarAcordes", "1");
        }
    } catch (e) { /* sin localStorage */ }
}

/* ALMA no tiene selector guitarra/ukelele: se ignora el que se haya elegido
   en los otros cancioneros, para que nadie vea las canciones en -5 sin querer. */
if (typeof leerPreferencia === "function") {
    const leerGuardada = leerPreferencia;
    window.leerPreferencia = nombre => nombre === "instrumento" ? null : leerGuardada(nombre);
}

/* =====================================================
   2. "VOLVER" A SU ÍNDICE
   =====================================================
   transponer.js vuelve siempre a index.html. Aquí se vuelve a letras.html
   (público), a jml.html (si se abrió desde allí) o al índice. */

const botonVolver = document.getElementById("back-button");
if (botonVolver) {
    const desdeJml = Boolean(document.body.dataset.indice) || MUSICO_URL !== "";
    const indice = new URL("../../" +
        (MODO_LETRA ? "letras.html" : desdeJml ? "jml.html" : "index.html"), location.href);
    botonVolver.onclick = () => {
        let desdeIndice = false;
        try {
            const ref = new URL(document.referrer);
            desdeIndice = ref.origin === indice.origin &&
                (ref.pathname === indice.pathname ||
                    ref.pathname === indice.pathname.replace(/index\.html$/, ""));
        } catch (e) { /* sin referrer */ }
        if (desdeIndice && history.length > 1) history.back();
        else location.href = indice.href;
    };
}

/* =====================================================
   3. FICHA: SIN FILAS VACÍAS
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".cancion-info tr").forEach(fila => {
        const dato = fila.querySelector("td");
        if (dato && ["", "-"].includes(dato.textContent.trim())) fila.remove();
    });
});

/* =====================================================
   4. HOJA DE CADA MÚSICO
   =====================================================
   Estructura y notas van en dos columnas emparejadas línea a línea, así
   que llevan las dos el mismo tamaño de letra: el que cabe a lo ancho. */

const LETRA_MIN_HOJA = 6;    // px

function ajustarHojas() {
    document.querySelectorAll(".hoja-columnas").forEach(hoja => {
        const columnas = Array.from(hoja.children);
        const caracteres = columnas
            .map(c => Math.max(0, ...c.textContent.split("\n").map(l => l.trimEnd().length)))
            .reduce((a, b) => a + b, 0);
        if (!caracteres) return;
        const hueco = parseFloat(getComputedStyle(hoja).columnGap) || 0;
        const maximo = window.matchMedia("(max-width: 768px)").matches ? LETRA_MAX_MOVIL : LETRA_MAX_PC;
        hoja.style.fontSize = Math.min(maximo, Math.max(LETRA_MIN_HOJA,
            tamañoParaAncho(hoja.clientWidth - hueco, caracteres, columnas[0]))) + "px";
    });
}

if (document.querySelector(".hoja-columnas")) {
    const ajustarCanciones = ajustarLetra;
    window.ajustarLetra = () => {
        ajustarCanciones();
        ajustarHojas();
    };
    programarAjuste();
}

// Zoom de los dibujos de ritmos: se añade solo, detrás del último
const ultimosRitmos = Array.from(document.querySelectorAll(".hoja .ritmos")).pop();
if (ultimosRitmos) {
    const zoom = document.createElement("div");
    zoom.className = "control-zoom";
    zoom.innerHTML = '<label>Zoom: <input type="range" min="0.2" max="1" step="0.05" value="1"></label>';
    zoom.querySelector("input").addEventListener("input", e =>
        document.documentElement.style.setProperty("--zoom-ritmos", e.target.value));
    ultimosRitmos.after(zoom);
}

// Aviso junto al tempo: de quién son las notas que se ven
document.addEventListener("DOMContentLoaded", () => {
    const cabecera = document.querySelector(".cancion-header .tono");
    const nombre = typeof MUSICO === "string" && MUSICOS.find(m => idMusico(m) === MUSICO);
    if (!cabecera || !nombre) return;
    const aviso = document.createElement("span");
    aviso.className = "aviso-musico";
    aviso.textContent = nombre;
    aviso.title = "Notas de " + nombre + ". Se cambia en el índice.";
    cabecera.appendChild(aviso);
});

/* =====================================================
   5. MODO LETRA (público)
   =====================================================
   Se ejecuta después de que cambiar_tema.js quite los acordes: limpia
   los huecos que dejan y pone el autor de las versiones bajo el título. */

if (MODO_LETRA) {
    document.addEventListener("DOMContentLoaded", () => {
        const bloque = '<span class="(?:estribillo|puente|solo)">';
        document.querySelectorAll("pre").forEach(pre => {
            pre.innerHTML = pre.innerHTML
                .replace(new RegExp(bloque + "\\s*</span>", "g"), "\n\n")   // solos sin letra
                .replace(new RegExp("\\s*(" + bloque + ")\\s*", "g"), "$1")
                .replace(/\s*<\/span>\s*/g, "</span>")
                .replace(/[ \t]+$/gm, "")
                .replace(/ {2,}/g, " ")
                .replace(/\n{3,}/g, "\n\n")
                .trim();
        });

        const autor = document.querySelector('.cancion-info [data-md="autor"]')?.textContent;
        if (autor && autor !== "ALMA ARA") {
            const linea = document.createElement("p");
            linea.className = "autor";
            linea.textContent = autor;
            document.querySelector(".cancion-header .titulo").after(linea);
        }
        document.body.classList.add("letra-lista");
    });
}

/* =====================================================
   6. ÍNDICES: LA POSICIÓN DE CADA UNO POR SEPARADO
   =====================================================
   buscador.js guarda la posición por carpeta, y aquí hay dos índices en
   la misma (index.html y jml.html): si la guardada es del otro, se
   descarta. */

if (typeof CLAVE_INDICE !== "undefined") {
    const pagina = location.pathname.split("/").pop() || "index.html";
    const descartarSiEsDeOtro = () => {
        try {
            if (sessionStorage.getItem(CLAVE_INDICE + ":pagina") !== pagina) {
                sessionStorage.removeItem(CLAVE_INDICE);
            }
        } catch (e) { /* sin sessionStorage */ }
    };
    descartarSiEsDeOtro();
    window.addEventListener("pageshow", e => { if (e.persisted) descartarSiEsDeOtro(); }, true);
    window.addEventListener("pagehide", () => {
        try { sessionStorage.setItem(CLAVE_INDICE + ":pagina", pagina); } catch (e) { /* nada */ }
    });
}
