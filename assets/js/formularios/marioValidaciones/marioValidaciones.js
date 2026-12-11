/**
 * @file formularios/marioValidaciones/marioValidaciones.js
 * Complemento de juego retro de 8 bits que funciona EN PARALELO a la validación.
 * Ver README.md en esta misma carpeta.
 *
 * - Cada campo que pasa a correcto (verde) da una moneda y 100 puntos.
 * - Cada campo que pasa a incorrecto (rojo) quita un corazón, y el aviso
 *   flotante muestra su mensaje de error.
 * - Con 3 corazones perdidos aparece la ventana «¡BOTARATE!» con el error.
 * - Si al pulsar Enviar hay MÁS campos con error que vidas, estalla una bomba
 *   y la partida termina de golpe. El número de errores lo da el evento
 *   "validado" que lanza inscripcion.js.
 *
 * No toca la validación ni la necesita: solo OBSERVA el atributo aria-invalid
 * que ponen los validadores (marcarCampo, en inscripcion.js), con un
 * MutationObserver. Para quitar el juego basta con borrar su <script> del HTML.
 * Sus estilos están en assets/css/marioValidaciones.css.
 *
 * Los gráficos (corazón y moneda) se dibujan con una matriz de píxeles
 * y los sonidos se generan con la Web Audio API: no hay archivos de imagen
 * ni de sonido.
 *
 * Reglas del script:
 * - Todas las funciones se declaran con "function" y tienen nombre.
 * - Las funciones flecha (=>) solo se usan en los eventos.
 * - Las constantes y variables se declaran al principio del script
 *   y al principio de cada función.
 *
 * Es un módulo (se carga con type="module"): funciona siempre en modo estricto.
 */

// ─────────────────────────────────────────────────────────────
//      --- Constantes y variables del script ---
// ─────────────────────────────────────────────────────────────

/**
 * Vidas al empezar la partida.
 * @type {number}
 */
const VIDAS_INICIALES = 3;

/**
 * Puntos por cada campo que pasa a correcto.
 * @type {number}
 */
const PUNTOS_POR_ACIERTO = 100;

/**
 * Milisegundos que se ve el aviso flotante de acierto.
 * @type {number}
 */
const DURACION_AVISO = 1200;

/**
 * Milisegundos que se ve el aviso flotante de fallo.
 * Es más largo porque lleva el mensaje de error y hay que poder leerlo.
 * Si se cambia, cambiar también animation-duration de .juego-aviso.fallo
 * en marioValidaciones.css.
 * @type {number}
 */
const DURACION_AVISO_FALLO = 3000;

/**
 * Milisegundos que arde la mecha de la bomba antes de estallar.
 * @type {number}
 */
const DURACION_MECHA = 1500;

/**
 * Milisegundos que dura la explosión antes de la ventana «¡BOTARATE!».
 * Debe coincidir con animation-duration de .juego-bomba.explota svg en el CSS.
 * @type {number}
 */
const DURACION_EXPLOSION = 900;

/**
 * Palabras de ánimo: se elige una al azar en cada acierto.
 * @type {string[]}
 */
const PALABRAS_EXITO = ["¡BIEN!", "¡GENIAL!", "¡CORRECTO!", "¡CRACK!", "¡PERFECTO!"];

/**
 * Corazón en píxeles: cada letra es un píxel.
 * X = borde, R = relleno, B = brillo, . = transparente.
 * @type {string[]}
 */
const PIXELES_CORAZON = [".XX.XX.", "XBRXRRX", "XRRRRRX", ".XRRRX.", "..XRX..", "...X..."];

/**
 * Moneda en píxeles. X = borde, R = relleno, B = brillo, S = sombra.
 * @type {string[]}
 */
const PIXELES_MONEDA = ["..XXXX..", ".XRRRRX.", "XRBRRRSX", "XRBRRRSX", "XRBRRRSX", "XRBRRRSX", ".XRRRSX.", "..XXXX.."];

