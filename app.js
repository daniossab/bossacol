/* ========= CONFIGURACIÓN — editar con los datos reales de Bossa ========= */
const WHATSAPP = "573104361293"; // número con indicativo, sin "+" ni espacios

/* Google Ads. "etiqueta" es la etiqueta de Google de la cuenta (GTM-…), tal como la entrega Google Ads.
   Cada conversión necesita además el ID de conversión (AW-…) y su etiqueta, que salen de la línea send_to
   del fragmento de evento: "AW-123456789/AbCdEfGh" → id "AW-123456789", etiqueta "AbCdEfGh".
   Sin "etiqueta" ni "id" no se carga nada de Google. */
const ADS = { etiqueta: "GTM-PRPZLSKX", id: "AW-18585054540", cotizacion: "ifCYCLywl8odEMzahZ5F", whatsapp: "GfDwCL-wl8odEMzahZ5F", llamada: "hOlGCMKwl8odEMzahZ5F" };
/* Google Analytics 4: ID de medición del flujo "Sitio web Bossa" (propiedad bossacol.com).
   Vacío = no se carga Analytics. Las conversiones de Ads siguen aparte. */
const ANALYTICS = "G-7JB90Z0JVL";
const EVENTOS_GA = { cotizacion: "generate_lead", whatsapp: "clic_whatsapp", llamada: "clic_llamada" };
if (ADS.etiqueta || ADS.id || ANALYTICS) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  if (!ADS.etiqueta && ADS.id) gtag("config", ADS.id);
  if (ANALYTICS) gtag("config", ANALYTICS);
  const cargar = ruta => {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/" + ruta;
    document.head.appendChild(s);
  };
  if (ADS.etiqueta) cargar("gtm.js?id=" + encodeURIComponent(ADS.etiqueta));
  if (ANALYTICS || !ADS.etiqueta) cargar("gtag/js?id=" + encodeURIComponent(ANALYTICS || ADS.id));
}
// Solo se envía el tipo de acción: nunca el nombre, el teléfono ni los datos del cotizador
function convertir(tipo) {
  if (typeof window.gtag !== "function") return;
  if (ADS.id && ADS[tipo]) gtag("event", "conversion", { send_to: ADS.id + "/" + ADS[tipo] });
  if (ANALYTICS && EVENTOS_GA[tipo]) gtag("event", EVENTOS_GA[tipo], { send_to: ANALYTICS });
}
// Clics en WhatsApp y en el teléfono, también en los enlaces que se crean después (carrito, cotizador)
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a) return;
  const h = a.getAttribute("href");
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h)) convertir("whatsapp");
  else if (h.startsWith("tel:")) convertir("llamada");
}, true);

// Productos de la tienda. Sin precios: la cotización se hace por WhatsApp.
const DENSIDADES = ["Densidad 15 kg/m³", "Densidad 20 kg/m³", "Densidad 30 kg/m³"];
const PRODUCTOS = [
  { id: "bloque-madre", cat: "bloque", insignia: "2 × 1 × 0,6 m", nombre: "Bloque madre",
    desc: "Bloque macizo de EPS de 2,00 × 1,00 × 0,60 m para corte y fabricación.",
    etiqueta: "Densidad", opciones: DENSIDADES },
  { id: "lamina", cat: "lamina", insignia: "2 × 1 m", nombre: "Lámina de icopor",
    desc: "Lámina de EPS de 2,00 × 1,00 m en densidad 15 kg/m³, para aislamiento, cielos rasos, empaque y manualidades.",
    etiqueta: "Espesor", opciones: ["2 cm", "5 cm", "10 cm", "15 cm", "20 cm", "25 cm", "30 cm"].map(e => "Espesor " + e) },
  { id: "lamina-medida", cat: "lamina", insignia: "A la medida", nombre: "Lámina de icopor a la medida",
    desc: "Cortamos la lámina con las medidas que necesites.",
    etiqueta: "Densidad", opciones: DENSIDADES, medidas: true },
  { id: "bloque-medida", cat: "bloque", insignia: "A la medida", nombre: "Bloque de icopor a la medida",
    desc: "Cortamos el bloque con las medidas que necesites.",
    etiqueta: "Densidad", opciones: DENSIDADES, medidas: true }
];

/* ========= UTILIDADES ========= */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const enlaceWA = texto => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
const escapar = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SALIDA = "cubic-bezier(0.23, 1, 0.32, 1)";

/* ========= TIENDA ========= */
// Las tarjetas de producto están escritas en tienda/index.html (HTML estático para buscadores).
// Si cambias un producto aquí, cambia también su tarjeta allá.

