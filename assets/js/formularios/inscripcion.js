/**
 * @file formularios/tutorial/inscripcion.js
 * Validación del formulario de inscripción: #nombre, #apellidos, #telefono y #cp.
 * Une en un solo script lo que antes estaba en validarNombre.js,
 * validarTelefono.js y validarCp.js.
 *
 * - Muestra UN solo error (el primero) en <output id="errores">.
 * - Marca cada campo validado con aria-invalid="true" (error) o "false" (correcto).
 *   El color de fondo (rojo o verde claro) lo pone formularios.css.
 * - Se valida al enviar (submit) y al salir de cada campo (focusout).
 * - En el HTML, cada campo lleva una clase según su TIPO de validación:
 *   nombre y apellidos → class="validar-texto"
 *   teléfono           → class="validar-telefono"
 *   código postal      → class="validar-cp"
 *
 * Reglas del script:
 * - Todas las funciones se declaran con "function" y tienen nombre.
 * - Las funciones flecha (=>) solo se usan en los eventos.
 * - Las constantes y variables se declaran al principio del script
 *   y al principio de cada función.
 */

// ─────────────────────────────────────────────────────────────
//      --- Constantes y variables del script ---
// ─────────────────────────────────────────────────────────────

/**
 * Letras (con tildes, diéresis, ñ y ç), espacios, guiones y apóstrofos.
 * @type {RegExp}
 */
const PATRON_LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚàèòÀÈÒïÏüÜñÑçÇ' -]+$/;

/**
 * 9 dígitos; el primero es 6, 7, 8 o 9.
 * - ^      → empieza aquí: nada antes.
 * - [6789] → el primer carácter es un 6, un 7, un 8 o un 9.
 * - \d{8}  → después, exactamente 8 dígitos (\d = un dígito del 0 al 9).
 * - $      → termina aquí: nada después. En total, 9 dígitos.
 *
 * Ojo: el HTML tiene maxlength="9". Si el usuario pega "612 345 678",
 * el navegador lo corta a "612 345 6" ANTES de que se ejecute este código,
 * y el patrón falla en el espacio.
 * @type {RegExp}
 */
const PATRON_TELEFONO = /^[6789]\d{8}$/;

/**
 * 5 dígitos; los dos primeros son una provincia: de 01 a 52.
 * - ^                           → empieza aquí: nada antes.
 * - (0[1-9]|[1-4][0-9]|5[0-2])  → la provincia: 01-09, 10-49 o 50-52.
 *                                  La barra | significa «o».
 * - [0-9]{3}                    → después, exactamente 3 dígitos.
 * - $                           → termina aquí: nada después. En total, 5 dígitos.
 *
 * Ojo: en el HTML el campo es type="text" con inputmode="numeric", NO type="number".
 * Un number perdería el cero inicial: "08001" se convertiría en 8001.
 * @type {RegExp}
 */
const PATRON_CP = /^(0[1-9]|[1-4][0-9]|5[0-2])[0-9]{3}$/;

/**
 * Tabla que une cada clase del HTML con la función que la valida.
 * La función va SIN paréntesis: se guarda, no se ejecuta.
 * Se puede nombrar aquí aunque esté escrita más abajo: las funciones
 * declaradas con "function" existen desde que empieza el script (hoisting).
 *
 * Para validar un campo nuevo: se escribe su función, se añade aquí una fila
 * con su clase y se pone esa clase al campo en el HTML.
 * @type {{clase: string, validar: function(HTMLInputElement): string}[]}
 */
const VALIDACIONES = [
    { clase: ".validar-texto", validar: validarTexto }, // #nombre, #apellidos
    { clase: ".validar-telefono", validar: validarTelefono }, // #telefono
    { clase: ".validar-cp", validar: validarCp }, // #cp
];

/**
 * Bandera: vale true mientras el script mueve el cursor a un campo con error.
 * Sirve para que el "focusout" que provoca ese movimiento no borre el mensaje.
 * @type {boolean}
 */
let enfocandoPorError = false;

// ─────────────────────────────────────────────────────────────
//      --- Funciones auxiliares ---
// ─────────────────────────────────────────────────────────────

/**
 * Lee el texto escrito en un campo, sin espacios al principio ni al final.
 * El campo no se modifica: solo se devuelve una copia recortada.
 *
 * @param {HTMLInputElement} campo - Campo del formulario.
 * @returns {string} El valor del campo sin espacios en los extremos.
 * @example
 * // campo.value = "   ana "
 * leer(campo); // "ana"
 */