/**
 * Bomba en píxeles. X = cuerpo, B = brillo, F = mecha, S = chispa.
 * @type {string[]}
 */
const PIXELES_BOMBA = ["........S.S.", ".........S..", "........F...", ".......F....", "....XXXX....", "..XXXXXXXX..", ".XXBBXXXXXX.", ".XBBXXXXXXX.", "XXBXXXXXXXXX", "XXXXXXXXXXXX", "XXXXXXXXXXXX", ".XXXXXXXXXX.", ".XXXXXXXXXX.", "..XXXXXXXX..", "....XXXX...."];

/**
 * Explosión en píxeles. R = rojo, O = naranja, Y = amarillo, W = blanco.
 * @type {string[]}
 */
const PIXELES_EXPLOSION = ["......R......", "..R...R...R..", "...R.ROR.R...", "....ROOOR....", "..RROOYOORR..", ".ROOOYYYOOOR.", "RROOYYWYYOORR", ".ROOOYYYOOOR.", "..RROOYOORR..", "....ROOOR....", "...R.ROR.R...", "..R...R...R..", "......R......"];

/**
 * Colores de cada letra de las matrices de píxeles.
 * @type {Object<string, Object<string, string>>}
 */
const COLORES = {
    corazon: { X: "#2b0a0a", R: "#e8283c", B: "#ffd0d6" },
    moneda: { X: "#5a3a00", R: "#ffc61a", B: "#fff3a8", S: "#d18b00" },
    bomba: { X: "#1b1b2a", B: "#8a8aa8", F: "#c8a165", S: "#ffd23f" },
    explosion: { R: "#e8283c", O: "#ff8a1f", Y: "#ffd23f", W: "#ffffff" },
};

/**
 * Sonidos: cada nota es [frecuencia en Hz, duración en segundos].
 * Son melodías originales de ondas cuadradas, al estilo de las consolas de 8 bits.
 * @type {Object<string, number[][]>}
 */
const SONIDOS = {
    exito: [
        [1046, 0.06],
        [1568, 0.14],
    ],
    fallo: [
        [220, 0.09],
        [165, 0.16],
    ],
    mecha: [
        [1760, 0.04],
        [0, 0.08],
        [1760, 0.04],
        [0, 0.08],
        [1760, 0.04],
        [0, 0.08],
        [1760, 0.04],
    ],
    finPartida: [
        [523, 0.12],
        [392, 0.12],
        [330, 0.12],
        [262, 0.35],
    ],
};

/**
 * Estado de la partida.
 * @type {number}
 */
let vidas = VIDAS_INICIALES;

/** @type {number} */
let puntos = 0;

/**
 * true mientras se ve la ventana «¡BOTARATE!»: no se suman ni se restan vidas.
 * @type {boolean}
 */
let partidaTerminada = false;

/** @type {boolean} */
let sonidoActivo = true;

/**
 * Temporizadores de la bomba (mecha y explosión). Se guardan para poder
 * pararlos si se pulsa Borrar mientras arde la mecha.
 * @type {number[]}
 */
let temporizadoresBomba = [];

/**
 * Contexto de audio. Se crea la primera vez que suena algo, porque los
 * navegadores no dejan sonar nada hasta que el usuario ha interactuado.
 * @type {AudioContext | null}
 */
let audio = null;

// ─────────────────────────────────────────────────────────────
//      --- Dibujar píxeles ---
// ─────────────────────────────────────────────────────────────

/**
 * Dibuja una matriz de píxeles como una imagen SVG.
 * Cada letra de la matriz es un cuadradito del color que indica la paleta.
 *
 * @param {string[]} filas - Matriz de píxeles (una cadena por fila).
 * @param {Object<string, string>} paleta - Color de cada letra.
 * @param {number} tamano - Tamaño en px de cada píxel.
 * @returns {SVGSVGElement} La imagen, lista para añadir a la página.
 * @example
 * dibujarPixeles(PIXELES_CORAZON, COLORES.corazon, 4); // un corazón de 28 × 24 px
 */
