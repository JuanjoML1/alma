/* =====================================================
   musicos.js  (solo ALMA)
   Una sola página por canción, con capas para cada músico.
   Se carga antes de transponer.js (canciones) y de
   barra_lateral.js (índice).

   EN LA CANCIÓN
     Nota en la letra, en su propia línea (como los acordes):
       <span class="nota javi">Entra aquí</span>
     Para varios:      class="nota javi sanmi"
     Con acordes que haya que transportar:  class="nota javi musicos"
       (en modo cantar 🎤 se oculta, como los acordes)
     Hoja propia encima de la letra:
       <section class="hoja" data-musico="javi"> … </section>
     Sin elegir a nadie (General) no se ve ninguna capa.

   Quién mira se elige en el índice y se recuerda en cada móvil.
   Con …/cancion.html?musico=juanjo se abre con esa capa sin
   cambiar lo elegido (así lo hace jml.html).
   ===================================================== */

// Para añadir a alguien, basta con ponerlo aquí
const MUSICOS = ["Laura", "Mariano", "Roberto", "Sanmi", "Javi", "Juanjo"];

// Los colores de ritmo sobre la letra (bat-1, bat-2…) son de la batería
const MUSICO_BATERIA = "juanjo";

const idMusico = nombre => nombre.toLowerCase();
const CLAVE_MUSICO = "musico@" + location.pathname
    .replace(/\/canciones\/.*$/, "/")
    .replace(/[^/]*$/, "");

function musicoGuardado() {
    try {
        const id = localStorage.getItem(CLAVE_MUSICO);
        return MUSICOS.some(m => idMusico(m) === id) ? id : "";
    } catch (e) {
        return "";
    }
}

function guardarMusico(id) {
    try { localStorage.setItem(CLAVE_MUSICO, id); } catch (e) { /* no persiste */ }
}

/* =====================================================
   1. CANCIÓN: DEJAR SOLO LA CAPA DE QUIEN MIRA
   ===================================================== */

const MUSICO_URL = (new URLSearchParams(location.search).get("musico") || "").toLowerCase();

const MUSICO = document.documentElement.classList.contains("modo-letra")
    ? ""    // el público nunca ve capas
    : document.body.dataset.musico ||
        (MUSICOS.some(m => idMusico(m) === MUSICO_URL) ? MUSICO_URL : musicoGuardado());

if (document.querySelector(".cancion-header")) {
    if (MUSICO) document.body.dataset.musico = MUSICO;

    const esMia = lista => MUSICO !== "" && lista.split(/\s+/).includes(MUSICO);

    document.querySelectorAll(".hoja").forEach(hoja => {
        if (!esMia(hoja.dataset.musico || "")) hoja.remove();
    });

    document.querySelectorAll("pre").forEach(pre => {
        const MARCA = "\uE000";
        pre.querySelectorAll(".nota").forEach(nota => {
            if (!esMia(nota.className)) nota.replaceWith(MARCA);
        });
        if (MUSICO !== MUSICO_BATERIA) {
            pre.querySelectorAll('[class^="bat-"]').forEach(el => {
                if (!el.closest(".nota")) el.replaceWith(...el.childNodes);
            });
        }
        // Las líneas que solo tenían una nota ajena desaparecen enteras
        pre.innerHTML = pre.innerHTML
            .replace(/^[ \t]*\uE000[ \t\uE000]*\n/gm, "")
            .replace(/\uE000/g, "");
    });

    // El salto de línea que sigue a la etiqueta no cuenta (como en <pre>)
    document.querySelectorAll(".hoja .estructura, .hoja .notas").forEach(el => {
        el.innerHTML = el.innerHTML.replace(/^\r?\n/, "").replace(/\s+$/, "");
    });

    /* Qué líneas son "de acordes", además de las que detecta acordes.js:
         - las de todos los músicos: <span class="musicos">…</span>;
         - las que llevan flechas: La -> Sim.
       Las notas personales no lo son nunca: ni se transportan ni se ocultan. */
    const detectar = isChordLine;
    window.isChordLine = linea => {
        if (/class="[^"]*\bmusicos\b/.test(linea)) return true;
        if (/^\s*<span class="nota /.test(linea)) return false;
        return detectar(linea.replace(/&gt;/g, ">"));
    };
}

/* =====================================================
   2. ÍNDICE: SELECTOR (botón y menú lateral)
   ===================================================== */

const menuMusicos = document.getElementById("instrumento-lateral");
const botonMusicos = document.getElementById("btn-instrumento");

if (menuMusicos && botonMusicos) {
    const opciones = [["", "General"], ...MUSICOS.map(m => [idMusico(m), m])].map(([id, nombre]) => {
        const opcion = document.createElement("button");
        opcion.type = "button";
        opcion.className = "btn-indice opcion-musico";
        opcion.textContent = nombre;
        opcion.addEventListener("click", () => {
            guardarMusico(id);
            pintarSelector();
        });
        menuMusicos.appendChild(opcion);
        return { id, nombre, opcion };
    });

    // En el botón: 👥 en general, o las dos primeras letras del nombre
    const pintarSelector = () => {
        const actual = musicoGuardado();
        opciones.forEach(({ id, nombre, opcion }) => {
            opcion.setAttribute("aria-pressed", id === actual ? "true" : "false");
            if (id !== actual) return;
            botonMusicos.textContent = id ? nombre.slice(0, 2) : "👥";
            botonMusicos.title = "Notas de: " + (id ? nombre : "nadie (general)") + ". Pulsa para elegir";
            botonMusicos.setAttribute("aria-label", botonMusicos.title);
        });
    };
    pintarSelector();
    // cambiar_tema.js pone "G" en este botón al cargar: se repinta después
    window.addEventListener("load", pintarSelector);
    window.addEventListener("pageshow", pintarSelector);
}
