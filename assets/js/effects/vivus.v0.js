"use strict";
const logo = document.querySelector("#wu-logo-footer");
const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let listo = false; // SVG cargado
let pendiente = false; // se pidió dibujar antes de que cargara

const vivus = new Vivus(logo, {
    file: "assets/svg/logo.svg",
    type: "oneByOne",
    duration: 120,
    start: "manual",
    onReady: (v) => {
        listo = true;
        if (reducir) {
            v.finish(); // sin animación: logo completo
            logo.classList.add("terminado");
        } else if (pendiente) {
            dibujar();
        }
    },
});

function dibujar() {
    if (reducir) return;
    if (!listo) {
        pendiente = true;
        return;
    }
    pendiente = false;
    if (vivus.getStatus() === "progress") return; // no reiniciar mientras dibuja

    logo.classList.remove("terminado");
    vivus.reset().play(1, () => logo.classList.add("terminado"));
}

// Al llegar con el scroll (al ver el 40 % del logo)
new IntersectionObserver(
    ([entrada]) => {
        if (entrada.isIntersecting) dibujar();
    },
    { threshold: 0.4 },
).observe(logo);

// Al pasar el ratón o pulsar (en móvil no hay hover)
logo.addEventListener("mouseenter", dibujar);
logo.addEventListener("click", dibujar);