function dibujarPixeles(filas, paleta, tamano) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    let fila;
    let columna;
    let letra;
    let pixel;

    svg.setAttribute("width", filas[0].length * tamano);
    svg.setAttribute("height", filas.length * tamano);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("shape-rendering", "crispEdges");

    for (fila = 0; fila < filas.length; fila++) {
        for (columna = 0; columna < filas[fila].length; columna++) {
            letra = filas[fila][columna];

            if (paleta[letra] !== undefined) {
                pixel = document.createElementNS(svgNS, "rect");
                pixel.setAttribute("x", columna * tamano);
                pixel.setAttribute("y", fila * tamano);
                pixel.setAttribute("width", tamano);
                pixel.setAttribute("height", tamano);
                pixel.setAttribute("fill", paleta[letra]);
                svg.appendChild(pixel);
            }
        }
    }

    return svg;
}

// ─────────────────────────────────────────────────────────────
//      --- Sonido ---
// ─────────────────────────────────────────────────────────────

/**
 * Hace sonar una serie de notas con ondas cuadradas.
 *
 * @param {number[][]} notas - Lista de [frecuencia en Hz, duración en segundos].
 *   Una frecuencia 0 es un silencio.
 * @returns {void}
 */
function sonar(notas) {
    let inicio;
    let i;
    let oscilador;
    let volumen;

    if (!sonidoActivo) {
        return;
    }

    if (audio === null) {
        audio = new AudioContext();
    }

    inicio = audio.currentTime;

    for (i = 0; i < notas.length; i++) {
        oscilador = audio.createOscillator();
        volumen = audio.createGain();

        oscilador.type = "square";
        oscilador.frequency.value = notas[i][0];
        volumen.gain.setValueAtTime(notas[i][0] === 0 ? 0.001 : 0.06, inicio); // 0 Hz = silencio
        volumen.gain.exponentialRampToValueAtTime(0.001, inicio + notas[i][1]);

        oscilador.connect(volumen);
        volumen.connect(audio.destination);
        oscilador.start(inicio);
        oscilador.stop(inicio + notas[i][1]);

        inicio = inicio + notas[i][1];
    }
}

/**
 * Hace sonar una explosión: ruido (valores al azar) que se va apagando.
 * El ruido se crea a mano en un búfer de audio: no hay archivo de sonido.
 *
 * @returns {void}
 */
function sonarExplosion() {
    let muestras;
    let bufer;
    let datos;
    let i;
    let fuente;
    let volumen;

    if (!sonidoActivo) {
        return;
    }

    if (audio === null) {
        audio = new AudioContext();
    }

    muestras = Math.floor(audio.sampleRate * 0.8); // 0,8 segundos
    bufer = audio.createBuffer(1, muestras, audio.sampleRate);
    datos = bufer.getChannelData(0);

    for (i = 0; i < muestras; i++) {
        // ruido al azar entre -1 y 1, cada vez más flojo
        datos[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / muestras, 2);
    }

    fuente = audio.createBufferSource();
    volumen = audio.createGain();
    fuente.buffer = bufer;
    volumen.gain.value = 0.25;
    fuente.connect(volumen);
    volumen.connect(audio.destination);
    fuente.start();
}

/**
 * Activa o desactiva el sonido y actualiza el botón del marcador.
 *
 * @returns {void}
 */
function cambiarSonido() {
    const boton = document.querySelector(".juego-sonido");

    sonidoActivo = !sonidoActivo;
    boton.textContent = sonidoActivo ? "SONIDO: SÍ" : "SONIDO: NO";
    boton.setAttribute("aria-pressed", sonidoActivo ? "true" : "false");
}

// ─────────────────────────────────────────────────────────────
//      --- Marcador: vidas y puntos ---
// ─────────────────────────────────────────────────────────────