const CLAVE_CARRITO = "bossa-pedido-v2"; // v2: pedido sin precios
let carrito = [];
try { carrito = JSON.parse(localStorage.getItem(CLAVE_CARRITO)) || []; } catch (e) {}
const cm = n => String(n).replace(".", ",");
// Números como se escriben en Colombia: "1.250" (mil doscientos cincuenta), "450,5", "1.250,5" o "1250.5"
const numero = v => {
  let t = String(v).trim().replace(/\s/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
};
const recortarMedio = (s, max = 44) => s.length <= max ? s : s.slice(0, max - 17) + "…" + s.slice(-16);

$$(".producto").forEach(card => {
  const p = PRODUCTOS.find(x => x.id === card.dataset.id);
  const sel = $(".variante", card), cant = $(".cant", card);
  $(".menos", card).onclick = () => cant.value = Math.max(1, (parseInt(cant.value) || 1) - 1);
  $(".mas", card).onclick = () => cant.value = Math.min(9999, (parseInt(cant.value) || 0) + 1);
  $$(".dim", card).forEach(d => d.addEventListener("input", () => d.classList.remove("invalido")));
  $(".agregar", card).onclick = e => {
    let variante = p.opciones[sel.value];
    if (p.medidas) {
      const dims = $$(".dim", card), error = $(".error-medidas", card);
      const faltan = dims.filter(d => !(numero(d.value) > 0));
      dims.forEach(d => { const mal = faltan.includes(d); d.classList.toggle("invalido", mal); d.setAttribute("aria-invalid", mal); });
      if (faltan.length) {
        const nombres = faltan.map(d => "el " + d.dataset.dim);
        error.textContent = "Escribe " + (nombres.length > 1 ? nombres.slice(0, -1).join(", ") + " y " + nombres.at(-1) : nombres[0]) + " en centímetros, con números mayores que cero.";
        faltan[0].focus();
        return;
      }
      error.textContent = "";
      variante += `, ${dims.map(d => cm(numero(d.value))).join(" × ")} cm (ancho × largo × alto)`;
    }
    const clave = p.id + "|" + variante;
    const existente = carrito.find(i => i.clave === clave);
    const n = Math.min(9999, Math.max(1, parseInt(cant.value) || 1));
    existente ? existente.cantidad = Math.min(9999, existente.cantidad + n) : carrito.push({ clave, nombre: p.nombre, variante, cantidad: n });
    guardarCarrito(true);
    const b = e.currentTarget; b.textContent = "Agregado a tu pedido"; b.disabled = true;
    setTimeout(() => { b.textContent = "Agregar al pedido"; b.disabled = false; }, 1400);
    cant.value = 1;
    $$(".dim", card).forEach(d => d.value = "");
  };
});

$$(".filtro").forEach(f => f.onclick = () => {
  $$(".filtro").forEach(x => x.setAttribute("aria-pressed", x === f));
  $$(".producto").forEach(c => c.classList.toggle("oculto", f.dataset.filtro !== "todos" && c.dataset.cat !== f.dataset.filtro));
});

function guardarCarrito(latido) {
  try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito)); } catch (e) {}
  pintarCarrito();
  const cont = $("#contadorCarrito");
  if (latido && !sinMovimiento() && cont.animate) cont.animate([{ transform: "scale(.8)" }, { transform: "scale(1)" }], { duration: 240, easing: SALIDA });
}
function pintarCarrito() {
  const unidades = carrito.reduce((s, i) => s + i.cantidad, 0);
  const cont = $("#contadorCarrito");
  cont.textContent = unidades > 999 ? "999+" : unidades;
  cont.classList.toggle("visible", unidades > 0);
  $("#abrirCarrito").setAttribute("aria-label", unidades ? `Ver tu pedido, ${unidades.toLocaleString("es-CO")} ${unidades === 1 ? "unidad" : "unidades"}` : "Ver tu pedido");
  $("#itemsCarrito").innerHTML = carrito.length ? carrito.map((i, idx) => `
    <div class="item">
      <b>${i.cantidad} × ${escapar(i.nombre)}</b>
      <button type="button" class="quitar" data-idx="${idx}" aria-label="Quitar ${escapar(i.nombre)} del pedido">Quitar</button>
      <small>${escapar(i.variante)}</small>
    </div>`).join("") : `<p class="vacio">Tu pedido está vacío.<br>Agrega láminas o bloques desde la tienda.</p>`;
  $$("#itemsCarrito .quitar").forEach(b => b.onclick = () => {
    carrito.splice(b.dataset.idx, 1); guardarCarrito();
    const siguiente = $("#itemsCarrito .quitar") || $("#cerrarCarrito"); siguiente.focus();
  });
  $("#enviarPedido").disabled = !carrito.length;
}
pintarCarrito();

const carritoEl = $("#carrito"), velo = $("#velo"), abrirCarritoBtn = $("#abrirCarrito");
function abrirCarrito(estado) {
  if (estado === carritoEl.classList.contains("abierto")) return;
  carritoEl.classList.toggle("abierto", estado);
  velo.classList.toggle("abierto", estado);
  carritoEl.setAttribute("aria-hidden", !estado);
  carritoEl.inert = !estado;
  ["#principal", "#barra", "#pie", "#botonWhatsapp", "#accionMovil"].forEach(s => { const el = $(s); if (el) el.inert = estado; });
  (estado ? $("#cerrarCarrito") : abrirCarritoBtn).focus();
}
abrirCarritoBtn.onclick = () => abrirCarrito(true);
$("#cerrarCarrito").onclick = velo.onclick = () => abrirCarrito(false);

$("#enviarPedido").onclick = () => {
  if (!carrito.length) return;
  const lineas = carrito.map(i => `• ${i.cantidad} × ${i.nombre}: ${i.variante}`);
  window.open(enlaceWA(`Hola Bossa, quiero cotizar este pedido:\n${lineas.join("\n")}\n¿Me pueden enviar el precio y el costo de envío?`), "_blank");
};

/* ========= COTIZADOR ========= */
// URL de la aplicación web de Google Apps Script (termina en /exec). Ver google-apps-script/INSTRUCCIONES.md
const COTIZADOR_URL = "https://script.google.com/macros/s/AKfycbz-OZMM5lo5zIhQChZP-sh47qMuzB8pTuAHie0ESSTCVsU3JdE2qm0ayV7k8VP94GK2/exec";
const formC = $("#formCotizar"); // solo existe en /cotizar/
if (formC) {
const leerArea = () => { const n = numero($("#cArea").value); return n > 0 ? n : 0; };
const fmt = (n, d = 0) => n.toLocaleString("es-CO", { maximumFractionDigits: d });
const leerNiveles = () => Math.max(1, parseInt($("#cPisos").value) || 1);
const valorRadio = n => (formC.querySelector(`input[name="${n}"]:checked`) || {}).value || "";
const AYUDA_METODO = {
  "Porones recuperables": "Se retiran al desmoldar y se reutilizan en la losa siguiente.",
  "Formaleta perdida": "El icopor queda dentro de la losa y no se reutiliza.",
  "Aligeramiento de viguetas o nervaduras": "Bloques largos de poca altura que aligeran la diferencia de altura entre los nervios o viguetas y las vigas. También se reutilizan.",
  "No estoy seguro": "Revisamos tus planos y te recomendamos el método."
};
// Los porones recuperables y los bloques de viguetas se desmoldan y se reutilizan piso a piso: una obra de
// 10 losas de 100 m² puede contratar solo 100 m² o cotizar los 1.000. Se le pregunta al cliente cuando hay
// más de una losa. Con formaleta perdida el icopor queda en cada losa, así que se cotizan todas.
const preguntaAlcance = () => valorRadio("metodo") !== "Formaleta perdida" && leerNiveles() > 1;
const alcance = () => preguntaAlcance() ? valorRadio("alcance") : leerNiveles() > 1 ? "Todas las losas" : "Una sola losa";
function areaACotizar() { // m², o null si Bossa debe recomendarla
  const area = leerArea(), a = alcance();
  return a.startsWith("Solo una") ? area : a === "Que Bossa recomiende" ? null : area * leerNiveles();
}
function estimar() {
  const area = leerArea(), total = area * leerNiveles(), h = +$("#cAltura").value / 100, metodo = valorRadio("metodo");
  $("#ayudaMetodo").textContent = AYUDA_METODO[metodo] || "";
  $("#campoAlcance").hidden = !preguntaAlcance();
  const aCotizar = areaACotizar(), viguetas = metodo.startsWith("Aligeramiento de viguetas");
  $("#estArea").textContent = total ? fmt(total) + " m²" : "— m²";
  $("#estCotizar").textContent = !area ? "— m²" : aCotizar === null ? "Por definir" : fmt(aCotizar) + " m²";
  // ~65 % del área ocupada por porones (orientativo); no aplica a los bloques de viguetas
  $("#estVolumen").textContent = !area ? "— m³" : viguetas ? "Según el despiece" : aCotizar === null ? "Por definir" : fmt(aCotizar * h * 0.65, 1) + " m³";
}
["cArea", "cPisos", "cAltura"].forEach(id => $("#" + id).addEventListener("input", estimar));
formC.addEventListener("change", e => { if (e.target.name === "metodo" || e.target.name === "alcance") estimar(); });
estimar();

const MENSAJES = {
  cCiudad: "Escribe la ciudad de la obra.",
  cArea: "Escribe el área de cada losa en m², solo con números. Por ejemplo: 100 o 1.250.",
  cNombre: "Escribe tu nombre.",
  cCorreo: "Escribe un correo válido, por ejemplo nombre@empresa.com.",
  cTelefono: "Escribe un teléfono o WhatsApp de al menos 7 dígitos.",
  cDatos: "Para enviar la solicitud debes autorizar el tratamiento de tus datos."
};
function validarCampo(c) {
  let ok = c.id === "cArea" ? leerArea() > 0 : c.checkValidity() && c.value.trim() !== "";
  if (c.id === "cTelefono") ok = ok && c.value.replace(/\D/g, "").length >= 7;
  c.setAttribute("aria-invalid", !ok);
  $("#e-" + c.id).textContent = ok ? "" : MENSAJES[c.id];
  return ok;
}
const requeridos = $$("[required]", formC);
requeridos.forEach(c => c.addEventListener(c.type === "checkbox" ? "change" : "input", () => { if (c.getAttribute("aria-invalid") === "true") validarCampo(c); }));

/* Planos adjuntos */
const MAX_PLANOS = 5, MAX_BYTES_PLANOS = 20 * 1024 * 1024;
const EXT_PLANOS = ["pdf", "dwg", "dxf", "jpg", "jpeg", "png", "zip", "rar"];
let planos = [];
const tamano = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1048576).toFixed(1).replace(".", ",") + " MB";