function leer(campo) {
    return campo.value.trim();
}

/**
 * Indica si un texto está vacío.
 *
 * @param {string} texto - Texto que se comprueba.
 * @returns {boolean} true si el texto es "".
 * @example
 * estaVacio("");    // true
 * estaVacio("ana"); // false
 */
function estaVacio(texto) {
    return texto === "";
}

/**
 * Indica si la longitud de un texto está entre un mínimo y un máximo (ambos incluidos).
 *
 * @param {string} texto - Texto que se comprueba.
 * @param {number} minimo - Número mínimo de caracteres.
 * @param {number} maximo - Número máximo de caracteres.
 * @returns {boolean} true si la longitud está dentro de los límites.
 * @example
 * longitudCorrecta("ana", 2, 50); // true
 * longitudCorrecta("a", 2, 50);   // false
 */
function longitudCorrecta(texto, minimo, maximo) {
    return texto.length >= minimo && texto.length <= maximo;
}

/**
 * Indica si un campo tiene alguna función de validación en la tabla VALIDACIONES.
 * Un campo puede llevar una clase "validar-…" que todavía no tiene función
 * (por ejemplo, #dni con "validar-dni"): ese campo no se valida ni se colorea.
 *
 * @param {Element} campo - Elemento del formulario.
 * @returns {boolean} true si alguna clase del campo está en VALIDACIONES.
 * @example
 * tieneValidacion(document.querySelector("#telefono")); // true
 * tieneValidacion(document.querySelector("#dni"));    // false
 */
function tieneValidacion(campo) {
    let i;

    for (i = 0; i < VALIDACIONES.length; i++) {
        if (campo.matches(VALIDACIONES[i].clase)) {
            return true;
        }
    }

    return false;
}

// ─────────────────────────────────────────────────────────────
//      --- Funciones de validación ---
//      Una por tipo de campo. Devuelven el mensaje de error, o "" si es correcto.
// ─────────────────────────────────────────────────────────────

/**
 * Valida un campo de texto de tipo nombre o apellidos (class="validar-texto").
 *
 * Los límites de longitud se leen de los atributos minlength y maxlength del HTML.
 * Si el atributo no existe, campo.minLength y campo.maxLength valen -1;
 * en ese caso se usa 0 como mínimo e Infinity como máximo.
 *
 * Comprueba, en este orden:
 * 1. que no esté vacío;
 * 2. que la longitud esté entre minlength y maxlength;
 * 3. que solo tenga letras, espacios, guiones y apóstrofos.
 *
 * @param {HTMLInputElement} campo - Campo #nombre o #apellidos.
 * @returns {string} El mensaje del primer error, o "" si el campo es correcto.
 * @example
 * // <input id="nombre" minlength="2" maxlength="50">
 * // campo.value = "   ana "
 * validarTexto(campo); // ""
 * // campo.value = "Ana3"
 * validarTexto(campo); // "solo puede tener letras, espacios, guiones y apóstrofos"
 */