/**
 * Crea el marcador fijo de la esquina: corazones, puntos y botón de sonido.
 *
 * @returns {void}
 */
function crearMarcador() {
    const marcador = document.createElement("div");
    const corazones = document.createElement("div");
    const textoPuntos = document.createElement("div");
    const boton = document.createElement("button");
    let i;
    let corazon;

    marcador.className = "juego-marcador";
    corazones.className = "juego-corazones";
    textoPuntos.className = "juego-puntos";
    boton.className = "juego-sonido";
    boton.type = "button";
    boton.textContent = "SONIDO: SÍ";
    boton.setAttribute("aria-pressed", "true");

    for (i = 0; i < VIDAS_INICIALES; i++) {
        corazon = document.createElement("span");
        corazon.className = "juego-corazon";
        corazon.appendChild(dibujarPixeles(PIXELES_CORAZON, COLORES.corazon, 4));
        corazones.appendChild(corazon);
    }

    boton.addEventListener("click", () => {
        cambiarSonido();
    });

    marcador.append(corazones, textoPuntos, boton);
    document.body.appendChild(marcador);
}

/**
 * Pinta los corazones: los perdidos se ven grises.
 *
 * @returns {void}
 */
function pintarVidas() {
    const corazones = document.querySelectorAll(".juego-corazon");
    let i;

    for (i = 0; i < corazones.length; i++) {
        corazones[i].classList.toggle("perdido", i >= vidas);
    }
}

/**
 * Pinta los puntos con seis cifras: 000300.
 *
 * @returns {void}
 */
function pintarPuntos() {
    const textoPuntos = document.querySelector(".juego-puntos");

    textoPuntos.textContent = "PUNTOS " + String(puntos).padStart(6, "0");
}

// ─────────────────────────────────────────────────────────────
//      --- Avisos flotantes ---
// ─────────────────────────────────────────────────────────────

/**
 * Lee el mensaje de error de un campo en <output id="errores">.
 * La validación escribe ahí "id: mensaje" y apunta en data-campo de quién es.
 * Si el mensaje que hay es de otro campo, no se usa.
 *
 * @param {HTMLElement} campo - Campo del que se quiere el mensaje.
 * @returns {string} El mensaje sin el id delante, o "" si no hay mensaje de ese campo.
 * @example
 * // #errores: "telefono: debe tener 9 caracteres"
 * leerMensajeError(telefono); // "debe tener 9 caracteres"
 */
function leerMensajeError(campo) {
    const salida = document.querySelector("#errores");
    const prefijo = campo.id + ": ";

    if (salida === null || salida.dataset.campo !== campo.id) {
        return "";
    }

    if (salida.textContent.startsWith(prefijo)) {
        return salida.textContent.slice(prefijo.length);
    }

    return salida.textContent;
}

/**
 * Muestra un aviso flotante junto a un campo, que sube y se desvanece.
 * - Éxito: moneda que gira y una palabra de ánimo con «+100».
 * - Fallo: corazón, «¡AY! −1» y, debajo, el mensaje de error del campo.
 *
 * El aviso se coloca encima del campo, para no tapar el siguiente, que es
 * donde se va a escribir. Su altura depende del mensaje, así que primero se
 * añade a la página, se mide (offsetHeight) y después se coloca.
 *
 * @param {HTMLElement} campo - Campo junto al que aparece el aviso.
 * @param {boolean} esExito - true para el aviso de éxito; false para el de fallo.
 * @returns {void}
 */