function agregarPlanos(lista) {
  const errores = [];
  for (const f of lista) {
    const ext = f.name.split(".").pop().toLowerCase();
    if (!EXT_PLANOS.includes(ext)) { errores.push(`${f.name}: formato no admitido. Usa PDF, DWG, DXF, JPG, PNG o ZIP.`); continue; }
    if (planos.length >= MAX_PLANOS) { errores.push(`Máximo ${MAX_PLANOS} archivos. Si tienes más, comprímelos en un ZIP.`); break; }
    if (planos.reduce((s, p) => s + p.size, 0) + f.size > MAX_BYTES_PLANOS) { errores.push(`${f.name} supera el límite de 20 MB en total. Comprime los planos o envíalos por WhatsApp.`); continue; }
    if (!planos.some(p => p.name === f.name && p.size === f.size)) planos.push(f);
  }
  $("#errorPlanos").textContent = errores.join(" ");
  pintarPlanos();
}
function pintarPlanos() {
  $("#listaPlanos").innerHTML = planos.map((f, i) =>
    `<li><span title="${escapar(f.name)}">${escapar(recortarMedio(f.name))}<small>${tamano(f.size)}</small></span><button type="button" class="quitar" data-i="${i}" aria-label="Quitar ${escapar(f.name)}">Quitar</button></li>`).join("");
  $$("#listaPlanos button").forEach(b => b.onclick = () => { planos.splice(b.dataset.i, 1); $("#errorPlanos").textContent = ""; pintarPlanos(); inputPlanos.focus(); });
}
const inputPlanos = $("#cPlanos"), zona = $("#zonaPlanos");
inputPlanos.addEventListener("change", () => { agregarPlanos(inputPlanos.files); inputPlanos.value = ""; });
["dragenter", "dragover"].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.add("arrastrando"); }));
["dragleave", "drop"].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.remove("arrastrando"); }));
zona.addEventListener("drop", e => agregarPlanos(e.dataTransfer.files));

const aBase64 = f => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.split(",")[1]);
  r.onerror = () => mal(r.error);
  r.readAsDataURL(f);
});

formC.addEventListener("submit", async e => {
  e.preventDefault();
  const invalidos = requeridos.filter(c => !validarCampo(c));
  if (invalidos.length) { invalidos[0].focus(); return; }

  const d = Object.fromEntries(new FormData(formC));
  d.area = String(leerArea());
  d.pisos = String(leerNiveles());
  d.alcance = alcance();
  const aCotizar = areaACotizar();
  d.area_cotizar = aCotizar === null ? "" : String(aCotizar);
  d.politica_datos = "2026-11-17"; // versión de la política aceptada
  const boton = $("button[type=submit]", formC), ok = $("#okCotizar"), error = $("#errorCotizar");
  ok.classList.remove("visible"); error.classList.remove("visible");
  boton.disabled = true;
  boton.textContent = planos.length ? "Subiendo planos…" : "Enviando…";
  const losasTexto = (+d.pisos > 1 ? `${d.pisos} losas` : "una losa") + ` de ${fmt(+d.area, 1)} m²`;

  try {
    if (!COTIZADOR_URL) throw new Error("sin-url");
    d.planos = await Promise.all(planos.map(async f => ({ nombre: f.name, tipo: f.type, datos: await aBase64(f) })));
    // Sin cabeceras para que el navegador no haga una consulta previa (CORS) a Apps Script
    const r = await fetch(COTIZADOR_URL, { method: "POST", body: JSON.stringify(d) });
    const res = await r.json();
    if (!res.ok) throw new Error(res.error || "rechazado");

    const nPlanos = planos.length;
    ok.innerHTML = `<b>Solicitud enviada.</b> Recibimos tu solicitud para ${losasTexto} en ${escapar(d.ciudad)}${nPlanos ? ` con ${nPlanos} ${nPlanos === 1 ? "plano" : "planos"}` : ""}. Te contactaremos en máximo 48 horas hábiles. ¿Prefieres agilizar? <a href="${enlaceWA(`Hola Bossa, soy ${d.nombre}. Acabo de enviar una solicitud de cotización para ${losasTexto} en ${d.ciudad} (${d.metodo.toLowerCase()}).`)}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>.`;
    ok.classList.add("visible");
    convertir("cotizacion");
    formC.reset(); planos = []; pintarPlanos(); estimar();
    requeridos.forEach(c => c.removeAttribute("aria-invalid"));
  } catch (err) {
    console.error("Cotizador:", err);
    const wa = enlaceWA(`Hola Bossa, soy ${d.nombre} y quiero cotizar un proyecto ${d.tipo.toLowerCase()} en ${d.ciudad}: ${losasTexto}, ${d.metodo.toLowerCase()}, ${d.sistema.toLowerCase()}, altura de ${d.altura} cm. Área a cotizar: ${d.alcance.toLowerCase()}.`);
    error.innerHTML = err.message === "sin-url"
      ? `El envío del cotizador todavía no está activado en esta página. Mientras tanto, <a href="${wa}" target="_blank" rel="noopener">envíanos tu solicitud por WhatsApp</a>.`
      : `No pudimos enviar la solicitud. Revisa tu conexión e inténtalo de nuevo; tus datos siguen en el formulario. Si el problema continúa, <a href="${wa}" target="_blank" rel="noopener">envíanos la solicitud por WhatsApp</a>.`;
    error.classList.add("visible");
  } finally {
    boton.disabled = false;
    boton.textContent = "Solicitar cotización";
  }
});

} // fin del cotizador

