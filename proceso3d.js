/* Bossa · "Del plano a la losa" en 3D: controla el panel de la sección #sistema.
   La escena (losa-3d.js, con three.js) se descarga solo cuando la sección está cerca. Mientras carga, sin WebGL o con
   ahorro de datos se ve la imagen fija. Cada paso de la lista se marca mientras ocurre y se puede tocar para verlo.
   El código fuente de la escena está en la carpeta "animacion-losa-3d" del proyecto, fuera del sitio. */
(function () {
  const ESCENA = "/losa-3d.js?v=20261222b";
  const fig = document.getElementById("losa3d"), filas = [...document.querySelectorAll(".pasos-sistema .paso-sistema")];
  if (!fig || !filas.length || !("IntersectionObserver" in window)) return;
  const rm = matchMedia("(prefers-reduced-motion: reduce)");
  const movil = matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  const ahorro = !!(navigator.connection && navigator.connection.saveData);
  const ICONO = { pausa: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
                  seguir: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>' };

  let escena, pasos, cuadros, duracion, cargando, lienzo;
  let t = 0, actual = -1, corre = !rm.matches, aLaVista = false, cuadro = 0, antes = 0, salto = 0, pedido = 0, lista = false;

  const boton = document.createElement("button");
  boton.type = "button"; boton.className = "losa3d-pausa";
  const pintarBoton = () => { boton.innerHTML = corre ? ICONO.pausa : ICONO.seguir; boton.setAttribute("aria-label", corre ? "Pausar la animación" : "Reproducir la animación"); };

  // La lista funciona desde el inicio, con o sin 3D: cada número es un botón. En celular solo se ve el texto del paso actual
  const seccion = document.getElementById("sistema");
  filas.forEach((li, i) => {
    const n = li.querySelector(".num"), b = document.createElement("button"), a = document.createElement("span");
    b.type = "button"; b.className = "num"; b.textContent = n.textContent; b.setAttribute("aria-label", "Paso " + (i + 1) + ": " + li.querySelector("h3").textContent); n.replaceWith(b);
    a.className = "avance-paso"; a.setAttribute("aria-hidden", "true"); li.append(a);
    li.style.setProperty("--i", i + 1);
    li.addEventListener("click", () => { if (!String(getSelection())) irA(i); });
  });
  seccion.classList.add("pasos-vivos");
  function marcar(i) {
    if (i === actual) return;
    actual = i;
    filas.forEach((li, n) => { const b = li.querySelector(".num"); li.classList.toggle("actual", n === i); n === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); });
  }
  marcar(0);

  // Al llegar desde otra página con /#sistema, lo de arriba cambia de alto mientras carga y la sección queda corrida: se reacomoda una vez, si la persona no se ha movido
  const entrada = performance.getEntriesByType("navigation")[0];
  if (location.hash === "#sistema" && entrada && entrada.type === "navigate") {
    let quieta = true;
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach((e) => addEventListener(e, () => { quieta = false; }, { once: true, passive: true }));
    const acomodar = () => document.fonts.ready.then(() => requestAnimationFrame(() => { if (quieta) seccion.scrollIntoView({ behavior: "instant" }); }));
    document.readyState === "complete" ? acomodar() : addEventListener("load", acomodar, { once: true });
  }

  function cargar() {
    return cargando || (cargando = (async () => {
      const [m] = await Promise.all([import(ESCENA), Promise.all(["600", "700", "800", "850"].map(p => document.fonts ? document.fonts.load(p + " 40px Archivo").catch(() => {}) : 0))]);
      lienzo = document.createElement("canvas"); lienzo.setAttribute("aria-hidden", "true");
      escena = m.crear(lienzo, { movil }); pasos = m.PASOS; cuadros = m.CUADROS; duracion = m.DURACION;
      medir();
      // Se dibuja una vez cada paso antes de mostrarla: así ningún material se compila a mitad de la animación
      for (const s of [2, 8.8, 11, ...cuadros, 41]) { escena.dibujar(s); await new Promise(r => setTimeout(r, 16)); }
      fig.append(lienzo, boton);
      lienzo.addEventListener("webglcontextlost", () => { corre = false; cancelAnimationFrame(cuadro); cuadro = 0; fig.classList.remove("lista"); boton.hidden = true; escena = null; lista = false; });
      new ResizeObserver(() => { medir(); if (!cuadro && escena) dibujar(); }).observe(fig);
      t = rm.matches ? cuadros[pedido] : pedido ? pasos[pedido] + .02 : 0; lista = true;
      pintarBoton(); dibujar(); fig.classList.add("lista"); seguir();
    })().catch(() => { fig.classList.remove("lista"); }));
  }

  /* ---------- Reloj ---------- */
  let dpr = Math.min(devicePixelRatio || 1, movil ? 1.75 : 2), medidos = 0, suma = 0, previo = 0, fijo = false, ancho = 0, alto = 0;
  function medir() { if (!escena) return; ancho = fig.clientWidth; alto = fig.clientHeight; if (ancho && alto) escena.medir(ancho, alto, dpr); }
  function dibujar() {
    escena.dibujar(t);
    // Entra y sale con un fundido para que el ciclo no salte
    lienzo.style.opacity = corre ? Math.min(1, t / .5, (duracion - t) / .6) : 1;
    let i = pasos.length - 1; while (i && pasos[i] > t + .001) i--;
    marcar(i);
    const fin = i < pasos.length - 1 ? pasos[i + 1] : duracion, k = (t - pasos[i]) / (fin - pasos[i]);
    filas[i].style.setProperty("--avance", k);
  }
  function latido(ahora) {
    cuadro = requestAnimationFrame(latido);
    const dt = antes ? ahora - antes : 16; antes = ahora;
    t += Math.min(dt, 60) / 1000; if (t >= duracion) t = 0;
    dibujar();
    if (!fijo && dt < 250 && ++medidos > 10) { suma += dt; if (medidos === 60) { afinar(suma / 50); medidos = suma = 0; } }
  }
  // Si el equipo no alcanza ~35 cuadros por segundo, se baja la resolución antes que la fluidez. Si bajarla no ayuda
  // (pantalla a 30 Hz, ahorro de batería), se devuelve la nitidez y no se vuelve a tocar
  function afinar(media) {
    if (previo) { if (media > previo * .88) { dpr /= .78; fijo = true; medir(); return; } previo = 0; }
    if (media > 28 && dpr > 1) { previo = media; dpr *= .78; medir(); }
  }
  function seguir() {
    const debe = escena && corre && aLaVista && !document.hidden;
    if (debe && !cuadro) { antes = 0; cuadro = requestAnimationFrame(latido); }
    if (!debe && cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; }
  }
  function irA(i) {
    const c = fig.getBoundingClientRect();
    if (c.bottom < 160 || c.top > innerHeight - 160) fig.scrollIntoView({ block: "center", behavior: rm.matches ? "auto" : "smooth" });
    if (!lista) { pedido = i; return marcar(i); }
    clearTimeout(salto); lienzo.classList.add("salta");
    salto = setTimeout(() => {
      if (corre || !rm.matches) { t = pasos[i] + (i ? .02 : .5); corre = true; } else t = cuadros[i];
      pintarBoton(); dibujar(); lienzo.classList.remove("salta"); seguir();
    }, rm.matches ? 0 : 140);
  }
  boton.addEventListener("click", () => { corre = !corre; pintarBoton(); dibujar(); seguir(); });
  document.addEventListener("visibilitychange", seguir);

  const cerca = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { cerca.disconnect(); if (!ahorro) cargar(); } }, { rootMargin: "700px 0px" });
  cerca.observe(fig);
  new IntersectionObserver(es => { aLaVista = es[es.length - 1].isIntersecting; seguir(); }, { threshold: .2 }).observe(fig);
})();