function mostrarAviso(campo, esExito) {
    const caja = campo.getBoundingClientRect();
    const aviso = document.createElement("div");
    const cabecera = document.createElement("div");
    const texto = document.createElement("span");
    const palabra = PALABRAS_EXITO[Math.floor(Math.random() * PALABRAS_EXITO.length)];
    const mensaje = esExito ? "" : leerMensajeError(campo);
    let detalle;

    aviso.className = esExito ? "juego-aviso exito" : "juego-aviso fallo";
    aviso.setAttribute("aria-hidden", "true"); // decorativo: el mensaje real está en #errores
    cabecera.className = "juego-aviso-cabecera";

    if (esExito) {
        cabecera.appendChild(dibujarPixeles(PIXELES_MONEDA, COLORES.moneda, 3));
        texto.innerHTML = palabra + "<br>+" + PUNTOS_POR_ACIERTO;
    } else {
        cabecera.appendChild(dibujarPixeles(PIXELES_CORAZON, COLORES.corazon, 3));
        texto.textContent = "¡AY! −1";
    }

    cabecera.appendChild(texto);
    aviso.appendChild(cabecera);

    if (mensaje !== "") {
        detalle = document.createElement("p");
        detalle.className = "juego-aviso-mensaje";
        detalle.textContent = mensaje;
        aviso.appendChild(detalle);
    }

    document.body.appendChild(aviso);

    // ya está en la página: se puede medir y colocar encima del campo
    aviso.style.left = Math.max(Math.min(caja.left, window.innerWidth - aviso.offsetWidth - 8), 4) + "px";
    aviso.style.top = Math.max(caja.top - aviso.offsetHeight - 34, 4) + "px";

    setTimeout(
        () => {
            aviso.remove();
        },
        esExito ? DURACION_AVISO : DURACION_AVISO_FALLO,
    );
}

// ─────────────────────────────────────────────────────────────
//      --- Ganar y perder ---
// ─────────────────────────────────────────────────────────────

/**
 * Un campo ha pasado a correcto: moneda, sonido y puntos.
 *
 * @param {HTMLElement} campo - Campo correcto.
 * @returns {void}
 */
function ganarPuntos(campo) {
    puntos = puntos + PUNTOS_POR_ACIERTO;
    pintarPuntos();
    mostrarAviso(campo, true);
    sonar(SONIDOS.exito);
}

/**
 * Un campo ha pasado a incorrecto: se pierde una vida.
 * Sin vidas, termina la partida.
 *
 * @param {HTMLElement} campo - Campo incorrecto.
 * @returns {void}
 */
function perderVida(campo) {
    const marcador = document.querySelector(".juego-marcador");

    vidas = vidas - 1;
    pintarVidas();
    mostrarAviso(campo, false);

    // reinicia la animación de temblor del marcador
    marcador.classList.remove("temblor");
    void marcador.offsetWidth;
    marcador.classList.add("temblor");

    if (vidas > 0) {
        sonar(SONIDOS.fallo);
        return;
    }

    terminarPartida(campo, "Te has quedado sin vidas");
}

/**
 * Muestra la ventana «¡BOTARATE!» con el último mensaje de error.
 *
 * @param {HTMLElement} campo - Campo con el que se ha perdido la última vida.
 * @param {string} explicacion - Texto bajo el título: por qué ha terminado.
 * @returns {void}
 * @example
 * terminarPartida(campo, "Te has quedado sin vidas");
 */
function terminarPartida(campo, explicacion) {
    const fondo = document.createElement("div");
    const ventana = document.createElement("div");
    const titulo = document.createElement("p");
    const subtitulo = document.createElement("p");
    const error = document.createElement("p");
    const boton = document.createElement("button");
    const mensaje = document.querySelector("#errores").textContent;

    partidaTerminada = true;
    sonar(SONIDOS.finPartida);

    fondo.className = "juego-fondo";
    ventana.className = "juego-ventana";
    ventana.setAttribute("role", "alertdialog");
    ventana.setAttribute("aria-modal", "true");
    ventana.setAttribute("aria-labelledby", "juego-titulo");
    ventana.setAttribute("aria-describedby", "juego-error");

    titulo.id = "juego-titulo";
    titulo.className = "juego-titulo";
    titulo.textContent = "¡BOTARATE!";

    subtitulo.className = "juego-subtitulo";
    subtitulo.textContent = explicacion;

    error.id = "juego-error";
    error.className = "juego-error";
    error.textContent = mensaje !== "" ? mensaje : campo.id + ": revisa este campo";

    boton.type = "button";
    boton.className = "juego-boton";
    boton.textContent = "▶ OTRA VIDA";

    boton.addEventListener("click", () => {
        volverAJugar(fondo, campo);
    });

    ventana.append(titulo, subtitulo, error, boton);
    fondo.appendChild(ventana);
    document.body.appendChild(fondo);
    boton.focus();
}