/* ========= GUÍAS ========= */
$$(".leer").forEach(b => b.onclick = () => {
  const det = document.getElementById(b.getAttribute("aria-controls"));
  const abierto = det.classList.toggle("abierto");
  b.setAttribute("aria-expanded", abierto);
  $("span", b).textContent = abierto ? "Ver menos" : "Leer más";
});

/* ========= GENERAL ========= */
$("#anio").textContent = new Date().getFullYear();
$("#botonWhatsapp").href = enlaceWA("Hola Bossa, quiero información sobre aligeramiento de losas con EPS.");
if ($("#botonEquipo")) $("#botonEquipo").href = enlaceWA("Hola Bossa, me gustaría trabajar con ustedes. Les envío mi hoja de vida.");

const ham = $("#hamburguesa"), menu = $("#menu"), menuMovil = matchMedia("(max-width: 900px)");
function abrirMenu(si) {
  menu.classList.toggle("abierto", si);
  ham.setAttribute("aria-expanded", si);
  ham.setAttribute("aria-label", si ? "Cerrar menú" : "Abrir menú");
  menu.inert = menuMovil.matches && !si;
}
abrirMenu(false);
menuMovil.addEventListener("change", () => abrirMenu(false));
ham.onclick = () => abrirMenu(!menu.classList.contains("abierto"));
$$("#menu a").forEach(a => a.addEventListener("click", () => abrirMenu(false)));
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (carritoEl.classList.contains("abierto")) abrirCarrito(false);
  else if (menu.classList.contains("abierto")) { abrirMenu(false); ham.focus(); }
});
document.addEventListener("click", e => { if (menu.classList.contains("abierto") && !e.target.closest("#menu, #hamburguesa")) abrirMenu(false); });

/* Paneles desplegables del menú en escritorio (Tienda y Guías), al estilo increase.com.
   El enlace principal sigue llevando a su página; el panel se abre al pasar el mouse o al llegar con el teclado */
(function () {
  const ic = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONOS = {
    bloque: ic('<path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>'),
    laminas: ic('<path d="m12 4 9 4-9 4-9-4 9-4Z"/><path d="m3 12 9 4 9-4M3 16l9 4 9-4"/>'),
    corte: ic('<path d="M4 20h16M6 20V9h12v11"/><path d="M9 9V5m6 4V5M6 14h12" stroke-dasharray="2 2.5"/>'),
    medida: ic('<path d="M3 17 17 3l4 4L7 21H3v-4Z"/><path d="m7 13 2 2m1-5 2 2m1-5 2 2"/>'),
    losa: ic('<path d="M3 9h18M3 15h18M9 3v18M15 3v18"/><rect x="3" y="3" width="18" height="18" rx="2"/>'),
    caminos: ic('<path d="M6 3v6a6 6 0 0 0 6 6h6"/><path d="m15 12 3 3-3 3M6 21v-6"/>'),
    lista: ic('<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2"/>'),
    densidad: ic('<circle cx="7" cy="7" r="1.6"/><circle cx="17" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/><rect x="3" y="3" width="18" height="18" rx="2"/>'),
    precio: ic('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="8" cy="8" r="1.5"/>')
  };
  const PANELES = {
    "/tienda/": {
      nombre: "Tienda",
      items: [
        ["/tienda/laminas-de-icopor/", "laminas", "Láminas de icopor", "2,00 × 1,00 m en espesores de 2 a 30 cm"],
        ["/tienda/#bloque-madre", "bloque", "Bloque madre", "Bloque de 2 × 1 × 0,6 m para corte y fabricación"],
        ["/tienda/#lamina-medida", "corte", "Láminas a la medida", "Cortamos la lámina con tus medidas"],
        ["/tienda/#bloque-medida", "medida", "Bloques a la medida", "En densidades de 15, 20 y 30 kg/m³"]
      ],
      tarjetas: [
        ["/tienda/", "Toda la tienda", "Arma tu pedido y te cotizamos por WhatsApp", "/img/icopor-laminas-480.jpg"],
        ["/porones-de-icopor/", "Porones para losas", "Casetones a la medida con despiece sin costo", "/img/obra-instalacion-600.jpg"]
      ]
    },
    "/guias/": {
      nombre: "Guías",
      items: [
        ["/guias/losa-aligerada-eps/", "losa", "Qué es una losa aligerada", "Cómo funciona y cómo se arma con icopor"],
        ["/guias/casetones-recuperables-vs-perdidos/", "caminos", "Recuperables, perdidos o viguetas", "Qué método de aligeramiento conviene"],
        ["/guias/instalar-porones/", "lista", "Instalar porones en obra", "5 claves antes y durante la fundida"],
        ["/guias/densidad-icopor/", "densidad", "Densidad del icopor", "15, 20 o 30 kg/m³ y cuándo usar cada una"],
        ["/guias/precio-casetones/", "precio", "Precio de los casetones", "Los factores que cambian la cotización"]
      ],
      tarjetas: [
        ["/guias/", "Todas las guías técnicas", "Para ingenieros, maestros de obra y constructoras", "/img/losa-reticular-desde-abajo-800.jpg"],
        ["/cotizar/", "Cotizar con tus planos", "Te enviamos el despiece y la cotización", "/img/losa-paso-2-800.jpg"]
      ]
    }
  };
  const aqui = location.pathname;
  const items = [];
  $$("#menu > li > a").forEach(a => {
    const datos = PANELES[a.getAttribute("href")];
    if (!datos) return;
    const li = a.parentElement, id = `panel-${datos.nombre.toLowerCase().replace("í", "i")}`;
    const panel = document.createElement("div");
    panel.className = "panel-menu";
    panel.id = id;
    panel.innerHTML = `
      <ul class="panel-lista">${datos.items.map(([href, i, t, d]) => `
        <li><a href="${href}"${href === aqui ? ' aria-current="page"' : ""}><span class="panel-icono">${ICONOS[i]}</span><span><strong>${t}</strong><span>${d}</span></span></a></li>`).join("")}
      </ul>
      <div class="panel-tarjetas">${datos.tarjetas.map(([href, t, d, img]) => `
        <a class="panel-tarjeta" href="${href}"><span><strong>${t}</strong><span>${d}</span></span><img src="${img}" alt="" width="240" height="240" loading="lazy" decoding="async"></a>`).join("")}
      </div>`;
    li.classList.add("con-panel");
    li.append(panel);
    items.push(li);
  });
  if (!items.length) return;
  const escritorio = matchMedia("(min-width: 901px)");
  let abierto = null, tAbrir = 0, tCerrar = 0, saltarFoco = false;
  const mostrar = li => {
    clearTimeout(tAbrir); clearTimeout(tCerrar);
    if (abierto === li) return;
    const cambio = !!abierto;
    if (abierto) abierto.classList.remove("abierto");
    li.classList.toggle("sin-entrada", cambio); // de un panel a otro: cambia sin volver a animar la entrada
    li.classList.add("abierto");
    abierto = li;
    // Si el panel no cabe a la derecha (pantallas de 901 a ~1200 px), se corre a la izquierda
    const panel = li.querySelector(".panel-menu");
    panel.style.removeProperty("--corrimiento");
    const sobra = panel.getBoundingClientRect().right - (document.documentElement.clientWidth - 24);
    if (sobra > 0) panel.style.setProperty("--corrimiento", `${Math.ceil(sobra)}px`);
  };
  const cerrar = () => { clearTimeout(tAbrir); if (abierto) abierto.classList.remove("abierto"); abierto = null; };
  items.forEach(li => {
    li.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || !escritorio.matches) return;
      clearTimeout(tCerrar); clearTimeout(tAbrir);
      tAbrir = setTimeout(() => mostrar(li), abierto ? 0 : 90);
    });
    li.addEventListener("pointerleave", e => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(tAbrir);
      tCerrar = setTimeout(cerrar, 220);
    });
    li.addEventListener("focusin", () => { if (saltarFoco) { saltarFoco = false; return; } if (escritorio.matches) mostrar(li); });
    li.addEventListener("focusout", e => { if (!li.contains(e.relatedTarget)) { if (abierto === li) cerrar(); } });
    li.addEventListener("keydown", e => {
      if (e.key === "Escape" && abierto === li) { e.stopPropagation(); cerrar(); saltarFoco = true; li.querySelector("a").focus(); saltarFoco = false; }
    });
    li.querySelectorAll(".panel-menu a").forEach(a => a.addEventListener("click", cerrar));
  });
  escritorio.addEventListener("change", cerrar);
  document.addEventListener("click", e => { if (abierto && !abierto.contains(e.target)) cerrar(); });
})();

