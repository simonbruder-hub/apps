// Erzeugt von sprachen/scripts/trainer.mjs. Hier nichts ändern, sondern in trainer/.
(() => {
// gemeinsam/abgleich.js
/* ViaTempo: Abgleich. Zeichnet den Inhalt eines Elements aus HTML-Text neu und lässt stehen, was gleich bleibt: Felder
   behalten Text und Fokus, Chipzeilen ihre Lage, die Pille gleitet, und bewegung.js lässt den Rest weich nachrücken
   (data-fliessen). Für Seiten ohne Framework, die sonst innerHTML setzen: Das wirft alles weg, und die Seite springt.
     abgleich(element, html)         ändert nur, was sich seit der letzten Vorlage geändert hat
     abgleich(element, html, true)   alles frisch, für eine neue Ansicht
     abgleich.knoten(html)           neue Knoten zum Einsetzen von Hand, für einen Behälter, der in Stücken wächst und in
                                     der Vorlage rundherum leer bleibt; abgleich.innen(element, html) ändert ihn später
   Verglichen wird Vorlage mit Vorlage, nicht mit der Seite. Was ein Skript selbst gesetzt hat (Korrekturen, Klassen,
   eingetippter Text), bleibt darum, solange sich die Vorlage an dieser Stelle nicht ändert. Geschwister finden sich über
   data-schluessel oder id, sonst über gleichen Inhalt am Anfang und am Ende, dann über Element, erste Klasse und
   Reihenfolge. */
// eslint-disable-next-line no-unused-vars
const abgleich = (() => {
  const vorlage = new WeakMap(); // Knoten der Seite -> Knoten der Vorlage, aus dem er stammt
  const schluessel = (n) => (n.nodeType === 1 ? n.getAttribute('data-schluessel') || n.id || '' : '');
  const art = (n) => (n.nodeType === 1 ? `${n.localName}.${n.classList[0] || ''}` : `#${n.nodeType}`);

  function neu(n) {
    const k = document.importNode(n, true);
    const merke = (a, b) => {
      vorlage.set(a, b);
      for (let i = 0; i < b.childNodes.length; i++) merke(a.childNodes[i], b.childNodes[i]);
    };
    merke(k, n);
    return k;
  }

  function attribute(k, alt, n) {
    for (const { name, value } of n.attributes) {
      if (alt.getAttribute(name) === value) continue;
      k.setAttribute(name, value);
      if (name === 'value' && 'value' in k) k.value = value;
      if (name === 'checked' || name === 'selected') k[name] = true;
    }
    for (const { name } of alt.attributes) {
      if (n.hasAttribute(name)) continue;
      k.removeAttribute(name);
      if (name === 'checked' || name === 'selected') k[name] = false;
    }
  }

  function knoten(k, n) {
    const alt = vorlage.get(k);
    if (alt.isEqualNode(n)) { // die Vorlage des nächsten Mals hält wieder denselben Knoten
      n.replaceWith(alt);
      return;
    }
    vorlage.set(k, n);
    if (k.nodeType !== 1) {
      k.data = n.data;
      return;
    }
    attribute(k, alt, n);
    if (k.localName === 'textarea') k.value = n.textContent;
    else kinder(k, n);
  }

  function kinder(eltern, n) {
    const da = [...eltern.childNodes].filter((k) => vorlage.has(k));
    if (!da.length) { // leer oder von einem Skript gefüllt: nur anfassen, wenn die Vorlage hier etwas will
      if (n.childNodes.length) eltern.replaceChildren(...[...n.childNodes].map(neu));
      return;
    }
    const benannt = new Map();
    let reihe = [];
    for (const k of da) {
      const s = schluessel(vorlage.get(k));
      if (s) benannt.set(s, k);
      else reihe.push(k);
    }
    // Kommt mitten drin etwas dazu oder fällt weg: Was davor und danach gleich blieb, behält seinen Knoten
    const paar = new Map();
    const frei = [...n.childNodes].filter((m) => !schluessel(m));
    if (frei.length !== reihe.length) {
      const kurz = Math.min(frei.length, reihe.length);
      const gleich = (a, b) => vorlage.get(reihe[a]).isEqualNode(frei[b]) && paar.set(frei[b], reihe[a]);
      let vorn = 0;
      while (vorn < kurz && gleich(vorn, vorn)) vorn++;
      let hinten = 0;
      while (hinten < kurz - vorn && gleich(reihe.length - 1 - hinten, frei.length - 1 - hinten)) hinten++;
      reihe = reihe.slice(vorn, reihe.length - hinten);
    }
    const bleibt = new Set();
    let i = 0;
    const soll = [...n.childNodes].map((m) => {
      const s = schluessel(m);
      let k = s ? benannt.get(s) : paar.get(m);
      if (k && k.localName !== m.localName) k = null;
      if (!s && !k) {
        let j = i;
        while (j < reihe.length && art(vorlage.get(reihe[j])) !== art(m)) j++;
        if (j < reihe.length) {
          k = reihe[j];
          i = j + 1;
        }
      }
      if (!k) return neu(m);
      bleibt.add(k);
      knoten(k, m);
      return k;
    });
    for (const k of da) if (!bleibt.has(k)) k.remove();
    const eigen = (k) => {
      while (k && !vorlage.has(k)) k = k.nextSibling;
      return k;
    };
    let ziel = eigen(eltern.firstChild);
    for (const k of soll) {
      if (k === ziel) ziel = eigen(k.nextSibling);
      else eltern.insertBefore(k, ziel);
    }
  }

  const lies = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    return t.content;
  };
  const gleicheAb = (element, html, frisch = false) => {
    const n = lies(html);
    if (frisch) element.replaceChildren(...[...n.childNodes].map(neu));
    else kinder(element, n);
    // Teil einer grösseren Vorlage: dort nachtragen, sonst hält der nächste Abgleich den alten Stand für den aktuellen
    vorlage.get(element)?.replaceChildren(...n.childNodes);
  };
  gleicheAb.knoten = (html) => [...lies(html).childNodes].map(neu);
  gleicheAb.innen = (element, html) => kinder(element, lies(html));
  return gleicheAb;
})();

// trainer/logik.js
// Sprachen-Trainer, Logik ohne Seite: Lücken zerlegen, Antworten bewerten, Wiederholungen, Tagesplan, Wörter, Quiz und
// Lernstand, gleich für jede Sprache. Nur reine Funktionen, darum prüft tests/trainer.test.mjs sie ohne Browser. Was
// eine Sprache eigen hat (Zahlen, Uhrzeit, Verben, Sonderfälle beim Bewerten), steht in inhalt/<sprache>/sprache.js.

// Katalog einer Sprache: jede Datei a1.js, a2.js … meldet sich mit NIVEAU({...}) an, a1_quiz.js mit QUIZ("a1", {...})
function katalog(code){
  const NIVEAUS=[];
  const NIVEAU=n=>{for(const e of n.E)zerlege(e,code);NIVEAUS.push(n)};
  // Schnellquiz (Auftrag 36): hängt Fragen und Seiten zum Nachlesen an das Niveau. Jede Frage wird {id, s: Seite,
  // t: Thema des Trainers, f: Frage, a: Antwort, e: Erklärung, mc: Auswahl}. Ergebnisse und Wiederholung stehen wie bei
  // den Aufgaben in r und sr, mit «q:» vor der id.
  const QUIZ=(id,q)=>{
    const n=NIVEAUS.find(x=>x.id===id);if(!n)throw new Error(`QUIZ: kein Niveau ${id}`);
    n.seiten=q.seiten;
    n.Q=q.Q.map(([qid,s,f,a,e])=>({id:qid,s,t:(q.thema||{})[qid]||q.seiten[s][2][0],f,a,e:e||"",mc:Array.isArray(a)}));
  };
  return {NIVEAUS,NIVEAU,QUIZ};
}

const GAP=/\[([^\]]+)\]/g;
// «richtig» in jeder Sprache: diese Auswahl bleibt in der Reihenfolge richtig, falsch
const WAHR=new Set(["verdadero","vrai","true","richtig"]);
// Lücken zerlegen: [Lösung|Variante] wird ein Textfeld, [*richtig|falsch] ein Auswahlfeld (der Stern markiert die
// Lösung), die Auswahl steht alphabetisch. s merkt, ob die Lücke am Satzanfang steht (dort ist Gross und Klein egal).
function zerlege(e,code){
  e.g=[];e.o=[];e.s=[];
  for(const m of e.x.matchAll(GAP)){
    const vor=e.x.slice(e.x.lastIndexOf("\n",m.index-1)+1,m.index).replace(/[\s¿¡«»"„“()]+$/,"");
    e.s.push(!vor||/[.!?:→]$/.test(vor));
    const p=m[1].split("|").map(s=>s.trim()),i=p.findIndex(s=>s.startsWith("*"));
    if(i<0){e.g.push(p);e.o.push(null);continue}
    const o=p.map(s=>s.replace(/^\*/,""));
    e.g.push([o[i]]);e.o.push(WAHR.has(o[0])?o:[...o].sort((a,b)=>a.localeCompare(b,code)));
  }
}
const PART=t=>t==="les"?t:"gram";

// Bewerten: Gross und Klein, Satzzeichen, Bindestriche sowie ¿ und ¡ zählen nicht, Akzente schon. œ darf oe sein, das
// scharfe S gilt als ss, und jeder Apostroph gilt gleich viel.
const norm=s=>String(s).normalize("NFC").toLowerCase().replace(/[’‘`´]/g,"'").replace(/œ/g,"oe").replace(/æ/g,"ae").replace(/\u00df/g,"ss").replace(/[¿?¡!.,;:«»"“”„…-]/g," ").replace(/\s+/g," ").trim();
const strip=s=>s.normalize("NFD").replace(/\p{M}/gu,"");
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const grade=(ok,n)=>(1+5*ok/n).toFixed(1);
const pad=n=>String(n).padStart(2,"0");
// U: Sonderfälle der Sprache (urteil in sprache.js). gleich: Antwort stimmt bis auf eine Feinheit, akzent: nur die
// Akzente sind anders, fast: sonst knapp daneben. Jede gibt einen Namen aus meldungen zurück oder nichts. form macht vor
// dem Vergleichen gleich, was gleich viel gilt (im Englischen don't und do not).
function judge(v,ans,U={},anfang=false){
  const f=U.form||(s=>s),g=f(norm(v));if(!g)return "leer";
  const A=ans.map(a=>f(norm(a)));
  if(A.includes(g))return U.gleich&&U.gleich(String(v).trim(),ans.filter((a,i)=>A[i]===g),anfang)||"ok";
  const a=A.find(a=>strip(a)===strip(g));
  if(a!==undefined)return U.akzent&&U.akzent(a,g)||"akzent";
  return U.fast&&U.fast(g,A)||"falsch";
}
// Grossbuchstabe vergessen? Jedes grosse Wort der Lösung, das klein dasteht, zählt; am Satzanfang ist das erste frei.
const kleinStatt=(roh,A,anfang)=>{
  const da=roh.split(/\s+/);
  return A.every(a=>a.split(/\s+/).some((w,i)=>/^\p{Lu}/u.test(w)&&!(anfang&&i===0)&&!da.includes(w)&&da.includes(w.toLowerCase())));
};
// das Personalpronomen davor ist erlaubt: «yo hablo» zählt wie «hablo», auch mit Apostroph («j'ai» wie «ai»)
function dStrip(v,labs){
  const s=norm(v);
  for(const l of labs){const p=strip(norm(l)),q=p.endsWith("'")?p:p+" ";if(strip(s).startsWith(q))return s.slice(q.length).trim()}
  return s;
}
// Form mit oder ohne Personalpronomen davor. Zuerst gilt die Antwort, wie sie dasteht: «nous douchons» (se doucher)
// ist schon die ganze Form, das erste Wort gehört dort zum Verb
const judgeP=(v,labs,ans,U)=>judge(v,ans,U)==="ok"?"ok":judge(dStrip(v,labs),ans,U);

// Tage als Text JJJJ-MM-TT in Ortszeit, lassen sich direkt vergleichen
const tagVon=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
function plusTage(tag,n){const [y,m,d]=tag.split("-").map(Number);return tagVon(new Date(y,m-1,d+n,12))}

// Wiederholen: Falsches nach 1, 3 und 7 Tagen. sr[id]={b:Stufe,d:fällig ab Tag,t:Zeit}. Ein Fehler beginnt von vorn,
// richtig am fälligen Tag führt eine Stufe weiter, nach der letzten ist die Aufgabe gelernt. Richtig vor dem fälligen
// Tag ändert nichts. Verben aus dem Drill stehen als «v:tener» in derselben Liste.
const SR_TAGE=[1,3,7];
function srNach(sr,id,richtig,jetzt){
  const heute=tagVon(jetzt),s=sr[id];
  if(!richtig){sr[id]={b:0,d:plusTage(heute,SR_TAGE[0]),t:jetzt};return}
  if(!s||s.d>heute)return;
  if(s.b>=SR_TAGE.length-1)delete sr[id];
  else sr[id]={b:s.b+1,d:plusTage(heute,SR_TAGE[s.b+1]),t:jetzt};
}
const faellig=(sr,heute)=>Object.keys(sr).filter(k=>sr[k].d<=heute).sort((a,b)=>sr[a].d.localeCompare(sr[b].d));

// Tageseinheit: zuerst fällige Wiederholungen (die ältesten zuerst), dann neue Aufgaben reihum über die Themen
// (Zusatz zuletzt), dann die am längsten nicht mehr geübten. schon: Aufgaben, die vorne im Plan bleiben.
function planTag(n,S,heute,ziel,schon=[]){
  const ids=[...schon],da=new Set(n.E.map(e=>e.id));
  const nimm=id=>{if(ids.length<ziel&&da.has(id)&&!ids.includes(id))ids.push(id)};
  for(const id of faellig(S.sr,heute))nimm(id);
  const zus=n.zusatz||[];
  for(const top of [n.top.filter(t=>!zus.includes(t[0])),n.top.filter(t=>zus.includes(t[0]))]){
    const neu=top.map(([t])=>n.E.filter(e=>e.t===t&&!S.r[e.id]&&!S.sr[e.id]));
    for(let i=0;neu.some(l=>i<l.length);i++)for(const l of neu)if(l[i])nimm(l[i].id);
  }
  n.E.filter(e=>S.r[e.id]).sort((a,b)=>S.r[a.id][2]-S.r[b.id][2]).forEach(e=>nimm(e.id));
  return ids;
}
// Tage am Stück: ein Tag zählt, sobald das Tagesziel erreicht ist
const serieNach=(s,heute)=>s.d===heute?s:{n:s.d===plusTage(heute,-1)?s.n+1:1,d:heute};
const serieZahl=(s,heute)=>s.d===heute||s.d===plusTage(heute,-1)?s.n:0;

// Lernstand: Einstellungen für alle Niveaus, in lv pro Niveau Eingaben (v), Ergebnisse (r: richtig, Lücken, Zeit),
// Probeprüfungen (x laufend, h die letzten 10), Drill (ds), Wiederholungen (sr) und der Plan des Tages (tag); dazu für
// alle Niveaus die Wörter (wo, siehe woStand). Ein Stand ohne wo (vor Auftrag 27) lädt wie bisher.
const ZIELE=[4,6,8,10];
// L: Sprachpaket (id, varianten, ri). Spanisch behält Name und Schlüssel des früheren Trainers, damit nichts verloren geht
const schluessel=id=>id==="es"?"spanisch-trainer-v2":`sprachen-${id}-v1`;
function neuerStand(L){return {app:L.id==="es"?"spanisch-trainer":"sprachen",sprache:L.id,v:2,niv:"",rules:true,var:L.varianten.length?L.varianten[0][0]:"",ziel:6,serie:{n:0,d:""},lv:{},wo:woStand(null,L.ri)}}
function stufe(s){
  const o=Object.assign({cv:0,v:{},r:{},x:null,h:[],tab:"heute",top:"alle",dm:"vt",dg:"mix",du:"kurz",ds:{},sr:{},tag:null},s&&typeof s==="object"?s:{});
  // Hören (Auftrag 102): Übung, Stufe des Diktats, Tempo der Stimme, laufende Runde im Diktat (rz), offener Hörtext (hx),
  // laufende Runde bei den Wörtern (wr) und bei Zahlen und Uhrzeit (zr), dort Zahl oder Uhrzeit (art, wie im Drill)
  o.ho=Object.assign({modus:"diktat",stufe:"wort",tempo:.9,rz:null,hx:null,wr:null,zr:null,art:"zs"},o.ho&&typeof o.ho==="object"&&!Array.isArray(o.ho)?o.ho:{});
  for(const k of ["v","r","ds","sr"])if(!o[k]||typeof o[k]!=="object"||Array.isArray(o[k]))o[k]={};
  if(!Array.isArray(o.h))o.h=[];
  return o;
}
// Stand des Trainers A1 bis Dezember 2026 (ein Niveau, Schlüssel spa1-luecken-v1): wird lv.a1, Aufgaben mit Fehlern
// sind ab heute zum Wiederholen fällig
function ausAlt(o,jetzt,L){
  const G=neuerStand(L),s=stufe(Object.assign({},o)),heute=tagVon(jetzt);
  G.rules=o.rules!==false;delete s.rules;delete s.tempo;
  for(const [id,r] of Object.entries(s.r))if(Array.isArray(r)&&r[0]<r[1]&&!s.sr[id])s.sr[id]={b:0,d:heute,t:jetzt};
  G.niv="a1";G.lv.a1=s;return G;
}
// Sichern: ohne Eingaben, laufende Probeprüfung und Plan des Tages, die bleiben auf dem Gerät. staende: {es: Stand, …}
function exportStand(G){
  const o=JSON.parse(JSON.stringify(G));
  for(const s of Object.values(o.lv||{})){delete s.v;delete s.x;delete s.tag}
  return o;
}
const exportAlle=(staende,jetzt)=>({app:"sprachen",v:3,gespeichert:new Date(jetzt).toISOString(),sprachen:Object.fromEntries(Object.entries(staende).map(([id,G])=>[id,exportStand(G)]))});
const kodieren=o=>{let t="";for(const c of new TextEncoder().encode(JSON.stringify(o)))t+=String.fromCharCode(c);return btoa(t)};
// liest eine Datei oder einen Code und gibt {sprache: Stand} zurück, auch aus Dateien des früheren Spanisch-Trainers;
// wirft einen Fehler, wenn es kein Lernstand ist
function dekodieren(text){
  const t=String(text).trim();
  const j=t.startsWith("{")?t:new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s+/g,"")),c=>c.charCodeAt(0)));
  const o=JSON.parse(j),gut=s=>s&&typeof s==="object"&&s.lv&&typeof s.lv==="object";
  if(o&&o.app==="spanisch-trainer"&&gut(o))return {es:o};
  const alle=o&&o.app==="sprachen"&&o.sprachen&&typeof o.sprachen==="object"?Object.entries(o.sprachen).filter(([,s])=>gut(s)):[];
  if(!alle.length)throw new Error("Kein Lernstand der Sprachen-App");
  return Object.fromEntries(alle);
}
// Lernstand eines anderen Geräts übernehmen, ohne etwas zu verlieren: pro Aufgabe gilt das neuere Ergebnis samt
// Wiederholung, die Probeprüfungen kommen zusammen, beim Drill zählt der Stand mit mehr Antworten, bei den Tagen am
// Stück der neuere. Die Einstellungen kommen nur mit, wenn dieses Gerät noch keine Ergebnisse hat. Gibt zurück, wie
// viele Ergebnisse neu dazukamen.
function zusammen(G,F,ri){
  let neu=0;
  const leer=Object.values(G.lv).every(s=>!s.r||!Object.keys(s.r).length);
  for(const [id,f] of Object.entries(F.lv)){
    const s=G.lv[id]=stufe(G.lv[id]),o=stufe(f);
    const zeit=(x,k)=>Math.max(x.r[k]?x.r[k][2]||0:0,x.sr[k]?x.sr[k].t||0:0);
    for(const k of new Set([...Object.keys(o.r),...Object.keys(o.sr)])){
      if(zeit(o,k)<=zeit(s,k))continue;
      neu++;
      if(o.r[k])s.r[k]=o.r[k];
      if(o.sr[k])s.sr[k]=o.sr[k];else delete s.sr[k];
    }
    const h=new Map([...s.h,...o.h].map(x=>[x.d,x]));
    s.h=[...h.values()].sort((a,b)=>b.d-a.d).slice(0,10);
    for(const [k,d] of Object.entries(o.ds))if(Array.isArray(d)&&(!s.ds[k]||d[1]>s.ds[k][1]))s.ds[k]=d;
  }
  neu+=woZusammen(G,F,ri);
  const a=G.serie||{n:0,d:""},b=F.serie||{n:0,d:""};
  G.serie=b.d>a.d||(b.d===a.d&&b.n>a.n)?b:a;
  if(leer){for(const k of ["niv","rules","var","ziel"])if(k in F)G[k]=F[k];if(F.wo&&F.wo.ri)G.wo.ri=F.wo.ri}
  return neu;
}

// Wörter (Auftrag 27): eigene Listen, Karten und Quiz. Eine Liste ist Text mit einer Zeile pro Wort, «Fremdsprache;
// Deutsch; Hinweis» (Hinweis frei), so wie aus Excel kopiert. Trenner Tabulator, Semikolon oder Komma, für die ganze
// Liste gleich; Zeilen mit # am Anfang und leere Zeilen zählen nicht, eine Kopfzeile «Spanisch; Deutsch» auch nicht.
const W_SPRACHEN={es:/^(spanisch|español|espanol|spanish|espagnol)$/i,fr:/^(französisch|français|francais|french|francés)$/i,en:/^(englisch|english|anglais|inglés)$/i,de:/^(deutsch|german|allemand|alemán)$/i};
const wortSprache=s=>Object.keys(W_SPRACHEN).find(k=>W_SPRACHEN[k].test(s))||"";
// Kopfzeile: zwei verschiedene Sprachen («Englisch; Deutsch») oder «Wort»; «English; Englisch» ist dagegen ein Wort
const wortKopf=(a,b)=>/^(wort|palabra|mot|word)$/i.test(a)||!!wortSprache(a)&&!!wortSprache(b)&&wortSprache(a)!==wortSprache(b);
// Ein Wort ist sein Text in der Fremdsprache, klein und mit Akzenten (el té und te sind zwei Wörter); der Stand hängt am Wort, nicht an der Zeile
const wortKey=es=>String(es).normalize("NFC").toLowerCase().replace(/\s+/g," ").trim();
function wortTrenner(text){
  // Text in Anführungszeichen zählt nicht: «la pareja,"der Partner; die Partnerin"» ist mit Komma getrennt
  const z=String(text).split(/\r?\n/).map(l=>l.trim().replace(/"(?:[^"]|"")*"/g,"")).filter(l=>l&&!l.startsWith("#"));
  return z.some(l=>l.includes("\t"))?"\t":z.some(l=>l.includes(";"))?";":",";
}
// Eine Zeile in Felder teilen wie CSV: ein Feld in Anführungszeichen darf das Trennzeichen enthalten, "" ist ein
// Anführungszeichen. Bleibt ein Anführungszeichen offen, gibt es null (die Zeile ist nicht lesbar).
function wortFelder(z,sep){
  const felder=[];let f="",i=0;
  while(i<=z.length){
    while(z[i]===" ")i++;
    if(z[i]==='"'){
      f="";i++;
      for(;;){
        if(i>=z.length)return null;
        if(z[i]==='"'){if(z[i+1]==='"'){f+='"';i+=2;continue}i++;break}
        f+=z[i++];
      }
      while(z[i]===" ")i++;
      if(i<z.length&&z[i]!==sep)return null;
    }else{
      const j=z.indexOf(sep,i);f=z.slice(i,j<0?z.length:j);i=j<0?z.length:j;
    }
    felder.push(f.trim());i++;
  }
  return felder;
}
// namen: Namen der beiden Sprachen für die Meldungen, zum Beispiel ["Spanisch","Deutsch"]
function wortZeilen(text,namen=["Spanisch","Deutsch"]){
  const t=String(text).replace(/^\uFEFF/,""),sep=wortTrenner(t),woerter=[],fehler=[],da=new Map();
  t.split(/\r?\n/).forEach((roh,i)=>{
    const z=roh.trim();if(!z||z.startsWith("#"))return;
    const fe=wortFelder(z,sep);
    if(!fe){fehler.push({nr:i+1,text:z,grund:"Anführungszeichen nicht geschlossen"});return}
    const [es="",de="",...rest]=fe,hint=rest.filter(Boolean).join(sep===","?", ":"; ");
    if(!woerter.length&&!fehler.length&&wortKopf(es,de))return;
    if(!es||!de){fehler.push({nr:i+1,text:z,grund:!es&&!de?"leer":`${namen[es?1:0]} fehlt`});return}
    const k=wortKey(es);
    if(da.has(k)){fehler.push({nr:i+1,text:z,grund:`doppelt, wie Zeile ${da.get(k)}`});return}
    da.set(k,i+1);woerter.push(hint?[es,de,hint]:[es,de]);
  });
  return {woerter,fehler};
}
// Name aus der ersten Zeile «# Name», sonst leer
const wortName=text=>{const z=String(text).replace(/^\uFEFF/,"").split(/\r?\n/).map(l=>l.trim()).find(Boolean)||"";return z.startsWith("#")?z.replace(/^#+\s*/,""):""};
// Liste als Text zum Sichern; wortZeilen liest ihn wieder
const wortText=(name,woerter)=>`# ${name}\n`+woerter.map(w=>w.filter(Boolean).map(x=>/[;"]/.test(x)?`"${x.replace(/"/g,'""')}"`:x).join("; ")).join("\n")+"\n";

// Harte Beispiele (Auftrag 82): eine eigene Liste mit Werten, an denen die Ansicht gern bricht. Überlange,
// unteilbare Wörter, ein Buchstabe, Emoji, fremde Schriften, Zeichen aus HTML, ein langer Hinweis und 300 Einträge.
const HART_LISTE="hart";
function harteWortText(){
  const z=["# Harte Beispiele mit überlangen Wörtern, fremden Schriften und dreihundert Einträgen, damit nichts über den Rand ragt",
    "Elektroinstallationsgesamterneuerungsprojektabschnitt; Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen; Ein Hinweis, der so lang ist, dass er auf dem Handy über mehrere Zeilen geht und trotzdem lesbar bleibt, auch neben dem Lautsprecher",
    "a; b",
    "🔌⚡️🔌⚡️🔌⚡️🔌⚡️🔌⚡️; Stecker und Blitz",
    "Elektroinstallationsarbeiten; Elektroarbeiten",
    "Überlandleitung; Elektroarbeit",
    "<b>fett</b> &amp; <i>kursiv</i>; <script>alert(1)</script>",
    "Noah und Lea lernen jeden Tag eine Stunde, bevor sie etwas Neues anfangen, und wiederholen am Abend; Noah and Lea study for an hour every day before starting anything new, and review in the evening"];
  for(let i=1;i<=293;i++)z.push(`palabra ${i}; Wort ${i}`);
  return z.join("\n")+"\n";
}
// Stand der Wörter in G.wo: listen (eigene, {name, w, t}, gelöschte als {geloescht, t}), sr (Wiederholung wie bei den
// Aufgaben) und r ([gewusst 1 oder 0, 1, Zeit], zeigt: schon gesehen) pro Karte «es:wort» oder «de:wort» (Sprache,
// in der gefragt wird) oder «hoeren:wort» (vorgelesen), ri die gewählte Richtung; paar: [Fremdsprache, Sprache der Übersetzung]
function woStand(w,paar=["es","de"]){
  const o=Object.assign({listen:{},sr:{},r:{},ri:paar[0]},w&&typeof w==="object"&&!Array.isArray(w)?w:{});
  for(const k of ["listen","sr","r"])if(!o[k]||typeof o[k]!=="object"||Array.isArray(o[k]))o[k]={};
  for(const [id,l] of Object.entries(o.listen))if(!l||typeof l!=="object"||!(l.geloescht||Array.isArray(l.w)&&typeof l.name==="string"))delete o.listen[id];
  if(!paar.includes(o.ri))o.ri=paar[0];
  return o;
}
const karteKey=(ri,w)=>`${ri}:${wortKey(w[0])}`;
// Zahlen einer Liste in einer Richtung: fällig (Wiederholung heute), neu (nie gesehen), gelernt (gesehen, nichts offen)
function wortZahlen(woerter,wo,ri,heute){
  let faellig=0,neu=0;
  for(const w of woerter){const k=karteKey(ri,w);if(wo.sr[k]){if(wo.sr[k].d<=heute)faellig++}else if(!wo.r[k])neu++}
  return {faellig,neu,gelernt:woerter.length-neu-woerter.filter(w=>wo.sr[karteKey(ri,w)]).length};
}
// Karten für heute: fällige zuerst (die ältesten zuerst), dann neue in der Reihenfolge der Liste, höchstens neuMax
function wortDeck(woerter,wo,ri,heute,neuMax=10){
  const f=woerter.filter(w=>{const s=wo.sr[karteKey(ri,w)];return s&&s.d<=heute}).sort((a,b)=>wo.sr[karteKey(ri,a)].d.localeCompare(wo.sr[karteKey(ri,b)].d));
  const n=woerter.filter(w=>{const k=karteKey(ri,w);return !wo.sr[k]&&!wo.r[k]}).slice(0,neuMax);
  return [...f,...n];
}
function wortNach(wo,key,gewusst,jetzt){wo.r[key]=[gewusst?1:0,1,jetzt];srNach(wo.sr,key,gewusst,jetzt)}
// Quiz: n Fragen aus der Liste (jedes Wort höchstens einmal), vier Antworten aus derselben Liste, alle verschieden
// vor: gefragt ist die Fremdsprache (w[0])
function wortQuiz(woerter,vor,n=10,zufall=Math.random){
  const frage=w=>vor?w[0]:w[1],antwort=w=>vor?w[1]:w[0];
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const alle=[...new Map(woerter.map(w=>[norm(antwort(w)),antwort(w)])).values()];
  if(alle.length<4)return [];
  return mix(woerter).slice(0,n).map(w=>{
    const a=antwort(w),andere=mix(alle.filter(x=>norm(x)!==norm(a))).slice(0,3);
    const optionen=mix([a,...andere]);
    return {w,frage:frage(w),optionen,richtig:optionen.indexOf(a)};
  });
}
// Wörter zusammenführen (für zusammen): Listen nach Zeit, Karten wie die Aufgaben (das neuere Ergebnis gewinnt)
function woZusammen(G,F,ri){
  const g=G.wo=woStand(G.wo,ri),f=woStand(F.wo,ri);let neu=0;
  for(const [id,l] of Object.entries(f.listen))if(!g.listen[id]||(l.t||0)>(g.listen[id].t||0)){g.listen[id]=l;neu++}
  const zeit=(x,k)=>Math.max(x.r[k]?x.r[k][2]||0:0,x.sr[k]?x.sr[k].t||0:0);
  for(const k of new Set([...Object.keys(f.r),...Object.keys(f.sr)])){
    if(zeit(f,k)<=zeit(g,k))continue;
    neu++;
    if(f.r[k])g.r[k]=f.r[k];
    if(f.sr[k])g.sr[k]=f.sr[k];else delete g.sr[k];
  }
  return neu;
}

// Schnellquiz (Auftrag 36), Fragen aus katalog()
const quizLoesung=q=>q.mc?q.a[0]:q.a.split("|")[0];
// wie im früheren Quiz: Gross- und Kleinschreibung und Satzzeichen zählen nicht, Akzente schon; fehlt nur der Artikel,
// gilt es als fast richtig, ein Zusatz am Ende (ende, etwa die Tageszeit) ist frei. U: quiz in sprache.js
function quizUrteil(q,given,U={}){
  if(q.mc)return given===q.a[0]?"ok":"falsch";
  const form=U.form||(s=>s),clean=s=>form(norm(String(s).replace(/[()]/g," "))),tail=s=>U.ende?s.replace(U.ende,""):s;
  const acc=q.a.split("|").map(clean),g=[clean(given)];g.push(tail(g[0]));
  if(g.some(x=>acc.includes(x)))return "ok";
  if(g.some(x=>acc.map(strip).includes(strip(x))))return "akzent";
  if(U.artikel&&acc.some(a=>{const m=a.match(U.artikel);return m&&g.includes(m[2])}))return "artikel";
  return "falsch";
}
// Runde: 10 Fragen gemischt, zu einem Thema, nur Fehler oder die fälligen Wiederholungen. Antworten der Auswahl gemischt.
function quizRunde(n,S,wahl,heute,anzahl=10,zufall=Math.random){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const Q=n.Q||[],fehler=q=>{const r=S.r["q:"+q.id];return !!r&&r[0]<r[1]};
  const pool=wahl==="faellig"?faellig(S.sr,heute).filter(k=>k.startsWith("q:")).map(k=>Q.find(q=>"q:"+q.id===k)).filter(Boolean)
    :wahl==="fehler"?mix(Q.filter(fehler)):mix(wahl==="alle"?Q:Q.filter(q=>q.t===wahl));
  return pool.slice(0,anzahl).map(q=>({id:q.id,o:q.mc?mix(q.a):null}));
}
// Stand des früheren quiz.html (spa1-quiz-v1, {s:{id:[richtig,falsch,zuletzt richtig]}}) übernehmen: zuletzt falsch ist
// ab heute fällig. Ergebnisse, die schon da sind, bleiben.
function ausAltQuiz(S,alt,n,jetzt){
  const ids=new Set((n.Q||[]).map(q=>q.id));let k=0;
  for(const [id,x] of Object.entries((alt&&alt.s)||{})){
    if(!ids.has(id)||!Array.isArray(x)||S.r["q:"+id])continue;
    S.r["q:"+id]=[x[2]===1?1:0,1,1];k++;
    if(x[2]===0)S.sr["q:"+id]={b:0,d:tagVon(jetzt),t:1};
  }
  return k;
}

// Hören (Auftrag 102): Diktat aus den Lückenaufgaben und Hörtexte aus den Lesetexten, vorgelesen von der Stimme des
// Geräts. Ergebnisse und Wiederholung stehen wie beim Schnellquiz in r und sr, mit «h:» vor der id.
// Diktatsätze: jede Zeile mit genau einer Lücke zum Tippen, die id ist Aufgabe und Zeile («pre2.0»). Lesetexte, Wort-
// und Verbenkasten, Auswahlfragen, Umformungen mit «→» und Zeilen mit nur einem Wort fallen weg. satz ist, was die Stimme
// liest: ohne Hinweise in Klammern und ohne den Namen im Dialog; lueckeSatz behält beides, es hilft beim Tippen des
// Worts. anfang: die Lücke steht am Satzanfang, wie s in zerlege.
// Name am Anfang einer Zeile im Dialog («Ana: »), in den Aufgaben steht er fett
const SPRECHER=/^(\p{Lu}[\p{L}.]*(?: \p{Lu}[\p{L}.]*)?):(?= )/u;
const ohneHinweise=s=>s.replace(SPRECHER,"").replace(/\s*\([^()]*\)/g,"").replace(/\s+/g," ").trim();
function diktatSaetze(E){
  const out=[];
  for(const e of E){
    if(!e.x||e.tx||e.b||e.w||e.t==="les")continue;
    e.x.split("\n").forEach((zeile,z)=>{
      const l=[...zeile.matchAll(GAP)];
      if(l.length!==1||zeile.includes("→"))return;
      const m=l[0],loesungen=m[1].split("|").map(s=>s.trim());
      if(loesungen.some(s=>s.startsWith("*")))return;
      const mit=s=>zeile.slice(0,m.index)+s+zeile.slice(m.index+m[0].length),satz=ohneHinweise(mit(loesungen[0]));
      if(satz.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length<2)return;
      const vor=zeile.slice(0,m.index).replace(/[\s¿¡«»"„“()]+$/,"");
      out.push({id:e.id+"."+z,eid:e.id,t:e.t,satz,lueckeSatz:mit("___"),loesung:loesungen[0],loesungen,anfang:!vor||/[.!?:→]$/.test(vor),regel:e.r});
    });
  }
  return out;
}
// Text in Sätze teilen, fürs Vorlesen Satz für Satz: an jedem Zeilenumbruch und nach . ! ? …, wenn danach ein neuer Satz
// beginnt. Abkürzungen (Sr. López) und ein Buchstabe am Anfang der Zeile (A. Clases de salsa) trennen nicht.
const ABKUERZUNG=/(^|[^\p{L}])(sr|sra|srta|dr|dra|p|ej|etc)\.$/iu;
function satzTeile(text){
  const out=[];
  for(const zeile of String(text).split(/\r?\n/)){
    let von=0;
    for(const m of zeile.matchAll(/[.!?…](?=\s+[\p{Lu}¿¡«"])/gu)){
      const s=zeile.slice(von,m.index+1).trim();
      if(ABKUERZUNG.test(s)||von===0&&/^\p{L}\.$/u.test(s))continue;
      out.push(s);von=m.index+1;
    }
    out.push(zeile.slice(von).trim());
  }
  return out.filter(Boolean);
}
const hoerTexte=E=>E.filter(e=>e.t==="les"&&e.tx).map(e=>({id:e.id,e,saetze:satzTeile(e.tx)}));
// Diktat bewerten: Stufe «wort» nur die Lücke, Stufe «satz» den ganzen Satz. item aus diktatSaetze, U: urteil in sprache.js
const hoerUrteil=(stufe,eingabe,item,U)=>stufe==="wort"?judge(eingabe,item.loesungen,U,item.anfang):judge(eingabe,[item.satz],U,true);
function hoerNach(S,id,ok,jetzt){S.r["h:"+id]=[ok?1:0,1,jetzt];srNach(S.sr,"h:"+id,ok,jetzt)}
// fällige Diktate ohne «h:», die ältesten zuerst; HBY: id zu Eintrag, was es dort nicht mehr gibt, fällt weg
const hoerFaellig=(S,HBY,heute)=>faellig(S.sr,heute).filter(k=>k.startsWith("h:")).map(k=>k.slice(2)).filter(id=>id in HBY);
// Runde: zuerst die fälligen, dann noch nie gehörte, dann die übrigen, je gemischt; höchstens n, jeder Eintrag einmal
function hoerRunde(items,S,heute,n,zufall=Math.random){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const HBY=Object.fromEntries(items.map(x=>[x.id,x])),dran=hoerFaellig(S,HBY,heute);
  const rest=Object.keys(HBY).filter(id=>!dran.includes(id)),neu=id=>!S.r["h:"+id];
  return [...dran,...mix(rest.filter(neu)),...mix(rest.filter(id=>!neu(id)))].slice(0,n).map(id=>HBY[id]);
}
// Wörter hören: gefragt ist das vorgelesene Wort (w[0]), zur Wahl stehen vier Übersetzungen aus derselben Liste. Der Stand
// steht bei den Wörtern (wo) mit der Richtung «hoeren». wi ist die Stelle des Worts in der Liste.
const wortUebersetzungen=woerter=>[...new Map(woerter.map(w=>[norm(w[1]),w[1]])).values()];
function hoerWortFragen(woerter,wis,zufall=Math.random){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const alle=wortUebersetzungen(woerter);
  if(alle.length<4)return [];
  return wis.map(wi=>{
    const [frage,a]=woerter[wi],optionen=mix([a,...mix(alle.filter(x=>norm(x)!==norm(a))).slice(0,3)]);
    return {wi,frage,optionen,richtig:optionen.indexOf(a)};
  });
}
// Runde: zuerst die fälligen, dann neue in der Reihenfolge der Liste, dann zufällig weitere; höchstens n, jedes Wort einmal
function hoerWortRunde(woerter,wo,heute,n=10,zufall=Math.random){
  const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const stelle=new Map(woerter.map((w,i)=>[w,i])),da=new Set(),wis=[];
  for(const w of [...wortDeck(woerter,wo,"hoeren",heute,n),...mix(woerter)]){
    const k=wortKey(w[0]);
    if(wis.length<n&&!da.has(k)){da.add(k);wis.push(stelle.get(w))}
  }
  return hoerWortFragen(woerter,wis,zufall);
}
// Zahlen und Uhrzeit hören: Uhrzeit in Ziffern lesen, 16:40, 16.40, 16 40, 1640 oder 4:40 (auf der Zifferntastatur des
// Handys fehlt der Doppelpunkt); null, wenn es keine Uhrzeit ist
function zeitZiffern(s){
  const m=/^(\d{1,2})(?:\s*[:.]\s*|\s*)(\d{2})$/.exec(String(s).trim());
  return m&&+m[1]<24&&+m[2]<60?{h:+m[1],mi:+m[2]}:null;
}
// it: Aufgabe des Drills (zs oder us). Ohne Tageszeit klingt 4:40 wie 16:40, darum zählen beide.
function zahlUrteil(it,s){
  const t=String(s).trim();
  if(!t)return "leer";
  if(it.m==="zs")return t.replace(/[\s.'’]/g,"")===it.q?"ok":"falsch";
  const z=zeitZiffern(t);
  return z&&z.mi===it.mi&&(it.tz?z.h===it.h:z.h%12===it.h%12)?"ok":"falsch";
}

// Sprachen in der Wahl
const SPRACHEN=[{"id":"es","code":"es","name":"Spanisch","eigen":"Español","gruss":"¡Hola!","partner":"Deutsch","ri":["es","de"],"varianten":[["es","Spanien (vosotros)"],["la","Lateinamerika (ustedes)"]],"niveaus":[{"id":"a1","name":"A1","n":111},{"id":"a2","name":"A2","n":112},{"id":"b1","name":"B1","n":120}]},{"id":"fr","code":"fr","name":"Französisch","eigen":"Français","gruss":"Bonjour!","partner":"Deutsch","ri":["fr","de"],"varianten":[["ch","Schweiz (septante)"],["fr","Frankreich (soixante-dix)"]],"niveaus":[{"id":"a1","name":"A1","n":54}]},{"id":"en","code":"en","name":"Englisch","eigen":"English","gruss":"Hello!","partner":"Deutsch","ri":["en","de"],"varianten":[["gb","Britisch"],["us","Amerikanisch"]],"niveaus":[{"id":"a1","name":"A1","n":57}]},{"id":"de","code":"de","name":"Deutsch","eigen":"Deutsch","gruss":"Hallo!","partner":"Englisch","ri":["de","en"],"varianten":[["ch","Schweiz"],["de","Deutschland"]],"niveaus":[{"id":"a1","name":"A1","n":61}]}];

// trainer/programm.js
// Sprachen-Trainer, Programm: Ansichten Heute, Üben, Wörter, Hören, Drill, Verben und Probeprüfung, Wahl der Sprache,
// Lernstand im Browser. Gleich für jede Sprache: Was eine Sprache eigen hat, liefert ihr Paket (inhalt/<sprache>/sprache.js und die
// Dateien daneben). Reine Logik steht in logik.js, scripts/trainer.mjs setzt alles zusammen.

// Sprachen: der Bau setzt die Liste ein (SPRACHEN: Name, Gruss, Niveaus mit Anzahl Aufgaben). Der Inhalt einer Sprache ist
// eine eigene Datei, inhalt/<id>.js, und kommt erst, wenn man sie wählt; sie meldet sich mit SPRACHE("es", K => Paket) an.
const PAKETE={},KERN={katalog,norm,strip,judge,pad,kleinStatt};
window.SPRACHE=(id,baue)=>{PAKETE[id]=baue(KERN)};
const lade=id=>PAKETE[id]?Promise.resolve(PAKETE[id]):new Promise((ok,nein)=>{
  const s=document.createElement("script");s.src=`inhalt/${id}.js`;
  s.onload=()=>PAKETE[id]?ok(PAKETE[id]):nein(new Error(`Inhalt ${id} ohne SPRACHE()`));
  s.onerror=()=>{s.remove();nein(new Error(`Inhalt ${id} nicht geladen`))};
  document.head.append(s);
});
// L: das Paket der gewählten Sprache, dazu ihr Katalog
let L=null,NIVEAUS=[],VERBEN=null,WOERTER=[],SEITEN={},ALLV=new Set(),MSG={},QLBL={};
const WAHL="sprachen-wahl-v1";
const TABS=["heute","ueben","woerter","hoeren","drill","verben","pruef"];
// Verben: Theorie zum Nachschlagen (Daten in verben.js), Teil, Niveau, Verbtyp und Musterverb
const VT=[["zeiten","Zeiten"],["typen","Verbtypen"],["suche","Jedes Verb"]];
const vNiveaus=()=>["alle",...new Set(VERBEN.zeiten.map(z=>z.niv))];
const rnd=n=>Math.floor(Math.random()*n);

// Lernstand im Browser, ein Eintrag pro Sprache (Aufbau in logik.js bei neuerStand). Die alten Schlüssel des Trainers A1
// und des Quiz A1 bleiben als Sicherung.
const ALT="spa1-luecken-v1",ALT_QUIZ="spa1-quiz-v1";
const lies=k=>{try{const o=JSON.parse(localStorage.getItem(k)||"null");return o&&typeof o==="object"?o:null}catch(err){return null}};
let G=null,N,E,TOP,TL,BY,ZUSATZ,P,S,QZ,QBY,HD,HT,HBY,SE,SBY;
function ladeStand(P){
  const o=lies(schluessel(P.id));
  if(o&&o.lv)return Object.assign(neuerStand(P),o);
  const a=P.id==="es"?lies(ALT):null;
  return a?ausAlt(a,Date.now(),P):neuerStand(P);
}
const save=()=>{try{localStorage.setItem(schluessel(L.id),JSON.stringify(G))}catch(err){}};
const heute=()=>tagVon(Date.now());
// Niveau wählen: seine Aufgaben, Themen und Probeprüfung, sein Stand
function niveau(id){
  N=NIVEAUS.find(n=>n.id===id)||NIVEAUS[0];G.niv=N.id;
  E=N.E;TOP=N.top;TL=Object.fromEntries(TOP);BY=Object.fromEntries(E.map(e=>[e.id,e]));ZUSATZ=N.zusatz||[];P=N.pruefung;
  QZ=N.Q||[];QBY=Object.fromEntries(QZ.map(q=>[q.id,q]));
  HD=diktatSaetze(E);HT=hoerTexte(E);HBY=Object.fromEntries([...HD,...HT].map(x=>[x.id,x]));
  SE=SEITEN[N.id]||[];SBY=Object.fromEntries(SE.map(x=>[x.id,x]));
  S=G.lv[N.id]=stufe(G.lv[N.id]);
  migrate();
}
function migrate(){
  G.wo=woStand(G.wo,L.ri);
  if(!L.varianten.some(v=>v[0]===G.var))G.var=L.varianten.length?L.varianten[0][0]:"";
  if(!ZIELE.includes(G.ziel))G.ziel=6;
  if(typeof G.rules!=="boolean")G.rules=true;
  if(!G.serie||typeof G.serie!=="object"||typeof G.serie.d!=="string")G.serie={n:0,d:""};
  // neue Fassung des Katalogs (cv): alte Eingaben passen nicht mehr zu den Lücken, die Ergebnisse bleiben
  if(S.cv!==N.cv){S.v={};S.x=null;S.cv=N.cv}
  if(S.x&&!(Array.isArray(S.x.ids)&&S.x.ids.every(id=>BY[id])))S.x=null;
  if(!TABS.includes(S.tab)||S.tab==="hoeren"&&!L.hoeren)S.tab="heute";
  if(!["alle","fehler",...TOP.map(t=>t[0])].includes(S.top))S.top="alle";
  const DR=L.drill;
  if(!DR.modi.some(d=>d[0]===S.dm))S.dm=DR.modi[0][0];
  if(!DR.gruppen.some(d=>d[0]===S.dg))S.dg="mix";
  if(!DR.uhrModi.some(d=>d[0]===S.du))S.du=DR.uhrModi[0][0];
  if(!DR.zeiten.some(d=>d[0]===S.dz))S.dz=DR.zeiten[0][0];
  if(DR.ohneGruppe(S.dz).includes(S.dg))S.dg="mix";
  if(!VERBEN.alle.includes(S.vs))S.vs="";
  if(!VT.some(d=>d[0]===S.vt))S.vt="zeiten";
  if(!vNiveaus().includes(S.vn))S.vn="alle";
  if(!VERBEN.typen.some(t=>t.id===S.vy))S.vy=VERBEN.typen[0].id;
  if(!VERBEN.typen.find(t=>t.id===S.vy).verben.includes(S.vv))S.vv=VERBEN.typen.find(t=>t.id===S.vy).verben[0];
  for(const k of Object.keys(S.ds))if(!DR.modi.some(d=>d[0]===k))delete S.ds[k];
  for(const [k,s] of Object.entries(S.sr))if(!s||typeof s.d!=="string"||!(BY[k]||ALLV.has(k.slice(2))&&k.startsWith("v:")||k.startsWith("q:")&&QBY[k.slice(2)]||k.startsWith("h:")&&HBY[k.slice(2)]))delete S.sr[k];
  // Schnellquiz (Auftrag 36): Art in Üben, Thema, laufende Runde; der Stand des früheren quiz.html kommt einmal mit
  if(!["auf","quiz"].includes(S.ua))S.ua="auf";
  if(!["alle","fehler",...TOP.map(t=>t[0])].includes(S.qt))S.qt="alle";
  if(S.qz&&!(Array.isArray(S.qz.ids)&&S.qz.ids.length&&S.qz.ids.every(x=>x&&QBY[x.id])&&Array.isArray(S.qz.res)))S.qz=null;
  // Hören (Auftrag 102): was es nicht mehr gibt, fällt auf die Vorgabe zurück
  const o=S.ho,R=o.rz;
  if(!HO_MODI.some(x=>x[0]===o.modus))o.modus="diktat";
  if(!HO_STUFEN.some(x=>x[0]===o.stufe))o.stufe="wort";
  if(!HO_TEMPI.some(x=>x[0]===o.tempo))o.tempo=.9;
  if(R&&!(Array.isArray(R.ids)&&R.ids.length&&R.ids.every(id=>HBY[id]&&!istHoertext(id))&&Array.isArray(R.res)))o.rz=null;
  if(o.hx&&!(HBY[o.hx.id]&&istHoertext(o.hx.id)&&Number.isInteger(o.hx.i)))o.hx=null;
  if(!HO_ARTEN.some(x=>x[0]===o.art))o.art="zs";
  if(!wrGilt(o.wr))o.wr=null;
  if(!zrGilt(o.zr))o.zr=null;
  if(L.id==="es"&&QZ.length&&!S.qa){const a=lies(ALT_QUIZ);if(a)ausAltQuiz(S,a,N,Date.now());S.qa=1}
}
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=ms=>{const s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const fine=()=>matchMedia("(pointer:fine)").matches;
const isDone=e=>{const r=S.r[e.id];return !!r&&r[0]===r[1]};
const isErr=e=>{const r=S.r[e.id];return !!r&&r[0]<r[1]};
const doneToday=id=>{const r=S.r[id];return !!r&&tagVon(r[2])===heute()};
// Antwort bewerten mit den Sonderfällen der Sprache
const urteil=(v,ans,anfang)=>judge(v,ans,L.urteil,anfang);

function gap(e,k,pre){
  const id=`${pre}${e.id}-${k}`,sol=`<em class="sol" id="s-${id}"></em>`;
  if(e.o[k])return `<span class="gw"><select class="gp" id="${id}" aria-label="Frage ${k+1}"><option value="">auswählen</option>${e.o[k].map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join("")}</select>${sol}</span>`;
  const len=Math.max(...e.g[k].map(a=>a.length));
  return `<span class="gw"><input class="gp" id="${id}" style="width:${Math.min(Math.max(len+2,5),30)}ch" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="Lücke ${k+1}">${sol}</span>`;
}
function meta(e,x,tag){
  const r=S.r[e.id];
  const last=!x&&r?` · <span class="${r[0]===r[1]?"done":"part"}">zuletzt ${r[0]}/${r[1]}</span>`:"";
  const t=tag?(doneToday(e.id)?`<span class="tag fertig">✓ ${esc(tag)}</span> · `:`<span class="tag">${esc(tag)}</span> · `):"";
  return `${t}${esc(TL[e.t])} · ${e.g.length} ${PART(e.t)==="gram"?"Lücken":"Fragen"}${last}`;
}
// Text ohne Lücken: Klammern sind Hinweise und werden grau gesetzt
const seg=s=>esc(s).replace(/\(([^()]*)\)/g,'<span class="cue">($1)</span>');
// Zeichnung für Aufgaben mit Kleidung; der Hintergrund bleibt hell, damit die Farben auch im dunklen Modus stimmen
function figure(f){
  const ink="#3a2a1a",skin="#f2c9a5",st=`stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"`,p=[];
  const dress=f.bt==="dress",low=dress?f.top:f.bot;
  p.push(`<rect width="120" height="240" rx="12" fill="#f4efe4"/>`);
  if(f.long)p.push(`<path d="M41 40 Q41 14 60 14 Q79 14 79 40 L82 86 L38 86 Z" fill="${f.hair}" ${st}/>`);
  const leg=(y,fill)=>`<rect x="46" y="${y}" width="12" height="${224-y}" rx="3" fill="${fill}" ${st}/><rect x="62" y="${y}" width="12" height="${224-y}" rx="3" fill="${fill}" ${st}/>`;
  if(f.bt==="trousers")p.push(leg(122,low));
  else{p.push(leg(140,skin));if(f.bt==="shorts")p.push(`<rect x="44" y="122" width="15" height="34" rx="3" fill="${low}" ${st}/><rect x="61" y="122" width="15" height="34" rx="3" fill="${low}" ${st}/>`)}
  p.push(`<ellipse cx="50" cy="226" rx="10" ry="5" fill="${f.shoe}" ${st}/><ellipse cx="70" cy="226" rx="10" ry="5" fill="${f.shoe}" ${st}/>`);
  if(f.bt==="skirt"||dress)p.push(`<path d="M41 120 H79 L88 170 H32 Z" fill="${low}" ${st}/>`);
  for(const x of [29,80]){
    p.push(`<rect x="${x}" y="64" width="11" height="58" rx="5" fill="${skin}" ${st}/><circle cx="${x+5.5}" cy="126" r="5" fill="${skin}" ${st}/>`);
    p.push(`<rect x="${x}" y="64" width="11" height="${f.tt==="tee"||dress?22:56}" rx="5" fill="${f.top}" ${st}/>`);
  }
  p.push(`<rect x="55" y="48" width="10" height="14" fill="${skin}" ${st}/>`);
  p.push(`<path d="M41 62 Q60 56 79 62 L80 128 H40 Z" fill="${f.top}" ${st}/>`);
  if(f.tt==="shirt")p.push(`<path d="M52 59 L60 69 L68 59" fill="none" ${st}/><circle cx="60" cy="82" r="1.5" fill="${ink}"/><circle cx="60" cy="96" r="1.5" fill="${ink}"/><circle cx="60" cy="110" r="1.5" fill="${ink}"/>`);
  else if(f.tt==="sweater")p.push(`<path d="M52 59 Q60 65 68 59" fill="none" ${st}/><path d="M41 121 H79" ${st}/>`);
  else p.push(`<path d="M53 59 Q60 66 67 59" fill="none" ${st}/>`);
  p.push(`<circle cx="60" cy="36" r="16" fill="${skin}" ${st}/>`);
  if(f.beard)p.push(`<path d="M44 37 Q45 55 60 56 Q75 55 76 37 Q70 48 60 48 Q50 48 44 37 Z" fill="${f.hair}" ${st}/>`);
  p.push(`<circle cx="54" cy="35" r="1.7" fill="${ink}"/><circle cx="66" cy="35" r="1.7" fill="${ink}"/><path d="M55 43 Q60 46 65 43" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`);
  if(f.glasses)p.push(`<g fill="none" stroke="${ink}" stroke-width="1.6"><circle cx="54" cy="35" r="5"/><circle cx="66" cy="35" r="5"/><path d="M59 35 H61 M49 34 L44 32 M71 34 L76 32"/></g>`);
  if(f.cap)p.push(`<path d="M43 31 Q43 15 60 15 Q77 15 77 31 Z" fill="${f.cap}" ${st}/><path d="M62 28 H87 Q87 33 82 33 H62 Z" fill="${f.cap}" ${st}/>`);
  else p.push(`<path d="M44 33 Q44 18 60 18 Q76 18 76 33 Q69 25 60 26 Q51 26 44 33 Z" fill="${f.hair}" ${st}/>`);
  return `<svg class="fig" viewBox="0 0 120 240" role="img" aria-label="Zeichnung einer Person">${p.join("")}</svg>`;
}
const dlg=h=>h.replace(SPRECHER,"<b>$1:</b>");
// mode p: Üben und Heute (tag: Wiederholung, Neu, Auffrischen), x: Probeprüfung; ohneText: Hörtext, der Lesetext fehlt
function card(e,mode,tag,ohneText){
  const x=mode==="x",pre=x?"x-":"";
  let k=-1;
  const lines=e.x.split("\n").map(raw=>{
    let h="",at=0;
    for(const m of raw.matchAll(GAP)){h+=seg(raw.slice(at,m.index))+gap(e,++k,pre);at=m.index+m[0].length}
    h+=seg(raw.slice(at));
    return e.l?`<li>${h}</li>`:`<p>${dlg(h)}</p>`;
  }).join("");
  let body=e.l?`<ol class="txt">${lines}</ol>`:`<div class="txt">${lines}</div>`;
  if(e.f)body=`<div class="figrow">${figure(e.f)}${body}</div>`;
  const words=e.b||e.w,sorted=words?[...words].sort((a,b)=>a.localeCompare(b,L.code)):[];
  // Wortkasten: antippen setzt das Wort in die Lücke. Verben zum Konjugieren: antippen streicht durch, wie auf Papier
  const bank=e.b?`<div class="bank" role="group" aria-label="Wortkasten">${sorted.map(w=>`<button type="button" class="bw" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>`
    :e.w?`<div class="bank static" role="group" aria-label="Verben, antippen streicht durch" data-mehrfach>${sorted.map(w=>`<button type="button" class="bw" data-st="${esc(w)}" aria-pressed="false">${esc(w)}</button>`).join("")}</div>`:"";
  const ej=e.ej?`<p class="ej"><span>${esc(L.texte.beispiel)}</span> ${seg(e.ej).replace(/\{([^}]*)\}/g,"<u>$1</u>")}</p>`:"";
  const rule=!x&&G.rules?`<p class="rule"><b>Regel</b>${esc(e.r)}</p>`:"";
  // Lesetext: Namen im Dialog und die Buchstaben der Anzeigen fett
  const lese=e.tx&&!ohneText?`<div class="lese">${e.tx.split("\n").map(l=>`<p>${dlg(esc(l).replace(/^([A-D])\. /,"<b>$1.</b> "))}</p>`).join("")}</div>`:"";
  const act=x?"":`<div class="act"><button class="btn main" data-do="check">Prüfen</button><button class="btn" data-do="show">Lösung zeigen</button><button class="btn" data-do="clear">Leeren</button>${SE.length?`<button class="btn" data-nach="${esc(e.t)}">Nachlesen</button>`:""}<span class="res" role="status"></span></div>`;
  return `<article class="card" id="c-${pre}${e.id}" data-id="${e.id}" data-mode="${mode}"${tag?` data-tag="${esc(tag)}"`:""}><p class="meta">${meta(e,x,tag)}</p><h2>${esc(e.h)}</h2><p class="inst">${esc(e.i)}</p>${rule}${lese}${bank}${ej}${body}${act}</article>`;
}
const ART={w:"Wiederholung",n:"Neu",a:"Auffrischen"};

// Schalter «Regeln» steht im Inhalt (Heute, Üben, Drill), der Kopf bleibt so in jedem Reiter gleich hoch
const regelnHtml=()=>`<button type="button" class="schalter" id="rules" data-do="rules" role="switch" aria-checked="${G.rules}"><span class="schalter-bahn" aria-hidden="true"></span>Regeln</button>`;

// Heute: der Plan des Tages wird beim ersten Öffnen des Tages festgelegt und bleibt, auch nach Prüfen und Neuladen
function plan(){
  const d=heute();
  if(!S.tag||S.tag.d!==d||!Array.isArray(S.tag.ids)||!S.tag.ids.every(id=>BY[id])){S.tag={d,ids:[],art:{}};planDazu(G.ziel)}
  return S.tag;
}
const eingabenWeg=id=>{BY[id].g.forEach((_,k)=>delete S.v[`${id}-${k}`]);delete S.v[`${id}-st`]};
function planDazu(ziel,schon){
  const T=S.tag,ids=planTag(N,S,T.d,ziel,schon||T.ids);
  for(const id of ids)if(!T.art[id]){
    T.art[id]=S.sr[id]&&S.sr[id].d<=T.d?"w":S.r[id]?"a":"n";
    // alte Eingaben weg, damit die Wiederholung leer beginnt
    if(S.r[id])eingabenWeg(id);
  }
  T.ids=ids;save();
}
// Tagesziel erreicht: der Tag zählt für «Tage am Stück»
function zielCheck(){
  const T=S.tag;if(!T||T.d!==heute()||!T.ids.length)return;
  if(T.ids.filter(doneToday).length>=Math.min(G.ziel,T.ids.length))G.serie=serieNach(G.serie,T.d);
}
const verbenFaellig=()=>faellig(S.sr,heute()).filter(k=>k.startsWith("v:")).map(k=>k.slice(2)).filter(v=>ALLV.has(v));
function viewToday(){
  const T=plan(),fv=verbenFaellig();
  const cards=T.ids.map(id=>card(BY[id],"p",ART[T.art[id]])).join("");
  const verben=fv.length?` Fällig zum Wiederholen: ${esc(fv.slice(0,6).join(", "))}${fv.length>6?" …":""}.`:"";
  // Hören: fällige Sätze als Runde, fällige Hörtexte und Wörter in ihrer Liste
  const hf=hoFaellig(),ht=hf.filter(istHoertext).length,hs=hf.length-ht,hw=hwFaellig();
  const was=[hs?`${hs} ${hs===1?"Satz":"Sätze"} aus dem Diktat`:"",ht?`${ht} ${ht===1?"Hörtext":"Hörtexte"}`:"",hw?`${hw} ${hw===1?"Wort":"Wörter"}`:""].filter(Boolean).join(", ").replace(/, ([^,]*)$/," und $1");
  const hoeren=hf.length||hw?`<section class="panel"><h2>Hören wiederholen</h2><p>${was} ${hf.length+hw===1?"ist":"sind"} heute fällig.</p><div class="act">${hf.length?`<button class="btn main" data-do="hofaellig">Hören wiederholen (${hs||ht})</button>`:""}${hs&&ht?'<button class="btn" data-do="hxliste">Zu den Hörtexten</button>':""}${hw?`<button class="btn${hf.length?"":" main"}" data-do="hofwoerter">Wörter hören (${hw})</button>`:""}</div></section>`:"";
  return `<section class="panel heute"><h2>Heute</h2><p class="hstat" id="hstat"></p><div class="prog" aria-hidden="true"><span id="hbar"></span></div><p class="hint">Zuerst Wiederholungen, dann neue Aufgaben. Was falsch war, kommt nach 1, 3 und 7 Tagen wieder.</p><p class="hgesamt" id="hgesamt"></p>${regelnHtml()}</section>${cards}${qFaellig().length?`<section class="panel"><h2>Quiz wiederholen</h2><p>${qFaellig().length} ${qFaellig().length===1?"Frage":"Fragen"} aus dem Schnellquiz ${qFaellig().length===1?"ist":"sind"} heute fällig.</p><div class="act"><button class="btn main" data-do="qfaellig">Wiederholen</button></div></section>`:""}${hoeren}<section class="panel"><h2>Danach</h2><p>Ein paar Minuten Drill mit ganzen Verbtabellen.${verben}</p><div class="act"><button class="btn main" data-do="hdrill">Zum Drill</button><button class="btn" data-do="mehr">3 Aufgaben mehr</button></div></section>${settingsHtml()}`;
}
function hStat(){
  const el=$("#hstat");if(!el||!S.tag)return;
  const n=S.tag.ids.length,k=S.tag.ids.filter(doneToday).length,z=serieZahl(G.serie,heute());
  el.textContent=(n&&k>=n?`Geschafft: alle ${n} erledigt`:`${k} von ${n} erledigt`)+(z?` · ${z} ${z===1?"Tag":"Tage"} am Stück`:"");
  $("#hbar").style.width=`${n?Math.round(100*k/n):0}%`;
}
function settingsHtml(){
  const ch=(a,k,l,on)=>`<button class="chip" data-${a}="${k}" aria-pressed="${on}">${esc(l)}</button>`;
  const vari=L.varianten.length>1?`<p class="lab">${esc(L.name)}</p><div class="chips" id="e-variante" role="group" aria-label="${esc(L.name)}" data-gleiten>${L.varianten.map(([k,l])=>ch("var",k,l,G.var===k)).join("")}</div><p class="hint">${esc(L.varianteHinweis)}</p>`:"";
  return `<section class="panel einst"><h2>Einstellungen</h2>${vari}<p class="lab">Tagesziel</p><div class="chips" id="e-ziel" role="group" aria-label="Tagesziel" data-gleiten>${ZIELE.map(z=>ch("ziel",z,`${z} Aufgaben`,G.ziel===z)).join("")}</div>`
    +`<h3>Lernstand sichern und übertragen</h3><p>Der Lernstand liegt nur in diesem Browser. Sichere ihn als Datei oder Code, mit allen Sprachen, und lade ihn auf dem anderen Gerät, etwa vom Laptop aufs Handy. Pro Aufgabe gilt das neuere Ergebnis, es geht nichts verloren.</p><div class="act"><button class="btn" data-do="datei">Als Datei sichern</button><button class="btn" data-do="dateiladen">Datei laden</button><input type="file" id="ladedatei" accept=".json,application/json" hidden></div><textarea id="codetext" rows="3" spellcheck="false" autocomplete="off" aria-label="Code des Lernstands" placeholder="Code vom anderen Gerät hier einfügen, dann Code laden"></textarea><div class="act"><button class="btn" data-do="code">Code erzeugen und kopieren</button><button class="btn" data-do="codeladen">Code laden</button></div><p class="res" id="lstat" role="status"></p></section>`;
}
function chipsHtml(){
  const c=(k,l,b)=>`<button class="chip" data-top="${k}" aria-pressed="${S.top===k}">${esc(l)} <small>${b}</small></button>`;
  return c("alle","Alle",E.length)+c("fehler","Meine Fehler",E.filter(isErr).length)+TOP.map(([k,l])=>{const es=E.filter(e=>e.t===k);return c(k,l,`${es.filter(isDone).length}/${es.length}`)}).join("");
}
function viewPractice(){
  const quiz=S.ua==="quiz"&&QZ.length,kopf=`<div class="ukopf"><div class="chips" id="u-art" role="group" aria-label="Art" data-gleiten>${[["auf","Aufgaben"],["quiz","Schnellquiz"]].filter(a=>a[0]==="auf"||QZ.length).map(([k,l])=>`<button class="chip" data-ua="${k}" aria-pressed="${S.ua===k}">${l}</button>`).join("")}</div><div class="uwerk">${quiz?"":regelnHtml()}${SE.length?'<button class="btn" data-nach="">Nachlesen</button>':""}</div></div>`;
  return kopf+(quiz?viewSchnell():viewAufgaben());
}
// Seiten eines Themas zum Nachlesen, als Zeile unter den Themen
function nachZeile(t){
  const ss=themaSeiten(t);
  return ss.length?`<p class="nachzeile">Nachlesen: ${ss.map(x=>`<button class="link" data-seite="${x.id}">${esc(x.titel)}</button>`).join(" · ")}</p>`:"";
}
function viewAufgaben(){
  const list=S.top==="alle"?E:S.top==="fehler"?E.filter(isErr):E.filter(e=>e.t===S.top);
  const empty=`<p class="empty">${S.top==="fehler"?"Keine offenen Fehler. Aufgaben mit Fehlern landen nach dem Prüfen hier.":"Keine Aufgaben."}</p>`;
  return `<div class="chips" id="chips" role="group" aria-label="Thema" data-gleiten>${chipsHtml()}</div>${nachZeile(S.top)}${list.length?list.map(e=>card(e,"p")).join(""):empty}<section class="panel"><h2>So geht es</h2><p>Der Hinweis zur Lücke steht in der Anweisung, im Beispiel, im Bild oder in der grauen Klammer (${esc(L.texte.luecke)}). ${esc(L.texte.zaehlt)}, Enter springt weiter.</p>${L.tipp}</section>`;
}

// Schnellquiz (Auftrag 36): 10 Fragen gemischt, zu einem Thema, nur Fehler oder fällige Wiederholungen. Die Erklärung
// kommt gleich nach der Antwort, das Ergebnis zählt sofort (r und sr mit «q:», Fehler nach 1, 3 und 7 Tagen in Heute).
const qFehler=()=>QZ.filter(q=>{const r=S.r["q:"+q.id];return r&&r[0]<r[1]});
const qFaellig=()=>faellig(S.sr,heute()).filter(k=>k.startsWith("q:")&&QBY[k.slice(2)]);
function viewSchnell(){
  const R=S.qz;
  if(!R){
    const c=(k,l,b)=>`<button class="chip" data-qt="${k}" aria-pressed="${S.qt===k}">${esc(l)} <small>${b}</small></button>`;
    const richtig=qs=>qs.filter(q=>{const r=S.r["q:"+q.id];return r&&r[0]===r[1]}).length;
    const chips=c("alle","Gemischt",QZ.length)+c("fehler","Meine Fehler",qFehler().length)+TOP.map(([k,l])=>{const qs=QZ.filter(q=>q.t===k);return qs.length?c(k,l,`${richtig(qs)}/${qs.length}`):""}).join("");
    return `<p class="hint">Kurze Fragen, die Erklärung kommt gleich danach. ${esc(L.texte.zaehlt)}, Gross- und Kleinschreibung nicht.</p><div class="chips" id="q-thema" role="group" aria-label="Thema" data-gleiten>${chips}</div>${nachZeile(S.qt)}<div class="act"><button class="btn main" data-do="qstart">${S.qt==="fehler"?"Fehler üben":"10 Fragen starten"}</button></div>`;
  }
  if(R.i>=R.ids.length){
    const ok=R.res.filter(r=>r.ok).length,n=R.res.length,falsch=R.res.filter(r=>!r.ok);
    const liste=falsch.length?`<h3>Nochmals anschauen</h3><ul class="qfehler">${falsch.map(r=>{const q=QBY[r.id];return `<li><span>${esc(q.f)}</span><span class="muted">Deine Antwort: ${esc(r.given||"leer")}</span><span>Richtig: <b>${esc(quizLoesung(q))}</b></span></li>`}).join("")}</ul>`:"";
    return `<section class="panel"><h2>${ok} von ${n} richtig</h2><p>${falsch.length?"Die falschen kommen morgen in Heute wieder.":"Alles richtig."}</p>${liste}<div class="act">${falsch.length?'<button class="btn main" data-do="qnochmal">Falsche nochmals</button>':""}<button class="btn${falsch.length?"":" main"}" data-do="qneu">Neue Runde</button></div></section>`;
  }
  const x=R.ids[R.i],q=QBY[x.id],r=R.res[R.i],fb=!!r;
  let body;
  if(q.mc)body=`<div class="wopts" role="group" aria-label="Antworten">${x.o.map((o,k)=>{
    const cls=fb?(o===q.a[0]?" ok":o===r.given?" no":""):"";
    return `<button class="wopt${cls}" data-qa="${k}"${fb?' aria-disabled="true"':""}><span class="wnr" aria-hidden="true">${k+1}</span><span>${esc(o)}</span></button>`}).join("")}</div>`;
  else body=`<div class="qein"><input class="dinp${fb?(r.ok?" ok":" no"):""}" id="qinp" aria-label="Antwort auf ${esc(L.name)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" lang="${L.code}" value="${fb?esc(r.given):""}"${fb?" readonly":""}>${fb?"":'<button class="btn main" data-do="qpruef">Prüfen</button>'}</div>`;
  const seite=SBY[q.s];
  const fbHtml=fb?`<div class="qfb ${r.ok?"ok":"no"}"><p><b>${QLBL[r.kind]}</b>${r.kind!=="ok"?` Richtig: <b>${esc(quizLoesung(q))}</b>`:""}</p>${q.e?`<p>${esc(q.e)}</p>`:""}${seite?`<p>Nachlesen: <button class="link" data-seite="${seite.id}">${esc(seite.titel)}</button></p>`:""}</div>`:"";
  return `<p class="hint">${esc(R.titel)} · Frage ${R.i+1} von ${R.ids.length}.${q.mc?" Tasten 1 bis 4 wählen,":""} Enter geht weiter.</p><section class="card wquiz" aria-labelledby="qqh" data-qid="${esc(q.id)}" data-schluessel="q-${R.i}-${esc(q.id)}"><p class="meta">${esc(TL[q.t])}</p><h2 id="qqh">${esc(q.f)}</h2>${body}<div role="status">${fbHtml}</div>`
    +(fb?`<div class="act"><button class="btn main" id="qweiter" data-do="qweiter" data-in-sicht>${R.i+1<R.ids.length?"Nächste Frage":"Auswerten"}</button></div>`:"")+`</section><div class="act"><button class="btn" data-do="qende">Runde beenden</button></div>`;
}
function qStart(wahl,ids){
  const titel=wahl==="faellig"?"Wiederholen":wahl==="fehler"?"Meine Fehler":wahl==="alle"?"Gemischt":TL[wahl];
  const liste=ids?ids.map(id=>({id,o:QBY[id].mc?shuffle(QBY[id].a):null})):quizRunde(N,S,wahl,heute(),10);
  if(!liste.length)return;
  S.qz={ids:liste,i:0,res:[],titel};S.tab="ueben";S.ua="quiz";save();render();window.scrollTo(0,0);qFokus();
}
function fokus(wahl){const b=$(wahl);if(b)b.focus({preventScroll:true})}
function qFokus(){const b=$("#qinp:not([readonly])")||$(".wopt:not([aria-disabled])")||$("#qweiter")||$('[data-do="qnochmal"]')||$('[data-do="qneu"]')||$('[data-do="qstart"]');if(b)b.focus({preventScroll:true})}
function qAntwort(given){
  const R=S.qz;if(!R||R.i>=R.ids.length||R.res[R.i])return;
  const q=QBY[R.ids[R.i].id],kind=quizUrteil(q,given,L.quiz),ok=kind==="ok",jetzt=Date.now(),k="q:"+q.id;
  S.r[k]=[ok?1:0,1,jetzt];srNach(S.sr,k,ok,jetzt);R.res[R.i]={id:q.id,ok,kind,given};save();render();
  const b=$("#qweiter");if(b)b.focus({preventScroll:true});
}
// Leer zählt nicht als Antwort: Ein zweites Enter soll die nächste Frage nicht falsch machen
function qPruef(){const t=$("#qinp");if(t.value.trim())qAntwort(t.value);else t.focus()}
function qWeiter(){const R=S.qz;if(!R||!R.res[R.i])return;R.i++;save();render();qFokus()}

// Hören (Auftrag 102): Diktat, Hörtexte, Wörter, Zahlen und Uhrzeit, vorgelesen von der Stimme des Geräts. Nichts spielt ohne Klick. Stand in r und
// sr mit «h:», was gerade läuft in S.ho: rz die Runde im Diktat (wie S.qz), hx der offene Hörtext mit dem Satz, bei dem
// es weitergeht (p: geprüft, t: Text offen), wr und zr die Runden bei den Wörtern und bei Zahlen und Uhrzeit (unten).
const HO_MODI=[["diktat","Diktat"],["hoertext","Hörtext"],["woerter","Wörter"],["zahlen","Zahlen und Uhrzeit"]],HO_STUFEN=[["wort","Wort"],["satz","Satz"]],HO_TEMPI=[[.7,"langsam"],[.9,"normal"],[1.05,"schnell"]];
const hoName=(liste,k)=>liste.find(x=>x[0]===k)[1];
const hoFaellig=()=>L.hoeren?hoerFaellig(S,HBY,heute()):[];
const istHoertext=id=>!!HBY[id].saetze;
// was zuletzt vorgelesen wurde (id des Diktatsatzes, sonst die Frage oder Aufgabe), der Knopf heisst danach «Nochmal»
let gehoert="";
function viewHoeren(){
  if(!STIMME)return `${ohneStimme()}<p class="hint">Hören braucht eine ${esc(L.adjektiv)} Stimme auf dem Gerät.</p>`;
  const o=S.ho,ch=(liste,a,v,id,lab)=>`<div class="chips" id="${id}" role="group" aria-label="${lab}" data-gleiten>${liste.map(([k,l])=>`<button class="chip" data-${a}="${k}" aria-pressed="${v===k}">${l}</button>`).join("")}</div>`;
  // Auftrag 109: am Handy zwei Zeilen, oben die Übung, darunter Stufe oder Art, Tageszeit und Tempo in einer Zeile zum Wischen
  const kopf=`<div class="ukopf ho-kopf">${ch(HO_MODI,"hom",o.modus,"ho-modus","Übung")}<div class="ho-weitere" data-gleiten>${o.modus==="diktat"?ch(HO_STUFEN,"hos",o.stufe,"ho-stufe","Stufe"):o.modus==="zahlen"?ch(HO_ARTEN,"hoa",o.art,"ho-art","Zahl oder Uhrzeit")+(o.art==="us"&&L.drill.uhrModi.length>1?ch(L.drill.uhrModi,"du",S.du,"ho-uhr","Tageszeit"):""):""}${ch(HO_TEMPI,"hot",o.tempo,"ho-tempo","Tempo")}</div></div>`;
  return kopf+(o.modus==="diktat"?viewDiktat():o.modus==="woerter"?viewHoerWoerter():o.modus==="zahlen"?viewHoerZahlen():o.hx?viewHoertext():viewHoertexte());
}
function viewDiktat(){
  const R=S.ho.rz;
  if(!R){
    const f=hoFaellig().filter(id=>!istHoertext(id)).length;
    return `<p class="hint">Hör den Satz und schreib auf der Stufe Wort das Wort in der Lücke, auf der Stufe Satz den ganzen Satz. ${esc(L.texte.zaehlt)}, Satzzeichen sowie Gross- und Kleinschreibung nicht.</p>${f?`<p>${f} ${f===1?"Wiederholung ist":"Wiederholungen sind"} heute fällig und ${f===1?"kommt":"kommen"} zuerst.</p>`:""}<div class="act"><button class="btn main" data-do="hostart">Runde starten</button></div>`;
  }
  if(R.i>=R.ids.length){
    const falsch=R.res.filter(r=>!r.ok),n=R.res.length;
    const liste=falsch.length?`<h3>Nochmals anschauen</h3><ul class="qfehler">${falsch.map(r=>{const x=HBY[r.id];return `<li><span lang="${L.code}">${esc(x.satz)}</span><span class="muted">Deine Antwort: ${esc(r.given)}</span><span>Richtig: <b lang="${L.code}">${esc(r.stufe==="wort"?x.loesung:x.satz)}</b></span></li>`}).join("")}</ul>`:"";
    return `<section class="panel"><h2>${n-falsch.length} von ${n} richtig</h2><p>${falsch.length?"Die falschen kommen morgen in Heute wieder.":"Alles richtig."}</p>${liste}<div class="act">${falsch.length?'<button class="btn main" data-do="honochmal">Falsche nochmals</button>':""}<button class="btn${falsch.length?"":" main"}" data-do="hostart">Neue Runde</button><button class="btn" data-do="hoende">Fertig</button></div></section>`;
  }
  const x=HBY[R.ids[R.i]],r=R.res[R.i],stufe=r?r.stufe:S.ho.stufe,wort=stufe==="wort";
  // Satz mit Lücke, Hinweise grau und Namen fett wie in den Aufgaben
  const titel=wort?`<h2 id="hoh" lang="${L.code}">${dlg(seg(x.lueckeSatz)).replace("___",'<span class="ho-luecke"><span class="sr" lang="de">Lücke</span></span>')}</h2>`:'<h2 id="hoh">Schreib, was du hörst</h2>';
  const feld=wort?"Das gehörte Wort":"Der ganze Satz";
  const ein=`<label class="ho-feld" for="hoinp">${feld}</label><div class="qein ho-ein"><input class="dinp${r?(r.ok?" ok":" no"):""}" id="hoinp" data-schluessel="ho-${stufe}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" lang="${L.code}" value="${r?esc(r.given):""}"${r?" readonly":""}>${r?"":'<button class="btn main" data-do="hopruef">Prüfen</button>'}</div>`;
  const fb=r?`<div class="qfb ${r.ok?"ok":"no"}"><p><b>${QLBL[r.kind]||(MSG[r.kind]?`Fast: ${MSG[r.kind]}.`:QLBL.falsch)}</b>${r.ok?"":` Richtig: <b lang="${L.code}">${esc(wort?x.loesung:x.satz)}</b>`}</p>${G.rules&&x.regel?`<p>Regel: ${esc(x.regel)}</p>`:""}</div>`:"";
  return `<section class="card wquiz" aria-labelledby="hoh" data-hid="${esc(x.id)}" data-schluessel="ho-${R.i}-${esc(x.id)}"><p class="meta">${R.titel?`${esc(R.titel)} · `:""}Satz ${R.i+1} von ${R.ids.length} · Stufe ${hoName(HO_STUFEN,stufe)} · Tempo ${hoName(HO_TEMPI,S.ho.tempo)}</p>${titel}`
    +`<div class="act"><button class="btn ho-laut" data-do="hosagen">${LAUT}${gehoert===x.id?"Nochmal":"Anhören"}</button></div>${ein}<div role="status">${fb}</div>`
    +(r?`<div class="act"><button class="btn main" id="howeiter" data-do="howeiter" data-in-sicht>${R.i+1<R.ids.length?"Weiter":"Auswerten"}</button></div>`:"")+`</section><div class="act"><button class="btn" data-do="hoende">Runde beenden</button></div>`;
}
// ids: genau diese Sätze (fällige oder falsche), sonst 10 aus hoerRunde
function hoStart(ids,titel=""){
  const liste=ids||hoerRunde(HD,S,heute(),10).map(x=>x.id);
  if(!liste.length)return;
  S.tab="hoeren";S.ho.modus="diktat";S.ho.rz={ids:liste,i:0,res:[],titel};save();window.scrollTo(0,0);hoZeige();
}
// Satz zeigen und gleich vorlesen; ist die Runde fertig, nur die Auswertung
function hoZeige(){
  const R=S.ho.rz,id=R.ids[R.i];gehoert=STIMME&&id||"";
  render();hoFokus();if(id)sagen(HBY[id].satz,S.ho.tempo);
}
function hoFokus(){const b=$("#hoinp:not([readonly])")||$("#howeiter")||$('[data-do="honochmal"]')||$('[data-do="hostart"]');if(b)b.focus({preventScroll:true})}
function hoSagen(){const R=S.ho.rz,id=R&&R.ids[R.i];if(!id)return;gehoert=id;render();sagen(HBY[id].satz,S.ho.tempo)}
// Leer zählt nicht als Antwort, wie im Schnellquiz
function hoPruef(){
  const R=S.ho.rz,t=$("#hoinp");if(!R||!t||R.i>=R.ids.length||R.res[R.i])return;
  const x=HBY[R.ids[R.i]],stufe=S.ho.stufe,given=t.value,kind=hoerUrteil(stufe,given,x,L.urteil),ok=kind==="ok";
  if(kind==="leer"){t.focus();return}
  hoerNach(S,x.id,ok,Date.now());R.res[R.i]={id:x.id,ok,kind,given,stufe};save();render();fokus("#howeiter");
}
function hoWeiter(){const R=S.ho.rz;if(!R||!R.res[R.i])return;R.i++;save();hoZeige()}
// Hören wiederholen in Heute: fällige Sätze als Runde, sind es nur Hörtexte, deren Liste
function hoWiederholen(){
  const ids=hoFaellig().filter(id=>!istHoertext(id));
  if(ids.length)hoStart(ids,"Wiederholen");else hxListe();
}
function hxListe(){S.tab="hoeren";S.ho.modus="hoertext";S.ho.hx=null;save();render();window.scrollTo(0,0)}
function viewHoertexte(){
  const f=hoFaellig();
  return `<p class="hint">Der Text bleibt verborgen, die Stimme liest ihn Satz für Satz. Danach beantwortest du die Fragen.</p><ul class="ho-liste">${HT.map(({id,e,saetze})=>{
    const r=S.r[id],stand=isDone(e)?'<span class="done">fehlerfrei</span>':isErr(e)?`<span class="part">${r[1]-r[0]} Fehler</span>`:"offen";
    return `<li><button class="wopt" data-hx="${esc(id)}"><span class="ho-name"><b lang="${L.code}">${esc(e.h)}</b><span class="meta">${f.includes(id)?'<span class="tag">fällig</span> · ':""}${esc(TL[e.t])} · ${saetze.length} Sätze · ${stand}</span></span></button></li>`}).join("")}</ul>`;
}
// Bedienung des Vorlesers: zeichnet hqStand() bei jedem Satz allein neu
function hxSteuerHtml(){
  const X=S.ho.hx,n=HBY[X.id].saetze.length,an=HQ.laeuft,mitte=X.i<n&&(X.i>0||HQ.saetze.length>0);
  return `<p class="ho-stand">Satz ${an||mitte?X.i+1:X.i} von ${n}</p><div class="act">${an?'<button class="btn main" id="hq" data-do="hqpause">Pause</button>':mitte?'<button class="btn main" id="hq" data-do="hqweiter">Weiter</button>':`<button class="btn main ho-laut" id="hq" data-do="hqweiter">${LAUT}Anhören</button>`}<button class="btn" data-do="hqnochmal"${an||X.i?"":" disabled"}>Nochmal</button></div>`;
}
function viewHoertext(){
  const X=S.ho.hx,{e}=HBY[X.id];
  return `<section class="panel" aria-labelledby="hxh"><h2 id="hxh">Hörtext</h2><div id="ho-steuer">${hxSteuerHtml()}</div></section>${card(e,"p",undefined,!X.t)}`
    +`<div class="act">${X.p&&!X.t?'<button class="btn main" data-do="hxtext" data-in-sicht>Text zeigen</button>':""}<button class="btn" data-do="hxzu">Zur Liste</button></div>`;
}
function hxAuf(id){
  // schon geprüft: alte Eingaben weg, damit der Hörtext leer beginnt
  if(S.r[id])eingabenWeg(id);
  S.ho.hx={id,i:0};save();render();window.scrollTo(0,0);fokus("#hq");
}
function hxZu(){const id=S.ho.hx.id;S.ho.hx=null;save();render();window.scrollTo(0,0);fokus(`[data-hx="${id}"]`)}
// Nach «Prüfen» zählt der Hörtext (richtig: alle Lücken), und der Text darf stehen. ok null: Lösung war eingeblendet
function hxGeprueft(ok){
  const X=S.tab==="hoeren"&&S.ho.hx;if(!X)return;
  if(ok!==null)hoerNach(S,X.id,ok,Date.now());
  X.p=true;save();render();
}
function hxText(){
  S.ho.hx.t=true;save();render();
  const t=$(".card .lese");t.tabIndex=-1;t.focus({preventScroll:true});
  // sofort: Weiches Rollen bräche ab, weil bewegung.js den Text darunter aufgehen lässt
  t.scrollIntoView({block:"start",behavior:"instant"});
}

// Wörter hören: Listenwahl, dann eine Runde mit 10 Wörtern (S.ho.wr: Liste, Fragen aus hoerWortRunde, Stelle, Antworten)
const hwListen=()=>wListen().filter(l=>wortUebersetzungen(l.w).length>=4);
const hwFaellig=()=>L.hoeren?hwListen().reduce((n,l)=>n+wortZahlen(l.w,G.wo,"hoeren",heute()).faellig,0):0;
// passt die Runde noch zur Liste? Eigene Listen lassen sich ändern und löschen
function wrGilt(R){
  const l=R&&wListe(R.id);
  return !!l&&Array.isArray(R.res)&&Number.isInteger(R.i)&&R.i>=0&&R.i<=R.res.length&&Array.isArray(R.fragen)&&R.fragen.length>0
    &&R.fragen.every(f=>f&&l.w[f.wi]&&l.w[f.wi][0]===f.frage&&Array.isArray(f.optionen)&&f.optionen[f.richtig]===l.w[f.wi][1]);
}
function viewHoerWoerter(){
  if(!wrGilt(S.ho.wr))S.ho.wr=null;
  const R=S.ho.wr;
  if(!R)return `<p class="hint">Wähle eine Liste. Die Stimme liest ein Wort, du wählst die Übersetzung. Zuerst kommt, was fällig ist, dann neue Wörter.</p><ul class="ho-liste">${hwListen().map(l=>{
    const z=wortZahlen(l.w,G.wo,"hoeren",heute());
    return `<li><button class="wopt" data-hwl="${esc(l.id)}"><span class="ho-name"><b>${esc(l.name)}</b><span class="meta">${l.w.length} Wörter · ${z.faellig?`<span class="tag">${z.faellig} fällig</span>`:"0 fällig"} · ${z.neu} neu</span></span></button></li>`}).join("")}</ul>`;
  const n=R.fragen.length;
  if(R.i>=n){
    const falsch=R.fragen.filter((f,i)=>!R.res[i].ok);
    const liste=falsch.length?`<h3>Nochmals anschauen</h3><ul class="rows">${falsch.map(f=>`<li><span lang="${L.code}">${esc(f.frage)}</span><b lang="${L.ri[1]}">${esc(f.optionen[f.richtig])}</b></li>`).join("")}</ul>`:"";
    return `<section class="panel"><h2>${n-falsch.length} von ${n} richtig</h2><p>${falsch.length?"Die falschen kommen morgen in Heute wieder.":"Alles richtig."}</p>${liste}<div class="act">${falsch.length?'<button class="btn main" data-do="hwnochmal">Falsche nochmals</button>':""}<button class="btn${falsch.length?"":" main"}" data-do="hwneu">Neue Runde</button><button class="btn" data-do="hwende">Zu den Listen</button></div></section>`;
  }
  const f=R.fragen[R.i],r=R.res[R.i];
  const opt=f.optionen.map((o,k)=>`<button class="wopt${r?k===f.richtig?" ok":k===r.k?" no":"":""}" data-hwa="${k}"${r?' aria-disabled="true"':""}><span class="wnr" aria-hidden="true">${k+1}</span><span lang="${L.ri[1]}">${esc(o)}</span></button>`).join("");
  const fb=r?`<div class="qfb ${r.ok?"ok":"no"}"><p><b>${r.ok?QLBL.ok:QLBL.falsch}</b>${r.ok?"":` Richtig: <b lang="${L.ri[1]}">${esc(f.optionen[f.richtig])}</b>`}</p><p><span>Gehört:</span> <b lang="${L.code}">${esc(f.frage)}</b>${laut(f.frage)}</p></div>`:"";
  return `<section class="card wquiz" aria-labelledby="hwh" data-schluessel="hw-${R.i}-${f.wi}"><p class="meta">${esc(wListe(R.id).name)} · Wort ${R.i+1} von ${n} · Tempo ${hoName(HO_TEMPI,S.ho.tempo)}</p><h2 id="hwh">Welches Wort hörst du?</h2>`
    +`<div class="act"><button class="btn ho-laut" data-do="hwsagen">${LAUT}${gehoert===f?"Nochmal":"Anhören"}</button></div><div class="wopts" role="group" aria-label="Antworten">${opt}</div><div role="status">${fb}</div>`
    +(r?`<div class="act"><button class="btn main" id="hwweiter" data-do="hwweiter" data-in-sicht>${R.i+1<n?"Weiter":"Auswerten"}</button></div>`:"")+`</section><div class="act"><button class="btn" data-do="hwende">Runde beenden</button></div>`;
}
// nur: genau diese Wörter (Stellen in der Liste), die Antworten neu gemischt
function hwStart(id,nur){
  const l=wListe(id),fragen=!l?[]:nur?hoerWortFragen(l.w,nur):hoerWortRunde(l.w,G.wo,heute());
  if(!fragen.length)return;
  S.ho.wr={id,fragen,i:0,res:[]};save();window.scrollTo(0,0);hwZeige();
}
// Wort zeigen und gleich vorlesen; ist die Runde fertig, nur die Auswertung
function hwZeige(){
  const f=S.ho.wr.fragen[S.ho.wr.i];gehoert=STIMME&&f||"";
  render();fokus(f?"#app .wopt":"#app .panel .btn.main");if(f)sagen(f.frage,S.ho.tempo);
}
function hwSagen(){const f=S.ho.wr.fragen[S.ho.wr.i];gehoert=f;render();sagen(f.frage,S.ho.tempo)}
function hwAntwort(k){
  const R=S.ho.wr;if(!R||R.i>=R.fragen.length||R.res[R.i])return;
  const f=R.fragen[R.i],ok=k===f.richtig;
  wortNach(G.wo,karteKey("hoeren",[f.frage]),ok,Date.now());R.res[R.i]={ok,k};save();render();fokus("#hwweiter");
}
function hwWeiter(){const R=S.ho.wr;if(!R||!R.res[R.i])return;R.i++;save();hwZeige()}
function hwNochmal(){const R=S.ho.wr;hwStart(R.id,R.fragen.filter((f,i)=>!R.res[i].ok).map(f=>f.wi))}
function hwEnde(){const id=S.ho.wr.id;S.ho.wr=null;save();render();window.scrollTo(0,0);fokus(`[data-hwl="${id}"]`)}
function hwListe(){S.tab="hoeren";S.ho.modus="woerter";S.ho.wr=null;save();render();window.scrollTo(0,0)}

// Zahlen und Uhrzeit hören: Aufgaben des Drills, vorgelesen statt angezeigt, ohne Ende. S.ho.zr hält Art (zs, us), mit
// Tageszeit (tz), Aufgabe (it), wievielte (i), Zähler, Antwort (r) und was nach drei anderen wiederkommt (q, wie D.q)
const HO_ARTEN=[["zs","Zahl"],["us","Uhrzeit"]];
const hzTz=()=>S.ho.art==="us"&&S.du==="tz";
// passt die Runde noch zur Wahl? Die Tageszeit lässt sich auch im Drill umstellen
function zrGilt(R){
  const gut=it=>!!it&&it.m===S.ho.art&&typeof it.q==="string"&&typeof it.sol==="string"&&(it.m==="zs"||Number.isInteger(it.h)&&Number.isInteger(it.mi)&&it.tz===hzTz());
  return !!R&&R.art===S.ho.art&&R.tz===hzTz()&&gut(R.it)&&[R.i,R.ok,R.falsch].every(Number.isInteger)&&Array.isArray(R.q)&&R.q.every(x=>x&&gut(x.it)&&Number.isInteger(x.due));
}
function viewHoerZahlen(){
  if(!zrGilt(S.ho.zr))S.ho.zr=null;
  const R=S.ho.zr,uhr=S.ho.art==="us";
  const wie=!uhr?"Hör die Zahl und schreib sie in Ziffern.":`Hör die Uhrzeit und schreib sie in Ziffern, zum Beispiel 16:40 oder 1640.${hzTz()?" Die Tageszeit sagt, welche der beiden Stunden es ist.":" Ohne Tageszeit zählt 4:40 wie 16:40."}`;
  const hinweis=`<p class="hint">${wie} Neue Aufgaben ohne Ende, Fehler kommen nach drei anderen nochmals.</p>`;
  if(!R)return `${hinweis}<div class="act"><button class="btn main" data-do="hzstart">Runde starten</button></div>`;
  const it=R.it,r=R.r;
  const ein=`<label class="ho-feld" for="hzinp">${uhr?"Die Uhrzeit in Ziffern":"Die Zahl in Ziffern"}</label><div class="qein ho-ein"><input class="dinp${r?(r.ok?" ok":" no"):""}" id="hzinp" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${r?esc(r.given):""}"${r?" readonly":""}>${r?"":'<button class="btn main" data-do="hzpruef">Prüfen</button>'}</div>`;
  const fb=r?`<div class="qfb ${r.ok?"ok":"no"}"><p><b>${r.ok?QLBL.ok:QLBL.falsch}</b>${r.ok?"":` Richtig: <b>${esc(it.q)}</b>`}</p><p><span lang="${L.code}">${esc(it.sol)}</span></p></div>`:"";
  return `${hinweis}<section class="card wquiz" aria-labelledby="hzh" data-schluessel="hz-${R.art}-${R.tz}-${R.i}"><p class="meta">${R.ok} richtig · ${R.falsch} falsch · Tempo ${hoName(HO_TEMPI,S.ho.tempo)}</p><h2 id="hzh">${uhr?"Welche Uhrzeit hörst du?":"Welche Zahl hörst du?"}</h2>`
    +`<div class="act"><button class="btn ho-laut" data-do="hzsagen">${LAUT}${gehoert===it?"Nochmal":"Anhören"}</button></div>${ein}<div role="status">${fb}</div>`
    +(r?`<div class="act"><button class="btn main" id="hzweiter" data-do="hzweiter" data-in-sicht>Weiter</button></div>`:"")+`</section><div class="act"><button class="btn" data-do="hzende">Runde beenden</button></div>`;
}
// neue Aufgabe, nicht gleich wie die letzte und nicht eine, die ohnehin wiederkommt
function hzNeu(weg){
  let it=dMake(S.ho.art);
  for(let i=0;i<8&&weg.some(x=>x.key===it.key);i++)it=dMake(S.ho.art);
  return it;
}
function hzStart(){S.ho.zr={art:S.ho.art,tz:hzTz(),it:hzNeu([]),i:0,ok:0,falsch:0,r:null,q:[]};save();hzZeige()}
function hzZeige(){const it=S.ho.zr.it;gehoert=STIMME?it:"";render();fokus("#hzinp");sagen(it.sol,S.ho.tempo)}
function hzSagen(){const it=S.ho.zr.it;gehoert=it;render();sagen(it.sol,S.ho.tempo)}
function hzPruef(){
  const R=S.ho.zr,t=$("#hzinp");if(!R||!t||R.r)return;
  const kind=zahlUrteil(R.it,t.value),ok=kind==="ok";
  if(kind==="leer"){t.focus();return}
  if(ok)R.ok++;else{R.falsch++;R.q.push({it:R.it,due:R.i+4})}
  R.r={ok,given:t.value};save();render();fokus("#hzweiter");
}
function hzWeiter(){
  const R=S.ho.zr;if(!R||!R.r)return;
  R.i++;R.r=null;
  const k=R.q.findIndex(x=>x.due<=R.i);
  R.it=k>=0?R.q.splice(k,1)[0].it:hzNeu([R.it,...R.q.map(x=>x.it)]);
  save();hzZeige();
}
// andere Art oder Tageszeit: Läuft eine Runde, beginnt gleich eine neue
function hzWechsel(wahl){if(S.ho.zr)hzStart();else{save();render()}fokus(wahl)}

// Nachlesen (Auftrag 36): die Zusammenfassungen als Blatt über dem Trainer, mit Liste und Suche. Ein Thema öffnet
// seine Seite direkt, bei mehreren Seiten die Liste mit diesen Seiten.
const themaSeiten=t=>SE.filter(x=>x.themen.includes(t));
let NQ="",NF=null,NZ=null;
function blatt(){
  let d=$("#nachlesen");
  if(!d){d=document.createElement("dialog");d.id="nachlesen";d.className="blatt ursprung";d.setAttribute("aria-labelledby","nl-titel");document.body.append(d);
    d.addEventListener("close",()=>{if(NZ&&NZ.isConnected)NZ.focus({preventScroll:true});NZ=null});
    d.addEventListener("click",ev=>{if(ev.target===d)d.close()})}
  return d;
}
const nTreffer=()=>{const w=NF?"":strip(NQ.trim().toLowerCase());return SE.filter(x=>(!NF||NF.includes(x.id))&&(!w||strip((x.titel+" "+x.name+" "+x.html.replace(/<[^>]+>/g," ")).toLowerCase()).includes(w)))};
function nListeHtml(){
  const t=nTreffer(),gr=[["grammatik","Grammatik"],["wortschatz","Wortschatz"]];
  const li=x=>`<li><button class="nseite" data-seite="${x.id}">${esc(x.titel)}</button></li>`;
  // beim Suchen eine Liste: Treffer im Titel zuerst
  const w=strip(NQ.trim().toLowerCase());
  if(w&&!NF&&t.length){const im=x=>strip((x.titel+" "+x.name).toLowerCase()).includes(w)?0:1;return `<ul class="nliste">${[...t].sort((a,b)=>im(a)-im(b)).map(li).join("")}</ul>`}
  return t.length?gr.map(([g,l])=>{const xs=t.filter(x=>x.gruppe===g);return xs.length?`<h3>${l}</h3><ul class="nliste">${xs.map(li).join("")}</ul>`:""}).join("")+t.filter(x=>!gr.some(g=>g[0]===x.gruppe)).map(li).join(""):`<p class="empty">Keine Seite gefunden.</p>`;
}
function nachlesen(seite,filter){
  const d=blatt();if(!d.open)NZ=document.activeElement;
  const zu='<button class="btn" data-do="nzu">Schliessen</button>';
  if(seite&&SBY[seite]){
    const x=SBY[seite];
    d.innerHTML=`<div class="bkopf"><button class="btn" data-do="nliste">Alle Seiten</button>${zu}</div><article class="seite"><h2 id="nl-titel" tabindex="-1">${esc(x.titel)}</h2>${x.html}</article>`;
  }else{
    NF=filter||null;
    d.innerHTML=`<div class="bkopf">${NF?'<button class="btn" data-do="nliste">Alle Seiten</button>':""}${zu}</div><h2 id="nl-titel" tabindex="-1">${NF?"Nachlesen zum Thema":"Nachlesen"}</h2>${NF?"":`<input class="nsuche" id="nsuche" type="search" aria-label="Seiten durchsuchen" placeholder="Suchen, etwa ${esc(L.texte.suche)}" value="${esc(NQ)}" autocomplete="off" spellcheck="false">`}<div id="ntreffer" data-fliessen>${nListeHtml()}</div>`;
  }
  // Wechsel zwischen Liste und Seite im offenen Blatt: der neue Inhalt tritt auf (beim Öffnen kommt das Blatt selbst)
  if(d.open)d.classList.add("auftritt-folge");else{d.classList.remove("auftritt-folge");d.showModal()}
  d.scrollTop=0;const h=$("#nl-titel");if(h)h.focus({preventScroll:true});
}
// Nachlesen zu einem Thema: eine Seite direkt, mehrere als Liste, keine (Lesen) die ganze Liste
function nachThema(t){const ss=themaSeiten(t);if(ss.length===1)nachlesen(ss[0].id);else nachlesen(null,ss.length?ss.map(x=>x.id):null)}
document.addEventListener("click",ev=>{
  const t=ev.target.closest&&ev.target.closest("[data-seite],[data-nach],#nachlesen [data-do]");if(!t)return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(t.dataset.seite!==undefined)nachlesen(t.dataset.seite);
  else if(t.dataset.nach!==undefined){if(t.dataset.nach)nachThema(t.dataset.nach);else{NF=null;nachlesen(null)}}
  else if(t.dataset.do==="nzu")$("#nachlesen").close();
  else if(t.dataset.do==="nliste"){NF=null;nachlesen(null)}
},true);
document.addEventListener("input",ev=>{if(ev.target.id==="nsuche"){NQ=ev.target.value;abgleich($("#ntreffer"),nListeHtml())}});

function viewExam(){
  const X=S.x;
  if(!X){
    const hist=S.h.length?`<h3>Letzte Probeprüfungen</h3><ul class="hist">${S.h.map(h=>`<li>${new Date(h.d).toLocaleString("de-CH",{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"})}: Note ${grade(h.ok,h.n)} (${h.ok} von ${h.n})</li>`).join("")}</ul>`:"";
    return `<section class="panel"><h2>Probeprüfung</h2><p>${esc(P.info)}, ${P.min} Minuten. 1 Lesetext und ${P.n} Aufgaben aus ${P.n} Themen, jedes Mal neu gemischt.</p><p>Wie in der Prüfung: keine Regeln, keine Sonderzeichen-Tasten, Akzente zählen, Auswertung erst am Schluss.</p>${P.hoeren?`<p>${esc(P.hoeren)}</p>`:""}${L.tipp}<button class="btn main big" data-do="start">Probeprüfung starten</button>${hist}</section>`;
  }
  const cards=X.ids.map(id=>card(BY[id],"x")).join("");
  if(!X.done)return `<section class="panel slim"><p>${X.ids.length} Aufgaben · ${P.min} Minuten · Auswertung am Schluss</p><button class="btn halten" data-do="quit" data-halten><span class="halten-text">Abbrechen</span><span class="halten-frage">Nochmals drücken: abbrechen</span></button></section>${cards}<div class="submit"><button class="btn main big" id="submit" data-do="submit">Abgeben und auswerten</button></div>`;
  const sub={les:[0,0],gram:[0,0]};
  const rows=X.ids.map(id=>{const [o,m]=X.res[id],s=sub[PART(BY[id].t)];s[0]+=o;s[1]+=m;return `<li><a href="#c-x-${id}">${esc(TL[BY[id].t])}: ${esc(BY[id].h)}</a><span class="${o===m?"done":"part"}">${o}/${m}</span></li>`}).join("");
  const subs=[["les","Lesen"],["gram","Grammatik und Wortschatz"]].filter(([k])=>sub[k][1]).map(([k,l])=>`${l} ${sub[k][0]}/${sub[k][1]}`).join(" · ");
  return `<section class="panel"><p class="grade">Note ${grade(X.ok,X.n)}</p><p>${X.ok} von ${X.n} Punkten (${Math.round(100*X.ok/X.n)} %) in ${fmt(X.t1-X.t0)} Minuten. Genügend ab 4.0.</p><p>${subs}. Die Fehler stehen rot bei den Aufgaben.</p><ul class="rows">${rows}</ul><div class="act"><button class="btn main" data-do="start">Neue Probeprüfung</button><button class="btn" data-do="errors">Fehler üben</button></div></section>${cards}`;
}
function viewDrill(){
  const pc=k=>{const s=S.ds[k];return s&&s[1]?` <small>${Math.round(100*s[0]/s[1])} %</small>`:""};
  const ia='autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"';
  const chips=(L,a,v,id,lab)=>`<div class="chips" id="${id}" role="group" aria-label="${lab}" data-gleiten>${L.map(([k,l])=>`<button class="chip" data-${a}="${k}" aria-pressed="${v===k}">${esc(l)}</button>`).join("")}</div>`;
  const DR=L.drill,ohne=S.dm==="vb"?DR.ohneGruppe(S.dz):[],dg=DR.gruppen.filter(d=>!ohne.includes(d[0]));
  const groups=S.dm==="vt"||S.dm==="vb"?(S.dm==="vb"?chips(DR.zeiten,"dz",S.dz,"d-zeit","Zeit"):"")+chips(dg,"dg",S.dg,"d-gruppe","Verbgruppe"):S.dm==="us"&&DR.uhrModi.length>1?chips(DR.uhrModi,"du",S.du,"d-uhr","Uhrzeit"):"";
  // ganze Tabelle: ein Feld pro Form untereinander, wie im Buch
  if(S.dm==="vt"&&(!D.item||D.item.m!=="vt"))D.item=dGen();
  const zs=S.dm==="vt"?D.item.zeilen:[];
  const body=S.dm==="vt"
    ?`<div class="vtab">${zs.map((z,p)=>`<label for="vt-${p}">${esc(z.namen.join(", "))}</label><input class="dinp" id="vt-${p}" ${ia} enterkeyhint="${p<zs.length-1?"next":"done"}"><em class="sol" id="s-vt-${p}"></em>`).join("")}</div><div class="act"><button class="btn main" id="dgo" data-do="dgo">Prüfen</button></div>`
    :`<div class="drow"><input class="dinp" id="dinp" ${ia} enterkeyhint="done" aria-label="Antwort"><button class="btn main" id="dgo" data-do="dgo">Prüfen</button></div>`;
  return `<p class="hint">Neue Aufgaben ohne Ende, Fehler kommen nach drei anderen nochmals.</p><div class="chips" id="d-modus" role="group" aria-label="Drill" data-gleiten>${DR.modi.map(([k,l])=>`<button class="chip" data-dm="${k}" aria-pressed="${S.dm===k}">${esc(l)}${pc(k)}</button>`).join("")}</div>${groups}<div class="drzeile">${regelnHtml()}</div><section class="card drill"><p class="meta" id="dstat"></p><p class="inst" id="dinst"></p><div class="dq" id="dq"></div><p class="rule" id="dhelp" hidden></p>${body}<p class="dfb" id="dfb" role="status"></p></section>${L.tipp}`;
}
// Verben: eine Zeit pro Tabelle, Personen als Zeilen; wird eine Tabelle doch zu breit, scrollt sie in sich und ist dafür mit Tab erreichbar.
const vChips=(L,a,v,lab)=>`<div class="chips" id="v-${a}" role="group" aria-label="${esc(lab)}" data-gleiten>${L.map(([k,l])=>`<button class="chip" data-${a}="${esc(k)}" aria-pressed="${v===k}">${l}</button>`).join("")}</div>`;
const vZeiten=()=>VERBEN.zeiten.filter(z=>S.vn==="alle"||z.niv===S.vn);
// Endungen wie -ado nicht am Bindestrich umbrechen
const nw=t=>esc(t).replace(/(^|[\s(])(-\p{L}+)/gu,'$1<span class="nw">$2</span>');
const vMeta=z=>`<span class="tag">${z.niv}</span> · ${esc(z.modo)} · ${esc(z.de)}`;
// Tabelle einer Zeit: «|» trennt im Kopf Endung und Beispiel, in den Zeilen Stamm und Endung, «-» heisst keine Form
function vEndTab(z){
  const T=z.tabelle;if(!T)return "";
  const kopf=k=>{const [a,b]=k.split("|");return a==="Person"||b!==undefined?`${esc(a)}${b?` <small lang="${L.code}">${esc(b)}</small>`:""}`:`<span lang="${L.code}">${esc(a)}</span>`};
  const zelle=s=>{if(s==="-")return '<span class="leerz">keine Form</span>';const [a,b]=s.split("|");return b===undefined?esc(a):`${esc(a)}<b>${esc(b)}</b>`};
  return `<div class="tscroll" tabindex="0" role="region" aria-label="${esc(z.name)}: ${esc(T.titel)}"><table class="vtb"><caption>${esc(T.titel)}</caption><thead><tr>${T.kopf.map(k=>`<th scope="col">${kopf(k)}</th>`).join("")}</tr></thead><tbody>${T.zeilen.map(([k,...r])=>`<tr><th scope="row" lang="${L.code}">${esc(k)}</th>${r.map(s=>`<td lang="${L.code}">${zelle(s)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    +(z.dazu?`<p class="vdazu">dazu <span lang="${L.code}">${esc(z.dazu)}</span></p>`:"");
}
function vZeitKarte(z){
  return `<section class="card vz" id="vz-${z.id}" aria-labelledby="vzh-${z.id}"><p class="meta">${vMeta(z)}</p><h2 id="vzh-${z.id}" lang="${L.code}">${esc(z.name)}</h2><p><b>Wann:</b> ${nw(z.wann)}</p><p><b>Signalwörter:</b> <span lang="${L.code}">${esc(z.signal)}</span></p><p class="rule"><b>Bildung</b>${nw(z.bildung)}</p>${vEndTab(z)}<p class="vbsp"><span lang="${L.code}">${esc(z.bsp[0])}</span> <span class="cue">${esc(z.bsp[1])}</span>${laut(z.bsp[0])}</p></section>`;
}
const sagForm=x=>x.f===null?"":`${x.p} ${x.f}`.replace(/\([^)]*\)/g,"").replace(/ oder .*/,"").replace(/' /,"'").trim();
function vVerbTab(inf,z){
  const zs=VERBEN.zeilen(inf,z.id);
  // zusammengesetzte Zeiten: nur Partizip oder Verlaufsform hervorheben (ab i), das Hilfsverb folgt der Regel
  const zeile=x=>x.f===null?`<tr><th scope="row" lang="${L.code}">${esc(x.p)}</th><td><span class="leerz">keine Form</span></td></tr>`
    :`<tr${x.ab?' class="abw"':""}><th scope="row" lang="${L.code}">${esc(x.p)}</th><td lang="${L.code}">${x.ab?`${esc(x.f.slice(0,x.i))}<b>${esc(x.f.slice(x.i))}</b><span class="stern" aria-hidden="true">*</span><span class="sr"> (unregelmässig)</span>`:esc(x.f)}</td></tr>`;
  return `<div class="tscroll" tabindex="0" role="region" aria-label="${esc(z.name)}"><table class="vtb vform"><caption><span lang="${L.code}">${esc(z.name)}</span> <small>${z.niv}</small>${laut(zs.map(sagForm).filter(Boolean).join(", "),`${inf}, ${z.name}`)}</caption><tbody>${zs.map(zeile).join("")}</tbody></table></div>`;
}
// Jedes Verb: suchen (Fremdsprache oder Übersetzung, ohne Akzente), dann alle Zeiten des Niveaus als Tabellen
let VQ="";
const vTypKurz=inf=>{const v=VERBEN.daten(inf);const t=v&&VERBEN.typen.find(x=>x.id===v.typ);return t?t.kurz:""};
function vTreffer(){
  const q=strip(norm(VQ));
  if(!q)return `<p class="hint">${VERBEN.alle.length} Verben. Tippe ${esc(L.name)} oder ${esc(L.partner)}, zum Beispiel ${esc(L.texte.verbSuche)}.</p>`;
  const T=VERBEN.alle.filter(inf=>strip(inf).includes(q)||strip(norm(VERBEN.daten(inf).de)).includes(q));
  T.sort((a,b)=>(strip(b).startsWith(q)-strip(a).startsWith(q))||a.localeCompare(b,L.code));
  if(!T.length)return `<p class="hint">Kein Verb gefunden. Die Liste hat ${VERBEN.alle.length} häufige Verben.</p>`;
  return `<ul class="vliste" aria-label="Treffer">${T.slice(0,12).map(inf=>`<li><button class="chip" data-vs="${esc(inf)}" aria-pressed="${S.vs===inf}"><span lang="${L.code}">${esc(inf)}</span> <small>${esc(VERBEN.daten(inf).de)}</small></button></li>`).join("")}</ul>${T.length>12?`<p class="hint">${T.length-12} weitere, genauer suchen.</p>`:""}`;
}
const vKopf=inf=>{const k=VERBEN.kopf(inf);return k.length?`<p>${k.map(([n,f])=>`${esc(n)} <b lang="${L.code}">${esc(f)}</b>`).join(" · ")}</p>`:""};
function viewSuche(kopf){
  const inf=S.vs,v=inf&&VERBEN.daten(inf);
  const such=`<section class="card vsuche"><label for="vsuche"><b>Verb suchen</b></label><input class="dinp" id="vsuche" type="search" value="${esc(VQ)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${esc(L.name)} oder ${esc(L.partner)}"><div id="vtreffer" aria-live="polite">${vTreffer()}</div></section>`;
  if(!v)return kopf+such;
  const zs=vZeiten().filter(z=>VERBEN.zeilen(inf,z.id)),ohne=vZeiten().filter(z=>!VERBEN.zeilen(inf,z.id)).map(z=>z.name);
  const hinweis=v.hinweis||(v.typ==="ref"&&L.texte.reflexiv||"");
  return kopf+such+`<section class="card vverb" aria-labelledby="vsh"><p class="meta">${esc(vTypKurz(inf))} · ${esc(v.de)}</p><h2 id="vsh" tabindex="-1" lang="${L.code}">${esc(inf)}</h2>${vKopf(inf)}${hinweis?`<p class="rule">${esc(hinweis)}</p>`:""}<p class="vlegende"><b>fett</b> mit <span aria-hidden="true">*</span><span class="sr">Stern</span>: weicht von der Regel der Zeit ab (Stamm oder Endung).${ohne.length?` Ohne ${esc(ohne.join(", "))}.`:""}</p><div class="vgrid">${zs.map(z=>vVerbTab(inf,z)).join("")}</div></section>`;
}
function viewVerbs(){
  const kopf=`<p class="hint">Nachschlagen: wann welche Zeit, wie man sie bildet und wie die Musterverben lauten. ${esc(L.texte.personen)}</p>${STIMME?"":ohneStimme()}${vChips(VT.map(([k,l])=>[k,esc(l)]),"vt",S.vt,"Teil")}${vNiveaus().length>2?vChips(vNiveaus().map(n=>[n,n==="alle"?"Alle Niveaus":n]),"vn",S.vn,"Niveau"):""}`;
  if(S.vt==="zeiten")return kopf+vZeiten().map(vZeitKarte).join("");
  if(S.vt==="suche")return viewSuche(kopf);
  const T=VERBEN.typen.find(t=>t.id===S.vy),v=VERBEN.verben[S.vv],zs=vZeiten().filter(z=>VERBEN.zeilen(S.vv,z.id));
  const ohne=vZeiten().filter(z=>!VERBEN.zeilen(S.vv,z.id)).map(z=>z.name);
  return kopf+vChips(VERBEN.typen.map(t=>[t.id,esc(t.kurz)]),"vy",S.vy,"Verbtyp")
    +`<section class="card vtyp" aria-labelledby="vth"><p class="meta">Verbtyp</p><h2 id="vth">${esc(T.name)}</h2><p class="rule">${esc(T.text)}</p>${vChips(T.verben.map(i=>[i,`<span lang="${L.code}">${esc(i)}</span>`]),"vv",S.vv,"Musterverb")}</section>`
    +`<section class="card vverb" aria-labelledby="vvh"><p class="meta">Musterverb · ${esc(v.de)}${v.wechsel?` · ${esc(v.wechsel)}`:""}</p><h2 id="vvh" lang="${L.code}">${esc(S.vv)}</h2>${vKopf(S.vv)}${v.hinweis?`<p class="rule">${esc(v.hinweis)}</p>`:""}<p class="vlegende"><b>fett</b> mit <span aria-hidden="true">*</span><span class="sr">Stern</span>: weicht von der Regel der Zeit ab (Stamm oder Endung).${ohne.length?` Ohne ${esc(ohne.join(", "))}.`:""}</p><div class="vgrid">${zs.map(z=>vVerbTab(S.vv,z)).join("")}</div></section>`;
}
// Welche Ansicht gerade steht: Wechselt sie, tritt alles neu auf. Sonst zeichnet abgleich() (gemeinsam/abgleich.js) nur,
// was sich ändert, und bewegung.js lässt den Rest weich nachrücken (data-fliessen), statt dass die Seite springt.
function ansicht(){
  const X=S.x,R=S.qz,o=S.ho,hr=o.modus==="woerter"?o.wr:o.rz;
  const teil=S.tab==="ueben"?S.ua==="quiz"?!R?"wahl":R.i>=R.ids.length?"ende":"runde":"auf"
    :S.tab==="woerter"?W.modus+(W.modus==="karten"&&W.i>=W.deck.length||W.modus==="quiz"&&W.i>=W.fragen.length?"-ende":"")
    :S.tab==="hoeren"?!STIMME?"stumm":o.modus+(o.modus==="hoertext"?o.hx?` ${o.hx.id}`:"":o.modus==="zahlen"?o.zr?"-runde":"":!hr?"":hr.i>=(hr.ids||hr.fragen).length?"-ende":"-runde")
    :S.tab==="verben"?S.vt:S.tab==="pruef"?X?`${X.t0}${X.done?"-ende":""}`:"start":"";
  return `${L.id} ${N.id} ${S.tab} ${teil}`;
}
// Magnet (bewegung.js, nur mit der Maus): der erste Hauptknopf der Ansicht, nie mehr als einer
function magnet(){let n=0;for(const b of document.querySelectorAll("#app .btn.main"))b.toggleAttribute("data-magnet",!n++)}
function render(){
  const app=$("#app"),html=S.tab==="pruef"?viewExam():S.tab==="drill"?viewDrill():S.tab==="verben"?viewVerbs():S.tab==="ueben"?viewPractice():S.tab==="woerter"?viewWords():S.tab==="hoeren"?viewHoeren():viewToday();
  const a=ansicht();
  // anderer Reiter oder andere Übung: Die Stimme schweigt
  if(app.dataset.ansicht!==a)hqStopp();
  // Gleiche Ansicht, aber kürzer (anderer Drill, anderer Filter): Steht man weiter unten, kürzte der Browser die Rollweite
  // und alles spränge. #app behält darum mindestens die Höhe bis zum unteren Fensterrand.
  if(app.dataset.ansicht===a){const rest=document.documentElement.scrollHeight-app.offsetHeight;app.style.minHeight=`${Math.max(0,Math.ceil(scrollY+innerHeight-rest))}px`}else app.style.minHeight="";
  abgleich(app,html,app.dataset.ansicht!==a);app.dataset.ansicht=a;
  if(cur&&!cur.isConnected)cur=null;
  fill();chrome();tick();hStat();magnet();
  if(S.tab==="drill")dShow(false);
}
const ruhig=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
const weich=()=>ruhig()?"auto":"smooth";
function fill(){
  const X=S.x;
  for(const inp of document.querySelectorAll(".gp")){
    const ex=inp.id.startsWith("x-"),v=ex?(X&&X.v[inp.id]):S.v[inp.id];
    if(inp.value!==(v||""))inp.value=v||"";
    if(ex&&X&&X.done){if(inp.tagName==="SELECT")inp.disabled=true;else inp.readOnly=true}
  }
  for(const b of document.querySelectorAll(".bw[data-st]")){
    const c=b.closest(".card"),st=c.dataset.mode==="x"?X&&X.v[stKey(c)]:S.v[stKey(c)];
    b.setAttribute("aria-pressed",String(Array.isArray(st)&&st.includes(b.dataset.st)));
  }
  if(S.tab==="pruef"&&X&&X.done)for(const id of X.ids){mark(id,"x-");korrekturLage($(`#c-x-${id}`))}
  for(const c of document.querySelectorAll(".card[data-id]"))bankState(c);
  for(const c of document.querySelectorAll('.card[data-mode="p"]')){const r=S.r[c.dataset.id],el=c.querySelector(".res");if(r&&!el.textContent)el.textContent=`Zuletzt ${r[0]} von ${r[1]} richtig`}
}
const gerollt=new WeakSet();
function chrome(){
  const last=S.h[0],f=faellig(S.sr,heute()).filter(k=>BY[k]).length;
  $("#unter").textContent=`${L.name} ${N.name}`;document.title=`${L.name} ${N.name} · Sprachen`;
  const hg=$("#hgesamt");if(hg)hg.textContent=`${E.filter(isDone).length} von ${E.length} Aufgaben fehlerfrei`+(f?` · ${f} zum Wiederholen`:"")+(last?` · letzte Probeprüfung: Note ${grade(last.ok,last.n)}`:"");
  for(const b of document.querySelectorAll(".tab")){b.setAttribute("aria-pressed",String(b.dataset.tab===S.tab));if(b.dataset.tab==="hoeren")b.hidden=!L.hoeren}
  const rb=$("#rules");if(rb)rb.setAttribute("aria-checked",String(G.rules));
  const tc=$("#chips");if(tc)abgleich(tc,chipsHtml());
  // auf dem Handy scrollen die Chips quer, auf schmalen auch die Reiter: den gewählten in die Mitte holen, eine stehende Reihe rollt weich dorthin
  for(const ch of document.querySelectorAll(".chips,.reiter")){
    const pc=ch.querySelector('[aria-pressed="true"]');
    if(pc&&ch.scrollWidth>ch.clientWidth)ch.scrollTo({left:pc.offsetLeft-ch.offsetLeft-(ch.clientWidth-pc.offsetWidth)/2,behavior:gerollt.has(ch)?weich():"instant"});
    gerollt.add(ch);
  }
  // laufende Probeprüfung: keine Sonderzeichen-Tasten, wie im Safe Exam Browser
  document.body.classList.toggle("exam",S.tab==="pruef"&&!!S.x&&!S.x.done);
  verlauf();
}
// Jeder Wechsel des Reiters ist ein Schritt im Verlauf: «Zurück» (Geste, Taste) führt zum vorigen Reiter statt aus der App.
// Der Reiter steht im Zustand des Eintrags, die Adresse (#es) bleibt. Ohne Zustand (Start, andere Sprache oder Niveau)
// bekommt ihn der Eintrag, der schon da ist.
function verlauf(){const r=history.state&&history.state.reiter;if(r!==S.tab)history[r?"pushState":"replaceState"]({reiter:S.tab},"")}
function reiter(tab){if(tab==="woerter"&&S.tab!=="woerter")W.modus="listen";S.tab=tab;save();render();window.scrollTo(0,0)}
function tick(){
  if(!L)return;
  const t=$("#timer"),X=S.x,run=S.tab==="pruef"&&!!X&&!X.done;
  // Uhr und Sprachwahl tauschen den Platz im Kopf: was dazukommt, tritt auf
  const neu=t.hidden&&run,zurueck=!t.hidden&&!run;
  t.hidden=!run;$("#wahl").hidden=run;
  if((neu||zurueck)&&!matchMedia("(prefers-reduced-motion: reduce)").matches){const e=neu?t:$("#wahl");e.classList.remove("auftritt");void e.offsetWidth;e.classList.add("auftritt")}
  if(!run)return;
  const left=P.min*60000-(Date.now()-X.t0);
  t.textContent=left>0?`Noch ${fmt(left)}`:`Zeit um, +${fmt(-left)}`;
  t.classList.toggle("late",left<=0);
}
function mark(id,pre){
  let ok=0;
  BY[id].g.forEach((ans,k)=>{
    const inp=document.getElementById(`${pre}${id}-${k}`),sol=document.getElementById(`s-${pre}${id}-${k}`);
    if(!inp)return;
    const res=urteil(inp.value,ans,BY[id].s[k]);
    inp.classList.remove("ok","no","shown");
    if(res==="ok"){ok++;inp.classList.add("ok");sol.textContent=""}
    else{inp.classList.add("no");sol.textContent=(MSG[res]?MSG[res]+": ":"→ ")+ans[0]}
  });
  return ok;
}
// Korrekturen sitzen unter den Lücken: am Rand der Karte rechts ausrichten, zwei nebeneinander auseinanderrücken
function korrekturLage(c){
  if(!c)return;
  const alle=[...c.querySelectorAll(".gw .sol")],da=alle.filter(s=>s.textContent);
  for(const s of alle){s.parentElement.classList.remove("rechts");s.parentElement.style.minWidth=""}
  const lage=s=>s.getBoundingClientRect(),rand=c.getBoundingClientRect().right-10;
  for(const s of da)if(lage(s).right>rand)s.parentElement.classList.add("rechts");
  da.forEach((s,i)=>{
    const n=da[i+1],a=lage(s),b=n&&lage(n);
    if(n&&Math.abs(a.top-b.top)<14&&a.right+6>b.left)s.parentElement.style.minWidth=`${Math.ceil(a.width+12)}px`;
  });
}
addEventListener("resize",()=>{for(const c of document.querySelectorAll(".card[data-id]"))korrekturLage(c)});
function doCheck(c){
  const e=BY[c.dataset.id],n=e.g.length,seen=!!c.querySelector(".gp.shown"),ok=mark(e.id,""),res=c.querySelector(".res");
  korrekturLage(c);
  if(seen){res.textContent=`${ok} von ${n} richtig. Zählt nicht, weil die Lösung eingeblendet war.`;res.classList.remove("all");hxGeprueft(null);return}
  const t=Date.now();
  S.r[e.id]=[ok,n,t];srNach(S.sr,e.id,ok===n,t);zielCheck();save();
  res.textContent=ok===n?`Alle ${n} richtig.`:`${ok} von ${n} richtig. Kommt morgen nochmals.`;res.classList.toggle("all",ok===n);
  c.querySelector(".meta").innerHTML=meta(e,false,c.dataset.tag);
  chrome();hStat();hxGeprueft(ok===n);
}
function doShow(c){
  const e=BY[c.dataset.id];
  e.g.forEach((ans,k)=>{const inp=document.getElementById(`${e.id}-${k}`);inp.value=ans[0];S.v[inp.id]=ans[0];inp.classList.remove("ok","no");inp.classList.add("shown");document.getElementById("s-"+inp.id).textContent=""});
  // Lösung gebraucht: zählt wie ein Fehler und kommt morgen wieder
  srNach(S.sr,e.id,false,Date.now());
  save();bankState(c);chrome();korrekturLage(c);
  const res=c.querySelector(".res");res.textContent="Lösung eingeblendet. Leeren und nochmals versuchen.";res.classList.remove("all");
}
// Leeren geht zurück, bis man in der Karte wieder etwas eingibt: Der Knopf heisst solange «Rückgängig»
const geleert=new WeakMap();
function leerKnopf(c,zurueck){
  const b=c.querySelector('[data-do="clear"],[data-do="undo"]');if(!b)return;
  b.dataset.do=zurueck?"undo":"clear";b.textContent=zurueck?"Rückgängig":"Leeren";
  if(!zurueck)geleert.delete(c);
}
function undoClear(c){
  const vor=geleert.get(c);if(!vor)return;
  Object.assign(S.v,vor);save();leerKnopf(c,false);
  for(const inp of c.querySelectorAll(".gp"))inp.value=S.v[inp.id]||"";
  for(const b of c.querySelectorAll(".bw[data-st]"))b.setAttribute("aria-pressed",String((S.v[stKey(c)]||[]).includes(b.dataset.st)));
  bankState(c);
}
function doClear(c){
  const vor={};for(const k of [...[...c.querySelectorAll(".gp")].map(i=>i.id),stKey(c)])if(S.v[k]!==undefined)vor[k]=S.v[k];
  for(const inp of c.querySelectorAll(".gp")){inp.value="";delete S.v[inp.id];inp.classList.remove("ok","no","shown");document.getElementById("s-"+inp.id).textContent=""}
  delete S.v[stKey(c)];for(const b of c.querySelectorAll(".bw[data-st]"))b.setAttribute("aria-pressed","false");
  save();bankState(c);korrekturLage(c);
  const res=c.querySelector(".res");res.textContent="";res.classList.remove("all");
  const f=c.querySelector(".gp");if(f&&fine())f.focus({preventScroll:true});
  if(Object.keys(vor).length){geleert.set(c,vor);leerKnopf(c,true)}
}
// Probeprüfung wie Teil 2 der echten: ein Lesetext und Grammatik aus verschiedenen Themen
function newExam(){
  const has=t=>E.some(e=>e.t===t);
  const order=TOP.map(t=>t[0]).filter(t=>PART(t)==="gram"&&!ZUSATZ.includes(t)&&has(t));
  const pick=t=>{const es=E.filter(e=>e.t===t);return es[Math.floor(Math.random()*es.length)].id};
  const tops=shuffle(order).slice(0,P.n).sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  S.x={ids:[...(has("les")?[pick("les")]:[]),...tops.map(pick)],t0:Date.now(),v:{},done:false};S.tab="pruef";save();render();window.scrollTo(0,0);
}
function submitExam(){
  const X=S.x;if(!X||X.done)return;
  let ok=0,n=0;X.res={};const t=Date.now();
  for(const id of X.ids){const o=mark(id,"x-"),m=BY[id].g.length;X.res[id]=[o,m];ok+=o;n+=m;S.r[id]=[o,m,t];srNach(S.sr,id,o===m,t)}
  Object.assign(X,{done:true,ok,n,t1:t});
  S.h.unshift({d:X.t1,ok,n});S.h=S.h.slice(0,10);
  zielCheck();save();render();window.scrollTo(0,0);
}
function bankState(c){
  const vals=[...c.querySelectorAll("input.gp")].map(i=>norm(i.value));
  for(const b of c.querySelectorAll(".bw[data-w]"))b.classList.toggle("used",vals.includes(norm(b.dataset.w)));
}
// Durchgestrichene Verben einer Aufgabe: gespeichert wie die Eingaben (S.v, in der Probeprüfung S.x.v), bis «Leeren»
const stKey=c=>`${c.dataset.mode==="x"?"x-":""}${c.dataset.id}-st`;
function bankStrike(btn){
  const c=btn.closest(".card");if(geleert.has(c))leerKnopf(c,false);
  btn.setAttribute("aria-pressed",String(btn.getAttribute("aria-pressed")!=="true"));
  const st=[...c.querySelectorAll('.bw[data-st][aria-pressed="true"]')].map(b=>b.dataset.st);
  if(c.dataset.mode!=="x")S.v[stKey(c)]=st;else if(S.x&&!S.x.done)S.x.v[stKey(c)]=st;
  save();
}
let cur=null;
function setCur(inp){if(cur&&cur!==inp)cur.classList.remove("cur");cur=inp;if(cur)cur.classList.add("cur")}
function bankInsert(btn){
  const c=btn.closest(".card"),ins=[...c.querySelectorAll("input.gp")].filter(i=>!i.readOnly);
  const t=cur&&c.contains(cur)&&!cur.readOnly?cur:ins.find(i=>!i.value);
  if(!t)return;
  t.value=btn.dataset.w;t.dispatchEvent(new Event("input",{bubbles:true}));
  const nx=ins.slice(ins.indexOf(t)+1).find(i=>!i.value)||ins.find(i=>!i.value);
  if(nx){setCur(nx);if(fine())nx.focus()}
}
function insertChar(ch){
  const t=cur;if(!t||t.tagName!=="INPUT"||t.readOnly||!t.isConnected)return;
  const a=t.selectionStart??t.value.length,b=t.selectionEnd??a;
  t.value=t.value.slice(0,a)+ch+t.value.slice(b);t.focus();t.setSelectionRange(a+ch.length,a+ch.length);
  t.dispatchEvent(new Event("input",{bubbles:true}));
}

// Drill: eine Aufgabe nach der anderen; was falsch war, kommt nach drei anderen nochmals
const D={item:null,wait:false,q:[],k:0,streak:0,bag:{}};
const pickNum=()=>{const r=Math.random();return r<.3?rnd(31):r<.6?31+rnd(69):r<.94?101+rnd(899):[100,200,500,700,900,1000][rnd(6)]};
// Verben aus einem gemischten Stapel: jedes Verb der Gruppe kommt dran, bevor sich eines wiederholt
function bagPick(g){
  if(!D.bag[g]||!D.bag[g].length)D.bag[g]=shuffle(L.drill.verben[g]);
  return D.bag[g].pop();
}
const vGruppe=inf=>Object.keys(L.drill.verben).find(g=>L.drill.verben[g].includes(inf))||"";
// ganze Tabelle: fällige Verben (Fehler an früheren Tagen) zuerst
function vPick(m){
  if(m==="vt"){const f=verbenFaellig().find(v=>(S.dg==="mix"||vGruppe(v)===S.dg)&&!(D.item&&D.item.inf===v));if(f)return f}
  const gs=Object.keys(L.drill.verben).filter(g=>L.drill.verben[g].length&&!(m==="vb"&&L.drill.ohneGruppe(S.dz).includes(g)));
  return bagPick(S.dg==="mix"?gs[rnd(gs.length)]:S.dg);
}
function dMake(m){
  const DR=L.drill;
  if(m==="zs"){const n=pickNum(),a=DR.zahl(n,G.var);return {m,key:"n"+n,q:String(n),a,sol:a[0]}}
  if(m==="us"){const h=rnd(24),mi=5*rnd(12),q=`${h}:${pad(mi)}`,tz=S.du==="tz";return {m,key:q,q,h,mi,tz,...DR.uhr(h,mi,tz,G.var)}}
  if(m==="vt"){const inf=vPick(m);return {m,key:inf,inf,zeilen:DR.tabelle(inf,G.var)}}
  // einzelne Form: Personen ohne Form (yo im Imperativ) und Verben ohne diese Zeit fallen weg
  let inf=vPick(m),fs=DR.formen(inf,S.dz,G.var);
  for(let i=0;i<20&&!fs.length;i++){inf=vPick(m);fs=DR.formen(inf,S.dz,G.var)}
  const p=rnd(fs.length),z=fs[p],lab=z.namen[rnd(z.namen.length)];
  return {m,key:inf+p+S.dz,inf,lab,vor:z.vor||[lab],z:S.dz,a:z.a,sol:z.a[0]};
}
function dGen(){
  let it=dMake(S.dm);
  for(let i=0;i<8&&D.item&&it.key===D.item.key;i++)it=dMake(S.dm);
  return it;
}
function dJudge(it,v){
  const s=it.lab?dStrip(v,it.vor):norm(v),r=it.lab?judgeP(v,it.vor,it.a,L.urteil):urteil(v,it.a);
  return r==="falsch"&&it.m==="us"&&L.drill.uhrUrteil(it,s,G.var)||r;
}
const dSol=it=>it.lab?`${it.inf} (${it.lab}): ${it.sol}`:it.q?`${it.q}: ${it.sol}`:it.sol;
// Hilfe bei «Regeln: an»: das Muster, ohne die Formen zu verraten
function dHelp(){
  const h=$("#dhelp");if(!h)return;
  const DR=L.drill,it=D.item,t=it&&it.inf?DR.hilfe(it.inf,it.z,it.lab,G.var):S.dm==="zs"?DR.zahlHilfe(G.var):S.dm==="us"?DR.uhrHilfe(S.du==="tz",G.var):"";
  h.hidden=!G.rules||!t;h.innerHTML=`<b>Regel</b>${esc(t)}`;
}
function dStat(){
  const el=$("#dstat");if(!el)return;
  const vt=S.dm==="vt",s=S.ds[S.dm]||[0,0],n=D.q.filter(x=>x.it.m===S.dm).length;
  el.textContent=(s[1]?`${s[0]} von ${s[1]} ${vt?"Formen ":""}richtig`:"Noch keine Antwort")+(D.streak>1?` · ${D.streak} ${vt?"Verben fehlerfrei ":""}in Folge`:"")+(n?` · ${n} zum Wiederholen`:"");
}
const dFelder=it=>it.m==="vt"?it.zeilen.map((_,i)=>$("#vt-"+i)):[$("#dinp")];
// passt eine Aufgabe zur gewählten Art (Uhrzeit mit oder ohne Tageszeit, Zeit des Verbs)?
const dPasst=it=>it.m===S.dm&&(it.m!=="us"||it.tz===(S.du==="tz"))&&(it.m!=="vb"||it.z===S.dz);
function dShow(keepFb){
  const q=$("#dq");if(!q)return;
  if(!D.item||!dPasst(D.item))D.item=dGen();
  const it=D.item,fb=$("#dfb"),ins=dFelder(it);
  // auf dem Handy nur weiterspringen, wenn die Tastatur schon offen ist
  const typing=document.activeElement&&document.activeElement.classList.contains("dinp");
  D.wait=false;
  $("#dinst").textContent=L.drill.text(S.dm,G.var,!!it.tz);
  q.innerHTML=it.lab?`${esc(it.inf)} <span class="dpers">${esc(it.lab)}</span>${it.z&&it.z!==L.drill.zeiten[0][0]?` <span class="dzeit">${esc(VERBEN.zeiten.find(z=>z.id===it.z).name)}</span>`:""}`:esc(it.q||it.inf);
  for(const inp of ins){inp.value="";inp.readOnly=false;inp.classList.remove("ok","no")}
  for(const el of document.querySelectorAll(".drill .sol"))el.textContent="";
  $("#dgo").textContent="Prüfen";
  if(!keepFb){fb.textContent="";fb.className="dfb"}
  dHelp();dStat();
  if(fine()||typing)ins[0].focus({preventScroll:true});
}
function dNext(keepFb){
  const i=D.q.findIndex(x=>x.due<=D.k&&dPasst(x.it));
  D.item=i>=0?D.q.splice(i,1)[0].it:dGen();
  dShow(keepFb);
}
const ZAHLWORT={3:"drei",4:"vier",5:"fünf",6:"sechs"};
// ganze Tabelle: alle Formen auf einmal prüfen, ein leeres Feld zählt als falsch
function dTable(){
  const it=D.item,st=S.ds.vt=S.ds.vt||[0,0],fb=$("#dfb"),n=it.zeilen.length;let ok=0;
  it.zeilen.forEach((z,i)=>{
    const inp=$("#vt-"+i),r=judgeP(inp.value,z.vor||z.namen,z.a,L.urteil);
    inp.readOnly=true;inp.classList.add(r==="ok"?"ok":"no");
    if(r==="ok")ok++;else $("#s-vt-"+i).textContent=(MSG[r]?MSG[r]+": ":"→ ")+z.a[0];
  });
  st[0]+=ok;st[1]+=n;D.k++;srNach(S.sr,"v:"+it.inf,ok===n,Date.now());
  if(ok===n){D.streak++;fb.className="dfb ok";fb.textContent=`✓ ${it.inf}: alle ${ZAHLWORT[n]||n} richtig`}
  else{D.streak=0;D.q.push({it,due:D.k+3});fb.className="dfb no";fb.textContent=`${ok} von ${n} richtig. ${it.inf} kommt nach drei anderen Verben nochmals und morgen wieder.`}
  save();D.wait=true;$("#dgo").textContent="Nächstes Verb";dStat();
}
function dEnter(){
  if(!D.item)return;
  if(D.wait){dNext(false);return}
  if(D.item.m==="vt"){dTable();return}
  const inp=$("#dinp");if(!inp||!inp.value.trim())return;
  const it=D.item,r=dJudge(it,inp.value),st=S.ds[S.dm]=S.ds[S.dm]||[0,0],fb=$("#dfb");
  st[1]++;D.k++;
  if(r==="ok"){st[0]++;D.streak++;save();fb.className="dfb ok";fb.textContent="✓ "+dSol(it);dNext(true);return}
  D.streak=0;save();D.q.push({it,due:D.k+3});
  fb.className="dfb no";fb.textContent=(MSG[r]?MSG[r]+": ":"Lösung: ")+it.sol;
  inp.classList.add("no");D.wait=true;$("#dgo").textContent="Weiter";dStat();
}

// Lernstand sichern und laden (Datei oder Code), Aufbau in logik.js bei exportStand und zusammen
function meld(t,ok){const el=$("#lstat");if(el){el.textContent=t;el.classList.toggle("all",!!ok);el.classList.toggle("part",ok===false)}}
// alle Sprachen, die auf diesem Gerät schon einen Stand haben; die gewählte aus dem Speicher der Seite
function alleStaende(){
  const o={};
  for(const {id} of SPRACHEN){const s=id===L.id?G:lies(schluessel(id));if(s&&s.lv)o[id]=s}
  return o;
}
function sichern(knopf){
  const f=knopf&&window.ViaBewegung?window.ViaBewegung.fortschritt(knopf):null;
  const name=`sprachen-lernstand-${heute()}.json`;
  const url=URL.createObjectURL(new Blob([JSON.stringify(exportAlle(alleStaende(),Date.now()),null,1)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  meld(`Datei ${name} erstellt. Erscheint kein Download, nimm den Code.`,true);
  if(f)f.fertig("Datei erstellt");
}
async function codeErzeugen(){
  const t=$("#codetext");t.value=kodieren(exportAlle(alleStaende(),Date.now()));t.focus();t.select();
  let ok=false;
  try{await navigator.clipboard.writeText(t.value);ok=true}catch(err){try{ok=document.execCommand("copy")}catch(err2){}}
  meld(ok?"Code kopiert. Auf dem anderen Gerät hier einfügen und Code laden.":"Code markiert: kopieren und auf dem anderen Gerät hier einfügen.",true);
}
function laden(text){
  let F;
  try{F=dekodieren(text)}catch(err){meld("Das ist kein Lernstand der Sprachen-App. Datei oder Code prüfen.",false);return}
  let neu=0;
  for(const P of SPRACHEN){
    if(!F[P.id])continue;
    if(P.id===L.id){neu+=zusammen(G,F[P.id],L.ri);continue}
    // andere Sprachen gleich im Speicher zusammenführen, ohne ihren Inhalt zu laden
    const g=ladeStand(P);
    neu+=zusammen(g,F[P.id],P.ri);
    try{localStorage.setItem(schluessel(P.id),JSON.stringify(g))}catch(err){}
  }
  niveau(G.niv);save();render();
  meld(neu?`Lernstand geladen: ${neu} neuere Ergebnisse übernommen.`:"Lernstand geladen: hier war schon alles aktuell.",true);
}

function onGap(inp){
  if(inp.id.startsWith("x-")){if(S.x&&!S.x.done)S.x.v[inp.id]=inp.value}else S.v[inp.id]=inp.value;
  if(inp.classList.contains("ok")||inp.classList.contains("no")||inp.classList.contains("shown")){inp.classList.remove("ok","no","shown");document.getElementById("s-"+inp.id).textContent=""}
  const c=inp.closest(".card");if(geleert.has(c))leerKnopf(c,false);
  bankState(c);save();
}
document.addEventListener("focusin",ev=>{const t=ev.target;if(t.matches&&t.matches("input.gp,input.dinp"))setCur(t)});
document.addEventListener("input",ev=>{
  const t=ev.target;if(t.classList&&t.classList.contains("gp"))onGap(t);
  else if(t.id==="wtext"){W.entwurf=t.value;abgleich($("#wvorschau"),vorschauHtml())}
  else if(t.id==="wname")W.name=t.value;
  else if(t.id==="vsuche"){VQ=t.value;abgleich($("#vtreffer"),vTreffer())}
});
document.addEventListener("change",ev=>{
  const t=ev.target;
  if(t.tagName==="SELECT"&&t.classList.contains("gp"))onGap(t);
  else if(t.id==="ladedatei"&&t.files&&t.files[0])t.files[0].text().then(laden,()=>meld("Die Datei liess sich nicht lesen.",false));
  else if(t.id==="wdateiwahl"&&t.files&&t.files[0]){const f=t.files[0];f.text().then(x=>{W.entwurf=x;W.name=W.name||wortName(x)||f.name.replace(/\.[^.]+$/,"");render();$("#wvorschau").scrollIntoView({block:"center",behavior:weich()})},()=>{const m=$("#wmeld");if(m)m.textContent="Die Datei liess sich nicht lesen."})}
});
document.addEventListener("keydown",ev=>{
  const t=ev.target;if(ev.key!=="Enter"||ev.isComposing||!t.classList)return;
  if(t.id==="qinp"){ev.preventDefault();if(t.readOnly)qWeiter();else qPruef();return}
  if(t.id==="hoinp"){ev.preventDefault();if(t.readOnly)hoWeiter();else hoPruef();return}
  if(t.id==="hzinp"){ev.preventDefault();if(t.readOnly)hzWeiter();else hzPruef();return}
  if(t.classList.contains("dinp")){
    ev.preventDefault();
    // Tabelle: Enter springt ins nächste Feld, im letzten wird geprüft
    const nx=t.id.startsWith("vt-")&&!D.wait&&$("#vt-"+(+t.id.slice(3)+1));
    if(nx){nx.focus();return}
    dEnter();return;
  }
  if(!t.classList.contains("gp"))return;
  ev.preventDefault();
  const c=t.closest(".card"),ins=[...c.querySelectorAll(".gp")],i=ins.indexOf(t);
  if(i<ins.length-1){ins[i+1].focus();return}
  if(c.dataset.mode==="p"){doCheck(c);return}
  const cards=[...document.querySelectorAll('.card[data-mode="x"]')],nx=cards[cards.indexOf(c)+1];
  if(nx)nx.querySelector(".gp").focus();else{const s=$("#submit");if(s)s.focus()}
});
document.addEventListener("pointerdown",ev=>{if(ev.target.closest&&ev.target.closest(".key,.bw"))ev.preventDefault()});
document.addEventListener("click",ev=>{
  const t=ev.target.closest&&ev.target.closest("button");if(!t)return;
  if(t.classList.contains("bw")){if(t.dataset.st!==undefined)bankStrike(t);else bankInsert(t);return}
  if(t.dataset.key){insertChar(t.dataset.key);return}
  if(t.dataset.top){S.top=t.dataset.top;save();render();return}
  if(t.dataset.ua){S.ua=t.dataset.ua;save();render();fokus(`[data-ua="${S.ua}"]`);return}
  if(t.dataset.qt){S.qt=t.dataset.qt;save();render();fokus(`[data-qt="${S.qt}"]`);return}
  if(t.dataset.qa!==undefined){const R=S.qz;if(R&&!R.res[R.i])qAntwort(R.ids[R.i].o[+t.dataset.qa]);return}
  if(t.dataset.tab){reiter(t.dataset.tab);return}
  if(t.dataset.sagen!==undefined){sagen(t.dataset.sagen,S.tab==="hoeren"?S.ho.tempo:undefined);return}
  if(t.dataset.hom||t.dataset.hos||t.dataset.hot){
    const k=t.dataset.hom?"hom":t.dataset.hos?"hos":"hot",w=t.dataset[k];
    if(k==="hom")S.ho.modus=w;else if(k==="hos")S.ho.stufe=w;else S.ho.tempo=HQ.rate=+w;
    save();render();fokus(`[data-${k}="${w}"]`);return}
  if(t.dataset.hx){hxAuf(t.dataset.hx);return}
  if(t.dataset.hwl){hwStart(t.dataset.hwl);return}
  if(t.dataset.hwa!==undefined){hwAntwort(+t.dataset.hwa);return}
  if(t.dataset.hoa){if(S.ho.art!==t.dataset.hoa){S.ho.art=t.dataset.hoa;hzWechsel(`[data-hoa="${S.ho.art}"]`)}return}
  if(t.dataset.wri){G.wo.ri=t.dataset.wri;save();render();fokus(`[data-wri="${G.wo.ri}"]`);return}
  if(t.dataset.wk){kartenStart(t.dataset.wk,false);return}
  if(t.dataset.wq){if(!t.disabled)quizStart(t.dataset.wq);return}
  if(t.dataset.wd){wDatei(t.dataset.wd,t);return}
  if(t.dataset.wb){const l=G.wo.listen[t.dataset.wb];if(l){W.bearbeiten=t.dataset.wb;W.entwurf=wortText(l.name,l.w).replace(/^#.*\n/,"");W.name=l.name;render();const a=$("#wtext");a.scrollIntoView({block:"center",behavior:weich()});a.focus({preventScroll:true})}return}
  if(t.dataset.wa!==undefined){quizAntwort(+t.dataset.wa);return}
  if(t.dataset.wl){if(window.ViaBewegung)return;const tx=t.querySelector(".halten-text");if(t.dataset.arm){wLoeschen(t.dataset.wl);return}t.dataset.arm="1";tx.textContent="Nochmals drücken: löschen";setTimeout(()=>{if(t.isConnected){delete t.dataset.arm;tx.textContent="Löschen"}},4000);return}
  if(t.dataset.dm){S.dm=t.dataset.dm;D.item=null;D.streak=0;save();render();return}
  if(t.dataset.dg){S.dg=t.dataset.dg;D.item=null;save();render();return}
  if(t.dataset.du&&S.tab==="hoeren"){if(S.du!==t.dataset.du){S.du=t.dataset.du;D.item=null;hzWechsel(`[data-du="${S.du}"]`)}return}
  if(t.dataset.du){S.du=t.dataset.du;D.item=null;save();render();return}
  if(t.dataset.dz){S.dz=t.dataset.dz;if(L.drill.ohneGruppe(S.dz).includes(S.dg))S.dg="mix";D.item=null;save();render();fokus(`[data-dz="${S.dz}"]`);return}
  if(t.dataset.vt||t.dataset.vn||t.dataset.vy||t.dataset.vv){
    const k=t.dataset.vt?"vt":t.dataset.vn?"vn":t.dataset.vy?"vy":"vv";S[k]=t.dataset[k];
    if(k==="vy")S.vv=VERBEN.typen.find(x=>x.id===S.vy).verben[0];
    save();render();fokus(`[data-${k}="${S[k]}"]`);return}
  if(t.dataset.vs){S.vs=t.dataset.vs;save();render();fokus("#vsh");return}
  if(t.dataset.var){G.var=t.dataset.var;D.item=null;S.ho.zr=null;STIMME=stimmeWaehlen();save();render();return}
  if(t.dataset.ziel){G.ziel=+t.dataset.ziel;planDazu(G.ziel,plan().ids.filter(doneToday));zielCheck();save();render();return}
  if(t.dataset.sprache){oeffne(t.dataset.sprache);return}
  if(t.dataset.niv){wahlZu();niveau(t.dataset.niv);D.item=null;D.q=[];save();history.replaceState(null,"");render();window.scrollTo(0,0);return}
  const d=t.dataset.do;if(!d)return;
  if(d==="wahl"){wahlAuf();return}
  if(d==="swzu"){wahlZu();return}
  const c=t.closest(".card");
  if(d==="check")doCheck(c);
  else if(d==="show")doShow(c);
  else if(d==="clear")doClear(c);
  else if(d==="undo")undoClear(c);
  else if(d==="dgo")dEnter();
  else if(d==="rules"){G.rules=!G.rules;save();if(S.tab==="drill"){chrome();dHelp()}else render()}
  else if(d==="start")newExam();
  else if(d==="submit")submitExam();
  else if(d==="errors"){S.tab="ueben";S.ua="auf";S.top="fehler";save();render();window.scrollTo(0,0)}
  else if(d==="hdrill"){S.tab="drill";S.dm="vt";if(verbenFaellig().length)S.dg="mix";D.item=null;save();render();window.scrollTo(0,0)}
  else if(d==="mehr"){planDazu(plan().ids.length+3);render()}
  else if(d==="qstart")qStart(S.qt);
  else if(d==="qfaellig")qStart("faellig");
  else if(d==="qpruef")qPruef();
  else if(d==="qweiter")qWeiter();
  else if(d==="qnochmal")qStart("fehler",S.qz.res.filter(r=>!r.ok).map(r=>r.id));
  else if(d==="qneu"||d==="qende"){S.qz=null;save();render();qFokus()}
  else if(d==="hostart")hoStart();
  else if(d==="hofaellig")hoWiederholen();
  else if(d==="hosagen")hoSagen();
  else if(d==="hopruef")hoPruef();
  else if(d==="howeiter")hoWeiter();
  else if(d==="honochmal")hoStart(S.ho.rz.res.filter(r=>!r.ok).map(r=>r.id),"Falsche nochmals");
  else if(d==="hoende"){S.ho.rz=null;save();render();hoFokus()}
  else if(d==="hqweiter")hqWeiter();
  else if(d==="hqpause")hqPause();
  else if(d==="hqnochmal")hqStart(HBY[S.ho.hx.id].saetze,0);
  else if(d==="hxliste")hxListe();
  else if(d==="hofwoerter")hwListe();
  else if(d==="hwsagen")hwSagen();
  else if(d==="hwweiter")hwWeiter();
  else if(d==="hwnochmal")hwNochmal();
  else if(d==="hwneu")hwStart(S.ho.wr.id);
  else if(d==="hwende")hwEnde();
  else if(d==="hzstart")hzStart();
  else if(d==="hzsagen")hzSagen();
  else if(d==="hzpruef")hzPruef();
  else if(d==="hzweiter")hzWeiter();
  else if(d==="hzende"){S.ho.zr=null;save();render();fokus('[data-do="hzstart"]')}
  else if(d==="hxtext")hxText();
  else if(d==="hxzu")hxZu();
  else if(d==="wdreh")kartenDrehen();
  else if(d==="wnochmal")kartenAntwort(false);
  else if(d==="wgewusst")kartenAntwort(true);
  else if(d==="walle")kartenStart(W.id,true);
  else if(d==="wzurueck"){W.modus="listen";render();window.scrollTo(0,0)}
  else if(d==="wweiter")quizWeiter();
  else if(d==="wfalsche")quizStart(W.id,W.falsch.slice());
  else if(d==="wdatei")$("#wdateiwahl").click();
  else if(d==="whart")hartUmschalten();
  else if(d==="wspeichern")wSpeichern();
  else if(d==="wabbrechen"){W.bearbeiten="";W.entwurf="";W.name="";render()}
  else if(d==="datei")sichern(t);
  else if(d==="dateiladen")$("#ladedatei").click();
  else if(d==="code")codeErzeugen();
  else if(d==="codeladen")laden($("#codetext").value);
  else if(d==="quit"){
    // mit bewegung.js (Sprachen-App) halten oder zweimal drücken, das Ereignis bestaetigt bricht ab; allein zweimal tippen
    if(window.ViaBewegung)return;
    const tx=t.querySelector(".halten-text");
    if(t.dataset.arm){abbrechen();return}
    t.dataset.arm="1";tx.textContent="Nochmals drücken: abbrechen";
    setTimeout(()=>{if(t.isConnected){delete t.dataset.arm;tx.textContent="Abbrechen"}},4000);
  }
});
function abbrechen(){S.x=null;save();render();const b=document.querySelector('[data-do="start"]');if(b)b.focus({preventScroll:true})}
document.addEventListener("bestaetigt",ev=>{if(ev.target.matches('[data-do="quit"]')&&S.x&&!S.x.done)abbrechen();else if(ev.target.dataset.wl)wLoeschen(ev.target.dataset.wl)});
setInterval(tick,1000);

// Wörter (Auftrag 27): Listen aus dem Repo (WOERTER, nicht änderbar) und eigene (G.wo.listen), Karten mit Wiederholung
// nach 1, 3 und 7 Tagen wie die Aufgaben, Quiz mit vier Antworten. W hält, was gerade läuft (nicht gespeichert).
const W={modus:"listen",id:"",deck:[],i:0,offen:false,gewusst:0,nochmal:0,fragen:[],falsch:[],gewaehlt:-1,bearbeiten:"",entwurf:"",name:""};
const NEU_PRO_TAG=10;
function wListen(){
  const eigene=Object.entries(G.wo.listen).filter(([,l])=>!l.geloescht).map(([id,l])=>({id,name:l.name,w:l.w,eigen:true}));
  return [...WOERTER.map(l=>({...l,eigen:false})),...eigene.sort((a,b)=>a.name.localeCompare(b.name,"de"))];
}
const wListe=id=>wListen().find(l=>l.id===id);
// vor: gefragt ist die Fremdsprache; L.ri nennt beide Sprachen (Fremdsprache, Übersetzung)
const vor=()=>G.wo.ri===L.ri[0],gegen=()=>L.ri[vor()?1:0];
const wFrage=w=>vor()?w[0]:w[1],wAntwort=w=>vor()?w[1]:w[0];
const RI=()=>[[L.ri[0],`${L.name} → ${L.partner}`],[L.ri[1],`${L.partner} → ${L.name}`]];

// Vorlesen: nur Stimmen, die auf dem Gerät liegen (localService), nach der Variante der Sprache (stimmen im Paket)
const SP=typeof speechSynthesis!=="undefined"?speechSynthesis:null;
let STIMME=null;
function stimmeWaehlen(){
  if(!SP||typeof SpeechSynthesisUtterance==="undefined")return null;
  const vs=SP.getVoices().filter(v=>v.localService);
  for(const m of L.stimmen(G.var)){const v=vs.find(x=>m.test(x.lang));if(v)return v}
  return null;
}
// rate: Tempo, 0.9 ist normal
function spreche(text,rate){const u=new SpeechSynthesisUtterance(text);u.voice=STIMME;u.lang=STIMME.lang;u.rate=rate;SP.speak(u);return u}
function sagen(text,rate=.9){
  if(!STIMME)return;
  hqStopp();spreche(text,rate);
}
// Vorleser für Hörtexte: Satz für Satz mit 400 ms Pause. u ist der laufende Satz: Meldet sich ein abgebrochener noch,
// zählt er nicht mehr (und der Browser räumt den laufenden nicht vorzeitig weg).
const HQ={saetze:[],i:0,laeuft:false,rate:.9,uhr:0,u:null};
function hqSatz(){
  const u=HQ.u=spreche(HQ.saetze[HQ.i],HQ.rate);
  u.onend=()=>{
    if(HQ.u!==u)return;
    HQ.i++;HQ.u=null;
    if(HQ.i<HQ.saetze.length)HQ.uhr=setTimeout(hqSatz,400);else HQ.laeuft=false;
    hqStand();
  };
  u.onerror=()=>{if(HQ.u===u)hqPause()};
}
function hqStart(saetze,ab){
  if(!STIMME)return;
  hqStopp();Object.assign(HQ,{saetze,i:ab<saetze.length?ab:0,laeuft:true,rate:S.ho.tempo});hqSatz();hqStand();
}
function hqAnhalten(){clearTimeout(HQ.uhr);HQ.laeuft=false;HQ.u=null;if(SP)SP.cancel()}
function hqPause(){hqAnhalten();hqStand()}
const hqWeiter=()=>hqStart(HBY[S.ho.hx.id].saetze,S.ho.hx.i);
function hqStopp(){hqAnhalten();HQ.saetze=[]}
// der Satz, bei dem es weitergeht, bleibt gespeichert
function hqStand(){if(!S.ho.hx)return;S.ho.hx.i=HQ.i;save();const el=$("#ho-steuer");if(el)abgleich(el,hxSteuerHtml())}
const LAUT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
const laut=(text,was)=>STIMME?`<button type="button" class="laut" data-sagen="${esc(text)}" aria-label="Vorlesen: ${esc(was||text)}" title="Vorlesen">${LAUT}</button>`:"";
const ohneStimme=()=>`<details class="tipp ohne-stimme"><summary>Vorlesen: Auf diesem Gerät fehlt eine ${esc(L.adjektiv)} Stimme</summary><p>Lade sie in den Einstellungen des Geräts unter Sprache oder Bedienungshilfen (Sprachausgabe, Text in Sprache), unter Windows bei «Zeit und Sprache», Sprache ${esc(L.name)} mit Sprachausgabe. Danach die Seite neu laden.</p></details>`;
if(SP&&SP.addEventListener)SP.addEventListener("voiceschanged",()=>{
  if(!L)return;
  const v=stimmeWaehlen();if(v===STIMME)return;
  STIMME=v;if(N&&(S.tab==="woerter"||S.tab==="verben"||S.tab==="hoeren"))render();
});

function viewWords(){
  if(W.modus==="karten")return viewKarten();
  if(W.modus==="quiz")return viewQuiz();
  const d=heute(),ri=G.wo.ri;
  const listen=wListen().map(l=>{
    const z=wortZahlen(l.w,G.wo,ri,d),q=l.w.length>=4;
    const stand=z.faellig||z.neu?`<b>${z.faellig} fällig</b> · ${z.neu} neu`:"heute nichts fällig";
    const eigen=l.eigen?`<button class="btn" data-wb="${esc(l.id)}">Ändern</button><button class="btn halten" data-wl="${esc(l.id)}" data-halten aria-label="Liste ${esc(l.name)} löschen"><span class="halten-text">Löschen</span><span class="halten-frage">Nochmals drücken: löschen</span></button>`:"";
    return `<section class="card wliste" aria-labelledby="wl-${esc(l.id)}"><p class="meta">${l.eigen?"Eigene Liste":"Fertige Liste"} · ${l.w.length} Wörter · ${stand}</p><h2 id="wl-${esc(l.id)}">${esc(l.name)}</h2><div class="act"><button class="btn main" data-wk="${esc(l.id)}">Karten</button><button class="btn" data-wq="${esc(l.id)}"${q?"":" disabled"}>Quiz</button><button class="btn" data-wd="${esc(l.id)}">Als Datei</button>${eigen}</div></section>`;
  }).join("");
  return `<p class="hint">Karten zeigen zuerst, was fällig ist, dann höchstens ${NEU_PRO_TAG} neue Wörter. Was du nochmals brauchst, kommt nach 1, 3 und 7 Tagen wieder.</p>`
    +`<div class="chips" id="w-richtung" role="group" aria-label="Richtung" data-gleiten>${RI().map(([k,l])=>`<button class="chip" data-wri="${k}" aria-pressed="${ri===k}">${esc(l)}</button>`).join("")}</div>`
    +(STIMME?"":ohneStimme())+listen+importHtml()+hartHtml();
}
// Harte Beispiele (Auftrag 82): eigene Liste «hart» an und wieder weg, zum Prüfen der Ansicht am Handy
const hartAn=()=>!!(G.wo.listen[HART_LISTE]&&!G.wo.listen[HART_LISTE].geloescht);
const hartHtml=()=>`<section class="panel" aria-labelledby="whh"><h2 id="whh">Zum Prüfen</h2><p>Eine eigene Liste mit überlangen Wörtern, fremden Schriften und 300 Einträgen. Der Knopf nimmt nur sie wieder weg.</p><div class="act"><button class="btn" data-do="whart" aria-pressed="${hartAn()}">Harte Beispiele</button></div></section>`;
function hartUmschalten(){
  if(hartAn())G.wo.listen[HART_LISTE]={geloescht:true,t:Date.now()};
  else{const t=harteWortText();G.wo.listen[HART_LISTE]={name:wortName(t),w:wortZeilen(t,[L.name,L.partner]).woerter,t:Date.now()}}
  save();render();
}
function importHtml(){
  const l=W.bearbeiten&&G.wo.listen[W.bearbeiten];
  return `<section class="panel wimport" id="wimport" aria-labelledby="wih"><h2 id="wih">${l?`Liste «${esc(l.name)}» ändern`:"Eigene Liste hinzufügen"}</h2><p>Aus Excel kopieren und hier einfügen, oder eine Datei wählen (Text oder CSV). Eine Zeile pro Wort: ${esc(L.name)}, ${esc(L.partner)} und wenn du willst ein Hinweis, getrennt mit Tabulator, Semikolon oder Komma.</p>`
    +`<label class="lab" for="wtext">Wörter</label><textarea id="wtext" rows="8" spellcheck="false" autocomplete="off" placeholder="${esc(L.texte.wort)}">${esc(W.entwurf)}</textarea>`
    +`<div class="act"><button class="btn" data-do="wdatei">Datei wählen</button><input type="file" id="wdateiwahl" accept=".txt,.csv,.tsv,text/plain,text/csv" hidden></div>`
    +`<div id="wvorschau" class="wvorschau" role="status">${vorschauHtml()}</div>`
    +`<label class="lab" for="wname">Name der Liste</label><input id="wname" class="wname" autocomplete="off" value="${esc(W.name)}" placeholder="zum Beispiel Kurs Woche 3">`
    +`<div class="act"><button class="btn main" data-do="wspeichern">${l?"Änderung speichern":"Liste speichern"}</button>${l?'<button class="btn" data-do="wabbrechen">Abbrechen</button>':""}<span class="res" id="wmeld" role="status"></span></div></section>`;
}
function vorschauHtml(){
  if(!W.entwurf.trim())return `<p class="cue">Hier steht, was erkannt wird.</p>`;
  const {woerter,fehler}=wortZeilen(W.entwurf,[L.name,L.partner]);
  const f=fehler.length?`<p class="part">${fehler.length} ${fehler.length===1?"Zeile geht":"Zeilen gehen"} nicht:</p><ul>${fehler.slice(0,12).map(x=>`<li>Zeile ${x.nr}: ${esc(x.grund)} <span class="cue">${esc(x.text.slice(0,60))}</span></li>`).join("")}${fehler.length>12?`<li>und ${fehler.length-12} weitere</li>`:""}</ul>`:"";
  return `<p><b>${woerter.length} ${woerter.length===1?"Wort":"Wörter"} erkannt</b>${woerter.length?`, zum Beispiel ${woerter.slice(0,3).map(w=>`<span lang="${L.code}">${esc(w[0])}</span> = ${esc(w[1])}`).join(", ")}`:""}.</p>${f}`;
}
function wSpeichern(){
  const {woerter}=wortZeilen(W.entwurf,[L.name,L.partner]),name=W.name.trim()||wortName(W.entwurf);
  const m=$("#wmeld");
  if(!woerter.length){m.textContent="Noch keine Wörter erkannt.";m.className="res part";return}
  if(!name){m.textContent="Gib der Liste einen Namen.";m.className="res part";$("#wname").focus();return}
  const id=W.bearbeiten||`e:${Date.now().toString(36)}`;
  G.wo.listen[id]={name,w:woerter,t:Date.now()};
  W.bearbeiten="";W.entwurf="";W.name="";save();render();
  const b=document.querySelector(`[data-wk="${id}"]`);if(b){b.closest(".card").scrollIntoView({block:"center",behavior:weich()});b.focus({preventScroll:true})}
}
function wDatei(id,knopf){
  const l=wListe(id);if(!l)return;
  const f=knopf&&window.ViaBewegung?window.ViaBewegung.fortschritt(knopf):null;
  const name=`woerter-${l.name.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"liste"}.txt`;
  const url=URL.createObjectURL(new Blob([wortText(l.name,l.w)],{type:"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  if(f)f.fertig("Datei erstellt");
}
function wLoeschen(id){
  if(!G.wo.listen[id])return;
  G.wo.listen[id]={geloescht:true,t:Date.now()};
  if(W.bearbeiten===id){W.bearbeiten="";W.entwurf="";W.name=""}
  save();render();
}

// Karten: Vorderseite in der gewählten Richtung, antippen dreht um, dann Nochmal oder Gewusst (auch wischen, Pfeiltasten)
function kartenStart(id,alle){
  const l=wListe(id);if(!l)return;
  W.modus="karten";W.id=id;W.i=0;W.offen=false;W.flug=false;W.gewusst=0;W.nochmal=0;
  W.deck=alle?shuffle(l.w):wortDeck(l.w,G.wo,G.wo.ri,heute(),NEU_PRO_TAG);
  render();window.scrollTo(0,0);fokusKarte();
}
function fokusKarte(){const k=$("#wdreh")||$('[data-do="wnochmal"]')||$('[data-do="wzurueck"]');if(k)k.focus({preventScroll:true})}
function viewKarten(){
  const l=wListe(W.id),ri=G.wo.ri,zurueck='<button class="btn" data-do="wzurueck">Zu den Listen</button>';
  if(!l)return W.modus="listen",viewWords();
  if(!W.deck.length)return `<section class="panel"><h2>${esc(l.name)}</h2><p>Heute ist in dieser Liste nichts fällig und alles schon gesehen.</p><div class="act"><button class="btn main" data-do="walle">Alle ${l.w.length} Karten üben</button>${l.w.length>=4?`<button class="btn" data-wq="${esc(l.id)}">Quiz</button>`:""}${zurueck}</div></section>`;
  if(W.i>=W.deck.length)return `<section class="panel"><h2>Geschafft</h2><p>${W.gewusst} gewusst, ${W.nochmal} nochmal. Was du nochmals gebraucht hast, kommt morgen wieder.</p><div class="act">${l.w.length>=4?`<button class="btn main" data-wq="${esc(l.id)}">Quiz zur Liste</button>`:""}${zurueck}</div></section>`;
  const w=W.deck[W.i],sr=G.wo.sr[karteKey(ri,w)],art=sr&&sr.d<=heute()?"Wiederholung":G.wo.r[karteKey(ri,w)]?"Üben":"Neu";
  const vorne=`<p class="wwort" lang="${ri}">${esc(wFrage(w))}</p>`;
  const hinten=W.offen?`<p class="wwort wantwort" lang="${gegen()}">${esc(wAntwort(w))}</p>${w[2]?`<p class="cue">${esc(w[2])}</p>`:""}`:"";
  // Stapel (bewegung.css): vorne die Karte, dahinter die nächsten; umgedreht lässt sie sich wegwischen
  const wisch=W.offen?' data-wischen data-wischen-rechts="Gewusst" data-wischen-links="Nochmal"':"";
  return `<p class="hint">${esc(l.name)} · Karte ${W.i+1} von ${W.deck.length}. Antippen oder Leertaste dreht um, dann Nochmal oder Gewusst (Pfeil links oder rechts, oder wischen).</p>`
    +`<section class="wkarten" aria-labelledby="wkh"><h2 id="wkh" class="sr">Karte ${W.i+1}</h2><div class="stapel" data-rest="${Math.min(2,W.deck.length-W.i-1)}">`
    +`<article class="card wkarte${W.offen?" offen":""}" id="wkarte" data-schluessel="wk-${W.i}" tabindex="0"${wisch}><p class="meta"><span class="tag">${art}</span> · ${esc(RI()[vor()?0:1][1])}</p>`
    +`<div class="wflaeche">${vorne}${hinten}</div>${vor()||W.offen?`<div class="wlaut">${laut(w[0])}</div>`:""}</article></div>`
    +(W.offen?`<div class="act wwahl"><button class="btn" data-do="wnochmal">Nochmal</button><button class="btn main" data-do="wgewusst">Gewusst</button></div>`:`<div class="act wwahl"><button class="btn main" id="wdreh" data-do="wdreh">Umdrehen</button></div>`)
    +`<p class="res" id="wkmeld" role="status"></p></section><div class="act">${zurueck}</div>`;
}
// Die Antwort zählt sofort und ist gespeichert. Mit bewegung.js fliegt die Karte danach weg (flug), erst dann steht die
// nächste da; wer schneller tippt, holt sie mit der nächsten Taste gleich nach vorn.
function kartenAntwort(gewusst){
  if(W.flug)flugEnde();
  if(W.modus!=="karten"||!W.offen||W.i>=W.deck.length)return;
  const V=window.ViaBewegung,k=$("#wkarte");
  if(V&&V.wischen&&k)V.wischen(k,gewusst?"rechts":"links");else{kartenZaehlen(gewusst);flugEnde()}
}
function kartenZaehlen(gewusst){
  if(W.flug||W.modus!=="karten"||!W.offen||W.i>=W.deck.length)return;
  const w=W.deck[W.i];
  wortNach(G.wo,karteKey(G.wo.ri,w),gewusst,Date.now());save();
  if(gewusst)W.gewusst++;else{W.nochmal++;W.deck.splice(Math.min(W.i+4,W.deck.length),0,w)}
  W.i++;W.offen=false;W.flug=true;
}
function flugEnde(){if(!W.flug)return;W.flug=false;if(W.modus==="karten"){render();fokusKarte()}}
function kartenDrehen(){if(W.modus==="karten"&&!W.offen&&W.i<W.deck.length){W.offen=true;render();const b=$('[data-do="wgewusst"]');if(b)b.focus({preventScroll:true})}}
// Wischen auf der umgedrehten Karte: nach rechts Gewusst, nach links Nochmal. bewegung.js meldet «wegflug» beim
// Loslassen und «gewischt», wenn sie weg ist; allein (ohne bewegung.js) genügt der Zug unten.
document.addEventListener("wegflug",ev=>{if(ev.target.id==="wkarte")kartenZaehlen(ev.detail.richtung==="rechts")});
document.addEventListener("gewischt",ev=>{if(ev.target.id==="wkarte")flugEnde()});
document.addEventListener("click",ev=>{const z=ev.target;if(z.closest&&z.closest("#wkarte")&&!z.closest("button"))kartenDrehen()});
let wisch=null;
document.addEventListener("pointerdown",ev=>{const k=!window.ViaBewegung&&ev.target.closest&&ev.target.closest("#wkarte .wflaeche");if(k&&ev.isPrimary)wisch={x:ev.clientX,y:ev.clientY,el:k}});
document.addEventListener("pointermove",ev=>{if(!wisch)return;const dx=ev.clientX-wisch.x;if(Math.abs(dx)>8)wisch.el.style.translate=`${dx/3}px 0`});
document.addEventListener("pointerup",ev=>{
  if(!wisch)return;const dx=ev.clientX-wisch.x,dy=ev.clientY-wisch.y,el=wisch.el;wisch=null;el.style.translate="";
  if(Math.abs(dx)>80&&Math.abs(dx)>Math.abs(dy)){if(W.offen)kartenAntwort(dx>0);else kartenDrehen()}
});
document.addEventListener("pointercancel",()=>{if(wisch){wisch.el.style.translate="";wisch=null}});

// Quiz: 10 Fragen, vier Antworten aus derselben Liste, am Schluss die falschen nochmals
function quizStart(id,nur){
  const l=wListe(id);if(!l||l.w.length<4)return;
  W.modus="quiz";W.id=id;W.i=0;W.gewaehlt=-1;W.falsch=[];
  const fr=wortQuiz(l.w,vor(),10);
  // nur die falschen: dieselben Wörter, die Antworten neu gemischt
  W.fragen=nur?nur.map(w=>wortQuiz([w,...l.w.filter(x=>x!==w)],vor(),l.w.length).find(f=>f.w===w)):fr;
  render();window.scrollTo(0,0);const b=$(".wopt");if(b)b.focus({preventScroll:true});
}
function viewQuiz(){
  const l=wListe(W.id),ri=G.wo.ri,zurueck='<button class="btn" data-do="wzurueck">Zu den Listen</button>';
  if(!l)return W.modus="listen",viewWords();
  if(W.i>=W.fragen.length){
    const n=W.fragen.length,ok=n-W.falsch.length;
    const liste=W.falsch.length?`<h3>Nochmals anschauen</h3><ul class="rows">${W.falsch.map(w=>`<li><span lang="${ri}">${esc(wFrage(w))}</span><b lang="${gegen()}">${esc(wAntwort(w))}</b></li>`).join("")}</ul>`:"";
    return `<section class="panel"><h2>${ok} von ${n} richtig</h2>${W.falsch.length?"<p>Die falschen kommen morgen bei den Karten wieder.</p>":"<p>Alles richtig.</p>"}${liste}<div class="act">${W.falsch.length?'<button class="btn main" data-do="wfalsche">Falsche nochmals</button>':""}<button class="btn${W.falsch.length?"":" main"}" data-wq="${esc(l.id)}">Neues Quiz</button>${zurueck}</div></section>`;
  }
  const f=W.fragen[W.i],g=W.gewaehlt,fertig=g>=0;
  const opt=f.optionen.map((o,k)=>{
    const cls=fertig?(k===f.richtig?" ok":k===g?" no":""):"";
    return `<button class="wopt${cls}" data-wa="${k}"${fertig?' aria-disabled="true"':""}><span class="wnr" aria-hidden="true">${k+1}</span><span lang="${gegen()}">${esc(o)}</span></button>`;
  }).join("");
  const fb=fertig?(g===f.richtig?"Richtig.":`Falsch, richtig ist «${esc(f.optionen[f.richtig])}».`):"";
  return `<p class="hint">${esc(l.name)} · Frage ${W.i+1} von ${W.fragen.length}. Tasten 1 bis 4 wählen, Enter geht weiter.</p>`
    +`<section class="card wquiz" aria-labelledby="wqh" data-schluessel="wq-${W.i}"><p class="meta">Was heisst das auf ${esc(vor()?L.partner:L.name)}?</p><h2 id="wqh" class="wwort" lang="${ri}">${esc(f.frage)}</h2>${vor()||fertig?`<div class="wlaut">${laut(f.w[0])}</div>`:""}`
    +`<div class="wopts" role="group" aria-label="Antworten">${opt}</div><p class="dfb ${fertig?(g===f.richtig?"ok":"no"):""}" role="status">${fb}</p>`
    +(fertig?`<div class="act"><button class="btn main" id="wweiter" data-do="wweiter" data-in-sicht>${W.i+1<W.fragen.length?"Nächste Frage":"Auswerten"}</button></div>`:"")+`</section><div class="act">${zurueck}</div>`;
}
function quizAntwort(k){
  if(W.modus!=="quiz"||W.gewaehlt>=0||W.i>=W.fragen.length)return;
  const f=W.fragen[W.i];W.gewaehlt=k;
  const ok=k===f.richtig;if(!ok)W.falsch.push(f.w);
  wortNach(G.wo,karteKey(G.wo.ri,f.w),ok,Date.now());save();
  render();const b=$("#wweiter");if(b)b.focus({preventScroll:true});
}
function quizWeiter(){if(W.modus==="quiz"&&W.gewaehlt>=0){W.i++;W.gewaehlt=-1;render();const b=$(".wopt")||$('[data-do="wfalsche"]')||$('[data-wq]');if(b)b.focus({preventScroll:true})}}
document.addEventListener("keydown",ev=>{
  if(!L||S.tab!=="ueben"||S.ua!=="quiz"||!S.qz||ev.altKey||ev.ctrlKey||ev.metaKey)return;
  const t=ev.target;if(t.matches&&t.matches("input,textarea,select")||$("#nachlesen")?.open)return;
  const R=S.qz,x=R.ids[R.i];
  if(x&&x.o&&!R.res[R.i]&&/^[1-4]$/.test(ev.key)&&x.o[+ev.key-1]){ev.preventDefault();qAntwort(x.o[+ev.key-1])}
});
document.addEventListener("keydown",ev=>{
  if(!L||S.tab!=="woerter"||ev.altKey||ev.ctrlKey||ev.metaKey)return;
  const t=ev.target;if(t.matches&&t.matches("input,textarea,select"))return;
  if(W.modus==="karten"){
    if(W.flug&&(ev.key===" "||ev.key.startsWith("Arrow")))flugEnde();
    if(ev.key===" "&&!W.offen){ev.preventDefault();kartenDrehen()}
    else if(W.offen&&!ev.defaultPrevented&&(ev.key==="ArrowRight"||ev.key==="ArrowLeft")){ev.preventDefault();kartenAntwort(ev.key==="ArrowRight")}
  }else if(W.modus==="quiz"&&/^[1-4]$/.test(ev.key)){ev.preventDefault();quizAntwort(+ev.key-1)}
});
// Wörter hören: gleiche Tasten wie die beiden Quiz
document.addEventListener("keydown",ev=>{
  if(!L||!STIMME||S.tab!=="hoeren"||S.ho.modus!=="woerter"||!S.ho.wr||ev.altKey||ev.ctrlKey||ev.metaKey)return;
  const t=ev.target;if(t.matches&&t.matches("input,textarea,select")||$("dialog[open]"))return;
  if(/^[1-4]$/.test(ev.key)){ev.preventDefault();hwAntwort(+ev.key-1)}
});

// Wahl der Sprache: Knopf im Kopf, das Panel wächst aus ihm. Beim ersten Besuch steht die Wahl im Inhalt. Jede Sprache hat
// ihren eigenen Lernstand; die Anzahl fehlerfreier Aufgaben steht auf der Kachel.
function sprachenHtml(){
  return `<div class="swahl" role="group" aria-label="Sprache">${SPRACHEN.map(x=>{
    const g=L&&x.id===L.id?G:ladeStand(x),n=x.niveaus.reduce((s,v)=>s+v.n,0);
    const ok=x.niveaus.reduce((s,v)=>s+Object.entries((g.lv[v.id]||{}).r||{}).filter(([k,r])=>!k.includes(":")&&Array.isArray(r)&&r[0]===r[1]).length,0);
    return `<button type="button" class="skachel" data-sprache="${x.id}" aria-pressed="${!!L&&x.id===L.id}"><span class="sgruss" lang="${x.code}">${esc(x.gruss)}</span><span class="sname">${esc(x.name)}</span><span class="sinfo">${x.niveaus.map(v=>esc(v.name)).join(", ")} · ${ok?`${ok} von ${n}`:n} Aufgaben</span></button>`}).join("")}</div>`;
}
function wahlAuf(){
  let d=$("#sprachwahl");
  if(!d){
    d=document.createElement("dialog");d.id="sprachwahl";d.className="blatt ursprung";d.setAttribute("aria-labelledby","sw-titel");document.body.append(d);
    d.addEventListener("close",()=>{const k=$("#wahl");k.setAttribute("aria-expanded","false");k.focus({preventScroll:true})});
    d.addEventListener("click",ev=>{if(ev.target===d)d.close()});
  }
  const niv=NIVEAUS.length>1?`<p class="lab">Niveau ${esc(L.name)}</p><div class="chips" id="sw-niveau" role="group" aria-label="Niveau" data-gleiten>${NIVEAUS.map(n=>`<button class="chip" data-niv="${n.id}" aria-pressed="${n===N}">${esc(n.name)}</button>`).join("")}</div>`:"";
  d.innerHTML=`<div class="bkopf"><h2 id="sw-titel" tabindex="-1">Sprache und Niveau</h2><button class="btn" data-do="swzu">Schliessen</button></div>${niv}<p class="lab">Sprache</p>${sprachenHtml()}`;
  $("#wahl").setAttribute("aria-expanded","true");d.showModal();$("#sw-titel").focus({preventScroll:true});
}
function wahlZu(){const d=$("#sprachwahl");if(d&&d.open)d.close()}
// erster Besuch: noch keine Sprache gewählt
function begruessen(){
  document.body.classList.add("ohne-sprache");document.title="Sprachen";
  const app=$("#app");
  abgleich(app,`<section class="panel start"><h2>Welche Sprache lernst du?</h2><p>Jede Sprache behält ihren eigenen Lernstand. Wechseln kannst du jederzeit oben im Kopf.</p>${sprachenHtml()}</section>`,true);
  app.dataset.ansicht="wahl";
}
// Sprache öffnen: Inhalt laden (dauert es länger, steht ein Gerüst da), dann ihren Stand und ihr Niveau
let oeffnet="";
async function oeffne(id,niv){
  wahlZu();if(L&&id===L.id){if(niv&&niv!==N.id&&NIVEAUS.some(n=>n.id===niv)){niveau(niv);save();render()}return}
  oeffnet=id;
  const app=$("#app"),warte=setTimeout(()=>{abgleich(app,`<div class="card" aria-hidden="true"><span class="skelett skelett-zeile"></span><span class="skelett skelett-zeile"></span><span class="skelett skelett-zeile"></span></div>`,true);app.dataset.ansicht="laedt"},150);
  let P;
  try{P=await lade(id)}catch(err){
    clearTimeout(warte);if(oeffnet!==id)return;
    if(L)render();else begruessen();
    const s=SPRACHEN.find(x=>x.id===id);
    app.insertAdjacentHTML("afterbegin",`<p class="panel" role="alert">${esc(s.name)} lässt sich gerade nicht laden. Prüfe die Verbindung und wähle die Sprache nochmals.</p>`);
    return;
  }
  clearTimeout(warte);if(oeffnet!==id)return;
  nimm(P);niveau(niv&&NIVEAUS.some(n=>n.id===niv)?niv:G.niv);
  try{localStorage.setItem(WAHL,id)}catch(err){}
  history.replaceState(null,"",`#${id}`);
  // Erste Sprache: Reiter, Tasten und Wahl im Kopf waren versteckt und treten jetzt auf, statt hart dazustehen
  const erste=document.body.classList.contains("ohne-sprache");
  document.body.classList.remove("ohne-sprache");
  STIMME=stimmeWaehlen();save();render();window.scrollTo(0,0);
  if(erste&&!matchMedia("(prefers-reduced-motion: reduce)").matches)for(const e of document.querySelectorAll(".tabs,.wahl")){e.classList.add("auftritt");e.addEventListener("animationend",ev=>{if(ev.target===e)e.classList.remove("auftritt")})}
}
// Paket einsetzen, alles Laufende der alten Sprache vergessen
function nimm(P){
  L=P;({NIVEAUS,VERBEN,WOERTER,SEITEN}=P);
  ALLV=new Set(Object.values(P.drill.verben).flat());
  MSG={akzent:"Akzent falsch",...P.meldungen};
  QLBL={ok:"Richtig.",falsch:"Falsch.",akzent:"Fast: Akzent fehlt oder falsch.",artikel:"Fast: Artikel fehlt.",...P.quizMeldungen};
  G=ladeStand(P);
  Object.assign(D,{item:null,wait:false,q:[],k:0,streak:0,bag:{}});
  Object.assign(W,{modus:"listen",id:"",deck:[],i:0,offen:false,flug:false,fragen:[],falsch:[],gewaehlt:-1,bearbeiten:"",entwurf:"",name:""});
  cur=null;VQ=NQ="";NF=null;if(SP)SP.cancel();
  const k=$("#tasten");k.hidden=!P.tasten;k.innerHTML=[...P.tasten].map(c=>`<button class="key auftritt" data-key="${c}">${c}</button>`).join("");
}
// Adresse #es oder #fr/a1 öffnet eine Sprache direkt (Links aus anderen Apps)
const ausAdresse=()=>{const m=/^#([a-z]{2})(?:\/([abc][12]))?$/.exec(location.hash);return m&&SPRACHEN.some(x=>x.id===m[1])?[m[1],m[2]]:null};
addEventListener("hashchange",()=>{const a=ausAdresse();if(a)oeffne(...a)});
// «Zurück» und «Vorwärts» in derselben Sprache; führt der Eintrag zu einer anderen, öffnet sie hashchange
addEventListener("popstate",ev=>{
  const r=ev.state&&ev.state.reiter,a=ausAdresse();
  if(L&&a&&a[0]===L.id&&r!==S.tab&&TABS.includes(r)&&(r!=="hoeren"||L.hoeren))reiter(r);
});
// zwei Fenster offen: Ergebnisse aus dem anderen übernehmen, damit keines das andere überschreibt.
// zusammen() legt G.lv neu an, darum S neu setzen, sonst landen Änderungen im alten Objekt (Auftrag 109)
addEventListener("storage",ev=>{
  if(!L||ev.key!==schluessel(L.id)||!ev.newValue)return;
  try{const o=JSON.parse(ev.newValue);if(o&&o.lv){zusammen(G,o,L.ri);if(N)S=G.lv[N.id];chrome();hStat()}}catch(err){}
});
(function start(){
  let w="";try{w=localStorage.getItem(WAHL)||""}catch(err){}
  // ohne Wahl: eine Sprache mit Lernstand (bis Dezember 2026 gab es nur Spanisch), sonst fragen
  const a=ausAdresse()||[SPRACHEN.some(x=>x.id===w)?w:(SPRACHEN.find(x=>Object.keys(ladeStand(x).lv).length)||{}).id];
  if(a[0])oeffne(...a);else begruessen();
})();
})();