/**
 * Cierra la ventana «¡BOTARATE!», devuelve las vidas y lleva el cursor al campo.
 *
 * @param {HTMLElement} fondo - Fondo oscuro que contiene la ventana.
 * @param {HTMLElement} campo - Campo que hay que corregir.
 * @returns {void}
 */
function volverAJugar(fondo, campo) {
    const destino = campo.matches("fieldset") ? campo.querySelector("input") : campo;

    fondo.remove();
    vidas = VIDAS_INICIALES;
    partidaTerminada = false;
    pintarVidas();
    destino.focus();
}

// ─────────────────────────────────────────────────────────────
//      --- La bomba ---
// ─────────────────────────────────────────────────────────────

/**
 * Se ejecuta al recibir el evento "validado" (al pulsar Enviar).
 * Si hay MÁS campos con error que vidas, enciende la bomba.
 * Con los mismos o menos, sigue el juego normal: el primer error
 * se pone en rojo y quita una vida.
 *
 * @param {CustomEvent} evento - Evento "validado" que lanza inscripcion.js.
 *   evento.detail.errores: número de campos con error;
 *   evento.detail.campo: primer campo con error, o null.
 * @returns {void}
 * @example
 * // 5 errores y 3 vidas → ¡BOOM!
 * // 2 errores y 3 vidas → se pierde una vida, como siempre
 */
function comprobarBomba(evento) {
    const errores = evento.detail.errores;
    const campo = evento.detail.campo;

    if (partidaTerminada || campo === null) {
        return; // ya ha terminado, o no hay errores
    }

    if (errores <= vidas) {
        return; // hay vidas para todos los errores
    }

    // se marca ya: así el primer error que pasa a rojo no quita otra vida
    partidaTerminada = true;
    encenderBomba(campo, errores);
}

/**
 * Muestra la bomba con la mecha encendida y, al cabo de DURACION_MECHA,
 * la hace estallar.
 *
 * @param {HTMLElement} campo - Primer campo con error.
 * @param {number} errores - Número de campos con error.
 * @returns {void}
 */
function encenderBomba(campo, errores) {
    const capa = document.createElement("div");
    const texto = document.createElement("p");

    capa.className = "juego-bomba";
    capa.setAttribute("aria-hidden", "true"); // decorativo: la ventana final sí se anuncia
    texto.className = "juego-bomba-texto";
    texto.innerHTML = errores + " ERRORES<br>" + vidas + (vidas === 1 ? " VIDA" : " VIDAS");

    capa.append(dibujarPixeles(PIXELES_BOMBA, COLORES.bomba, 10), texto);
    document.body.appendChild(capa);
    sonar(SONIDOS.mecha);

    temporizadoresBomba.push(
        setTimeout(() => {
            estallarBomba(capa, campo, errores);
        }, DURACION_MECHA),
    );
}

/**
 * Cambia la bomba por la explosión: destello, temblor, ruido y sin vidas.
 * Al terminar la explosión, muestra la ventana «¡BOTARATE!».
 *
 * @param {HTMLElement} capa - Capa de la bomba.
 * @param {HTMLElement} campo - Primer campo con error.
 * @param {number} errores - Número de campos con error.
 * @returns {void}
 */