function validarTexto(campo) {
    const texto = leer(campo);
    const minimo = campo.minLength > 0 ? campo.minLength : 0;
    const maximo = campo.maxLength > 0 ? campo.maxLength : Infinity;

    if (estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (!longitudCorrecta(texto, minimo, maximo)) {
        return "debe tener entre " + minimo + " y " + maximo + " caracteres";
    }

    if (!PATRON_LETRAS.test(texto)) {
        return "solo puede tener letras, espacios, guiones y apóstrofos";
    }

    return "";
}

/**
 * Valida un número de teléfono español sin prefijo ni espacios (class="validar-telefono").
 *
 * Comprueba, en este orden:
 * 1. que no esté vacío;
 * 2. que sean 9 dígitos y el primero sea 6, 7, 8 o 9.
 *
 * La longitud la controla el patrón ({8} después del primer dígito):
 * a diferencia de validarTexto, esta función no lee maxlength.
 *
 * @param {HTMLInputElement} campo - Campo #telefono.
 * @returns {string} El mensaje del primer error, o "" si el campo es correcto.
 * @example
 * // campo.value = "612345678"
 * validarTelefono(campo); // ""
 * // campo.value = "512345678"
 * validarTelefono(campo); // "debe tener 9 dígitos y empezar por 6, 7, 8 o 9"
 */
function validarTelefono(campo) {
    const texto = leer(campo);

    if (estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (!PATRON_TELEFONO.test(texto)) {
        return "debe tener 9 dígitos y empezar por 6, 7, 8 o 9";
    }

    return "";
}

/**
 * Valida un código postal español (class="validar-cp").
 *
 * Comprueba, en este orden:
 * 1. que no esté vacío;
 * 2. que sean 5 dígitos y los dos primeros estén entre 01 y 52.
 *
 * La longitud la controla el patrón: esta función no lee maxlength.
 *
 * @param {HTMLInputElement} campo - Campo #cp.
 * @returns {string} El mensaje del primer error, o "" si el campo es correcto.
 * @example
 * // campo.value = "28001"
 * validarCp(campo); // ""
 * // campo.value = "53001"
 * validarCp(campo); // "debe tener 5 dígitos y empezar por 01 a 52"
 */
function validarCp(campo) {
    const texto = leer(campo);

    if (estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (!PATRON_CP.test(texto)) {
        return "debe tener 5 dígitos y empezar por 01 a 52";
    }

    return "";
}

// ─────────────────────────────────────────────────────────────
//      --- Buscar errores ---
// ─────────────────────────────────────────────────────────────

/**
 * Devuelve el primer error de UN campo.
 * Recorre la tabla VALIDACIONES y ejecuta la función de cada clase que tenga el campo.
 *
 * @param {HTMLInputElement} campo - Campo que se valida.
 * @returns {string} El mensaje del primer error, o "" si no tiene ninguno.
 */
function errorDeCampo(campo) {
    let i;
    let validacion;
    let mensaje;

    for (i = 0; i < VALIDACIONES.length; i++) {
        validacion = VALIDACIONES[i];

        if (campo.matches(validacion.clase)) {
            mensaje = validacion.validar(campo);

            if (mensaje !== "") {
                return mensaje;
            }
        }
    }

    return "";
}

/**
 * Recorre los campos del formulario en el orden de la página
 * y devuelve el primero que tiene error.
 * Cada campo que comprueba queda marcado en verde o en rojo (marcarCampo).
 * Los campos que hay después del primer error no se comprueban ni se marcan.
 *
 * @param {HTMLFormElement} formulario - Formulario que se valida.
 * @returns {{campo: HTMLInputElement, mensaje: string} | null}
 *   El campo con error y su mensaje, o null si no hay ningún error.
 */
function buscarPrimerError(formulario) {
    const campos = formulario.querySelectorAll('[class*="validar-"]');
    let i;
    let mensaje;

    for (i = 0; i < campos.length; i++) {
        if (!tieneValidacion(campos[i])) {
            continue; // sin función de validación: se salta
        }

        mensaje = errorDeCampo(campos[i]);
        marcarCampo(campos[i], mensaje);

        if (mensaje !== "") {
            return { campo: campos[i], mensaje: mensaje };
        }
    }

    return null;
}

// ─────────────────────────────────────────────────────────────
//      --- Mostrar y borrar el error en la <output> ---
// ─────────────────────────────────────────────────────────────

/**
 * Escribe el mensaje de error en #errores, precedido del id del campo,
 * y apunta en data-campo de qué campo es.
 *
 * @param {HTMLInputElement} campo - Campo que tiene el error.
 * @param {string} mensaje - Mensaje de error.
 * @returns {void}
 * @example
 * mostrarError(campo, "campo obligatorio"); // #errores: "nombre: campo obligatorio"
 */
function mostrarError(campo, mensaje) {
    const salida = document.querySelector("#errores");

    salida.textContent = campo.id + ": " + mensaje;
    salida.dataset.campo = campo.id;
}

/**
 * Borra el mensaje de #errores SOLO si es del campo indicado.
 * Así, salir bien de un campo no borra el error que tenga otro.
 *
 * @param {HTMLInputElement} campo - Campo que ya es correcto.
 * @returns {void}
 */
function limpiarError(campo) {
    const salida = document.querySelector("#errores");

    if (salida.dataset.campo === campo.id) {
        salida.textContent = "";
        delete salida.dataset.campo;
    }
}

/**
 * Borra el mensaje de #errores, sea del campo que sea.
 * Se usa al enviar sin errores y al pulsar Borrar.
 *
 * @returns {void}
 */
function limpiarTodo() {
    const salida = document.querySelector("#errores");

    salida.textContent = "";
    delete salida.dataset.campo;
}

/**
 * Marca un campo como correcto o incorrecto con el atributo aria-invalid.
 * - aria-invalid="true"  → el CSS pone el fondo rojo claro.
 * - aria-invalid="false" → el CSS pone el fondo verde claro.
 * Los lectores de pantalla anuncian "no válido" cuando vale "true".
 *
 * @param {HTMLInputElement} campo - Campo que se acaba de validar.
 * @param {string} mensaje - Mensaje de error, o "" si el campo es correcto.
 * @returns {void}
 * @example
 * marcarCampo(campo, "");                  // aria-invalid="false" (verde)
 * marcarCampo(campo, "campo obligatorio"); // aria-invalid="true"  (rojo)
 */
function marcarCampo(campo, mensaje) {
    const esCorrecto = mensaje === "";

    campo.setAttribute("aria-invalid", esCorrecto ? "false" : "true");
}

/**
 * Quita la marca de color de todos los campos del formulario.
 * Se usa al pulsar Borrar, para que los campos vuelvan a su aspecto inicial.
 *
 * @param {HTMLFormElement} formulario - Formulario que se ha vaciado.
 * @returns {void}
 */
function desmarcarTodos(formulario) {
    const marcados = formulario.querySelectorAll("[aria-invalid]");
    let i;

    for (i = 0; i < marcados.length; i++) {
        marcados[i].removeAttribute("aria-invalid");
    }
}

/**
 * Mueve el cursor a un campo.
 * Mientras lo hace, levanta la bandera enfocandoPorError para que el "focusout"
 * del campo anterior no borre el mensaje que se acaba de mostrar.
 *
 * @param {HTMLInputElement} campo - Campo al que se lleva el cursor.
 * @returns {void}
 */
function enfocarCampo(campo) {
    enfocandoPorError = true; // levanto la bandera
    campo.focus(); // aquí salta el focusout del campo anterior...
    enfocandoPorError = false; // ...y ya ha terminado: bajo la bandera
}

// ─────────────────────────────────────────────────────────────
//      --- Eventos ---
//      Las funciones flecha solo aparecen aquí y llaman a funciones con nombre.
// ─────────────────────────────────────────────────────────────

/**
 * Se ejecuta al pulsar Enviar.
 * Busca el primer error de todo el formulario:
 * - si no hay ninguno, borra el mensaje y deja que el formulario se envíe;
 * - si hay uno, frena el envío, muestra el mensaje y lleva el cursor al campo.
 *
 * @param {HTMLFormElement} formulario - Formulario que se envía.
 * @param {SubmitEvent} evento - Evento submit.
 * @returns {void}
 */
function comprobarFormulario(formulario, evento) {
    const error = buscarPrimerError(formulario);

    if (error === null) {
        limpiarTodo();
        return; // sin errores: el formulario se envía
    }

    evento.preventDefault(); // hay un error: el formulario no se envía
    mostrarError(error.campo, error.mensaje);
    enfocarCampo(error.campo);
}

/**
 * Se ejecuta al salir de cualquier campo del formulario.
 * Valida solo el campo que se acaba de dejar, lo marca en verde o en rojo
 * y muestra o borra su mensaje.
 *
 * @param {FocusEvent} evento - Evento focusout; evento.target es el campo que se deja.
 * @returns {void}
 */
function comprobarCampoAlSalir(evento) {
    const campo = evento.target;
    let mensaje;

    if (enfocandoPorError) {
        return; // el foco lo ha movido el submit: no tocar el error
    }

    if (!tieneValidacion(campo)) {
        return; // el campo no tiene validación
    }

    mensaje = errorDeCampo(campo);
    marcarCampo(campo, mensaje);

    if (mensaje === "") {
        limpiarError(campo);
    } else {
        mostrarError(campo, mensaje);
    }
}

/**
 * Prepara el script: pone los escuchadores de eventos en el formulario.
 * "focusout" es como blur, pero se propaga: un solo escuchador sirve para todos los campos.
 *
 * @returns {void}
 */
function iniciar() {
    const formulario = document.querySelector("#form-inscripcion");

    formulario.addEventListener("submit", (evento) => {
        comprobarFormulario(formulario, evento);
    });

    formulario.addEventListener("focusout", (evento) => {
        comprobarCampoAlSalir(evento);
    });

    formulario.addEventListener("reset", () => {
        limpiarTodo();
        desmarcarTodos(formulario);
    });
}

iniciar();