/* Títulos con movimiento: se preparan solo los que aún no se ven y se animan una vez al llegar a ellos (ver estilos.css) */
(function () {
  const titulos = $$(".t-aligerar, .t-plano, .t-obras, .t-marca");
  if (!titulos.length || !("IntersectionObserver" in window) || sinMovimiento()) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("vista"); io.unobserve(e.target);
  }), { rootMargin: "0px 0px -12% 0px", threshold: .35 });
  titulos.forEach(t => {
    if (t.getBoundingClientRect().top < innerHeight) return;
    $$(".w", t).forEach((w, n) => w.style.setProperty("--n", n));
    t.classList.add("por-ver");
    io.observe(t);
  });
})();

/* "Del plano a la losa": un solo revelado escalonado, una vez */
(function () {
  const sis = $("#sistema"), lista = $(".pasos-sistema");
  if (!sis || !("IntersectionObserver" in window) || sinMovimiento()) return;
  sis.classList.add("por-revelar");
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { sis.classList.add("revelada"); io.disconnect(); } }, { threshold: .1 });
  io.observe(lista);
})();

/* Cinta de constructoras: se duplica la lista para un desplazamiento continuo (sin JS o con reduced-motion queda quieta y en varias líneas) */
(function () {
  const cinta = $(".cinta"), lista = cinta && $(".lista-clientes", cinta);
  if (!lista || sinMovimiento()) return;
  $$("li", lista).forEach(li => { const c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); lista.appendChild(c); });
  cinta.classList.add("corriendo");
  // Velocidad fija (~40 px/s) sin importar cuántas constructoras haya
  // Cada logo tarda lo mismo en cruzar la cinta en cualquier pantalla (~24 s, como en escritorio):
  // en celular la cinta es angosta, así que avanza menos píxeles por segundo (entre 14 y 40 px/s)
  const medirCinta = () => {
    const velocidad = Math.min(40, Math.max(14, cinta.clientWidth / 24));
    cinta.style.setProperty("--duracion-cinta", `${Math.round(lista.scrollWidth / 2 / velocidad)}s`);
  };
  medirCinta();
  let anchoCinta = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== anchoCinta) { anchoCinta = innerWidth; medirCinta(); } }, { passive: true });
  // Botón para detener y reanudar la cinta (también en pantallas táctiles, donde no hay hover)
  const icono = { pausa: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>`,
                  seguir: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>` };
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "pausar-cinta";
  const pintar = quieta => {
    cinta.classList.toggle("pausada", quieta);
    boton.setAttribute("aria-label", quieta ? "Reanudar la cinta de constructoras" : "Pausar la cinta de constructoras");
    boton.setAttribute("aria-pressed", String(quieta));
    boton.innerHTML = quieta ? icono.seguir : icono.pausa;
  };
  pintar(false);
  boton.addEventListener("click", () => pintar(!cinta.classList.contains("pausada")));
  cinta.after(boton);
})();

/* "Por qué aligerar": las barras de peso se miden una vez al entrar en vista (sin JS o con reduced-motion se ven llenas) */
(function () {
  const fig = $("#comparativa");
  if (!fig || !("IntersectionObserver" in window) || sinMovimiento()) return;
  fig.classList.add("por-medir");
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    requestAnimationFrame(() => requestAnimationFrame(() => fig.classList.remove("por-medir")));
  }, { threshold: .6 });
  io.observe(fig);
})();

/* ========= WHATSAPP FLOTANTE Y BARRA DE ACCIÓN EN CELULAR =========
   En la portada el botón flotante espera a que el hero salga de la vista (el hero ya tiene su placa).
   En celulares (≤ 640 px) lo reemplaza una barra fija con "Cotizar mi proyecto" y WhatsApp, que aparece
   después del primer pantallazo. En /cotizar/ no hay barra: el formulario es la acción. */
(function () {
  const wa = $("#botonWhatsapp");
  if (!wa) return;
  const hero = $(".hero");
  const enCotizar = location.pathname.startsWith("/cotizar");
  let barra = null;
  if (!enCotizar) {
    barra = document.createElement("div");
    barra.className = "accion-movil";
    barra.id = "accionMovil";
    barra.innerHTML = `<a class="placa" href="/cotizar/">Cotizar mi proyecto<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>`
      + `<a class="accion-wa" href="${wa.href}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">${wa.innerHTML}</a>`;
    document.body.appendChild(barra);
    document.documentElement.classList.add("con-accion-movil");
  }
  // Fuera de la portada el botón flotante se ve siempre en escritorio; solo la barra del celular espera
  const mostrar = si => { if (hero) wa.classList.toggle("oculto", !si); if (barra) barra.classList.toggle("visible", si); };
  const placaHero = hero && $(".hero-acciones", hero);
  if (placaHero && "IntersectionObserver" in window) {
    // Aparecen cuando la placa "Cotizar mi proyecto" del hero sale por arriba (la barra fija tapa los primeros 64 px)
    mostrar(false);
    new IntersectionObserver(es => mostrar(!es[0].isIntersecting && es[0].boundingClientRect.top < 120), { rootMargin: "-64px 0px 0px 0px" }).observe(placaHero);
  } else if (barra) {
    const revisar = () => mostrar(scrollY > innerHeight * .6);
    addEventListener("scroll", revisar, { passive: true }); revisar();
  }
})();