function estallarBomba(capa, campo, errores) {
    const destello = document.createElement("div");
    const formulario = document.querySelector("#form-inscripcion");
    const vidasQueHabia = vidas;

    capa.replaceChildren(dibujarPixeles(PIXELES_EXPLOSION, COLORES.explosion, 16));
    capa.classList.add("explota");
    destello.className = "juego-destello";
    document.body.appendChild(destello);
    formulario.classList.add("juego-terremoto");
    sonarExplosion();

    vidas = 0;
    pintarVidas();

    temporizadoresBomba.push(
        setTimeout(() => {
            quitarBomba();
            terminarPartida(campo, "¡BOOM! " + errores + " errores y solo " + vidasQueHabia + (vidasQueHabia === 1 ? " vida" : " vidas"));
        }, DURACION_EXPLOSION),
    );
}

/**
 * Quita de la página todo lo de la bomba y para sus temporizadores.
 *
 * @returns {void}
 */
function quitarBomba() {
    const restos = document.querySelectorAll(".juego-bomba, .juego-destello");
    const formulario = document.querySelector("#form-inscripcion");
    let i;

    for (i = 0; i < temporizadoresBomba.length; i++) {
        clearTimeout(temporizadoresBomba[i]);
    }

    for (i = 0; i < restos.length; i++) {
        restos[i].remove();
    }

    temporizadoresBomba = [];
    formulario.classList.remove("juego-terremoto");
}

/**
 * Empieza de cero: vidas, puntos y sin ventana. Se usa al pulsar Borrar.
 *
 * @returns {void}
 */
function reiniciarJuego() {
    const fondo = document.querySelector(".juego-fondo");

    if (fondo !== null) {
        fondo.remove();
    }

    quitarBomba(); // por si se pulsa Borrar con la mecha encendida
    vidas = VIDAS_INICIALES;
    puntos = 0;
    partidaTerminada = false;
    pintarVidas();
    pintarPuntos();
}

// ─────────────────────────────────────────────────────────────
//      --- Observar la validación ---
// ─────────────────────────────────────────────────────────────

/**
 * Recibe los cambios de aria-invalid que ha visto el MutationObserver.
 * Solo cuenta los cambios de verdad: si un campo ya estaba en rojo y sigue
 * en rojo, no se pierde otra vida.
 * - pasa a "false" → ganarPuntos;
 * - pasa a "true"  → perderVida;
 * - se quita (Borrar, campo opcional vacío) → nada.
 *
 * @param {MutationRecord[]} cambios - Cambios observados.
 * @returns {void}
 */
function vigilarCampos(cambios) {
    let i;
    let campo;
    let valorNuevo;

    for (i = 0; i < cambios.length; i++) {
        campo = cambios[i].target;
        valorNuevo = campo.getAttribute("aria-invalid");

        if (partidaTerminada || valorNuevo === cambios[i].oldValue) {
            continue;
        }

        if (valorNuevo === "false") {
            ganarPuntos(campo);
        } else if (valorNuevo === "true") {
            perderVida(campo);
        }
    }
}

/**
 * Prepara el juego: crea el marcador y empieza a observar el formulario.
 *
 * @returns {void}
 */
function iniciarJuego() {
    const formulario = document.querySelector("#form-inscripcion");
    const observador = new MutationObserver((cambios) => {
        vigilarCampos(cambios);
    });

    crearMarcador();
    pintarVidas();
    pintarPuntos();

    observador.observe(formulario, {
        subtree: true, // todos los campos de dentro del formulario
        attributes: true, // cambios de atributos…
        attributeFilter: ["aria-invalid"], // …pero solo de aria-invalid
        attributeOldValue: true, // y recordar el valor anterior
    });

    formulario.addEventListener("reset", () => {
        reiniciarJuego();
    });

    // lo lanza inscripcion.js al pulsar Enviar, con el número de errores
    formulario.addEventListener("validado", (evento) => {
        comprobarBomba(evento);
    });
}

iniciarJuego();
