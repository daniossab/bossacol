/* Bossa · bloques de icopor en 3D para la tienda (sin librerías)
   Cada contenedor .bloque3d trae una imagen fija (hecha con este mismo visor) que se ve sin JS, sin WebGL o mientras carga;
   cuando el visor está listo pone encima un lienzo con la misma vista, que se puede girar.
   - data-bloque: "bloque-madre", "lamina", "lamina-medida" o "bloque-medida".
   - En una ficha de la tienda la pieza responde al formulario: el espesor elegido sale de la pila y las medidas
     escritas le dan forma al bloque. En la portada gira un poco al pasar el mouse.
   Un solo contexto WebGL dibuja todas las piezas, y solo cuando algo cambia y está a la vista: quieto no gasta nada. */
(function () {
  const sitios = [...document.querySelectorAll(".bloque3d")];
  if (!sitios.length) return;
  const MAX = 7, YAW = .62, PITCH = .47;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  /* ===== Piezas (metros). Caja = [x, y, z del centro, ancho, alto, fondo]; y = 0 es el piso ===== */
  const ESPESORES = [.02, .05, .10, .15, .20, .25, .30];
  function pila(elegida) { // de la más gruesa (abajo) a la más delgada; la elegida sale como un cajón
    let y = 0;
    return [...ESPESORES].reverse().map((e, i) => {
      const k = ESPESORES.length - 1 - i, caja = [0, y + e / 2, -.055 * i + (k === elegida ? .42 : 0), 2, e, 1];
      y += e + .008;
      return caja;
    });
  }
  const ESCENAS = {
    "bloque-madre": () => ({ cajas: [[0, .3, 0, 2, .6, 1]] }),
    "lamina": ({ elegida = -1 }) => ({ cajas: pila(elegida), r: 1.13, h: 1.12, z: -.02 }),
    "lamina-medida": ({ medidas }) => ({ cajas: medidas ? [pieza(medidas, [100, 200, 10])]
      : [[0, .07, 0, 2, .14, 1.1], [-.2, .195, -.12, 1.5, .1, .8], [-.42, .28, -.22, .95, .06, .52]] }),
    "bloque-medida": ({ medidas }) => ({ cajas: medidas ? [pieza(medidas, [60, 100, 60])]
      : [[.42, .44, -.38, .88, .88, .88], [-.62, .3, .1, .6, .6, .72], [.3, .2, .62, .46, .4, .46]] })
  };
  // Medidas en cm (ancho, largo, alto). Lo que falte por escribir usa un valor de referencia
  function pieza(m, ref) {
    let [a, l, h] = m.map((v, i) => v > 0 ? v : ref[i]);
    const mayor = Math.max(a, l, h), min = mayor * .008; // una medida muy pequeña se sigue viendo
    [a, l, h] = [a, l, h].map(v => Math.max(v, min) / 100);
    return [0, h / 2, 0, l, h, a];
  }

  /* ===== Dibujo: trazado de rayos contra cajas, con sombra suave, oclusión y el grano de las perlas del icopor ===== */
  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
  const FRAG = `precision highp float;varying vec2 v;
uniform vec3 uC[${MAX}];uniform vec3 uH[${MAX}];uniform vec3 uCam;uniform vec2 uAsp;
const vec3 FONDO=vec3(.9333,.9294,.9137);
float caja(vec3 p,vec3 h){vec3 q=abs(p)-h;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float mapa(vec3 p){float d=1e3;for(int i=0;i<${MAX};i++)d=min(d,caja(p-uC[i],uH[i]));return d;}
float sombra(vec3 o,vec3 l){float r=1.,t=.012;for(int i=0;i<28;i++){float d=mapa(o+l*t);r=min(r,.5+.5*d/(.17*t+.003));if(r<0.)break;t+=clamp(d*.8,.014,.16);}r=max(r,0.);return r*r*(3.-2.*r);}
float oclu(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<4;i++){float h=.012+.075*float(i);o+=(h-min(mapa(p+n*h),h))*s;s*=.72;}return clamp(1.-1.9*o,0.,1.);}
vec2 azar(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
vec2 perlas(vec2 u){vec2 c=floor(u),f=fract(u);float a=9.,b=9.,id=0.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=azar(c+g);float d=length(g+.04+.92*r-f);if(d<a){b=a;a=d;id=r.x;}else b=min(b,d);}
return vec2(smoothstep(0.,.5,b-a),id);}
void main(){
float cy=cos(uCam.x),sy=sin(uCam.x),cp=cos(uCam.y),sp=sin(uCam.y);
vec3 d=vec3(sy*cp,sp,cy*cp),der=vec3(cy,0.,-sy),arr=cross(d,der);
vec3 ro=vec3(0.,uCam.z,0.)+d*6.5,rd=normalize(-d*6.5+der*v.x*uAsp.x+arr*v.y*uAsp.y);
vec3 L=normalize(der*-.5+vec3(0.,1.,0.)+vec3(sy,0.,cy)*.62);
float t=1e3;vec3 n=vec3(0.),q=vec3(0.),H=vec3(1.),m=1./rd;
for(int i=0;i<${MAX};i++){vec3 k=abs(m)*uH[i],a=-m*(ro-uC[i])-k,b=a+2.*k;float x=max(a.x,max(a.y,a.z)),y=min(b.x,min(b.y,b.z));
if(x<y&&y>0.&&x<t){t=x;n=-sign(rd)*step(a.yzx,a)*step(a.zxy,a);H=uH[i];q=ro+rd*x-uC[i];}}
vec3 col;
if(t<1e3){vec3 p=ro+rd*t;
vec2 u=abs(n.y)>.5?q.xz:abs(n.x)>.5?q.zy:q.xy;
float cara=abs(dot(n,rd));vec2 g=perlas(u*58.+n.xy*7.+H.xy*13.);
float grano=((g.x-1.)*.052+(g.y-.5)*.03)*smoothstep(.12,.5,cara);
float dif=max(dot(n,L),0.),som=dif>0.?sombra(p+n*.004,L):0.;
float oc=oclu(p,n),piso=n.y>.5?1.:mix(.93,1.,smoothstep(0.,.3,p.y));
vec3 cielo=mix(vec3(.755,.755,.742),vec3(.90,.90,.89),.5+.5*n.y);
col=cielo*mix(.66,1.,oc)*piso*.935+vec3(.205,.202,.192)*dif*som+.085*max(dot(n,d),0.)*mix(.5,1.,oc);
vec3 e=H-abs(q)+abs(n)*9.;float borde=min(e.x,min(e.y,e.z))+.02*(1.-smoothstep(.0,.03,p.y));
col+=.035*(1.-smoothstep(.002,.011,borde))*(.35+som);
col=min(col,vec3(.992,.992,.984))*(1.+grano);
}else{float k=-ro.y/rd.y;col=FONDO;
if(k>0.){vec3 p=ro+rd*k;float lejos=1.-smoothstep(1.3,2.1,length(p.xz));
if(lejos>0.){float s=sombra(p+vec3(0.,.002,0.),L),o=oclu(p,vec3(0.,1.,0.));
col*=mix(vec3(1.),mix(vec3(.80,.80,.79),vec3(1.),s)*mix(vec3(.72,.72,.71),vec3(1.),o),lejos);}}}
gl_FragColor=vec4(col,1.);}`;

  // Se prepara al acercarse a la primera pieza: en la portada no compite con la animación del hero
  if (!("IntersectionObserver" in window)) return;
  const cerca = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { cerca.disconnect(); preparar(); } }, { rootMargin: "700px 0px" });
  sitios.forEach(s => cerca.observe(s));

  function preparar() {
  const lienzoGL = document.createElement("canvas");
  // Si el equipo dibujaría por software, se quedan las imágenes fijas
  const gl = lienzoGL.getContext("webgl", { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: !window.BLOQUES3D_PRUEBA });
  if (!gl) return;
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([tipo, src]) => {
    const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  });
  gl.linkProgram(prog);
  // El sombreador se compila en paralelo cuando se puede: mientras tanto la página sigue libre y se ve la imagen fija
  const paralelo = gl.getExtension("KHR_parallel_shader_compile");
  (function esperar() {
    if (paralelo && !gl.isContextLost() && !gl.getProgramParameter(prog, paralelo.COMPLETION_STATUS_KHR)) return void setTimeout(esperar, 30);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    iniciar();
  })();

  function iniciar() {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p");
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(prog, n), uC = U("uC"), uH = U("uH"), uCam = U("uCam"), uAsp = U("uAsp");

    // Encuadre: la pieza cabe siempre, en cualquier giro. Devuelve centro y escala
    function encuadre(cajas, fijo) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, h = 0, r = 0;
      cajas.forEach(([x, y, z, a, b, c]) => { x0 = Math.min(x0, x - a / 2); x1 = Math.max(x1, x + a / 2); z0 = Math.min(z0, z - c / 2); z1 = Math.max(z1, z + c / 2); h = Math.max(h, y + b / 2); });
      let cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (fijo) return { cx: 0, cz: fijo.z, h: fijo.h, s: escala(fijo.r, fijo.h) };
      cajas.forEach(([x, , z, a, , c]) => { r = Math.max(r, Math.hypot(Math.abs(x - cx) + a / 2, Math.abs(z - cz) + c / 2)); });
      return { cx, cz, h, s: escala(r, h) };
    }
    const escala = (r, h) => Math.max(r / .8, (r * Math.sin(PITCH) + h / 2 * Math.cos(PITCH)) / .56);

    function dibujar(v) {
      const an = v.lienzo.width, al = v.lienzo.height;
      if (!an || !al) return;
      // Se dibuja al doble y se reduce al copiar: así los bordes salen limpios sin suavizado en el sombreador
      const f = Math.min(2, 1400 / an), W = Math.round(an * f), H = Math.round(al * f);
      if (lienzoGL.width < W || lienzoGL.height < H) { lienzoGL.width = Math.max(W, lienzoGL.width); lienzoGL.height = Math.max(H, lienzoGL.height); }
      gl.viewport(0, lienzoGL.height - H, W, H);
      const { cx, cz, h, s } = v.enc, C = new Float32Array(MAX * 3), M = new Float32Array(MAX * 3);
      for (let i = 0; i < MAX; i++) {
        const c = v.cajas[i];
        if (!c) { C[i * 3 + 1] = -50; continue; }
        C.set([(c[0] - cx) / s, c[1] / s, (c[2] - cz) / s], i * 3); M.set([c[3] / 2 / s, c[4] / 2 / s, c[5] / 2 / s], i * 3);
      }
      gl.uniform3fv(uC, C); gl.uniform3fv(uH, M);
      gl.uniform3f(uCam, v.yaw, v.pitch, h / 2 / s);
      gl.uniform2f(uAsp, 1, al / an);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      v.ctx.imageSmoothingQuality = "high";
      v.ctx.drawImage(lienzoGL, 0, 0, W, H, 0, 0, an, al);
    }

    /* ===== Un visor por contenedor ===== */
    const visores = [];
    let marca = 0, corriendo = false;
    const pedir = () => { if (!corriendo) { corriendo = true; marca = 0; requestAnimationFrame(cuadro); } };
    function cuadro(t) {
      const dt = marca ? Math.min(.05, (t - marca) / 1000) : 1 / 60; marca = t;
      let sigue = false;
      visores.forEach(v => { if (v.visible && (v.sucio || v.vivo)) { avanzar(v, dt, t); dibujar(v); v.sucio = false; if (v.vivo) sigue = true; } });
      if (sigue) requestAnimationFrame(cuadro); else corriendo = false;
    }
    const mezcla = (a, b, k) => a + (b - a) * k;
    function avanzar(v, dt, t) {
      let vivo = false;
      // Giro: resorte sin rebote hacia el ángulo pedido; conserva la velocidad con que se soltó
      if (!v.arrastrando) {
        const w = v.fuerza, x = v.yaw - v.yawFin, c = v.vel + w * x, e = Math.exp(-w * dt);
        v.yaw = v.yawFin + (x + c * dt) * e; v.vel = (v.vel - w * c * dt) * e;
        if (Math.abs(v.yaw - v.yawFin) < 4e-4 && Math.abs(v.vel) < 4e-3) { v.yaw = v.yawFin; v.vel = 0; } else vivo = true;
      }
      // Cambio de forma: 420 ms, siempre desde lo que se ve en ese momento
      if (v.cambio) {
        const c = v.cambio, k = c.t0 ? Math.min(1, (t - c.t0) / 420) : 0, s = 1 - Math.pow(1 - k, 4);
        if (!c.t0) c.t0 = t;
        v.cajas = c.a.map((q, i) => q.map((n, j) => mezcla(n, c.b[i][j], s)));
        v.enc = Object.fromEntries(Object.keys(c.eb).map(n => [n, mezcla(c.ea[n], c.eb[n], s)]));
        if (k >= 1) { v.cajas = c.fin; v.cambio = null; } else vivo = true;
      }
      v.vivo = vivo;
    }
    function forma(v, datos, directo) {
      const e = ESCENAS[v.tipo](datos), enc = encuadre(e.cajas, e.r && e);
      if (directo || quieto.matches || !v.cajas) { v.cajas = e.cajas; v.enc = enc; v.cambio = null; }
      else {
        // Las cajas que sobran se funden dentro de la primera, y las que faltan salen de ella
        const n = Math.max(v.cajas.length, e.cajas.length), dentro = q => [q[0], q[1], q[2], q[3] * .98, q[4] * .98, q[5] * .98];
        const llenar = l => Array.from({ length: n }, (_, i) => l[i] || dentro(l[0]));
        v.cambio = { a: llenar(v.cajas), b: llenar(e.cajas), fin: e.cajas, ea: v.enc, eb: enc, t0: 0 };
      }
      v.sucio = v.vivo = true; pedir();
    }

    sitios.forEach((sitio, orden) => {
      const tipo = sitio.dataset.bloque, img = sitio.querySelector("img");
      if (!ESCENAS[tipo] || !img) return;
      const lienzo = document.createElement("canvas");
      lienzo.className = "lienzo3d"; lienzo.setAttribute("aria-hidden", "true");
      img.after(lienzo);
      const v = { tipo, sitio, lienzo, ctx: lienzo.getContext("2d", { alpha: false }), yaw: YAW, yawFin: YAW, pitch: PITCH, vel: 0, fuerza: 7, visible: false, sucio: true, vivo: false, orden };
      visores.push(v);

      // Ficha de la tienda: la pieza responde al formulario
      const ficha = sitio.closest(".producto");
      const leer = () => {
        if (!ficha) return {};
        const dims = [...ficha.querySelectorAll(".dim")].map(d => numero(d.value));
        return { elegida: tipo === "lamina" ? +ficha.querySelector(".variante").value : -1, medidas: dims.some(n => n > 0) ? dims : null };
      };
      forma(v, {}, true); // empieza igual a la imagen fija; al verse toma lo elegido en el formulario
      if (ficha) {
        v.alVerse = () => forma(v, leer());
        const refrescar = () => forma(v, leer());
        ficha.addEventListener("input", e => { if (e.target.matches(".dim, .variante")) refrescar(); });
        ficha.querySelector(".agregar").addEventListener("click", () => setTimeout(refrescar)); // al agregar se vacían las medidas
      }

      // Arrastrar para girar (en celular solo en horizontal: en vertical la página se sigue desplazando)
      if (!sitio.closest("a")) {
        sitio.classList.add("girable");
        const pista = document.createElement("span");
        pista.className = "pista-giro"; pista.setAttribute("aria-hidden", "true");
        pista.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c0-2.2 4-4 9-4s9 1.8 9 4-4 4-9 4"/><path d="m15 13-3 3 3 3"/></svg>';
        sitio.append(pista);
        let x = 0, y = 0, tm = 0;
        lienzo.addEventListener("pointerdown", e => {
          if (e.button) return;
          lienzo.setPointerCapture(e.pointerId); v.arrastrando = true; v.vel = 0; x = e.clientX; y = e.clientY; tm = e.timeStamp;
          sitio.classList.add("girando", "girado");
        });
        lienzo.addEventListener("pointermove", e => {
          if (!v.arrastrando) return;
          const g = -(e.clientX - x) * .009, dt = Math.max(1, e.timeStamp - tm) / 1000;
          v.yaw += g; v.yawFin = v.yaw; v.vel = mezcla(v.vel, g / dt, .5);
          if (e.pointerType === "mouse") v.pitch = Math.min(1.1, Math.max(.16, v.pitch + (e.clientY - y) * .006));
          x = e.clientX; y = e.clientY; tm = e.timeStamp; v.sucio = true; pedir();
        });
        const soltar = e => {
          if (!v.arrastrando) return;
          v.arrastrando = false; sitio.classList.remove("girando");
          if (quieto.matches || e.timeStamp - tm > 80) v.vel = 0;
          v.vel = Math.max(-9, Math.min(9, v.vel)); v.fuerza = 4.5; v.yawFin = v.yaw + v.vel / v.fuerza; v.vivo = true; pedir();
        };
        lienzo.addEventListener("pointerup", soltar); lienzo.addEventListener("pointercancel", soltar);
      } else {
        const a = sitio.closest("a"), girar = si => { if (quieto.matches) return; v.fuerza = 6; v.yawFin = YAW + (si ? -.75 : 0); v.vivo = true; pedir(); };
        a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") girar(true); });
        a.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") girar(false); });
      }
    });

    const medir = v => {
      const r = v.sitio.querySelector("img").getBoundingClientRect(), d = Math.min(2, Math.max(1, devicePixelRatio || 1));
      const w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (w && h && (v.lienzo.width !== w || v.lienzo.height !== h)) { v.lienzo.width = w; v.lienzo.height = h; v.sucio = true; if (v.visible) pedir(); }
    };
    const ro = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => medir(visores.find(v => v.sitio === e.target))));
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = visores.find(q => q.sitio === e.target), antes = v.visible;
      v.visible = e.isIntersecting;
      if (!v.visible || antes) return;
      medir(v);
      if (!v.listo) {
        v.listo = true;
        // Primera vez: medio giro corto que muestra que la pieza tiene volumen, y queda en la misma vista de la imagen fija
        if (!quieto.matches && !v.arrastrando) { v.fuerza = 3.6; v.vel = v.sitio.closest("a") ? 1.6 : 2.4; v.vivo = true; }
        dibujar(v); v.sitio.classList.add("con-3d");
        if (v.alVerse) v.alVerse();
      }
      v.sucio = true; pedir();
    }), { rootMargin: "40px" });
    visores.forEach(v => { if (ro) ro.observe(v.sitio); io.observe(v.sitio); });

    lienzoGL.addEventListener("webglcontextlost", () => { // vuelve la imagen fija
      io.disconnect(); if (ro) ro.disconnect();
      visores.forEach(v => { v.visible = false; v.sitio.classList.remove("con-3d", "girable"); v.lienzo.remove(); });
    });

    // Para generar las imágenes fijas (ver DESIGN.md): dibuja una escena suelta en un lienzo de lado x lado
    window.bloque3dFija = (tipo, lado, datos = {}) => {
      const lienzo = document.createElement("canvas"); lienzo.width = lienzo.height = lado;
      const e = ESCENAS[tipo](datos);
      dibujar({ lienzo, ctx: lienzo.getContext("2d"), cajas: e.cajas, enc: encuadre(e.cajas, e.r && e), yaw: YAW, pitch: PITCH });
      return lienzo.toDataURL("image/png");
    };
  }
  }
})();