/* ========= VISOR DE FOTOS DE OBRA =========
   Cada foto de #obras es un enlace a la foto grande (sirve sin JS). Con JS se abre en un <dialog> a pantalla
   completa: la foto crece desde su miniatura, flechas y teclado para pasar, deslizar en el celular, Esc para cerrar. */
(function () {
  // También las fotos de obra dentro de un artículo (.fotos-par con data-obra en la figura), como en las páginas por municipio
  const enlaces = $$("#obras .ampliar, .fotos-par .ampliar");
  if (!enlaces.length || !window.HTMLDialogElement) return;
  const fotos = enlaces.map(a => {
    const img = $("img", a), obra = a.closest(".obra") || a.closest("[data-obra]");
    return { a, img, jpg: a.getAttribute("href"), alt: img.alt,
             // Solo si la miniatura trae su versión AVIF (las obras nuevas pueden llegar solo en JPG)
             avif: $("source[type=\"image/avif\"]", a) ? a.getAttribute("href").replace(/\.jpg$/, ".avif") : "",
             pie: a.dataset.pie || $("figcaption", a.closest("figure")).textContent,
             obra: obra.dataset.obra || $("h3", obra).textContent };
  });
  const flecha = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" aria-hidden="true"><path d="${d}"/></svg>`;
  const visor = document.createElement("dialog");
  visor.className = "visor";
  visor.setAttribute("aria-label", "Fotos de obras");
  visor.innerHTML = `<div class="visor-cabecera"><span class="visor-contador" aria-live="polite"></span>
      <button type="button" class="visor-cerrar" aria-label="Cerrar">${flecha("M5 5l14 14M19 5 5 19")}</button></div>
    <button type="button" class="visor-ant" aria-label="Foto anterior">${flecha("M20 12H5M11 6l-6 6 6 6")}</button>
    <div class="visor-marco"><picture><source type="image/avif"><img alt="" decoding="async"></picture></div>
    <button type="button" class="visor-sig" aria-label="Foto siguiente">${flecha("M4 12h15M13 6l6 6-6 6")}</button>
    <div class="visor-pie"><strong></strong><span></span></div>`;
  document.body.appendChild(visor);
  const fuente = $("source", visor), img = $(".visor-marco img", visor), marco = $(".visor-marco", visor);
  let i = 0, origen = null;

  function pintar(n) {
    i = (n + fotos.length) % fotos.length;
    const f = fotos[i];
    fuente.srcset = f.avif; img.src = f.jpg; img.alt = f.alt;
    $(".visor-contador", visor).textContent = `${i + 1} / ${fotos.length}`;
    $(".visor-pie strong", visor).textContent = f.obra;
    $(".visor-pie span", visor).textContent = f.pie;
  }
  async function pasar(d) {
    if (sinMovimiento() || !img.animate) { pintar(i + d); return; }
    await img.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-d * 24}px)` }], { duration: 120, easing: "ease-in", fill: "forwards" }).finished;
    pintar(i + d);
    try { await img.decode(); } catch (e) {}
    img.animate([{ opacity: 0, transform: `translateX(${d * 24}px)` }, { opacity: 1, transform: "none" }], { duration: 240, easing: SALIDA, fill: "none" });
    img.getAnimations().forEach(a => { if (a.playState === "finished") a.cancel(); });
  }
  async function abrir(n) {
    origen = fotos[n].a;
    pintar(n);
    document.documentElement.classList.add("visor-abierto");
    visor.showModal();
    if (sinMovimiento() || !img.animate) return;
    // La foto crece desde su miniatura (FLIP)
    try { await img.decode(); } catch (e) {}
    const de = fotos[n].img.getBoundingClientRect(), a = img.getBoundingClientRect();
    if (!a.width || !de.width) return;
    const s = Math.max(de.width / a.width, de.height / a.height);
    img.animate([
      { transform: `translate(${de.left + de.width / 2 - (a.left + a.width / 2)}px, ${de.top + de.height / 2 - (a.top + a.height / 2)}px) scale(${s})`, opacity: .4 },
      { transform: "none", opacity: 1 }
    ], { duration: 380, easing: SALIDA });
  }
  function cerrar() { visor.close(); }
  visor.addEventListener("close", () => {
    document.documentElement.classList.remove("visor-abierto");
    if (origen) origen.focus();
  });
  enlaces.forEach((a, n) => a.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault(); abrir(n);
  }));
  $(".visor-cerrar", visor).onclick = cerrar;
  $(".visor-ant", visor).onclick = () => pasar(-1);
  $(".visor-sig", visor).onclick = () => pasar(1);
  visor.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") { e.preventDefault(); pasar(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); pasar(1); }
  });
  // Clic fuera de la foto (en el fondo del marco) cierra
  marco.addEventListener("click", e => { if (e.target === marco) cerrar(); });
  // Deslizar en pantallas táctiles
  let x0 = null, y0 = 0;
  marco.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") { x0 = e.clientX; y0 = e.clientY; } });
  marco.addEventListener("pointerup", e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) pasar(dx < 0 ? 1 : -1);
  });
  marco.addEventListener("pointercancel", () => { x0 = null; });
})();

/* ========= HERO: LA LOSA SE ARMA EN 5 PASOS =========
   Cinco renders con el mismo encuadre (img/losa-paso-1..5) apilados. Cada paso imita la acción real:
   los porones se posan (capa con máscara), el acero se tiende a lo largo de las vigas, el concreto se
   vacía desde la esquina del fondo y en el desmolde baja la formaleta y salen los porones, uno tras otro.
   El concreto del paso 4 es el mismo del paso 5, píxel a píxel: al desmoldar solo se mueven las piezas. Solo transform,
   opacity y clip-path, con la Web Animations API para poder pausar, retomar e invertir sin saltos. */
(function () {
  const fig = document.getElementById("armado");
  if (!fig || !fig.animate) return;
  const capa = { c2: $(".c2", fig), c3: $(".c3", fig), c4: $(".c4", fig), c5: $(".c5", fig),
                 f: $(".pz-formaleta", fig), m1: $(".pz-poron-1", fig), m2: $(".pz-poron-2", fig) };
  // Cuánto baja cada pieza del desmolde, en % de su propia altura
  const BAJA = { f: 17, m1: 31, m2: 31 };
  const cota = $(".cota", fig), linea = $(".cota-linea", fig), punto = $(".cota-punto", fig), rotulo = $(".cota-rotulo", fig);
  const botones = $$(".pasos-armado button", fig);
  const avances = botones.map(b => $(".avance", b));
  const rm = matchMedia("(prefers-reduced-motion: reduce)");
  const MOVER = "cubic-bezier(0.77, 0, 0.175, 1)";

  // Resorte críticamente amortiguado (sin rebote) como easing linear(); si no hay soporte, ease-out fuerte
  const RESORTE = (() => {
    if (!(window.CSS && CSS.supports("animation-timing-function", "linear(0, 1)"))) return SALIDA;
    const k = 7.4, p = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24 * k; p.push(i === 24 ? 1 : +(1 - (1 + t) * Math.exp(-t)).toFixed(4)); }
    return `linear(${p.join(", ")})`;
  })();

  // Geometría en % del cuadro (1488 × 942 px). Acero: frente paralelo a las caras de los porones (u) que avanza a lo largo de las vigas (v).
  const W = 1488, H = 942, U = [0.945, 0.328], V = [0.8, -0.6];
  const pct = (x, y) => `${(x / W * 100).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`;
  const barrido = b => {
    const L = 3000, p = [b * V[0], b * V[1]];
    const a = [p[0] - L * U[0], p[1] - L * U[1]], c = [p[0] + L * U[0], p[1] + L * U[1]];
    return `polygon(${[a, c, [c[0] - L * V[0], c[1] - L * V[1]], [a[0] - L * V[0], a[1] - L * V[1]]].map(q => pct(q[0], q[1])).join(", ")})`;
  };
  const ESTADO = {
    c2: [{ clipPath: "inset(0% 0% 100% 0%)", transform: "translateY(-4%)" }, { clipPath: "inset(0% 0% 0% 0%)", transform: "translateY(0%)" }],
    c3: [{ clipPath: barrido(-690) }, { clipPath: barrido(105) }],
    // Los dos recortes empiezan y terminan fuera de la losa con su sombra: si no, la sombra queda cortada en la esquina
    // Concreto: charco que se extiende desde la esquina del fondo, achatado al plano de la losa (ry = 0,6 rx)
    c4: [{ clipPath: "ellipse(0% 0% at 30.5% 5.8%)" }, { clipPath: "ellipse(112% 106.2% at 30.5% 5.8%)" }]
  };
  const PERIODO = [0, 700, 1500, 1500, 1800, 1700]; // transición + pausa de cada paso (ms); total ≈ 7 s
  const menos = () => rm.matches;
  const poner = (el, estilo) => Object.assign(el.style, estilo);

  // Animaciones vivas: se pausan con la pestaña oculta y se fijan en su valor actual al interrumpirlas
  const vivas = new Set();
  function animar(el, cuadro, ms, easing, retraso = 0) {
    const a = el.animate(cuadro, { duration: ms, easing, delay: retraso, fill: "forwards" });
    vivas.add(a);
    if (document.hidden) a.pause();
    // Al terminar se fija el último cuadro tal cual: commitStyles puede redondear al revés (0 en vez de 1) según el retraso
    const { offset, easing: _, ...final } = (Array.isArray(cuadro) ? cuadro[cuadro.length - 1] : cuadro) || {};
    return a.finished.then(() => { poner(el, final); a.cancel(); vivas.delete(a); return true; }, () => false);
  }
  const espera = ms => animar(fig, [], ms, "linear");
  function detener() {
    vivas.forEach(a => { try { a.commitStyles(); } catch (e) {} a.cancel(); });
    vivas.clear();
  }
  document.addEventListener("visibilitychange", () => vivas.forEach(a => document.hidden ? a.pause() : a.play()));

  function reposo(n) {
    const r = menos();
    const vis = (k, nombre) => r ? { opacity: n >= k ? "1" : "0", clipPath: "none", transform: "none" }
                                 : Object.assign({ opacity: "1" }, ESTADO[nombre][n >= k ? 1 : 0]);
    return { c2: vis(2, "c2"), c3: vis(3, "c3"), c4: vis(4, "c4"), c5: { opacity: n >= 5 ? "1" : "0" } };
  }
  // Piezas del desmolde: "puestas" coinciden con el paso 4 (mostrarlas no se nota y el navegador las sube antes de moverlas)
  function piezas(puestas) {
    for (const k in BAJA) poner(capa[k], { opacity: puestas ? "1" : "0", transform: `translateY(${puestas ? 0 : BAJA[k]}%)` });
  }
  // Las capas que ya quedaron tapadas por completo dejan de pintarse (n = paso terminado)
  const base = $(".c1", fig);
  function tapar(n) {
    if (menos()) n = 0;
    [base, capa.c2, capa.c3].forEach(el => poner(el, { visibility: n >= 4 ? "hidden" : "" }));
    poner(capa.c4, { visibility: n >= 5 ? "hidden" : "" });
  }
  // Una pieza se despega un poco, baja y se desvanece. Si la interrumpieron a medio camino, sigue desde donde va
  function soltar(k, ms, retraso) {
    const el = capa[k], fin = `translateY(${BAJA[k]}%)`;
    const y = parseFloat((el.style.transform.match(/translateY\(([\d.]+)/) || [])[1]) || 0;
    if (y > 0) return Promise.all([animar(el, { transform: fin }, ms * .5, SALIDA), animar(el, { opacity: 0 }, ms * .5, "ease")]);
    return Promise.all([
      animar(el, [{ transform: "translateY(0%)", easing: "ease-out" }, { offset: .16, transform: "translateY(1%)", easing: "cubic-bezier(.6, 0, .3, 1)" }, { transform: fin }], ms, "linear", retraso),
      animar(el, [{ opacity: 1 }, { offset: .56, opacity: 1 }, { opacity: 0 }], ms, "linear", retraso)
    ]);
  }
  function marcar(n, lleno) {
    botones.forEach((b, i) => {
      const paso = i + 1;
      b.classList.toggle("hecho", paso < n);
      paso === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current");
      avances[i].style.transform = `scaleX(${paso < n || (paso === n && lleno) ? 1 : 0})`;
    });
  }
  let cotaVisible = false;
  function cotaInstantanea(si) {
    cotaVisible = si;
    poner(cota, { opacity: si ? "1" : "0", visibility: si ? "visible" : "hidden" });
    poner(linea, { clipPath: "inset(0% 0% 0% 0%)" }); poner(rotulo, { opacity: "1" }); poner(punto, { opacity: "1" });
  }
  function mostrarCota(retraso = 0) {
    if (cotaVisible) return Promise.resolve(true);
    cotaVisible = true;
    poner(cota, { visibility: "visible" });
    if (menos()) return animar(cota, { opacity: 1 }, 150, "ease");
    poner(cota, { opacity: "1" }); poner(rotulo, { opacity: "0" }); poner(punto, { opacity: "0" });
    poner(linea, { clipPath: "inset(100% 100% 0% 0%)" });
    return Promise.all([
      animar(punto, { opacity: 1 }, 120, "ease", retraso),
      animar(linea, { clipPath: "inset(0% 0% 0% 0%)" }, 320, SALIDA, retraso),
      animar(rotulo, { opacity: 1 }, 260, SALIDA, retraso + 180)
    ]);
  }
  function ocultarCota() { cotaInstantanea(false); }

  let actual = 1, turno = 0, terminado = 0; // terminado = paso que ya quedó completo en pantalla (0 si va a medias)
  function fijar(n) {
    detener();
    const e = reposo(n);
    for (const k in e) poner(capa[k], e[k]);
    piezas(n === 4 && !menos());
    tapar(n);
    actual = terminado = n;
    marcar(n, true);
    cotaInstantanea(n === 5);
  }

  // Avanza al paso n desde lo que se ve ahora (sirve también para terminar un paso interrumpido)
  function adelante(n, rapido, mio) {
    terminado = 0;
    return mover(n, rapido, mio).then(r => { if (mio === turno) terminado = n; return r; });
  }
  function mover(n, rapido, mio) {
    if (menos()) {
      const e = reposo(n), t = [];
      ["c2", "c3", "c4", "c5"].forEach(k => { if (capa[k].style.opacity !== e[k].opacity) t.push(animar(capa[k], { opacity: +e[k].opacity }, 150, "ease")); });
      return Promise.all(t).then(() => n === 5 && mio === turno ? mostrarCota() : true);
    }
    const f = !rapido ? 1 : n === 5 ? .8 : .5; // el desmolde se pide para verlo: casi a su ritmo
    if (n === 2) {
      poner(capa.c2, { opacity: "1" });
      return Promise.all([
        animar(capa.c2, { clipPath: ESTADO.c2[1].clipPath }, 600 * f, SALIDA),
        animar(capa.c2, { transform: ESTADO.c2[1].transform }, 720 * f, RESORTE)
      ]);
    }
    if (n === 3) return animar(capa.c3, { clipPath: ESTADO.c3[1].clipPath }, 900 * f, MOVER);
    if (n === 4) return animar(capa.c4, { clipPath: ESTADO.c4[1].clipPath }, 1300 * f, MOVER)
      .then(ok => { if (ok && mio === turno) { piezas(true); tapar(4); } return ok; });
    if (n === 5) {
      if (!(parseFloat(capa.c5.style.opacity) > 0)) piezas(true);
      return Promise.all([
        animar(capa.c5, { opacity: 1 }, 160 * f, "ease").then(ok => { if (ok && mio === turno) tapar(5); }),
        soltar("f", 640 * f, 60 * f),
        soltar("m1", 900 * f, 300 * f),
        soltar("m2", 900 * f, 440 * f),
        mostrarCota(1040 * f) // la cota entra mientras sale el último porón
      ]);
    }
    return Promise.resolve(true);
  }
  // Retrocede del paso n al n-1, por el mismo camino por el que llegó
  function atras(n) {
    terminado = 0;
    if (n === 5) ocultarCota();
    if (menos()) { const k = { 2: "c2", 3: "c3", 4: "c4", 5: "c5" }[n]; return animar(capa[k], { opacity: 0 }, 150, "ease"); }
    if (n === 5) {
      tapar(4);
      return Promise.all(Object.keys(BAJA).map(k => animar(capa[k], { transform: "translateY(0%)", opacity: 1 }, 320, SALIDA)))
        .then(r => r.every(Boolean) ? animar(capa.c5, { opacity: 0 }, 120, "ease") : false); // si lo interrumpen, la losa no se borra
    }
    if (n === 4) { piezas(false); tapar(0); }
    if (n === 4) return animar(capa.c4, { clipPath: ESTADO.c4[0].clipPath }, 380, SALIDA);
    if (n === 3) return animar(capa.c3, { clipPath: ESTADO.c3[0].clipPath }, 380, SALIDA);
    return Promise.all([
      animar(capa.c2, { clipPath: ESTADO.c2[0].clipPath }, 320, SALIDA),
      animar(capa.c2, { transform: ESTADO.c2[0].transform }, 320, SALIDA)
    ]);
  }

  // Clic en un paso: retoma desde el valor en pantalla, sin saltos, pasando por los pasos intermedios
  async function irA(obj) {
    const mio = ++turno;
    detener();
    marcar(obj, true);
    if (obj !== 5 || terminado !== 5) ocultarCota(); // si iba a medias, se vuelve a trazar completa
    if (menos()) { // sin movimiento: un solo fundido de 150 ms hacia el paso elegido
      const e = reposo(obj);
      piezas(false); tapar(0);
      actual = terminado = obj;
      await Promise.all(["c2", "c3", "c4", "c5"].map(k => animar(capa[k], { opacity: +e[k].opacity }, 150, "ease")));
      if (obj === 5 && mio === turno) mostrarCota();
      return;
    }
    if (obj >= actual && terminado !== actual) await adelante(actual, true, mio); // solo si quedó a medias
    while (mio === turno && actual !== obj) {
      if (obj > actual) { actual++; await adelante(actual, true, mio); }
      else { await atras(actual); if (mio === turno) terminado = --actual; }
    }
  }

  async function reproducir() {
    const mio = ++turno;
    fijar(1);
    marcar(1, false);
    const llenar = n => menos() ? (poner(avances[n - 1], { transform: "scaleX(1)" }), espera(PERIODO[n]))
                                : animar(avances[n - 1], { transform: "scaleX(1)" }, PERIODO[n], "linear");
    await llenar(1);
    for (let n = 2; n <= 5 && mio === turno; n++) {
      actual = n; marcar(n, false);
      await Promise.all([adelante(n, false, mio), llenar(n)]);
    }
  }

  botones.forEach(b => b.addEventListener("click", () => irA(+b.dataset.paso)));
  $("#verDeNuevo").addEventListener("click", () => {
    const flecha = $("#verDeNuevo svg");
    if (!menos() && flecha && flecha.animate) flecha.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(-360deg)" }], { duration: 560, easing: SALIDA });
    reproducir();
  });
  rm.addEventListener("change", () => { turno++; fijar(menos() ? 5 : actual); });

  if (menos()) { fijar(5); return; }
  fijar(1);
  // Arranca cuando los cinco cuadros y las máscaras están decodificados, el titular ya entró y el hero está a la vista
  const decodificar = src => { const im = new Image(); im.src = src; return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); };
  const listas = Promise.all($$("img.cuadro, img.pieza", fig).map(i => i.decode ? i.decode().catch(() => {}) : Promise.resolve())
    .concat(["/img/losa-mascara-porones.png"].map(decodificar)));
  const entrada = new Promise(r => setTimeout(r, 1000)); // la columna clara termina de abrirse
  const enVista = new Promise(r => {
    if (!("IntersectionObserver" in window)) return r();
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); r(); } }, { threshold: .3 });
    io.observe(fig);
  });
  Promise.all([listas, entrada, enVista]).then(() => { if (turno === 0) reproducir(); });
})();
