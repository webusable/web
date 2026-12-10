/**
 * @file validarTexto.js
 * Regla de validación de un texto de tipo nombre o apellidos.
 *
 * Este archivo solo dice QUÉ es un valor correcto: tiene una sola función,
 * que devuelve el mensaje de error o "" si el valor es correcto.
 * No sabe nada del id ni de la clase del campo: qué campos se validan con
 * esta función lo decide la tabla VALIDACIONES de inscripcion.js.
 *
 * Recibe el campo entero (no solo su valor) para que todas las funciones
 * de validación se llamen igual desde la tabla: validacion.validar(campo).
 *
 * Es un módulo (se carga con type="module" o con import): funciona siempre
 * en modo estricto, así que no hace falta escribir "use strict".
 */

import { leer, estaVacio, longitudCorrecta, PATRON_LETRAS } from "./utils.js";

/**
 * Valida un texto de tipo nombre o apellidos.
 *
 * Los límites de longitud se leen de los atributos minlength y maxlength del HTML.
 * Si el atributo no existe, campo.minLength y campo.maxLength valen -1;
 * en ese caso se usa 0 como mínimo e Infinity como máximo.
 *
 * Comprueba, en este orden:
 * 1. si está vacío: es un error si el campo es obligatorio (required);
 *    si es opcional, es correcto y no se comprueba nada más;
 * 2. que la longitud esté entre minlength y maxlength;
 * 3. que solo tenga letras, espacios, guiones y apóstrofos.
 *
 * @param {HTMLInputElement} campo - Campo del formulario. Se usan su valor (campo.value),
 *   si es obligatorio (campo.required) y sus atributos minlength y maxlength
 *   (campo.minLength, campo.maxLength).
 * @returns {string} El mensaje del primer error, o "" si el campo es correcto.
 * @example
 * // <input id="nombre" minlength="2" maxlength="50">
 * // campo.value = "   ana "
 * validarTexto(campo); // ""
 * // campo.value = "Ana3"
 * validarTexto(campo); // "solo puede tener letras, espacios, guiones y apóstrofos"
 */
export function validarTexto(campo) {
    const texto = leer(campo);
    const minimo = campo.minLength > 0 ? campo.minLength : 0;
    const maximo = campo.maxLength > 0 ? campo.maxLength : Infinity;

    if (campo.required && estaVacio(texto)) {
        return "campo obligatorio";
    }

    if (estaVacio(texto)) {
        return ""; // opcional y vacío: no hay nada más que comprobar
    }

    if (!longitudCorrecta(texto, minimo, maximo)) {
        return "debe tener entre " + minimo + " y " + maximo + " caracteres";
    }

    if (!PATRON_LETRAS.test(texto)) {
        return "solo puede tener letras, espacios, guiones y apóstrofos";
    }

    return "";
}
