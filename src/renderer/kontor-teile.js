/* Erzeugt aus src/teile mit tools/teile-bauen.mjs. Bitte dort ändern. */
(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/teile/jahreswechsel.js
  var jahreswechsel_exports = {};
  __export(jahreswechsel_exports, {
    ARTEN: () => ARTEN,
    artFuer: () => artFuer,
    jahreswechsel: () => jahreswechsel
  });
  function jahreswechsel(jahr, art = artFuer(jahr)) {
    if (laeuft2) laeuft2();
    const e = document.createElement("div");
    e.className = "jahreswechsel " + art;
    e.setAttribute("role", "status");
    e.setAttribute("aria-label", "Willkommen im Jahr " + jahr);
    document.body.append(e);
    const ab = new AbortController();
    let takt2 = 0, uhr = 0;
    const ende = () => {
      if (laeuft2 !== ende) return;
      laeuft2 = null;
      ab.abort();
      cancelAnimationFrame(takt2);
      clearTimeout(uhr);
      e.classList.add("fort");
      setTimeout(() => e.remove(), 700);
    };
    laeuft2 = ende;
    setTimeout(() => {
      if (!ab.signal.aborted) ["pointerdown", "keydown"].forEach((t) => addEventListener(t, ende, { signal: ab.signal, capture: true, passive: true }));
    }, 400);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("d-ruhig")) {
      e.innerHTML = `<p class="jw-ruhig">${jahr}</p>`;
      uhr = setTimeout(ende, 5e3);
      return ende;
    }
    if (art === "dos") {
      const pre = document.createElement("pre");
      e.append(pre);
      const z = [`POSTKONTOR-DOS Version ${jahr % 100}.0`, "(C) JK Soft, Leipzig", "", `C:\\>DEL JAHR${jahr - 1}.STRESS`, "1 Datei(en) gelöscht.", "", `C:\\>JAHR${jahr}.EXE /VOLLGAS`, "Lade Feierabend ........ OK", "Lade Kundschaft ........ OK", "Lade Kaffee ............ OK", "", `Willkommen in ${jahr}!`, "", "C:\\>"].join("\n");
      let i = 0;
      const tippen = () => {
        if (laeuft2 !== ende) return;
        i++;
        pre.textContent = z.slice(0, i) + "█";
        uhr = setTimeout(i < z.length ? tippen : ende, i < z.length ? z[i - 1] === "\n" ? 230 : 26 : 4200);
      };
      tippen();
      return ende;
    }
    const c = document.createElement("canvas");
    e.append(c);
    const g = c.getContext("2d"), b = innerWidth, h2 = innerHeight, s = Math.min(devicePixelRatio || 1, 1.5), mx = b / 2, my = h2 * 0.45;
    c.width = b * s;
    c.height = h2 * s;
    g.scale(s, s);
    const m = document.createElement("canvas"), mb = m.width = 900, mh = m.height = 300, k = m.getContext("2d", { willReadFrequently: true });
    k.font = `600 250px 'Cormorant Garamond', Georgia, serif`;
    k.textAlign = "center";
    k.textBaseline = "middle";
    k.fillText(jahr, mb / 2, mh / 2);
    const D = k.getImageData(0, 0, mb, mh).data, P2 = [], gr = Math.min(1.1, b / 1e3);
    for (let y = 0; y < mh; y += 5) for (let x = 0; x < mb; x += 5) if (D[(y * mb + x) * 4 + 3] > 120) P2.push([mx + (x - mb / 2) * gr, my + (y - mh / 2) * gr]);
    const T3 = P2.map(([x, y]) => {
      const w = Math.random() * 6.283, r = zufall(0.25, 0.75) * Math.hypot(b, h2), v = Math.random();
      return {
        x,
        y,
        w,
        v,
        r,
        t: FARBE[art][v < 0.5 ? 0 : 1] + zufall(-12, 12),
        g: zufall(0.7, 1.7),
        a: art === "goldregen" ? [zufall(0, b), -zufall(20, h2)] : art === "polarlicht" ? [zufall(-50, b + 50), h2 * 0.3 + Math.sin(v * 12) * 90 + zufall(-80, 80)] : [zufall(0, b), zufall(0, h2)]
      };
    });
    let t0 = 0;
    const malen2 = (n) => {
      if (laeuft2 !== ende) return;
      t0 = t0 || n;
      const z = (n - t0) / 1e3;
      if (z > DAUER) {
        ende();
        return;
      }
      takt2 = requestAnimationFrame(malen2);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, b, h2);
      g.globalCompositeOperation = "lighter";
      const raus = weich2((z - 8) / 3), O = [];
      if (art === "loch") {
        const R = 46 * weich2(z / 1.2) * (1 - weich2((z - 3.4) / 1)) + 60 * weich2((z - 8) / 0.8) * (1 - weich2((z - 10.2) / 0.7));
        if (R > 1) {
          g.lineWidth = 1;
          for (let i = 0; i < 26; i++) {
            g.strokeStyle = `hsla(${i % 3 ? 262 : 43},95%,76%,${0.55 * (1 - i / 28)})`;
            g.beginPath();
            g.ellipse(mx, my, R * (1.3 + i * 0.11), R * (1.3 + i * 0.11) * 0.34, -0.3, z * (2.4 - i * 0.05) + i, z * (2.4 - i * 0.05) + i + 3.8);
            g.stroke();
          }
          g.globalCompositeOperation = "source-over";
          g.fillStyle = "#030106";
          g.beginPath();
          g.arc(mx, my, R, 0, 7);
          g.fill();
          g.globalCompositeOperation = "lighter";
        }
      }
      if (art === "polarlicht") for (let i = 0; i < 5; i++) {
        const v = g.createLinearGradient(0, h2 * 0.05, 0, h2 * 0.7);
        v.addColorStop(0, "transparent");
        v.addColorStop(0.5, `hsla(${150 + i * 32},90%,60%,${0.1 * weich2(z / 2) * (1 - raus)})`);
        v.addColorStop(1, "transparent");
        g.strokeStyle = v;
        g.lineWidth = h2 * 0.34;
        g.beginPath();
        for (let x = -40; x <= b + 40; x += 40) {
          const y = h2 * 0.36 + Math.sin(x / 260 + z * 0.5 + i) * 60 + i * 14;
          x < 0 ? g.moveTo(x, y) : g.lineTo(x, y);
        }
        g.stroke();
      }
      for (const q of T3) {
        let x, y, l = 1;
        const an = weich2((z - 0.4 - q.v * 1.6) / 2.6);
        if (art === "loch") {
          const rein = weich2(z / 2.4), auf2 = weich2((z - 3 - q.v * 0.6) / 1.8), w = q.w + z * 1.1 + rein * 4, r = q.r * (1 - rein);
          x = mx + Math.cos(w) * r;
          y = my + Math.sin(w) * r * 0.7;
          x += (q.x - x) * auf2;
          y += (q.y - y) * auf2;
          const zr = weich2((z - 8.3 - q.v * 0.8) / 1.4), dx = x - mx, dy = y - my, c1 = Math.cos(zr * 3), s1 = Math.sin(zr * 3);
          x = mx + (dx * c1 - dy * s1) * (1 - zr);
          y = my + (dx * s1 + dy * c1) * (1 - zr);
          l = 1 - weich2((zr - 0.8) / 0.2);
        } else {
          x = q.a[0] + (q.x - q.a[0]) * an + Math.sin(z * 1.3 + q.w) * (1 - an) * 24;
          y = q.a[1] + (q.y - q.a[1]) * an;
          if (art === "goldregen") y += raus * raus * h2 * (0.5 + q.v);
          else if (art === "polarlicht") {
            y -= raus * h2 * 0.4 * q.v;
            x += Math.sin(z + q.w) * raus * 60;
          } else {
            x += Math.cos(q.w) * raus * 260 * q.v;
            y += Math.sin(q.w) * raus * 260 * q.v;
          }
          l = weich2(z / 0.8) * (1 - weich2((raus - 0.5) / 0.5));
        }
        const f = l * (0.55 + 0.45 * Math.sin(z * 5 * q.g + q.w));
        if (f < 0.02) continue;
        if (art === "sternbild" && q.v < 0.16) O.push([x, y]);
        g.fillStyle = `hsla(${q.t},95%,${art === "goldregen" ? 66 : 76}%,${f.toFixed(2)})`;
        g.fillRect(x - q.g, y - q.g, q.g * 2, q.g * 2);
      }
      if (O.length) {
        g.lineWidth = 0.6;
        g.strokeStyle = `hsla(232,90%,82%,${(0.4 * weich2((z - 3) / 2) * (1 - raus)).toFixed(3)})`;
        g.beginPath();
        for (let i = 1; i < O.length; i++) for (let j = Math.max(0, i - 14); j < i; j++) if (Math.hypot(O[i][0] - O[j][0], O[i][1] - O[j][1]) < 52) {
          g.moveTo(O[i][0], O[i][1]);
          g.lineTo(O[j][0], O[j][1]);
        }
        g.stroke();
      }
    };
    document.fonts.load("600 250px 'Cormorant Garamond'", String(jahr)).catch(() => {
    });
    takt2 = requestAnimationFrame(malen2);
    return ende;
  }
  var ARTEN, artFuer, DAUER, FARBE, zufall, weich2, laeuft2;
  var init_jahreswechsel = __esm({
    "src/teile/jahreswechsel.js"() {
      ARTEN = ["loch", "goldregen", "dos", "polarlicht", "sternbild"];
      artFuer = (jahr) => ARTEN[((jahr - 2027) % ARTEN.length + ARTEN.length) % ARTEN.length];
      DAUER = 11;
      FARBE = { loch: [262, 45], goldregen: [43, 36], polarlicht: [150, 280], sternbild: [225, 262] };
      zufall = (a, b) => a + Math.random() * (b - a);
      weich2 = (w) => {
        w = Math.max(0, Math.min(1, w));
        return w * w * (3 - 2 * w);
      };
      laeuft2 = null;
    }
  });

  // src/teile/bilder.js
  var GEMEINSAM = `#version 300 es
precision highp float;
out vec4 aus;
uniform float t; uniform vec2 res; uniform vec2 maus; uniform float mode,glanz;
#define HIMMEL (mode>.5&&mode<1.5)
#define HELL (mode>1.5&&mode<2.5)
#define NACHT (mode>2.5)
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
/* Fotostudio aus Lichtflächen: das, was Metall und Glas spiegeln */
vec3 studio(vec3 d,float rau){
  float w=.03+rau*.35; vec3 c=mix(vec3(.05,.035,.09),vec3(.20,.16,.30),smoothstep(-.6,.9,d.y));
  c+=vec3(.95,.93,.92)*smoothstep(.1,1.,d.z)*smoothstep(-.75,.55,d.y)*.95; if(HELL)c=c*.75+mix(vec3(.42,.38,.40),vec3(1.05,1.02,1.03),smoothstep(-.6,.5,d.y))*.55;
  if(HIMMEL)c=mix(vec3(.20,.20,.15),vec3(.50,.62,.84),smoothstep(-.12-rau,.12+rau,d.y));
  float a=atan(d.x,d.z);
  float oben=smoothstep(.42-w,.42+w,d.y)*(1.-smoothstep(.86-w,.86+w,d.y));
  c+=vec3(2.3,2.2,2.1)*oben*smoothstep(1.15+w,1.15-w,abs(a+.45));
  c+=vec3(1.9,1.8,2.2)*smoothstep(.13+w,.13-w,abs(a-1.05))*smoothstep(.75+w,.75-w,abs(d.y));
  c+=vec3(.9,.55,1.7)*smoothstep(.10+w,.10-w,abs(a+1.55))*smoothstep(.7+w,.7-w,abs(d.y));
  if(glanz!=0.)c+=vec3(5.2,4.9,5.6)*smoothstep(.16+w,0.,abs(a+d.y*.5-glanz))*smoothstep(-.7,.2,d.z);
  c+=vec3(.55,.42,.32)*smoothstep(-.35+w,-.35-w,d.y)*.7;
  return c;}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
/* Schwarzes Loch: Lichtstrahlen werden wirklich gebogen, die Scheibe dreht sich */
vec4 singularitaet(vec2 uv,float zeit){
  float ne=.20; vec3 ro=vec3(0.,9.*sin(ne),-9.*cos(ne)); vec3 vor=normalize(-ro),re=vec3(1,0,0),ob=cross(vor,re); float ro2=.18; uv=mat2(cos(ro2),sin(ro2),-sin(ro2),cos(ro2))*uv;
  vec3 v=normalize(vor*1.25+re*uv.x+ob*uv.y),p=ro; vec3 hv=cross(p,v); float h=dot(hv,hv); vec3 c=vec3(0.); float a=0.,nah=99.; int quer=0;
  for(int i=0;i<150;i++){ float r=length(p); if(r<1.){a=1.;break;} if(r>13.&&dot(p,v)>0.)break; nah=min(nah,r); float dt=clamp(r*.085,.03,.9); v+=-1.5*h*p/pow(r,5.)*dt; vec3 n=p+v*dt;
    if(p.y*n.y<0.&&++quer<3){ vec3 x=mix(p,n,p.y/(p.y-n.y)); float d=length(x.xz); if(d>2.3&&d<7.2){ float w=atan(x.z,x.x)+zeit*7./pow(d,1.5); float g=.45+.85*fbm(vec2(d*3.2,3.*cos(w)+9.))*fbm(vec2(d*9.,3.*sin(w)+4.))*2.6;
        float dop=1.+.62*x.x/d; float t2=smoothstep(2.3,6.6,d); vec3 f=mix(vec3(1.7,1.25,.85),mix(vec3(1.15,.45,1.7),vec3(.28,.10,.85),t2),smoothstep(0.,.42,t2)); float st=smoothstep(2.3,2.6,d)*smoothstep(7.2,4.4,d);
        c+=(1.-a)*f*g*st*dop*dop*1.25; a+=(1.-a)*st*.72; } }
    p=n; }
  c+=vec3(1.3,1.1,1.6)*exp(-abs(nah-1.5)*22.)*.7*(1.-a*.6); return vec4(c,a);}
`;
  var ZEICHEN = `uniform vec2 dreh;
float strecke(vec2 p,vec2 a,vec2 b){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));}
float zug(vec3 p,float d2,float z,float h,float r){vec2 w=vec2(d2+r,abs(p.z-z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
vec2 k2(vec2 p){return vec2(p.x-32.,32.-p.y)/30.;}
vec2 karte(vec3 p){
  if(p.z<0.)p.xz=-p.xz; /* Rückseite trägt dasselbe Zeichen */
  vec3 q=abs(p)-vec3(1.,1.,.17)+vec3(.42,.42,.0); float t2=length(max(q.xy,0.))-.42; vec2 w=vec2(t2+.09,abs(p.z)-.17+.09); float tafel=min(max(w.x,w.y),0.)+length(max(w,0.))-.09;
  /* Brief aus Papier: Blatt, zwei Seitenlaschen, Unterlasche, Klappe */
  vec2 a=abs(p.xy)-vec2(.66,.45)+.07; float blatt=zug(p,length(max(a,0.))+min(max(a.x,a.y),0.)-.07,.24,.05,.03);
  float innen=max(abs(p.x)-.655,abs(p.y)-.445);
  float unten=zug(p,max(innen,(p.y+.45)*.80-(.66-abs(p.x))*.55+.02),.30,.022,.016);
  float klappe=zug(p,max(innen,-(p.y+.075)*.80+abs(p.x)*.62-.0),.335,.026,.02);
  /* Siegel aus Gold mit unruhigem Rand, darin das K */
  vec2 m=p.xy-vec2(0.,-.045); float w2=atan(m.y,m.x), rs=.232+.012*sin(w2*5.+.6)+.008*sin(w2*9.+2.);
  float siegel=zug(p,(length(m)-rs)*.92,.40,.050,.035), mulde=zug(p,length(m)-.158,.455,.022,.012); siegel=max(siegel,-mulde);
  vec2 q2=m*4.55; float kk=min(min(strecke(q2,vec2(-.27,.5),vec2(-.27,-.5)),strecke(q2,vec2(.34,.5),vec2(-.2,-.04))),strecke(q2,vec2(-.02,.12),vec2(.36,-.5)));
  float kz=zug(p,kk/4.55-.022,.445,.026,.010);
  vec2 r=vec2(tafel,1.); float papier=min(blatt,min(unten,klappe)); if(papier<r.x)r=vec2(papier,4.); if(siegel<r.x)r=vec2(siegel,3.); if(kz<r.x)r=vec2(kz,3.); return r;}
vec3 norm(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*karte(p+e.xyy).x+e.yyx*karte(p+e.yyx).x+e.yxy*karte(p+e.yxy).x+e.xxx*karte(p+e.xxx).x);}
mat3 R;
vec3 stoff(vec3 p,vec3 n,vec3 d,float m,bool tief){
  float fr=pow(1.-max(dot(n,-d),0.),5.); vec3 r=reflect(d,n);
  float ao=clamp(karte(p+n*.09).x/.09,0.,1.)*.6+.4*clamp(karte(p+n*.25).x/.25,0.,1.);
  vec3 L=R*normalize(vec3(-.5,.75,.8)); float sh=1.,s=.03; for(int i=0;i<18;i++){float h=karte(p+n*.01+L*s).x;sh=min(sh,9.*h/s);s+=clamp(h,.02,.12);if(sh<.01||s>1.2)break;} sh=clamp(sh,0.,1.);
  vec3 rw=r*R;
  if(m<1.5){ /* farbiges Glas: Tiefe, innere Lichtkante, klare Oberfläche */
    vec3 rf=refract(d,n,.67); vec3 pi=p+rf*.30; float lin=.5+.5*sin(pi.x*2.2-pi.y*3.1+.6); float kante=smoothstep(.62,1.02,max(abs(p.x),abs(p.y)));
    vec3 b=mix(vec3(.045,.010,.17),vec3(.30,.085,.78),clamp(.5+pi.y*.38-pi.x*.18+.18*lin,0.,1.)); b+=vec3(.42,.28,.85)*kante*.38*(.4+.6*smoothstep(-1.,1.,-p.y+p.x));
    return b*(.28+.72*sh)*ao+studio(rw,.02)*(.045+.95*fr)*mix(.6,1.,ao);}
  if(m>3.5){ /* Papier: matt, warm, mit weichem Schatten */ float l=max(dot(n,L),0.)*sh; vec3 pa=vec3(.93,.90,.985); return pa*(.30+.20*n.y+.78*l)*mix(.38,1.,ao)+vec3(.55,.40,.95)*fr*.35; }
  vec3 f=m<2.5?vec3(.95,.95,.98):vec3(1.,.71,.29); float rau=m<2.5?.13:.07;
  vec3 sp=studio(rw,rau); return (sp*mix(f,vec3(1.),fr)*1.05+f*.05)*mix(.45,1.,ao)*mix(.72,1.,sh);}
void main(){
  vec3 col=vec3(0.); float al=0.;
  float cx=cos(dreh.y),sx=sin(dreh.y),cy=cos(dreh.x),sy=sin(dreh.x);
  R=mat3(1,0,0,0,cx,-sx,0,sx,cx)*mat3(cy,0,sy,0,1,0,-sy,0,cy); R=transpose(R);
  for(int a=0;a<2;a++){ vec2 o=(a==0?vec2(-.25,.25):vec2(.25,-.25)); vec2 uv=(gl_FragCoord.xy+o-.5*res)/res.y*2.;
    vec3 ro=R*vec3(0,0,5.2),rd=R*normalize(vec3(uv*.285,-1.)); float s=3.4; vec2 h=vec2(1.);
    for(int i=0;i<72;i++){h=karte(ro+rd*s);if(h.x<.0008||s>7.)break;s+=h.x*.92;}
    if(s<7.&&h.x<.01){ vec3 p=ro+rd*s,n=norm(p);
      if(h.y>1.5&&h.y<3.5){ /* gebürstetes Metall: feine Riefen kippen die Oberfläche */ float st=ns(vec2(p.x*7.+p.y*3.,(p.y-p.x*.3)*230.))-.5; n=normalize(n+vec3(0,st*(h.y<2.5?.07:.035),0)); }
      vec3 c=stoff(p,n,rd,h.y,false); vec3 r=reflect(rd,n); float s2=.02; vec2 g=vec2(1.); for(int i=0;i<26;i++){g=karte(p+n*.004+r*s2);if(g.x<.002||s2>1.8)break;s2+=g.x;}
      if(g.x<.004&&s2<1.8){vec3 p2=p+n*.004+r*s2; vec3 c2=stoff(p2,norm(p2),r,g.y,true); float kr=h.y>3.5?.02:h.y<1.5?.07+.9*pow(1.-max(dot(n,-rd),0.),5.):.8; c=mix(c,c2*(h.y>2.5?vec3(1.,.71,.29):vec3(.95)),kr);}
      col+=film(c); al+=1.; } }
  col*=.5; al*=.5; aus=vec4(pow(col,vec3(.9)),al);
}
`;

  // src/teile/zeichen3d.js
  var ruhig = () => false;
  var reduziert = () => ruhig() || matchMedia("(prefers-reduced-motion: reduce)").matches;
  var weich = (w) => w < 0.5 ? 4 * w * w * w : 1 - Math.pow(2 - 2 * w, 3) / 2;
  var VOLL = Math.PI * 2;
  var GROESSTE = 512;
  function winkel(art, s) {
    const schwung = 0.15 * Math.sin(s * 0.9);
    if (art === "dreh") return s / 9 % 1 * VOLL;
    if (art === "start") return VOLL * weich(Math.min(1, s / 2.4)) + (s > 2.4 ? 0.15 * Math.sin((s - 2.4) * 0.9) : 0);
    const r = s % 14;
    return schwung + (r > 11 ? VOLL * weich((r - 11) / 3) : 0);
  }
  var G = null;
  var kaputt = false;
  var laeuft = false;
  var letzt = 0;
  var PLAETZE = /* @__PURE__ */ new Set();
  function bauen() {
    const cv = document.createElement("canvas");
    cv.width = cv.height = GROESSTE;
    const gl = cv.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: document.documentElement.classList.contains("os-mac") ? "low-power" : "high-performance" });
    if (!gl) throw new Error("WebGL2 fehlt");
    cv.addEventListener("webglcontextlost", () => aufgeben("Grafik verloren"));
    const teil = (art, q) => {
      const x = gl.createShader(art);
      gl.shaderSource(x, q);
      gl.compileShader(x);
      return x;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, teil(gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"));
    gl.attachShader(pr, teil(gl.FRAGMENT_SHADER, GEMEINSAM + ZEICHEN));
    gl.bindAttribLocation(pr, 0, "p");
    gl.linkProgram(pr);
    G = { cv, gl, pr, orte: {}, fertig: false, neben: gl.getExtension("KHR_parallel_shader_compile") };
  }
  function bereit() {
    if (G.fertig) return true;
    const { gl, pr, neben } = G;
    if (neben && !gl.getProgramParameter(pr, neben.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || "Bildprogramm");
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 0);
    return G.fertig = true;
  }
  function aufgeben(grund) {
    if (kaputt) return;
    kaputt = true;
    console.warn("Räumliches Zeichen nicht möglich:", grund);
    for (const p of PLAETZE) {
      p.cv.remove();
      p.bild.classList.remove("k3d-ersatz");
      if (p.rahmen) p.rahmen.classList.remove("k3d-an");
    }
    PLAETZE.clear();
    G = null;
  }
  function malen(p, jetzt) {
    const { gl, orte, cv, pr } = G, u = (n2) => orte[n2] || (orte[n2] = gl.getUniformLocation(pr, n2));
    const n = Math.min(GROESSTE, Math.round(p.cv.clientWidth * 2));
    if (n < 2) return;
    if (p.cv.width !== n || p.cv.height !== n) p.cv.width = p.cv.height = n;
    const still2 = reduziert(), s = (jetzt - p.ab) / 1e3;
    gl.viewport(0, 0, n, n);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u("res"), n, n);
    gl.uniform2f(u("maus"), 0.5, 0.4);
    gl.uniform1f(u("mode"), 0);
    gl.uniform1f(u("t"), 14);
    gl.uniform1f(u("glanz"), 0);
    gl.uniform2f(u("dreh"), still2 ? 0.15 : winkel(p.art, s), still2 ? -0.1 : -0.1 + 0.04 * Math.sin(s * 0.7));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    p.g.clearRect(0, 0, n, n);
    p.g.drawImage(cv, 0, GROESSTE - n, n, n, 0, 0, n, n);
    p.gemalt = true;
  }
  var sichtbar = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  };
  function takt(jetzt) {
    if (kaputt) {
      laeuft = false;
      return;
    }
    for (const p of PLAETZE) if (!p.bild.isConnected) PLAETZE.delete(p);
    if (!PLAETZE.size || document.hidden) {
      laeuft = false;
      return;
    }
    let weiter = !reduziert();
    if (jetzt - letzt >= 31) {
      letzt = jetzt;
      try {
        if (!bereit()) weiter = true;
        else for (const p of PLAETZE) {
          if (!p.cv.isConnected) {
            p.ab = jetzt;
            p.bild.after(p.cv);
            p.bild.classList.add("k3d-ersatz");
            if (p.rahmen) p.rahmen.classList.add("k3d-an");
          }
          if (sichtbar(p.cv) && (!p.gemalt || p.art === "start" || document.hasFocus())) malen(p, jetzt);
        }
      } catch (e) {
        aufgeben(e.message);
        laeuft = false;
        return;
      }
    } else weiter = true;
    if (weiter) requestAnimationFrame(takt);
    else laeuft = false;
  }
  function los() {
    if (!laeuft && !kaputt && PLAETZE.size) {
      laeuft = true;
      requestAnimationFrame(takt);
    }
  }
  addEventListener("visibilitychange", los);
  addEventListener("focus", los);
  function zeichenEinsetzen(bild, art, rahmen = null) {
    if (!bild || kaputt) return;
    try {
      if (!G) bauen();
    } catch (e) {
      aufgeben(e.message);
      return;
    }
    const cv = document.createElement("canvas");
    cv.className = "k3d k3d-" + art;
    cv.setAttribute("aria-hidden", "true");
    PLAETZE.add({ bild, art, rahmen, cv, g: cv.getContext("2d"), ab: performance.now(), gemalt: false });
    los();
  }

  // src/teile/jahresuhr.js
  var verhext = () => false;
  var KEY = "pk-jahresuhr";
  var GEZEIGT = "pk-jahreswechsel";
  var lies = (k, d) => {
    try {
      return localStorage.getItem(k) ?? d;
    } catch (e) {
      return d;
    }
  };
  var merke = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
    }
  };
  var ANZEIGEN = [["aus", "Aus"], ["wechsel", "Jeden Monat anders"], ["sekunden", "Nur Sekunden"], ["uhr", "Wochen bis Sekunden"]];
  var FARBEN = [["lila", "Lila", "#bda4ff"], ["gruen", "Grün", "#6ff7b0"], ["gold", "Gold", "#f7cf7a"], ["eis", "Eisblau", "#9fdcff"], ["rose", "Rosé", "#ffb0cf"], ["weiss", "Weiß", "#efeaf8"]];
  var uhrFarbe = () => {
    const w = lies(KEY + "-farbe", "lila");
    return FARBEN.some(([a]) => a === w) ? w : "lila";
  };
  function farbeSetzen(w) {
    merke(KEY + "-farbe", w);
    anwenden();
  }
  var uhrWahl = () => {
    const w = lies(KEY, "wechsel");
    return ANZEIGEN.some(([a]) => a === w) ? w : "wechsel";
  };
  var jahresende = (d) => new Date(d.getFullYear() + 1, 0, 1);
  function rest(d) {
    const ende = jahresende(d), s = Math.max(0, Math.ceil((ende - d) / 1e3)), tage = Math.round((Date.UTC(ende.getFullYear(), 0, 1) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    const heute = 86400 - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds());
    return { s, tage: tage - 1 + Math.floor(heute / 86400), h: Math.floor(heute % 86400 / 3600), m: Math.floor(heute % 3600 / 60), sek: heute % 60 };
  }
  var zz = (n, l = 2) => String(n).padStart(l, "0");
  function zeichen(d, wahl = "wechsel") {
    const r = rest(d), art = wahl === "wechsel" ? ["uhr", "sekunden", "tage"][(d.getMonth() + 1) % 3] : wahl;
    return art === "sekunden" ? zz(r.s, 8) : art === "tage" ? [zz(r.tage, 3), zz(r.h), zz(r.m), zz(r.sek)].join("·") : [zz(Math.floor(r.tage / 7)), r.tage % 7, zz(r.h), zz(r.m), zz(r.sek)].join("·");
  }
  function aufteilung(d, arbeit = 0) {
    const ganz = (jahresende(d) - new Date(d.getFullYear(), 0, 1)) / 1e3, uebrig = rest(d).s, weg = ganz - uebrig, a = Math.max(0, Math.min(weg, arbeit));
    return { ganz, arbeit: a, frei: weg - a, uebrig };
  }
  var ZIFFER = [
    "M5 1C8 1 9 3.6 9 8S8 15 5 15 1 12.4 1 8 2 1 5 1Z",
    "M2.6 3.6 6 1V15",
    "M1.3 4.4C1.5 2.2 3 1 5 1S8.7 2.4 8.7 4.7C8.7 8.2 1.4 10.8 1.2 15H9",
    "M1.5 1H8.6L4.7 6.3C7.4 6.2 9 8 9 10.6S7.3 15 4.9 15 1.4 13.8 1 12",
    "M6.9 15V1L1 10.8H9.2",
    "M8.4 1H2.4L1.8 7.1C2.6 6.3 3.8 5.9 5 5.9 7.4 5.9 9 7.6 9 10.3S7.3 15 4.8 15C3 15 1.6 14.2 1 12.6",
    "M8.3 2.6C7.5 1.5 6.4 1 5.3 1 2.5 1 1 4 1 9 1 12.8 2.6 15 5 15S9 13 9 10.4 7.4 6 5 6 1 7.8 1 10.2",
    "M1 1H9L4 15",
    "M5 7.4C3 7.4 1.7 6 1.7 4.2S3 1 5 1 8.3 2.4 8.3 4.2 7 7.4 5 7.4C2.6 7.4 1 9 1 11.2S2.6 15 5 15 9 13.4 9 11.2 7.4 7.4 5 7.4Z",
    "M1.7 13.4C2.5 14.5 3.6 15 4.7 15 7.5 15 9 12 9 7 9 3.2 7.4 1 5 1S1 3 1 5.6 2.6 10 5 10 9 8.2 9 5.8"
  ];
  function bauen2(text) {
    let x = 0;
    const teile = [...text].map((c) => {
      const p = c === "·" ? `<circle cx="${x + 2.6}" cy="8" r="1.1"/>` : `<path transform="translate(${x} 0)" d="${ZIFFER[c]}"/>`;
      x += c === "·" ? 7.2 : 13;
      return p;
    }).join("");
    return { teile, breit: x - 3 };
  }
  var U = null;
  function jahresuhrAnbringen() {
    if (U) return;
    const k = document.createElement("button");
    k.type = "button";
    k.id = "jahresuhr";
    k.className = "jahresuhr";
    k.setAttribute("aria-haspopup", "dialog");
    k.setAttribute("aria-expanded", "false");
    k.innerHTML = '<span class="ju-name" aria-hidden="true"><i>In Time</i><i lang="de">Deine Zeit läuft ab</i></span><svg aria-hidden="true" focusable="false"></svg><span class="ju-strich" aria-hidden="true"><i></i><i></i><i></i></span>';
    document.getElementById("pk-uhr") ? document.getElementById("pk-uhr").before(k) : document.body.append(k);
    U = { k, svg: k.querySelector("svg"), alt: "", jahr: (/* @__PURE__ */ new Date()).getFullYear(), arbeit: 0, tafel: null, takt: 0 };
    k.onclick = () => U.tafel ? zu() : auf();
    addEventListener("kontor:schlange-uhr", () => {
      if (U.deutsch) return;
      U.deutsch = true;
      k.classList.add("deutsch");
      setTimeout(() => {
        U.deutsch = false;
        k.classList.remove("deutsch");
      }, 4500);
    });
    addEventListener("kontor:verhext", () => {
      if (uhrWahl() !== "aus") {
        clearTimeout(U.takt);
        ticken();
      }
    });
    document.addEventListener("pointerdown", (e) => {
      if (U.tafel && !U.tafel.contains(e.target) && !k.contains(e.target)) zu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && U.tafel) {
        zu();
        k.focus();
      }
    });
    anwenden();
    arbeitHolen();
    setInterval(arbeitHolen, 6e5);
    nachholen();
  }
  function uhrSetzen(w) {
    merke(KEY, w);
    anwenden();
  }
  function anwenden() {
    if (!U) return;
    const an = uhrWahl() !== "aus";
    U.k.hidden = !an;
    document.documentElement.style.setProperty("--ju", FARBEN.find(([a]) => a === uhrFarbe())[2]);
    clearTimeout(U.takt);
    if (an) {
      U.alt = "";
      U.jahr = (/* @__PURE__ */ new Date()).getFullYear();
      ticken();
    } else zu();
  }
  function ticken() {
    const d = /* @__PURE__ */ new Date();
    if (verhext()) U.hex = U.hex || Date.now();
    else U.hex = 0;
    const t = zeichen(U.hex ? new Date(d - Math.min((Date.now() - U.hex) * 900, d - new Date(d.getFullYear(), 0, 1))) : d, uhrWahl());
    if (t !== U.alt) {
      const { teile, breit } = bauen2(t);
      if (t.length !== U.alt.length) {
        U.svg.setAttribute("viewBox", `-1 -1 ${breit + 2} 18`);
        U.svg.style.width = ((breit + 2) * 0.84).toFixed(1) + "px";
      }
      U.svg.innerHTML = teile;
    }
    if (!U.alt || d.getSeconds() === 0) {
      const s = `Jahresuhr: noch ${rest(d).tage} Tage im Jahr ${d.getFullYear()}. Klick zeigt, wohin die Zeit geht.`;
      U.k.title = s;
      U.k.setAttribute("aria-label", s);
      striche(d);
    }
    U.alt = t;
    if (U.tafel) zahlen(d);
    if (d.getFullYear() !== U.jahr) {
      U.jahr = d.getFullYear();
      U.arbeit = 0;
      feiern(U.jahr);
    }
    U.takt = setTimeout(ticken, U.hex ? 90 : 1003 - (/* @__PURE__ */ new Date()).getMilliseconds());
  }
  function arbeitHolen() {
    striche(/* @__PURE__ */ new Date());
  }
  function striche(d) {
    const a = aufteilung(d, U.arbeit), s = U.k.querySelectorAll(".ju-strich i");
    [a.arbeit, a.frei, a.uebrig].forEach((x, i) => {
      s[i].style.flexGrow = x / a.ganz;
    });
  }
  var h = (s) => (s / 3600).toLocaleString("de-DE", { maximumFractionDigits: s < 36e3 ? 1 : 0 }) + " h";
  var pz = (x) => (x * 100).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " %";
  function auf() {
    const t = document.createElement("div");
    t.className = "ju-tafel";
    t.setAttribute("role", "dialog");
    t.setAttribute("aria-label", "Wohin das Jahr geht");
    const zeile = (k, titel, text) => `<li class="${k}"><b>${titel}</b><span data-w="${k}"></span><i><u data-b="${k}"></u></i><small>${text}</small></li>`;
    t.innerHTML = `<div class="satz-kopf"><h2>In Time</h2><button type="button" class="knopf klein" data-zu aria-label="Schließen">✕</button></div><p class="blass">Deine Zeit läuft ab. Lebenszeit im Jahr <span data-w="jahr"></span>: <span data-w="ganz"></span>.</p>
    <ul>${zeile("frei", "Schon vergangen", "was dieses Jahr hinter dir liegt")}${zeile("uebrig", "Noch übrig", "gehört ganz dir")}</ul>`;
    document.body.append(t);
    U.tafel = t;
    U.k.setAttribute("aria-expanded", "true");
    const r = U.k.getBoundingClientRect();
    t.style.top = Math.round(r.bottom + 8) + "px";
    t.style.left = Math.round(Math.max(12, Math.min(innerWidth - t.offsetWidth - 12, r.right - t.offsetWidth))) + "px";
    t.querySelector("[data-zu]").onclick = () => {
      zu();
      U.k.focus();
    };
    zahlen(/* @__PURE__ */ new Date());
    t.querySelector("[data-zu]").focus();
    arbeitHolen();
  }
  function zahlen(d) {
    const a = aufteilung(d, U.arbeit), q = (s) => U.tafel.querySelector(s);
    q("[data-w=jahr]").textContent = d.getFullYear();
    q("[data-w=ganz]").textContent = h(a.ganz);
    for (const k of ["frei", "uebrig"]) {
      q(`[data-w=${k}]`).textContent = h(a[k]) + " · " + pz(a[k] / a.ganz);
      q(`[data-b=${k}]`).style.width = a[k] / a.ganz * 100 + "%";
    }
  }
  function zu() {
    if (!U || !U.tafel) return;
    U.tafel.remove();
    U.tafel = null;
    U.k.setAttribute("aria-expanded", "false");
  }
  function feiern(jahr) {
    if (lies(GEZEIGT, "") === String(jahr)) return;
    merke(GEZEIGT, String(jahr));
    Promise.resolve().then(() => (init_jahreswechsel(), jahreswechsel_exports)).then((m) => m.jahreswechsel(jahr)).catch(() => {
    });
  }
  function nachholen() {
    const d = /* @__PURE__ */ new Date();
    if (d.getMonth() !== 0 || d.getDate() > 7) return;
    let n = 0;
    const warten = () => {
      if (uhrWahl() === "aus") return;
      if (document.querySelector(".sperrbild, .tresor-ebene, #splash, #schoner, dialog[open]") || document.hidden) {
        if (n++ < 100) setTimeout(warten, 3e3);
      } else feiern(d.getFullYear());
    };
    setTimeout(warten, 12e3);
  }

  // src/teile/hexenbild.js
  var P = (d) => new Path2D(d);
  var T = Math.PI * 2;
  var klemme = (w, a = 0, b = 1) => Math.max(a, Math.min(b, w));
  var F = null;
  var formen = () => F || (F = {
    stiel: P("M14 116 Q100 104 190 84 L191 87 Q102 109 15 121 Z"),
    reisig: P("M52 105 C38 98 20 98 -6 104 L4 109 L-10 113 L3 116 L-10 123 L4 122 L-6 131 C16 130 36 124 54 115 Z"),
    umhang: P("M106 57 C90 52 76 60 66 76 C54 92 38 92 14 82 C22 92 30 95 38 96 C32 99 26 100 20 100 C36 108 58 109 76 106 L112 101 C124 92 124 70 116 60 Z"),
    bein: P("M96 98 C112 96 124 98 130 104 C132 112 131 120 129 127 L142 129 C147 130 149 127 150 124 C151 131 147 135 141 135 L121 134 C120 126 121 117 118 112 C110 110 102 110 92 109 Z"),
    arm: P("M108 64 C120 68 130 78 143 90 L150 89 L149 95 L140 98 C126 92 114 84 104 76 Z"),
    haar: P("M97 36 C84 38 74 48 58 46 C66 52 72 52 78 51 C70 58 62 60 54 59 C68 68 86 66 98 58 C103 52 104 42 102 35 Z"),
    kopf: P("M99 34 L119 29 C122 33 122 36 122 38 C127 40 131 44 134 49 C129 49 126 48 123 48 L125 51 L121 53 C124 55 126 58 126 61 C119 63 108 62 101 56 C95 50 95 40 99 34 Z"),
    hut: P("M78 41 C88 42 116 35 134 20 C131 17 125 18 119 20 C115 8 104 -4 88 -8 C78 -10 68 -6 62 2 C70 -1 78 1 84 6 C91 13 94 22 95 29 C86 33 79 36 78 41 Z"),
    band: P("M94 24 C102 23 111 19 117 14 L119 20 C112 25 103 29 95 30 Z"),
    teufel: P("M-15 -8 C-26 -14 -28 -28 -21 -37 C-21 -27 -16 -21 -8 -20 C-3 -22 3 -22 8 -20 C16 -21 21 -27 21 -37 C28 -28 26 -14 15 -8 C16 -6 17 -3 17 0 L25 -5 C25 3 21 8 15 9 C11 18 5 23 0 29 C-5 23 -11 18 -15 9 C-21 8 -25 3 -25 -5 L-17 0 C-17 -3 -16 -6 -15 -8 Z"),
    auge: P("M-11 -5 L-2 1 C-5 4 -10 3 -11 -5 Z M11 -5 L2 1 C5 4 10 3 11 -5 Z"),
    grinsen: P("M-10 8 Q0 15 10 8 Q6 19 0 19 Q-6 19 -10 8 Z M-4 11.4 L-2.5 14.5 L-1 12 Z M4 11.4 L2.5 14.5 L1 12 Z"),
    fleder: P("M0 -2 C3 -6 5 -6 6 -3 C12 -9 20 -9 26 -3 C20 -4 17 -1 16 3 C12 0 8 1 6 5 C4 3 2 3 0 6 C-2 3 -4 3 -6 5 C-8 1 -12 0 -16 3 C-17 -1 -20 -4 -26 -3 C-20 -9 -12 -9 -6 -3 C-5 -6 -3 -6 0 -2 Z")
  });
  function hexe(c, x, y, g, t, { glut = 0, kipp = 0, licht = "#c4b5fd" } = {}) {
    const f = formen(), w = Math.sin(t * 2.1);
    c.save();
    c.translate(x, y + w * 2.4 * g);
    c.rotate(-0.06 + kipp + Math.sin(t * 1.3) * 0.03);
    c.scale(g, g);
    c.translate(-88, -62);
    const v = (a, b, x0, y0, x1, y1) => {
      const k = c.createLinearGradient(x0, y0, x1, y1);
      k.addColorStop(0, a);
      k.addColorStop(1, b);
      return k;
    };
    const teil = (p, fuell, rand = 0.8) => {
      c.fillStyle = fuell;
      c.fill(p);
      c.globalAlpha = rand;
      c.strokeStyle = glut > 0.05 ? `rgb(255,${Math.round(190 - 60 * glut)},${Math.round(120 - 80 * glut)})` : licht;
      c.lineWidth = 1.3;
      c.lineJoin = "round";
      c.stroke(p);
      c.globalAlpha = 1;
    };
    c.save();
    c.translate(0, w);
    teil(f.reisig, v("#7a4a16", "#e0a63c", -10, 130, 50, 98), 0.35);
    c.strokeStyle = "rgba(40,20,6,.7)";
    c.lineWidth = 1;
    for (const [a, b] of [[106, 104], [109, 110], [111, 117], [113, 125]]) {
      c.beginPath();
      c.moveTo(48, a);
      c.quadraticCurveTo(26, b - 2, 2, b + 1);
      c.stroke();
    }
    c.restore();
    teil(f.stiel, v("#4a2c10", "#c98f35", 20, 120, 180, 86), 0.3);
    teil(f.haar, v("#3b1d6e", "#8b5cf6", 56, 60, 100, 36), 0.5);
    teil(f.bein, "#150b26", 0.55);
    teil(f.umhang, v("#0f0719", "#4c2193", 20, 105, 112, 60));
    teil(f.kopf, v("#5f8f5a", "#a9cf8c", 98, 58, 130, 36), 0.45);
    teil(f.arm, v("#2a1350", "#5b2bb0", 104, 66, 146, 96), 0.7);
    teil(f.hut, v("#12081f", "#5b21b6", 70, 40, 112, -6));
    c.fillStyle = v("#8a5a12", "#ffe08a", 94, 28, 118, 16);
    c.fill(f.band);
    c.fillStyle = glut > 0.3 ? "#ff5a2a" : "#ffe27a";
    c.shadowColor = c.fillStyle;
    c.shadowBlur = 7 * g;
    c.beginPath();
    c.ellipse(114, 42.5, 2.7, 1.8 * (Math.sin(t * 0.9) > 0.985 ? 0.1 : 1), -0.2, 0, T);
    c.fill();
    c.shadowBlur = 0;
    c.restore();
  }
  function teufel(c, x, y, g, t, da) {
    if (da <= 0) return;
    const f = formen();
    c.save();
    c.globalAlpha = klemme(da);
    c.translate(x, y + (1 - klemme(da)) * 34 * g + Math.sin(t * 3 + x) * 1.6);
    c.rotate(Math.sin(t * 2.2 + x) * 0.09);
    c.scale(g, g);
    const k = c.createLinearGradient(0, -36, 0, 30);
    k.addColorStop(0, "#5a0d14");
    k.addColorStop(1, "#150306");
    c.fillStyle = k;
    c.fill(f.teufel);
    c.strokeStyle = "#ff6a3a";
    c.lineWidth = 1.2;
    c.lineJoin = "round";
    c.stroke(f.teufel);
    c.shadowColor = "#ffb13a";
    c.shadowBlur = 9 * g;
    c.fillStyle = "#ffd36b";
    c.fill(f.auge);
    c.fill(f.grinsen, "evenodd");
    c.restore();
  }
  function fledermaus(c, x, y, g, t) {
    c.save();
    c.translate(x, y);
    c.scale(g, g * (0.55 + 0.45 * Math.abs(Math.sin(t * 9 + x))));
    c.fillStyle = "#0a0512";
    c.strokeStyle = "rgba(167,139,250,.6)";
    c.lineWidth = 0.8;
    c.fill(formen().fleder);
    c.stroke(formen().fleder);
    c.restore();
  }
  function flammen(c, b, h2, t, hoch, rot = 0, n = Math.round(b / 15)) {
    if (hoch <= 0.01) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let lage = 0; lage < 3; lage++) for (let i = -1; i <= n; i++) {
      const s = i * 2.399 + lage * 1.7, x = (i + 0.5 + 0.3 * Math.sin(s * 5)) * b / n + Math.sin(t * 1.9 + s) * 3, wild = 0.55 + 0.28 * Math.sin(t * (3.1 + lage) + s * 3) + 0.17 * Math.sin(t * 7.3 + s * 7), hh = h2 * hoch * wild * (1 - lage * 0.24), br = b / n * (1.05 - lage * 0.22), neig = Math.sin(t * 2.4 + s) * br * 0.55;
      const k = c.createLinearGradient(0, h2, 0, h2 - hh), r = Math.round;
      k.addColorStop(0, `rgba(255,${r(150 - 95 * rot + lage * 30)},${r(50 - 25 * rot)},${0.42 + lage * 0.1})`);
      k.addColorStop(0.5, `rgba(${r(240 - 20 * rot)},${r(74 - 50 * rot)},${r(24)},.3)`);
      k.addColorStop(1, "rgba(130,10,30,0)");
      c.fillStyle = k;
      c.beginPath();
      c.moveTo(x - br * 0.62, h2 + 2);
      c.bezierCurveTo(x - br * 0.75, h2 - hh * 0.38, x - br * 0.12 + neig * 0.4, h2 - hh * 0.5, x + neig, h2 - hh);
      c.bezierCurveTo(x + br * 0.22 + neig * 0.5, h2 - hh * 0.55, x + br * 0.75, h2 - hh * 0.34, x + br * 0.62, h2 + 2);
      c.fill();
    }
    for (let i = 0; i < 12; i++) {
      const s = i * 7.13, p = (t * (0.32 + i % 5 * 0.06) + s) % 1;
      c.fillStyle = `rgba(255,${190 - 120 * rot | 0},90,${(1 - p) * 0.9 * hoch})`;
      c.beginPath();
      c.arc((i + 0.5) / 12 * b + Math.sin(t * 2 + s) * 8, h2 - p * h2 * 0.95 * hoch, 1.1 * (1 - p) + 0.3, 0, T);
      c.fill();
    }
    c.restore();
  }
  function buehne(c, b, h2, t, a) {
    const { sturm = 0, wasser = 0, feuer = 0, teufel: dt = 0, wirbel = 0, rot = 0 } = a, r = Math.round;
    const him = c.createLinearGradient(0, 0, 0, h2);
    him.addColorStop(0, `rgb(${r(8 + 30 * rot)},4,${r(20 - 8 * rot)})`);
    him.addColorStop(1, `rgb(${r(46 + 60 * rot + 26 * feuer)},${r(18)},${r(84 - 56 * rot - 30 * feuer)})`);
    c.fillStyle = him;
    c.fillRect(0, 0, b, h2);
    for (let i = 0; i < 34; i++) {
      const s = Math.sin(i * 127.1) * 43758.5, u = s - Math.floor(s), q = Math.sin(i * 311.7) * 9631.3, v = q - Math.floor(q);
      c.fillStyle = `rgba(236,230,255,${(0.25 + 0.5 * Math.abs(Math.sin(t * 0.8 + i))) * (1 - 0.7 * sturm)})`;
      c.fillRect(u * b, v * h2 * 0.7, 1.1, 1.1);
    }
    const mx = b * 0.72, my = h2 * 0.36, mr = h2 * 0.25, mo = c.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
    mo.addColorStop(0, rot > 0.4 ? "#ffb08a" : "#fff3c9");
    mo.addColorStop(1, rot > 0.4 ? "#b3261e" : "#d9a441");
    c.save();
    c.shadowColor = rot > 0.4 ? "#ff4a2a" : "#e8c268";
    c.shadowBlur = h2 * 0.2;
    c.fillStyle = mo;
    c.beginPath();
    c.arc(mx, my, mr, 0, T);
    c.fill();
    c.restore();
    c.fillStyle = "rgba(120,70,20,.16)";
    for (const [x, y, g] of [[-0.3, 0.1, 0.2], [0.25, -0.25, 0.13], [0.2, 0.35, 0.17]]) {
      c.beginPath();
      c.arc(mx + x * mr, my + y * mr, g * mr, 0, T);
      c.fill();
    }
    for (let i = 0; i < 6; i++) {
      const z = ((i * 0.23 + t * (0.012 + 0.05 * sturm) * (1 + i % 3 * 0.4)) % 1.4 - 0.2) * b, y = h2 * (0.16 + i % 4 * 0.13), g = c.createRadialGradient(z, y, 2, z, y, h2 * 0.3);
      g.addColorStop(0, `rgba(${r(50 + 50 * rot)},34,74,${0.34 + 0.4 * sturm})`);
      g.addColorStop(1, "rgba(30,16,54,0)");
      c.save();
      c.translate(0, y);
      c.scale(1.9, 0.5);
      c.translate(-z * (1 - 1 / 1.9), -y);
      c.fillStyle = g;
      c.fillRect(z - h2 * 0.3, y - h2 * 0.3, h2 * 0.6, h2 * 0.6);
      c.restore();
    }
    if (sturm > 0.02) {
      c.strokeStyle = `rgba(200,190,255,${0.34 * sturm})`;
      c.lineWidth = 0.9;
      c.beginPath();
      for (let i = 0; i < 60; i++) {
        const s = i * 12.9898, x = (s * 7.7 + t * 260) % (b + 60) - 30, y = (s * 13.3 + t * 420) % (h2 + 30) - 15;
        c.moveTo(x, y);
        c.lineTo(x - 5, y - 13);
      }
      c.stroke();
      const bl = t * 0.62 % 1;
      if (bl < 0.13) {
        const k = 1 - bl / 0.13, s = Math.floor(t * 0.62) * 5.3;
        c.save();
        c.globalAlpha = k * sturm;
        c.fillStyle = "rgba(190,170,255,.16)";
        c.fillRect(0, 0, b, h2);
        c.strokeStyle = "#efe9ff";
        c.shadowColor = "#a78bfa";
        c.shadowBlur = 14;
        c.lineWidth = 1.7;
        let x = b * (0.18 + 0.5 * Math.abs(Math.sin(s))), y = 0;
        c.beginPath();
        c.moveTo(x, y);
        for (let i = 1; i < 8; i++) {
          x += Math.sin(s + i * 4.1) * 13;
          y += h2 * 0.1;
          c.lineTo(x, y);
          if (i === 4) {
            c.lineTo(x + 15, y + h2 * 0.1);
            c.moveTo(x, y);
          }
        }
        c.stroke();
        c.restore();
      }
    }
    c.fillStyle = "#0b0614";
    c.beginPath();
    c.moveTo(0, h2);
    c.lineTo(0, h2 * 0.82);
    c.quadraticCurveTo(b * 0.16, h2 * 0.62, b * 0.3, h2 * 0.76);
    c.quadraticCurveTo(b * 0.55, h2 * 0.92, b * 0.78, h2 * 0.8);
    c.quadraticCurveTo(b * 0.92, h2 * 0.74, b, h2 * 0.84);
    c.lineTo(b, h2);
    c.fill();
    c.save();
    c.translate(b * 0.17, h2 * 0.685);
    c.scale(h2 / 200, h2 / 200);
    c.beginPath();
    c.moveTo(-15, 6);
    c.lineTo(-19, -22);
    c.lineTo(-26, -20);
    c.lineTo(-3, -52);
    c.lineTo(7, -41);
    c.lineTo(8, -53);
    c.lineTo(14, -52);
    c.lineTo(13, -34);
    c.lineTo(22, -24);
    c.lineTo(16, -24);
    c.lineTo(17, 6);
    c.fill();
    c.fillStyle = `rgba(255,190,80,${0.7 + 0.3 * Math.sin(t * 6) * Math.sin(t * 2.3)})`;
    c.fillRect(-9, -17, 6, 9);
    c.fillRect(3, -19, 6, 9);
    c.restore();
    if (feuer > 0.01) flammen(c, b, h2, t, 0.62 * feuer, 0.25 + 0.7 * rot);
    if (wasser > 0.01) for (let l = 0; l < 3; l++) {
      const y0 = h2 * (1.04 - 0.3 * wasser + l * 0.055), g = c.createLinearGradient(0, y0 - 8, 0, h2);
      g.addColorStop(0, ["rgba(120,150,255,.5)", "rgba(94,88,214,.6)", "rgba(44,28,110,.85)"][l]);
      g.addColorStop(1, "rgba(10,6,34,.95)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, h2);
      for (let x = 0; x <= b; x += 5) c.lineTo(x, y0 + Math.sin(x * 0.034 + t * (1.7 + l * 0.5) + l * 2) * 5.5 * wasser + Math.sin(x * 0.09 - t * 2.3 + l) * 1.8);
      c.lineTo(b, h2);
      c.fill();
      c.strokeStyle = "rgba(214,220,255,.35)";
      c.lineWidth = 0.8;
      c.stroke();
    }
    if (dt > 0) for (const [i, x, g] of [[0, 0.2, 0.62], [1, 0.5, 0.8], [2, 0.81, 0.66]]) teufel(c, b * x, h2 * 0.74, g * h2 / 150, t, klemme(dt * 3 - i));
    if (wirbel > 0.01) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.translate(b * 0.5, h2 * 0.5);
      for (let i = 0; i < 90; i++) {
        const s = i / 90, ra = s * b * 0.62 * (1.15 - wirbel * 0.7), w = t * 5 * (1.3 - s) + i * 2.399;
        c.fillStyle = `rgba(${i % 3 ? "176,140,255" : "255,214,120"},${0.75 * wirbel})`;
        c.beginPath();
        c.arc(Math.cos(w) * ra, Math.sin(w) * ra * 0.55, 1.7 * (1 - s) + 0.6, 0, T);
        c.fill();
      }
      c.restore();
    }
    for (let i = 0; i < 4; i++) fledermaus(c, ((i * 0.31 + t * (0.035 + i * 8e-3)) % 1.2 - 0.1) * b, h2 * (0.14 + 0.1 * i) + Math.sin(t * 1.4 + i * 2) * 7, 0.36 + 0.08 * (i % 3), t);
  }

  // src/teile/hexe.js
  var VERHEXT = !!window.pkVerhext;
  var umschalten = (an) => window.pkUmschalten(an);
  var ruhig2 = () => false;
  var BREIT = 320;
  var HOCH = 190;
  var still = () => ruhig2() || matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rampe = (t, a, b) => {
    const w = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return w * w * (3 - 2 * w);
  };
  var kuppe = (t, a, b, c, d) => rampe(t, a, b) * (1 - rampe(t, c, d));
  var HIN = { dauer: 9.9, texte: [[0, "Der Wind dreht sich über dem Blocksberg."], [2.1, "Das Wasser steigt."], [4, "Das Feuer tanzt."], [5.8, "Drei Teufel sortieren deine Post. Falsch, versteht sich."], [8.3, "Aus echt wird erfunden!"]] };
  var ZURUECK = { dauer: 5.4, texte: [[0, "Der Besen fängt Feuer."], [1.9, "Die Teufel sortieren alles wieder richtig."], [3.9, "Willkommen zurück in der Wirklichkeit."]] };
  var textBei = (buch, t) => {
    let r = "";
    for (const [ab, x] of buch.texte) if (t >= ab) r = x;
    return r;
  };
  var staerkenBei = (zurueck, t) => zurueck ? { rot: rampe(t, 0, 1), feuer: rampe(t, 0.1, 1.2) * (1 - rampe(t, 4.6, 5.5)), teufel: kuppe(t, 1.7, 2.8, 3.6, 4.1), wirbel: rampe(t, 3.9, 5.3) } : { sturm: kuppe(t, 0.2, 1.1, 5.4, 6.4), wasser: kuppe(t, 2, 3.3, 4.1, 5.1), feuer: kuppe(t, 4, 5, 8, 8.8), teufel: kuppe(t, 5.8, 7.2, 8, 8.5), wirbel: rampe(t, 8.2, 9.8) };
  var FENSTER = null;
  var KNOPF = null;
  var flaeche = (cv, b, h2) => {
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(b * d);
    cv.height = Math.round(h2 * d);
    const c = cv.getContext("2d");
    c.scale(d, d);
    return c;
  };
  function hexeAnbringen() {
    const marke = document.querySelector(".banner .marke"), leiste = document.querySelector(".banner");
    if (!marke || !leiste || KNOPF) return;
    const k = KNOPF = document.createElement("button");
    k.type = "button";
    k.className = "hexen-knopf";
    k.setAttribute("aria-haspopup", "dialog");
    k.title = VERHEXT ? "Postkontor ist verhext. Klick: Zauber aufheben" : "Hexe: Postkontor vorführen, ohne echte Mails zu zeigen";
    k.setAttribute("aria-label", k.title);
    k.innerHTML = '<canvas aria-hidden="true"></canvas>';
    k.onclick = () => FENSTER ? zu2() : hexeRufen();
    leiste.append(k);
    const lage = () => {
      const z = marke.querySelector(".k3d") || marke.querySelector(".logo");
      if (!z) return;
      const r = z.getBoundingClientRect(), l = leiste.getBoundingClientRect();
      const b = z.offsetWidth, h2 = z.offsetHeight;
      if (!b) return;
      k.style.left = r.left + r.width / 2 - l.left - b / 2 - 1 + "px";
      k.style.top = r.top + r.height / 2 - l.top - h2 / 2 - 1 + "px";
      k.style.width = b + 2 + "px";
      k.style.height = h2 + 2 + "px";
    };
    lage();
    addEventListener("resize", lage);
    new ResizeObserver(lage).observe(marke);
    new MutationObserver(lage).observe(marke, { childList: true });
    if (VERHEXT) {
      kopfMalen();
      const s = document.createElement("button");
      s.type = "button";
      s.className = "hexen-schild";
      s.innerHTML = "<b>Verhext</b><small>Alles erfunden. Zurück zu echt</small>";
      s.onclick = hexeRufen;
      marke.after(s);
    }
  }
  var malt = 0;
  function kopfMalen() {
    document.documentElement.classList.add("hexe-da");
    if (malt) return;
    const cv = KNOPF.querySelector("canvas"), n = 56, c = flaeche(cv, n, n), ab = performance.now();
    let letzt2 = 0;
    const bild = (z) => {
      const t = (z - ab) / 1e3;
      c.clearRect(0, 0, n, n);
      hexe(c, n * 0.4, n * 0.8, 0.5 * (0.4 + 0.6 * rampe(t, 0, 0.6)), t);
    };
    if (still()) {
      bild(ab + 3e3);
      return;
    }
    const takt2 = (z) => {
      malt = requestAnimationFrame(takt2);
      if (z - letzt2 < 48 || document.hidden) return;
      letzt2 = z;
      bild(z);
    };
    malt = requestAnimationFrame(takt2);
  }
  var kopfWeg = () => {
    cancelAnimationFrame(malt);
    malt = 0;
    if (!VERHEXT) {
      document.documentElement.classList.remove("hexe-da");
      const cv = KNOPF.querySelector("canvas");
      cv.width = cv.width;
    }
  };
  function hexeRufen() {
    if (FENSTER) return;
    if (!KNOPF) hexeAnbringen();
    kopfMalen();
    const e = document.createElement("div");
    e.className = "hexen-fenster";
    e.setAttribute("role", "dialog");
    e.setAttribute("aria-labelledby", "hx-t");
    e.setAttribute("aria-describedby", "hx-x");
    e.innerHTML = `<canvas aria-hidden="true"></canvas><div class="hx-unten"><b id="hx-t">${VERHEXT ? "Zauber aufheben?" : "Postkontor verhexen?"}</b>
    <p id="hx-x" aria-live="polite">${VERHEXT ? "Danach stehen wieder deine echten Mails da. Ist eine PIN gesetzt, fragt Postkontor sie vorher ab." : "Zum Vorführen: überall erfundene Absender und Mails. Deine echte Post bleibt unberührt, verschickt wird nichts."}</p>
    <div class="hx-knoepfe"><button type="button" class="hx-los">${VERHEXT ? "Zauber aufheben" : "Jetzt verhexen"}</button><button type="button" class="hx-ab">Abbrechen</button></div></div>`;
    document.body.append(e);
    const r = KNOPF.getBoundingClientRect();
    e.style.left = Math.max(8, Math.min(innerWidth - BREIT - 10, r.left)) + "px";
    e.style.top = Math.min(innerHeight - 360, r.bottom + 8) + "px";
    const c = flaeche(e.querySelector("canvas"), BREIT, HOCH), ab = performance.now(), F2 = FENSTER = { e, zauber: 0, takt: 0, draussen: (ev) => {
      if (!F2.zauber && !e.contains(ev.target) && !KNOPF.contains(ev.target)) zu2();
    }, taste: (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        zu2();
      }
    } };
    let satz = "", letzt2 = 0;
    const p = e.querySelector("#hx-x"), ti = e.querySelector("#hx-t"), buch = VERHEXT ? ZURUECK : HIN;
    const bild = (z) => {
      const t = (z - ab) / 1e3, s = F2.zauber ? (z - F2.zauber) / 1e3 : -1, a = s < 0 ? { sturm: 0 } : staerkenBei(VERHEXT, s), w = a.wirbel || 0;
      c.clearRect(0, 0, BREIT, HOCH);
      buehne(c, BREIT, HOCH, t + 4, a);
      const kr = s < 0 ? 0 : rampe(s, 0, 1.2), ein = rampe(t, 0, 0.9);
      hexe(c, BREIT * (0.46 - 0.7 * (1 - ein)) + Math.sin(t * 0.8) * 34 * kr, HOCH * 0.42 + Math.cos(t * 1.1) * 10 * kr, 0.62 * (1 - w * 0.92), t, { glut: a.rot || 0, kipp: w * 7 });
      if (w > 0.86) {
        c.fillStyle = `rgba(${VERHEXT ? "255,214,170" : "226,212,255"},${(w - 0.86) * 7})`;
        c.fillRect(0, 0, BREIT, HOCH);
      }
      if (s >= 0) {
        const x = textBei(buch, s);
        if (x !== satz) {
          satz = x;
          p.textContent = x;
          p.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 380 });
        }
        if (s >= buch.dauer) return fertig();
      }
    };
    const takt2 = (z) => {
      if (FENSTER !== F2) return;
      F2.takt = requestAnimationFrame(takt2);
      if (z - letzt2 < 30) return;
      letzt2 = z;
      bild(z);
    };
    if (still()) bild(ab + 3e3);
    else F2.takt = requestAnimationFrame(takt2);
    const fertig = () => {
      cancelAnimationFrame(F2.takt);
      umschalten(!VERHEXT);
    };
    const los2 = e.querySelector(".hx-los"), weg = e.querySelector(".hx-ab");
    weg.onclick = zu2;
    los2.onclick = () => {
      if (F2.zauber) return fertig();
      if (still()) return fertig();
      F2.zauber = performance.now();
      e.classList.add("zaubert");
      ti.textContent = VERHEXT ? "Der Zauber bricht" : "Hex, hex …";
      los2.textContent = "Überspringen";
      if (VERHEXT) brennen();
    };
    addEventListener("pointerdown", F2.draussen, true);
    addEventListener("keydown", F2.taste, true);
    los2.focus({ preventScroll: true });
    requestAnimationFrame(() => e.classList.add("an"));
  }
  function zu2() {
    const F2 = FENSTER;
    if (!F2) return;
    FENSTER = null;
    cancelAnimationFrame(F2.takt);
    removeEventListener("pointerdown", F2.draussen, true);
    removeEventListener("keydown", F2.taste, true);
    F2.e.classList.remove("an");
    setTimeout(() => F2.e.remove(), 220);
    document.querySelectorAll(".hexen-brand").forEach((x) => x.remove());
    kopfWeg();
    KNOPF.focus({ preventScroll: true });
  }
  function brennen() {
    const l = document.querySelector(".banner"), q = l.getBoundingClientRect(), u = document.querySelector(".banner .marke").getBoundingClientRect(), r = { top: q.top, width: u.right - q.left + 30 }, h2 = Math.max(60, u.bottom - r.top), cv = document.createElement("canvas");
    cv.className = "hexen-brand";
    cv.setAttribute("aria-hidden", "true");
    cv.style.width = r.width + "px";
    cv.style.height = h2 + "px";
    l.append(cv);
    const c = flaeche(cv, r.width, h2), ab = performance.now();
    let letzt2 = 0;
    const takt2 = (z) => {
      if (!cv.isConnected) return;
      requestAnimationFrame(takt2);
      if (z - letzt2 < 30) return;
      letzt2 = z;
      const t = (z - ab) / 1e3;
      c.clearRect(0, 0, r.width, h2);
      flammen(c, r.width, h2, t, 0.95 * rampe(t, 0, 0.9), 1);
    };
    requestAnimationFrame(takt2);
  }

  // src/teile/tresorwerk.js
  var TAU = Math.PI * 2;
  var RAD = 220;
  var BOLZEN = 12;
  var UEBER = 46;
  var ZEITEN = { werk: 1050, tuer: 1250 };
  var winkel2 = (i) => i / BOLZEN * TAU + TAU / BOLZEN / 2;
  var ruhig3 = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  var weich3 = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  var klemme2 = (x, a, b) => Math.max(a, Math.min(b, x));
  var tuerRadius = (h2) => Math.round(klemme2(h2 * 0.47, 400, 480));
  var bolzenWeg = (t, i, n = BOLZEN) => weich3(klemme2((t - i / n * 0.35) / 0.65, 0, 1));
  function leinwand(c, b, h2) {
    const d = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(b * d);
    c.height = Math.round(h2 * d);
    c.style.width = b + "px";
    c.style.height = h2 + "px";
    const g = c.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    return g;
  }
  var grau = (v, a = 1) => `rgba(${Math.round(v * 0.97)},${Math.round(v * 0.95)},${Math.round(Math.min(255, v * 1.07))},${a})`;
  function scheibe(g, x, y, r, licht, dunkel, hell) {
    const k = g.createConicGradient(licht, x, y);
    const m = (dunkel + hell) / 2;
    [[0, hell], [0.07, m], [0.17, dunkel], [0.31, dunkel * 1.25], [0.42, m * 0.92], [0.5, hell * 0.8], [0.58, m * 0.9], [0.7, dunkel], [0.84, dunkel * 1.2], [0.94, m], [1, hell]].forEach(([p, v]) => k.addColorStop(p, grau(v)));
    g.fillStyle = k;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  function riefen(g, x, y, innen, aussen, kraft) {
    g.lineWidth = 0.6;
    for (let r = innen; r < aussen; r += 0.9) {
      const s = Math.random();
      g.strokeStyle = s > 0.5 ? `rgba(255,255,255,${(s - 0.5) * kraft})` : `rgba(0,0,0,${s * kraft * 1.5})`;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.stroke();
    }
  }
  function fase(g, x, y, r, breite, tief = false, kraft = 1) {
    const l = g.createLinearGradient(x - r * 0.4, y - r, x + r * 0.4, y + r);
    const o = `rgba(236,230,255,${0.62 * kraft})`, u = `rgba(0,0,0,${0.8 * kraft})`;
    l.addColorStop(0, tief ? u : o);
    l.addColorStop(0.5, "rgba(120,112,140,.14)");
    l.addColorStop(1, tief ? o : u);
    g.strokeStyle = l;
    g.lineWidth = breite;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.stroke();
  }
  function anlassen(g, x, y, r, kraft) {
    g.save();
    g.globalCompositeOperation = "color";
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    [[0, `rgba(70,84,170,${kraft * 0.35})`], [0.45, `rgba(92,76,190,${kraft * 0.8})`], [0.74, `rgba(134,72,200,${kraft})`], [0.92, `rgba(176,104,140,${kraft * 0.75})`], [1, `rgba(206,160,84,${kraft * 0.8})`]].forEach(([p, c]) => f.addColorStop(p, c));
    g.fillStyle = f;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.restore();
  }
  function wandMalen(c, b, h2, R) {
    const g = leinwand(c, b, h2), x = b / 2, y = h2 / 2;
    const v = g.createLinearGradient(0, 0, b * 0.5, h2);
    v.addColorStop(0, "#2b2834");
    v.addColorStop(0.45, "#17151e");
    v.addColorStop(1, "#0a090f");
    g.fillStyle = v;
    g.fillRect(0, 0, b, h2);
    for (let i = 0; i < h2 * 1.6; i++) {
      const s2 = Math.random(), l = 80 + Math.random() * 420;
      g.fillStyle = s2 > 0.5 ? `rgba(255,255,255,${(s2 - 0.5) * 0.055})` : `rgba(0,0,0,${s2 * 0.2})`;
      g.fillRect(Math.random() * (b + l) - l, Math.random() * h2, l, 0.7);
    }
    const s = g.createRadialGradient(x, y, R, x, y, R + 190);
    s.addColorStop(0, "rgba(0,0,0,.62)");
    s.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = s;
    g.fillRect(0, 0, b, h2);
    scheibe(g, x, y, R + 62, -2.2, 24, 104);
    riefen(g, x, y, R + 8, R + 62, 0.1);
    fase(g, x, y, R + 62, 2);
    fase(g, x, y, R + 54, 1, true, 0.7);
    for (let i = 0; i < BOLZEN; i++) {
      g.save();
      g.translate(x, y);
      g.rotate(winkel2(i));
      g.fillStyle = "#050409";
      g.beginPath();
      g.roundRect(R, -17, UEBER + 4, 34, 5);
      g.fill();
      g.strokeStyle = "rgba(210,200,235,.22)";
      g.lineWidth = 1;
      g.stroke();
      g.restore();
    }
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(x, y, R + 7, 0, TAU);
    g.fill();
    g.globalCompositeOperation = "source-over";
    fase(g, x, y, R + 8, 2, true);
  }
  function tuerblattMalen(c, R) {
    const M = R + UEBER, g = leinwand(c, M * 2, M * 2);
    scheibe(g, M, M, R, -2.2, 30, 128);
    riefen(g, M, M, R - 34, R, 0.12);
    fase(g, M, M, R - 1, 2);
    for (let i = 0; i < 36; i++) {
      const w = i / 36 * TAU, x = M + Math.cos(w) * (R - 17), y = M + Math.sin(w) * (R - 17);
      g.fillStyle = "#0b0910";
      g.beginPath();
      g.arc(x, y, 4.6, 0, TAU);
      g.fill();
      scheibe(g, x, y, 3.6, -2.2, 60, 190);
      g.save();
      g.translate(x, y);
      g.rotate(w * 5.3);
      g.fillStyle = "rgba(5,4,9,.85)";
      g.fillRect(-2.5, -0.55, 5, 1.1);
      g.restore();
    }
    g.fillStyle = "#07060b";
    g.beginPath();
    g.arc(M, M, R - 34, 0, TAU);
    g.fill();
    scheibe(g, M, M, R - 38, -2.2, 22, 92);
    riefen(g, M, M, 4, R - 38, 0.1);
    anlassen(g, M, M, R - 38, 0.27);
    fase(g, M, M, R - 38.5, 1.4);
    const t = g.createRadialGradient(M, M, R * 0.2, M, M, R);
    t.addColorStop(0, "rgba(8,6,14,.58)");
    t.addColorStop(0.7, "rgba(8,6,14,.3)");
    t.addColorStop(1, "rgba(8,6,14,0)");
    g.fillStyle = t;
    g.beginPath();
    g.arc(M, M, R - 38, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(167,115,255,.75)";
    g.shadowColor = "#8b5cf6";
    g.shadowBlur = 9;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(M, M, R - 36, 0, TAU);
    g.stroke();
  }
  function bolzenBauen(box) {
    box.replaceChildren(...Array.from({ length: BOLZEN }, (_, i) => {
      const w = winkel2(i), c = document.createElement("canvas"), g = leinwand(c, 58, 26);
      const l = klemme2(0.5 - Math.sin(w + 2.2) * 0.36, 0.14, 0.86), q = g.createLinearGradient(0, 0, 0, 26);
      q.addColorStop(0, "#15131b");
      q.addColorStop(l, "#d9d4e6");
      q.addColorStop(klemme2(l + 0.16, 0, 0.95), "#77717f");
      q.addColorStop(1, "#0d0b12");
      g.fillStyle = q;
      g.beginPath();
      g.roundRect(0, 0, 58, 26, [0, 4, 4, 0]);
      g.fill();
      g.fillStyle = "rgba(206,160,84,.28)";
      g.fillRect(49, 0, 2, 26);
      return c;
    }));
  }
  function bolzenStellen(box, R, t) {
    for (let i = 0; i < BOLZEN; i++) box.children[i].style.transform = `rotate(${winkel2(i)}rad) translate(${(R + UEBER - 62 - (UEBER - 2) * bolzenWeg(t, i)).toFixed(1)}px, -13px)`;
  }
  function radMalen(g, struktur, z) {
    const m = RAD / 2, L = z.licht;
    g.clearRect(0, 0, RAD, RAD);
    g.save();
    g.shadowColor = "rgba(0,0,0,.75)";
    g.shadowBlur = 20;
    g.shadowOffsetY = 9;
    scheibe(g, m, m, 100, L, 34, 168);
    g.restore();
    fase(g, m, m, 99.4, 1.6);
    g.fillStyle = "#0c0a12";
    g.beginPath();
    g.arc(m, m, 94, 0, TAU);
    g.fill();
    fase(g, m, m, 94, 1.4, true);
    g.save();
    g.translate(m, m);
    g.rotate(z.skala);
    for (let i = 0; i < 100; i++) {
      const gross = i % 10 === 0, halb = i % 5 === 0;
      g.fillStyle = gross ? "#f3eeff" : halb ? "rgba(220,212,240,.75)" : "rgba(190,180,215,.45)";
      g.fillRect(-0.5, -92, gross ? 1.4 : 0.9, gross ? 8 : halb ? 6 : 4);
      if (gross) {
        g.font = "600 7.5px ui-monospace, Menlo, Consolas, monospace";
        g.textAlign = "center";
        g.fillText(String(i), 0.2, -76);
      }
      g.rotate(TAU / 100);
    }
    g.restore();
    scheibe(g, m, m, 71, L, 26, 150);
    g.drawImage(struktur, 0, 0, RAD, RAD);
    anlassen(g, m, m, 71, 0.46);
    fase(g, m, m, 70.4, 1.5);
    const arm = (w) => {
      g.save();
      g.translate(m, m);
      g.shadowColor = "rgba(0,0,0,.7)";
      g.shadowBlur = 9;
      g.shadowOffsetY = 6;
      g.rotate(w);
      const l = klemme2(0.5 + Math.sin(L - w) * 0.38, 0.1, 0.9), q = g.createLinearGradient(0, -5.5, 0, 5.5);
      q.addColorStop(0, "#2a2731");
      q.addColorStop(l, "#f4f1fb");
      q.addColorStop(klemme2(l + 0.22, 0, 0.96), "#8d8798");
      q.addColorStop(1, "#1b1922");
      g.fillStyle = q;
      g.beginPath();
      g.roundRect(0, -4.6, 56, 9.2, 4.6);
      g.fill();
      g.restore();
      const x = m + Math.cos(w) * 57, y = m + Math.sin(w) * 57;
      const k = g.createRadialGradient(x + Math.cos(L) * 3.6, y + Math.sin(L) * 3.6, 0.4, x, y, 9);
      k.addColorStop(0, "#fff");
      k.addColorStop(0.25, "#cdc7da");
      k.addColorStop(0.7, "#5d5868");
      k.addColorStop(1, "#1a1820");
      g.save();
      g.shadowColor = "rgba(0,0,0,.7)";
      g.shadowBlur = 7;
      g.shadowOffsetY = 5;
      g.fillStyle = k;
      g.beginPath();
      g.arc(x, y, 9, 0, TAU);
      g.fill();
      g.restore();
    };
    for (let i = 0; i < 3; i++) arm(z.rad - Math.PI / 2 + i / 3 * TAU);
    g.save();
    g.shadowColor = "rgba(0,0,0,.65)";
    g.shadowBlur = 8;
    g.shadowOffsetY = 4;
    scheibe(g, m, m, 21, L, 52, 226);
    g.restore();
    fase(g, m, m, 20.4, 1.2);
    g.save();
    g.strokeStyle = `rgba(178,132,255,${0.55 + z.glut * 0.45})`;
    g.shadowColor = "#9b6bff";
    g.shadowBlur = 5 + z.glut * 20;
    g.lineWidth = 1.3 + z.glut;
    g.beginPath();
    g.arc(m, m, 13.5, 0, TAU);
    g.stroke();
    g.restore();
    scheibe(g, m, m, 9, L + 0.4, 40, 200);
    fase(g, m, m, 8.6, 0.9);
    g.fillStyle = "#f7c948";
    g.beginPath();
    g.moveTo(m - 5, 2);
    g.lineTo(m + 5, 2);
    g.lineTo(m, 12);
    g.closePath();
    g.fill();
  }
  function tresorwerk(ebene) {
    const $2 = (s) => ebene.querySelector(s);
    const wand = $2(".tw-wand"), tuer = $2(".tresor-tuer"), blatt = $2(".tw-blatt"), riegel = $2(".tw-riegel"), rad = $2(".tresor-rad");
    const gRad = leinwand(rad, RAD, RAD);
    let R = 0;
    bolzenBauen(riegel);
    const struktur = document.createElement("canvas");
    riefen(leinwand(struktur, RAD, RAD), RAD / 2, RAD / 2, 22, 70, 0.2);
    const z = { skala: 0, rad: 0, licht: -2.2, glut: 0 }, ziel = { skala: 0, rad: 0, licht: -2.2 };
    let lauf = 0, letzte = 0, offenSeit = 0, zu3 = false, warte = 0;
    function messen() {
      R = tuerRadius(window.innerHeight);
      tuer.style.width = tuer.style.height = R * 2 + "px";
      wandMalen(wand, window.innerWidth, window.innerHeight, R);
      tuerblattMalen(blatt, R);
      bolzenStellen(riegel, R, 0);
      radMalen(gRad, struktur, z);
    }
    function bild(t) {
      lauf = 0;
      if (zu3) return;
      const dt = Math.min(0.05, (t - letzte) / 1e3 || 0.016);
      letzte = t;
      let weiter = false;
      if (offenSeit) {
        const p = klemme2((t - offenSeit) / ZEITEN.werk, 0, 1), e = weich3(p);
        z.rad = ziel.rad + e * TAU * 1.5;
        z.skala = ziel.skala - e * TAU * 0.6;
        z.glut = e;
        bolzenStellen(riegel, R, klemme2((p - 0.3) / 0.7, 0, 1));
        weiter = p < 1;
      } else {
        for (const [k, tempo] of [["skala", 5], ["rad", 9], ["licht", 6]]) {
          const d = ziel[k] - z[k];
          if (Math.abs(d) > 6e-4) {
            z[k] += d * (1 - Math.exp(-tempo * dt));
            weiter = true;
          } else z[k] = ziel[k];
        }
      }
      radMalen(gRad, struktur, z);
      if (weiter) anstossen();
    }
    function anstossen() {
      if (!lauf && !zu3) lauf = requestAnimationFrame(bild);
    }
    const wecken = () => {
      if (!lauf) {
        letzte = performance.now();
        anstossen();
      }
    };
    const maus = (ev) => {
      if (ruhig3() || offenSeit) return;
      ziel.licht = -2.2 + (ev.clientX / window.innerWidth - 0.5) * 0.9;
      wecken();
    };
    const groesse = () => {
      clearTimeout(warte);
      warte = setTimeout(() => {
        if (!zu3 && !offenSeit) messen();
      }, 80);
    };
    window.addEventListener("mousemove", maus, { passive: true });
    window.addEventListener("resize", groesse);
    messen();
    return {
      drehen(n) {
        ziel.skala -= n * 0.47;
        ziel.rad += n * 0.62;
        if (ruhig3()) {
          z.skala = ziel.skala;
          z.rad = ziel.rad;
        }
        wecken();
      },
      oeffnen() {
        ziel.rad = z.rad;
        ziel.skala = z.skala;
        offenSeit = performance.now();
        wecken();
      },
      stopp() {
        zu3 = true;
        cancelAnimationFrame(lauf);
        clearTimeout(warte);
        window.removeEventListener("mousemove", maus);
        window.removeEventListener("resize", groesse);
      }
    };
  }

  // src/teile/tresor.js
  var esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var fehlertext = (x) => String(x && x.message || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, "");
  var T2 = () => (window.post || window.pk && window.pk.api).tresor;
  var FINGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v3.5c0 2-1 3.8-2.4 5"/><path d="M8.6 9.3A4 4 0 0 1 16 11v2.4c0 2.4-.6 4.6-1.7 6.6"/><path d="M5.6 15.8c.3-1.1.4-2.2.4-3.4v-1.4A6 6 0 0 1 17.4 8"/><path d="M19.6 13.5c.2-.8.4-1.6.4-2.5V11a8 8 0 0 0-12.5-6.6"/><path d="M3.6 9.5A8 8 0 0 1 5 6.6"/></svg>';
  var ZURUECK2 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H8"/><path d="m12 7-5 5 5 5"/></svg>';
  var OFFEN = null;
  function tresor({ titel, text, touchId = false, pruefen, passwortWeg = null, abbrechbar = false, abbruchText = "Abbrechen", flott = false }) {
    return new Promise((fertig) => {
      const e = document.createElement("div");
      e.className = "tresor-ebene";
      e.setAttribute("role", "dialog");
      e.setAttribute("aria-modal", "true");
      e.setAttribute("aria-label", titel);
      e.innerHTML = `<canvas class="tw-wand" aria-hidden="true"></canvas><div class="tw-raum"><div class="tresor-tuer"><span class="tw-dicke" aria-hidden="true">${"<i></i>".repeat(6)}</span><span class="tw-riegel" aria-hidden="true"></span><canvas class="tw-blatt" aria-hidden="true"></canvas><div class="tresor-box">
      <canvas class="tresor-rad" aria-hidden="true"></canvas>
      <h1>${esc(titel)}</h1><p id="tr-text">${esc(text || "")}</p>
      <div class="tresor-punkte" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="tresor-tasten">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((z) => `<button type="button" data-z="${z}" aria-label="${z}">${z}</button>`).join("")}
        <button type="button" class="leise" id="tr-finger" ${touchId ? "" : "hidden"} aria-label="Mit Fingerabdruck entsperren">${FINGER}</button>${touchId ? "" : "<span></span>"}
        <button type="button" data-z="0" aria-label="0">0</button><button type="button" class="leise" id="tr-weg" aria-label="Ziffer löschen">${ZURUECK2}</button></div>
      ${abbrechbar ? `<button type="button" class="tresor-link" id="tr-abbr">${esc(abbruchText)}</button>` : ""}
      ${passwortWeg ? '<button type="button" class="tresor-link" id="tr-pw">Bisheriges Passwort eingeben</button>' : ""}
      <div class="tresor-pw" id="tr-pwform" hidden><input type="password" id="tr-pwin" placeholder="Bisheriges Passwort" autocomplete="current-password"><button type="button" class="knopf haupt" id="tr-pwok">Entsperren</button></div>
    </div></div></div>`;
      document.body.append(e);
      const punkte = [...e.querySelectorAll(".tresor-punkte i")];
      const textEl = e.querySelector("#tr-text");
      const werk = tresorwerk(e);
      let eingabe = "";
      let beschaeftigt = false;
      const werkDrehen = (n) => werk.drehen(n);
      const zeichnen = () => punkte.forEach((p, i) => p.classList.toggle("an", i < eingabe.length));
      const sag = (t, fehler) => {
        textEl.textContent = t;
        textEl.classList.toggle("fehler", !!fehler);
      };
      const oeffnen = () => {
        if (e.classList.contains("oeffnet")) return;
        document.removeEventListener("keydown", taste, true);
        e.classList.add("oeffnet");
        punkte.forEach((p) => p.classList.add("an"));
        sag("Entsperrt.");
        const kurz = flott || matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (kurz) e.classList.add("flott");
        else werk.oeffnen();
        setTimeout(() => e.classList.add("auf"), kurz ? 120 : ZEITEN.werk);
        setTimeout(() => {
          werk.stopp();
          e.remove();
          fertig(true);
        }, kurz ? 520 : ZEITEN.werk + ZEITEN.tuer);
      };
      const falsch = (t) => {
        e.classList.remove("falsch");
        void e.offsetWidth;
        e.classList.add("falsch");
        sag(t, true);
        eingabe = "";
        zeichnen();
        werkDrehen(-3);
      };
      const fertigEingabe = async () => {
        beschaeftigt = true;
        try {
          const r = await pruefen(eingabe, { falsch, sag });
          if (r === true) oeffnen();
          else if (r && r.weiter) {
            eingabe = "";
            zeichnen();
            sag(r.weiter);
          } else if (typeof r === "string") falsch(r);
        } catch (x) {
          falsch(fehlertext(x));
        }
        beschaeftigt = false;
      };
      const druecke = (z) => {
        if (beschaeftigt || e.classList.contains("oeffnet")) return;
        if (z === "weg") {
          if (eingabe) werkDrehen(-1);
          eingabe = eingabe.slice(0, -1);
          zeichnen();
          return;
        }
        if (eingabe.length >= 4) return;
        eingabe += z;
        werkDrehen(1);
        zeichnen();
        if (eingabe.length === 4) setTimeout(fertigEingabe, 120);
      };
      e.querySelectorAll("[data-z]").forEach((b) => {
        b.onclick = () => druecke(b.dataset.z);
      });
      e.querySelector("#tr-weg").onclick = () => druecke("weg");
      const taste = (ev) => {
        if (e.querySelector("#tr-pwform:not([hidden])") && ev.target.id === "tr-pwin") {
          if (ev.key === "Enter") e.querySelector("#tr-pwok").click();
          return;
        }
        if (/^\d$/.test(ev.key)) {
          ev.preventDefault();
          const b = e.querySelector(`[data-z="${ev.key}"]`);
          if (b) {
            b.classList.add("druck");
            setTimeout(() => b.classList.remove("druck"), 120);
          }
          druecke(ev.key);
        } else if (ev.key === "Backspace") {
          ev.preventDefault();
          druecke("weg");
        } else if (ev.key === "Escape" && abbrechbar) {
          ev.preventDefault();
          e.querySelector("#tr-abbr").click();
        } else if (ev.key === "Escape" || ev.key === "Tab") ev.preventDefault();
      };
      document.addEventListener("keydown", taste, true);
      const finger = e.querySelector("#tr-finger");
      const abbr = e.querySelector("#tr-abbr");
      if (abbr) abbr.onclick = () => {
        document.removeEventListener("keydown", taste, true);
        werk.stopp();
        e.remove();
        fertig(false);
      };
      const pwKnopf = e.querySelector("#tr-pw");
      if (pwKnopf) pwKnopf.onclick = () => {
        e.querySelector("#tr-pwform").hidden = false;
        e.querySelector("#tr-pwin").focus();
      };
      e.querySelector("#tr-pwok").onclick = async () => {
        const pw = e.querySelector("#tr-pwin").value;
        try {
          const r = await passwortWeg(pw);
          if (r === true) oeffnen();
          else sag(r || "Das Passwort stimmt nicht.", true);
        } catch (x) {
          sag(fehlertext(x), true);
        }
      };
      e.zeigeNurPasswort = () => {
        e.querySelector(".tresor-tasten").hidden = true;
        e.querySelector(".tresor-punkte").hidden = true;
        if (pwKnopf) pwKnopf.hidden = true;
        e.querySelector("#tr-pwform").hidden = false;
        e.querySelector("#tr-pwin").focus();
      };
      OFFEN = e;
    });
  }
  var pruefText = (r) => r.grund === "gesperrt" ? `Zu viele Fehlversuche. Bitte ${r.sekunden < 90 ? r.sekunden + " Sekunden" : Math.ceil(r.sekunden / 60) + " Minuten"} warten.` : `Falsche PIN${r.rest ? ` – noch ${r.rest} Versuch${r.rest === 1 ? "" : "e"}` : ""}.`;
  async function festlegen(alt, titel) {
    let erste = "";
    return tresor({ titel, text: "Wähle 4 Ziffern – damit entsperrst du Postkontor.", abbrechbar: true, pruefen: async (pin) => {
      if (!erste) {
        erste = pin;
        return { weiter: "Zur Bestätigung noch einmal eingeben." };
      }
      if (pin !== erste) {
        erste = "";
        return "Die PINs waren verschieden – bitte neu wählen.";
      }
      await T2()({ art: "setzen", pw: pin, alt });
      return true;
    } });
  }
  async function tresorOeffnen(opt = {}) {
    if (OFFEN && OFFEN.isConnected) return false;
    const st = await T2()({ art: "stand" });
    if (!st.gesetzt) return festlegen("", "Tresor-PIN festlegen");
    let womit = "", alt = false;
    const pruefen = async (pw) => {
      const r = await T2()({ art: "pruefen", pw });
      if (r.ok) {
        womit = pw;
        return true;
      }
      return pruefText(r);
    };
    const p = tresor({ titel: opt.aendern ? "Bisherige PIN" : opt.sperre ? "Postkontor ist gesperrt" : "Für Kontor ist gesichert", text: opt.aendern ? "Zuerst die bisherige PIN eingeben." : "Bitte PIN eingeben.", abbrechbar: true, abbruchText: opt.sperre ? "Zurück" : "Abbrechen", flott: !!opt.aendern, pruefen, passwortWeg: st.pin ? null : async (pw) => {
      const r = await pruefen(pw);
      if (r === true) alt = true;
      return r === true || r.replace("PIN", "Eingabe");
    } });
    if (!await p) return false;
    if (opt.aendern) return festlegen(womit, "Neue PIN festlegen");
    if (alt) await festlegen(womit, "Ab jetzt mit 4 Ziffern, wie in Kontor").catch(() => {
    });
    return true;
  }

  // src/teile/kontor.js
  var $ = (s) => document.querySelector(s);
  window.pkUhr = { uhrSetzen, uhrWahl, farbeSetzen, uhrFarbe, ANZEIGEN, FARBEN };
  window.tresorOeffnen = tresorOeffnen;
  zeichenEinsetzen($(".banner .marke img"), "sanft");
  hexeAnbringen();
  window.hexeRufen = hexeRufen;
  jahresuhrAnbringen();
  var sp = $("#splash");
  if (sp) {
    zeichenEinsetzen(sp.querySelector(".sp-k"), "start", sp.querySelector(".sp-orb-rahmen"));
    const li = [...sp.querySelectorAll(".sp-schritte li")], bar = sp.querySelector(".sp-bar"), ab = performance.now();
    let jetzt = 0, ziel = 20, weg = false, da = false;
    const schritt = (n) => {
      li.forEach((l, i) => {
        l.className = i < n ? "ok" : i === n ? "akt" : "";
      });
      ziel = [20, 55, 85, 100][n] || 100;
    };
    const ende = () => {
      if (weg) return;
      weg = true;
      schritt(9);
      bar.style.width = "100%";
      sp.classList.add("weg");
      setTimeout(() => {
        clearInterval(takt2);
        sp.remove();
      }, 750);
    };
    const takt2 = setInterval(() => {
      jetzt += (ziel - jetzt) * 0.16;
      bar.style.width = jetzt.toFixed(1) + "%";
      if (weg) return;
      const konten = !!$(".konten .konto, .konten p"), mails = !!$("#mails .mail");
      if (konten) schritt(1);
      if (mails || konten && performance.now() - ab > 4e3) {
        schritt(2);
        da = true;
      }
      if (da && performance.now() - ab > 2600) ende();
    }, 60);
    sp.addEventListener("click", ende);
    addEventListener("keydown", ende, { once: true });
    setTimeout(ende, 12e3);
  }
})();
