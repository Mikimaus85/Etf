// Depot Kompass – App-Logik (einfache Funktionen, keine Klassen)
"use strict";

const SPEICHER = "depotKompass.v1";
const HAUPT_IDS = ["world", "em", "robotics", "security", "gold", "silber", "spacex"];
const ETF_IDS = ["world", "em", "robotics", "security"];
const P = MARKTDATEN.produkte;

let zustand = laden();
let aktiverTab = "depot";

// ---------- Speicher ----------
function leererZustand() {
  return {
    depot: HAUPT_IDS.map(function (id) { return { id: id, wert: 0, spar: 0 }; }),
    ziele: null,
    kinder: [],
    importe: {},
    sparModus: "ziel",
    rate: 150,
    mindest: 1,
    monate: 12,
    frei: null,
    pausiert: {},
    grenze: null,
    zukunft: { zieldatum: "", szenario: 5, inflation: 2, real: false, plan: "aktuell", neueRate: 200, abMonat: 0, dynamik: 0, renditen: {} }
  };
}
function laden() {
  try {
    const t = localStorage.getItem(SPEICHER);
    if (t) {
      const z = Object.assign(leererZustand(), JSON.parse(t));
      z.zukunft = Object.assign(leererZustand().zukunft, z.zukunft || {});
      z.pausiert = z.pausiert || {};
      return z;
    }
  } catch (e) { /* Speicher nicht verfügbar */ }
  return leererZustand();
}
function speichern() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(zustand)); } catch (e) { /* ignorieren */ }
}

// ---------- Hilfen ----------
function euro(n) { return (n || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR" }); }
function pz(n, d) { return (n || 0).toLocaleString("de-DE", { minimumFractionDigits: d === undefined ? 1 : d, maximumFractionDigits: d === undefined ? 1 : d }) + " %"; }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function hinweis(text) {
  const d = document.createElement("div");
  d.textContent = text;
  d.style.cssText = "position:fixed;left:16px;right:16px;bottom:calc(90px + env(safe-area-inset-bottom));background:#2c2c2e;color:#fff;padding:12px 14px;border-radius:12px;z-index:30;font-size:15px";
  document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500);
}
// Bestätigung ohne Browser-Dialog: erst beim zweiten Antippen ausführen
function sicher(knopf, aktion) {
  if (knopf.dataset.scharf) { aktion(); return; }
  knopf.dataset.scharf = "1"; const alt = knopf.textContent; knopf.textContent = "Zum Bestätigen nochmal tippen";
  setTimeout(function () { if (knopf.isConnected) { delete knopf.dataset.scharf; knopf.textContent = alt; } }, 4000);
}
function zahl(v) { const n = parseFloat(String(v).replace(",", ".")); return isNaN(n) ? 0 : n; }
function datumWert(s) { const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s || ""); return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : 0; }
function heute() { const d = new Date(); return ("0" + d.getDate()).slice(-2) + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + d.getFullYear(); }
function gesamt() { return zustand.depot.reduce(function (s, p) { return s + p.wert; }, 0); }
function pos(id) { return zustand.depot.find(function (p) { return p.id === id; }); }

// Firmennamen vereinheitlichen, damit gleiche Firmen aus verschiedenen Quellen zusammenpassen
const WEG = ["INC", "CORP", "CORPORATION", "CO", "COM", "LTD", "LIMITED", "PLC", "AG", "SE", "SA", "NV", "AB", "ASA",
  "HOLDINGS", "HOLDING", "GROUP", "CLASS", "CL", "A", "B", "C", "THE", "OF", "PREF", "PFD", "REG", "ADR", "SHS", "ORD"];
const ALIAS = { "ADVANCED MICRO": "AMD", "SPACE EXPLORATION": "SPACEX", "TAIWAN SEMICONDUCTOR": "TSMC", "INTERNATIONAL BUSINESS": "IBM" };
function schluessel(name) {
  const teile = String(name).toUpperCase().replace(/&/g, " AND ").replace(/[^A-Z0-9ÄÖÜ]+/g, " ").trim().split(/\s+/)
    .filter(function (t) { return t && WEG.indexOf(t) < 0; });
  const k = teile.slice(0, 2).join(" ");
  return ALIAS[k] || k;
}

// ---------- Bestände der ETFs ----------
function schnappschuesse(id) {
  const eingebaut = (P[id] && P[id].holdings) || [];
  const importiert = zustand.importe[id] || [];
  return eingebaut.concat(importiert).slice().sort(function (a, b) { return datumWert(a.stand) - datumWert(b.stand); });
}
function aktuell(id) {
  const s = schnappschuesse(id);
  return s.length ? s[s.length - 1] : null;
}
function gewichte(id) {
  const s = aktuell(id); const m = {};
  if (!s) return m;
  s.liste.forEach(function (e) {
    const k = schluessel(e[0]);
    if (!m[k]) m[k] = { name: e[0], w: 0 };
    m[k].w += e[1];
  });
  return m;
}
function abdeckung(id) {
  const s = aktuell(id); if (!s) return 0;
  return Math.min(100, s.liste.reduce(function (x, e) { return x + e[1]; }, 0));
}

// Profil eines Depots: Firmen, Sektoren, Länder (Werte in €)
function profil(werte) {
  const firmen = {}, sektoren = {}, laender = {};
  let summe = 0;
  HAUPT_IDS.forEach(function (id) {
    const v = werte[id] || 0; if (v <= 0) return;
    summe += v;
    const g = gewichte(id);
    Object.keys(g).forEach(function (k) {
      if (!firmen[k]) firmen[k] = { name: g[k].name, wert: 0, in: [] };
      firmen[k].wert += v * g[k].w / 100;
      firmen[k].in.push(P[id].kurz);
    });
    Object.keys(P[id].sektoren).forEach(function (s) { sektoren[s] = (sektoren[s] || 0) + v * P[id].sektoren[s] / 100; });
    Object.keys(P[id].laender).forEach(function (l) { laender[l] = (laender[l] || 0) + v * P[id].laender[l] / 100; });
  });
  return { summe: summe, firmen: firmen, sektoren: sektoren, laender: laender };
}
function werteJetzt() { const w = {}; zustand.depot.forEach(function (p) { w[p.id] = p.wert; }); return w; }

// Überschneidung zweier Bestände (Summe der kleineren Gewichte gemeinsamer Firmen)
function ueberschneidung(a, b) {
  if ((a === "world" && b === "em") || (a === "em" && b === "world")) return { text: "≈ 0 %", wert: 0, genau: true, gemeinsam: [] };
  const ga = gewichte(a), gb = gewichte(b);
  let s = 0; const gem = [];
  Object.keys(ga).forEach(function (k) { if (gb[k]) { s += Math.min(ga[k].w, gb[k].w); gem.push(ga[k].name); } });
  const voll = aktuell(a).vollstaendig && aktuell(b).vollstaendig;
  if (voll) return { text: pz(s), wert: s, genau: true, gemeinsam: gem };
  if (s > 0) return { text: "≥ " + pz(s), wert: s, genau: false, gemeinsam: gem };
  return { text: "?", wert: 0, genau: false, gemeinsam: gem };
}

// ---------- Sparraten-Rechner ----------
// Positionen, die nach deinen Regeln diesen Monat nichts bekommen
function pausenGruende() {
  const g = {};
  HAUPT_IDS.forEach(function (id) { if (zustand.pausiert[id]) g[id] = "von dir pausiert"; });
  if (zustand.grenze !== null && zustand.grenze !== "" && zustand.grenze >= 0) {
    ["robotics", "security", "spacex"].forEach(function (id) {
      const u = ueberschneidung(id, "world");
      if (u.wert >= zustand.grenze && !g[id]) g[id] = "Überschneidung mit MSCI World " + u.text + " ≥ Grenze " + pz(zustand.grenze);
    });
  }
  return g;
}
function monatsplan(werte, rate) {
  const pausen = pausenGruende();
  const ziele = Object.assign({}, aktuelleZiele());
  Object.keys(pausen).forEach(function (id) { ziele[id] = 0; });
  return verteileNachZiel(werte, ziele, rate, zustand.mindest);
}
function verteileNachZiel(werte, ziele, rate, mindest) {
  const ids = HAUPT_IDS.filter(function (id) { return (ziele[id] || 0) > 0; });
  const zielSumme = ids.reduce(function (s, id) { return s + ziele[id]; }, 0);
  const erg = {}; HAUPT_IDS.forEach(function (id) { erg[id] = 0; });
  if (!ids.length || zielSumme <= 0 || rate <= 0) return erg;
  let aktiv = ids.slice();
  for (let runde = 0; runde < 10; runde++) {
    const zs = aktiv.reduce(function (s, id) { return s + ziele[id]; }, 0);
    const T = aktiv.reduce(function (s, id) { return s + (werte[id] || 0); }, 0) + rate;
    const luecke = {}; let lSum = 0;
    aktiv.forEach(function (id) { const d = Math.max(0, (ziele[id] / zs) * T - (werte[id] || 0)); luecke[id] = d; lSum += d; });
    const roh = {};
    aktiv.forEach(function (id) {
      if (lSum >= rate) roh[id] = lSum > 0 ? rate * luecke[id] / lSum : 0;
      else roh[id] = luecke[id] + (rate - lSum) * ziele[id] / zs;
    });
    const gerundet = runden(roh, rate);
    const zuKlein = aktiv.filter(function (id) { return gerundet[id] > 0 && gerundet[id] < mindest; });
    if (!zuKlein.length || aktiv.length <= 1) { Object.assign(erg, gerundet); return erg; }
    aktiv = aktiv.filter(function (id) { return zuKlein.indexOf(id) < 0; });
  }
  return erg;
}
function runden(roh, rate) {
  const ids = Object.keys(roh); const erg = {}; let s = 0;
  ids.forEach(function (id) { erg[id] = Math.floor(roh[id]); s += erg[id]; });
  ids.slice().sort(function (a, b) { return (roh[b] - Math.floor(roh[b])) - (roh[a] - Math.floor(roh[a])); })
    .forEach(function (id) { if (s < rate) { erg[id] += 1; s += 1; } });
  return erg;
}
function nachMonaten(betraege, monate) {
  const w = werteJetzt();
  HAUPT_IDS.forEach(function (id) { w[id] = (w[id] || 0) + (betraege[id] || 0) * monate; });
  return w;
}
function kennzahlen(werte) {
  const pr = profil(werte); const S = pr.summe || 1;
  const top = Object.keys(pr.firmen).map(function (k) { return pr.firmen[k]; })
    .sort(function (a, b) { return b.wert - a.wert; }).slice(0, 3);
  return {
    tech: (pr.sektoren["Technologie"] || 0) / S * 100,
    usa: (pr.laender["USA"] || 0) / S * 100,
    edel: (pr.sektoren["Edelmetalle"] || 0) / S * 100,
    schwellen: (pr.laender["Schwellenländer"] || 0) / S * 100,
    top: top.map(function (f) { return { name: f.name, anteil: f.wert / S * 100 }; }),
    alle: Object.keys(pr.firmen).reduce(function (m, k) { m[pr.firmen[k].name] = pr.firmen[k].wert / S * 100; return m; }, {})
  };
}

// ---------- Darstellung ----------
function zeige() {
  document.getElementById("standZeile").textContent = "Marktdaten: " + MARKTDATEN.stand + " · Depot " + euro(gesamt());
  const seiten = { depot: seiteDepot, ueber: seiteUeber, spar: seiteSpar, zukunft: seiteZukunft, aend: seiteAend, kinder: seiteKinder };
  document.getElementById("inhalt").innerHTML = seiten[aktiverTab]();
  document.querySelectorAll(".leiste button").forEach(function (b) { b.classList.toggle("aktiv", b.dataset.tab === aktiverTab); });
}

function seiteDepot() {
  const S = gesamt();
  let html = "";
  if (S === 0) {
    html += '<div class="karte hinweis"><h3>Noch keine Depotwerte</h3><div class="klein">Lade deine Datei <b>Depot_Startwerte.json</b> (die schicke ich dir separat) oder trage die Werte unten von Hand ein.</div>' +
      '<button class="knopf haupt voll" onclick="jsonImport()">Startwerte laden</button></div>';
  }
  const kosten = zustand.depot.reduce(function (s, p) { return s + p.wert * (P[p.id].ter || 0) / 100; }, 0);
  const sparSumme = zustand.depot.reduce(function (s, p) { return s + p.spar; }, 0);
  html += '<div class="karte"><div class="klein">Gesamtwert</div><div class="gross">' + euro(S) + '</div>' +
    '<div class="klein">Laufende Kosten (TER) ca. <b>' + euro(kosten) + '</b> pro Jahr · Sparplan aktuell <b>' + euro(sparSumme) + '</b> / Monat</div></div>';

  if (S > 0) {
    const plan = monatsplan(werteJetzt(), zustand.rate);
    const pausen = pausenGruende();
    html += '<h2>Dein Monatsplan</h2><div class="karte"><div class="klein" style="margin-bottom:4px">So verteilen sich ' + euro(zustand.rate) + ' nach deinen Regeln (Zielgewichtung, Pausen, Überschneidungsgrenze):</div>';
    HAUPT_IDS.forEach(function (id) {
      const neu = plan[id] || 0, alt = pos(id).spar, d = neu - alt;
      if (!neu && !alt && !pausen[id]) return;
      html += '<div class="zeile"><div class="links"><div class="name">' + esc(P[id].kurz) + '</div><div class="klein">' +
        (pausen[id] ? '<span class="gelb">pausiert: ' + esc(pausen[id]) + "</span>" : "bisher " + euro(alt)) + '</div></div>' +
        '<div class="rechts"><b>' + euro(neu) + '</b><div class="klein ' + (d > 0 ? "gruen" : d < 0 ? "rot" : "") + '">' + (d === 0 ? "wie bisher" : (d > 0 ? "+" : "") + euro(d)) + "</div></div></div>";
    });
    html += '<button class="knopf" onclick="zuTab(\'spar\')">Regeln ändern</button></div>';
  }
  html += '<h2>Positionen</h2><div class="karte">';
  zustand.depot.forEach(function (p) {
    const pr = P[p.id]; const anteil = S ? p.wert / S * 100 : 0;
    html += '<div class="zeile" style="flex-wrap:wrap"><div class="links"><div class="name">' + esc(pr.kurz) + '</div>' +
      '<div class="klein">' + esc(pr.art) + (pr.ter ? " · TER " + pz(pr.ter, 2) : "") + " · " + pz(anteil) + '</div>' +
      '<div class="balken"><div style="width:' + anteil.toFixed(1) + '%"></div></div></div>' +
      '<div class="rechts"><input class="eingabe-klein" type="number" inputmode="decimal" step="0.01" value="' + p.wert + '" onchange="setzeWert(\'' + p.id + '\', this.value)">' +
      '<div class="klein" style="margin-top:4px">Sparplan <input class="eingabe-klein" style="width:64px!important;padding:4px 6px" type="number" inputmode="decimal" value="' + p.spar + '" onchange="setzeSpar(\'' + p.id + '\', this.value)"> €</div></div></div>';
  });
  html += '</div><div class="klein" style="padding:0 4px">Werte einfach aus Trade Republic abtippen, wenn du einen neuen Stand willst. Alles bleibt nur auf deinem Gerät gespeichert.</div>';
  return html;
}

function seiteUeber() {
  const pr = profil(werteJetzt()); const S = pr.summe;
  if (!S) return '<div class="karte klein">Bitte zuerst im Tab „Depot“ Werte eintragen.</div>';
  let html = '<h2>Überschneidung der ETFs</h2><div class="karte"><div class="wrap"><table class="matrix"><tr><th></th>';
  const ids = ETF_IDS.concat(["spacex"]);
  ids.forEach(function (id) { html += "<th>" + esc(P[id].kurz.split(" ")[0]) + "</th>"; });
  html += "</tr>";
  ids.forEach(function (a) {
    html += "<tr><td><b>" + esc(P[a].kurz) + "</b></td>";
    ids.forEach(function (b) {
      if (a === b) { html += '<td class="klein">–</td>'; return; }
      const u = ueberschneidung(a, b);
      html += '<td class="' + (u.wert >= 10 ? "gelb" : "") + '">' + u.text + "</td>";
    });
    html += "</tr>";
  });
  html += '</table></div><div class="klein" style="margin-top:8px">Wert = Summe der kleineren Gewichte aller Firmen, die in beiden stecken. „≥“ heißt: mindestens so viel – es sind erst die Top 10 bekannt. „?“ heißt: aus den Top 10 nicht ablesbar. Mit einem CSV-Import im Tab „Änderungen“ wird es genau.</div></div>';

  // gemeinsame Firmen
  html += '<div class="karte"><h3>Gemeinsame Firmen (bekannt)</h3>';
  let gefunden = false;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const u = ueberschneidung(ids[i], ids[j]);
    if (u.gemeinsam.length) {
      gefunden = true;
      html += '<div class="zeile"><div class="links"><div class="name">' + esc(P[ids[i]].kurz) + " + " + esc(P[ids[j]].kurz) + '</div><div>' +
        u.gemeinsam.map(function (n) { return '<span class="chip">' + esc(n) + "</span>"; }).join("") + "</div></div></div>";
    }
  }
  if (!gefunden) html += '<div class="klein">Keine gemeinsamen Firmen in den bekannten Daten.</div>';
  html += "</div>";

  // effektive Firmen
  const liste = Object.keys(pr.firmen).map(function (k) { return pr.firmen[k]; }).sort(function (a, b) { return b.wert - a.wert; }).slice(0, 15);
  html += '<h2>Was du wirklich hältst</h2><div class="karte"><div class="klein" style="margin-bottom:6px">Alle ETFs zusammengerechnet (nur bekannte Positionen).</div>';
  liste.forEach(function (f) {
    const mehrfach = f.in.length > 1;
    html += '<div class="zeile"><div class="links"><div class="name">' + esc(f.name) + '</div><div class="klein">' +
      (mehrfach ? '<span class="gelb">in ' + f.in.length + " Positionen: </span>" : "") + esc(f.in.join(", ")) + '</div></div>' +
      '<div class="rechts"><b>' + pz(f.wert / S * 100, 2) + '</b><div class="klein">' + euro(f.wert) + "</div></div></div>";
  });
  html += "</div>";

  html += balkenKarte("Sektoren", pr.sektoren, S) + balkenKarte("Länder & Regionen", pr.laender, S);
  return html;
}
function balkenKarte(titel, obj, S) {
  const ks = Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a]; });
  let html = "<h2>" + titel + '</h2><div class="karte">';
  ks.forEach(function (k) {
    const p = obj[k] / S * 100;
    html += '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between"><span>' + esc(k) + "</span><b>" + pz(p) + '</b></div><div class="balken"><div style="width:' + p.toFixed(1) + '%"></div></div></div>';
  });
  return html + "</div>";
}

function aktuelleZiele() {
  if (zustand.ziele) return zustand.ziele;
  const S = gesamt() || 1; const z = {};
  zustand.depot.forEach(function (p) { z[p.id] = Math.round(p.wert / S * 1000) / 10; });
  // Rundung so ausgleichen, dass die Summe genau 100 % ergibt
  const summe = HAUPT_IDS.reduce(function (s, id) { return s + z[id]; }, 0);
  const groesste = HAUPT_IDS.slice().sort(function (a, b) { return z[b] - z[a]; })[0];
  if (gesamt() > 0) z[groesste] = Math.round((z[groesste] + 100 - summe) * 10) / 10;
  return z;
}
function seiteSpar() {
  const rate = zustand.rate;
  let html = '<div class="segment"><button class="' + (zustand.sparModus === "ziel" ? "aktiv" : "") + '" onclick="setzeModus(\'ziel\')">Nach Zielgewichtung</button>' +
    '<button class="' + (zustand.sparModus === "frei" ? "aktiv" : "") + '" onclick="setzeModus(\'frei\')">Selbst verteilen</button></div>';
  html += '<div class="karte"><label class="feld">Monatliche Sparrate (€)</label><input type="number" inputmode="decimal" value="' + rate + '" onchange="setzeFeld(\'rate\', this.value)"></div>';

  let betraege;
  if (zustand.sparModus === "ziel") {
    const ziele = aktuelleZiele();
    const summe = HAUPT_IDS.reduce(function (s, id) { return s + (ziele[id] || 0); }, 0);
    html += '<div class="karte"><h3>Deine Zielgewichtung</h3><div class="klein">Du legst fest, wie dein Depot aufgeteilt sein soll. Die App verteilt die Sparrate so, dass du dich dem Ziel annäherst – ohne etwas zu verkaufen.</div>';
    const S = gesamt() || 1;
    HAUPT_IDS.forEach(function (id) {
      const ist = pos(id).wert / S * 100;
      html += '<div class="zeile"><div class="links"><div class="name">' + esc(P[id].kurz) + '</div><div class="klein">Ist ' + pz(ist) + '</div>' +
        '<div class="balken zwei"><div style="width:' + ist.toFixed(1) + '%"></div><span class="ziel" style="left:' + Math.min(100, ziele[id] || 0).toFixed(1) + '%"></span></div>' +
        '<label class="klein" style="display:flex;align-items:center;gap:6px;margin-top:6px"><input type="checkbox" ' + (zustand.pausiert[id] ? "checked" : "") + ' onchange="setzePause(\'' + id + '\', this.checked)"> nicht mehr besparen</label></div>' +
        '<div class="rechts"><input class="eingabe-klein" style="width:76px!important" type="number" inputmode="decimal" step="0.5" value="' + (ziele[id] || 0) + '" onchange="setzeZiel(\'' + id + '\', this.value)"> %</div></div>';
    });
    html += '<div class="karte" style="background:#1c1c1e;margin-top:10px"><h3>Regel gegen Überschneidung</h3><div class="klein">Themen-ETFs (Robotics, Digital Security) und SpaceX automatisch pausieren, sobald ihre bekannte Überschneidung mit dem MSCI World diese Grenze erreicht. Leer lassen = Regel aus.</div>' +
      '<label class="feld">Grenze in %</label><input type="number" inputmode="decimal" placeholder="z. B. 15" value="' + (zustand.grenze === null ? "" : zustand.grenze) + '" onchange="setzeGrenze(this.value)"></div>';
    html += '<div class="klein" style="margin-top:8px">Summe: <b class="' + (Math.abs(summe - 100) < 0.05 ? "gruen" : "rot") + '">' + pz(summe) + "</b>" +
      (Math.abs(summe - 100) >= 0.05 ? " – sollte 100 % sein (wird sonst anteilig umgerechnet)" : "") + '</div>' +
      '<label class="feld">Mindestbetrag pro Position (€)</label><input type="number" inputmode="decimal" value="' + zustand.mindest + '" onchange="setzeFeld(\'mindest\', this.value)">' +
      '<button class="knopf" onclick="zieleZuruecksetzen()">Ziele = aktuelle Aufteilung</button></div>';
    betraege = monatsplan(werteJetzt(), rate);
  } else {
    if (!zustand.frei) { zustand.frei = {}; zustand.depot.forEach(function (p) { zustand.frei[p.id] = p.spar; }); }
    const summe = HAUPT_IDS.reduce(function (s, id) { return s + (zustand.frei[id] || 0); }, 0);
    html += '<div class="karte"><h3>Selbst verteilen</h3><div class="klein">Schieb die Beträge hin und her – unten siehst du sofort, was sich ändert.</div>';
    HAUPT_IDS.forEach(function (id) {
      const v = zustand.frei[id] || 0;
      html += '<div style="margin:12px 0"><div style="display:flex;justify-content:space-between"><span>' + esc(P[id].kurz) + "</span><b>" + euro(v) + '</b></div>' +
        '<input type="range" min="0" max="' + rate + '" step="1" value="' + v + '" oninput="setzeFrei(\'' + id + '\', this.value, false)" onchange="setzeFrei(\'' + id + '\', this.value, true)"></div>';
    });
    html += '<div class="klein">Verteilt: <b class="' + (summe === rate ? "gruen" : "rot") + '">' + euro(summe) + "</b> von " + euro(rate) + '</div>' +
      '<button class="knopf" onclick="freiWieSparplan()">Wie aktueller Sparplan</button></div>';
    betraege = zustand.frei;
  }

  // Ergebnis
  html += '<h2>Verteilung für diesen Monat</h2><div class="karte">';
  HAUPT_IDS.forEach(function (id) {
    const neu = betraege[id] || 0, alt = pos(id).spar;
    const diff = neu - alt;
    html += '<div class="zeile"><div class="links"><div class="name">' + esc(P[id].kurz) + '</div><div class="klein">bisher ' + euro(alt) + '</div></div>' +
      '<div class="rechts"><b>' + euro(neu) + '</b><div class="klein ' + (diff > 0 ? "gruen" : diff < 0 ? "rot" : "") + '">' + (diff === 0 ? "unverändert" : (diff > 0 ? "+" : "") + euro(diff)) + "</div></div></div>";
  });
  html += '<div class="klein" style="margin-top:6px">In Trade Republic musst du die Beträge selbst im Sparplan umstellen.</div></div>';

  // Auswirkung
  const M = zustand.monate;
  const bisher = {}; zustand.depot.forEach(function (p) { bisher[p.id] = p.spar; });
  const k0 = kennzahlen(werteJetzt()), kAlt = kennzahlen(nachMonaten(bisher, M)), kNeu = kennzahlen(nachMonaten(betraege, M));
  html += '<h2>Auswirkung</h2><div class="karte"><label class="feld">Zeitraum (Monate)</label><input type="number" inputmode="numeric" value="' + M + '" onchange="setzeFeld(\'monate\', this.value)">' +
    '<div class="wrap" style="margin-top:10px"><table class="matrix"><tr><th></th><th>Heute</th><th>Bisheriger Plan</th><th>Neue Verteilung</th></tr>' +
    zeileK("Technologie", k0.tech, kAlt.tech, kNeu.tech) + zeileK("USA", k0.usa, kAlt.usa, kNeu.usa) +
    zeileK("Schwellenländer", k0.schwellen, kAlt.schwellen, kNeu.schwellen) + zeileK("Gold & Silber", k0.edel, kAlt.edel, kNeu.edel);
  [0, 1, 2].forEach(function (i) {
    if (k0.top[i]) html += zeileK("Nr. " + (i + 1) + ": " + k0.top[i].name, k0.top[i].anteil, anteilVon(kAlt, k0.top[i].name), anteilVon(kNeu, k0.top[i].name));
  });
  html += '</table></div><div class="klein" style="margin-top:8px">Gerechnet mit gleichbleibenden Kursen – zeigt nur, wie sich die Gewichte durch die Einzahlungen verschieben. Keine Prognose.</div></div>';
  return html;
}
function anteilVon(k, name) { return k.alle[name] === undefined ? null : k.alle[name]; }
function zeileK(t, a, b, c) {
  function f(x) { return x === null ? "–" : pz(x); }
  return "<tr><td>" + esc(t) + "</td><td>" + f(a) + "</td><td>" + f(b) + "</td><td><b>" + f(c) + "</b></td></tr>";
}


// ---------- Zukunft: Simulation bis Zieldatum ----------
function monateBis(datum) {
  const z = new Date(datum); if (isNaN(z)) return 0;
  const j = new Date();
  return Math.max(0, (z.getFullYear() - j.getFullYear()) * 12 + (z.getMonth() - j.getMonth()) - (z.getDate() < j.getDate() ? 1 : 0));
}
// Rate im Monat m (1 = nächster Monat), mit Erhöhung ab Monat und jährlicher Dynamik
function rateIm(m, basis, mitErhoehung) {
  const zk = zustand.zukunft;
  let r = basis;
  if (mitErhoehung && m > zk.abMonat) {
    r = zk.neueRate;
    const jahre = Math.floor((m - zk.abMonat - 1) / 12);
    r = r * Math.pow(1 + zk.dynamik / 100, jahre);
  }
  return r;
}
function simuliere(rendite, mitErhoehung) {
  const zk = zustand.zukunft;
  const n = monateBis(zk.zieldatum);
  const w = werteJetzt();
  const anteile = {}; const sparSumme = zustand.depot.reduce(function (s, p) { return s + p.spar; }, 0);
  zustand.depot.forEach(function (p) { anteile[p.id] = sparSumme ? p.spar / sparSumme : 0; });
  const basis = sparSumme || zustand.rate;
  const verlauf = [{ m: 0, wert: gesamt(), ein: gesamt() }];
  let ein = gesamt();
  for (let m = 1; m <= n; m++) {
    HAUPT_IDS.forEach(function (id) {
      const r = zk.renditen[id] !== undefined ? zk.renditen[id] : rendite;
      w[id] = (w[id] || 0) * Math.pow(1 + r / 100, 1 / 12);
    });
    const rate = rateIm(m, zk.plan === "regeln" ? zustand.rate : basis, mitErhoehung);
    let betr;
    if (zk.plan === "regeln") {
      const p = monatsplan(w, Math.round(rate));
      betr = p;
    } else {
      betr = {}; HAUPT_IDS.forEach(function (id) { betr[id] = rate * anteile[id]; });
    }
    HAUPT_IDS.forEach(function (id) { w[id] += betr[id] || 0; ein += betr[id] || 0; });
    if (m % 12 === 0 || m === n) verlauf.push({ m: m, wert: HAUPT_IDS.reduce(function (s, id) { return s + w[id]; }, 0), ein: ein });
  }
  return { werte: w, verlauf: verlauf, monate: n, eingezahlt: ein };
}
function kaufkraft(wert, monate) {
  const zk = zustand.zukunft;
  return zk.real ? wert / Math.pow(1 + zk.inflation / 100, monate / 12) : wert;
}
function diagramm(reihen, n) {
  const B = 600, H = 260, L = 58, R = 10, O = 12, U = 28;
  let max = 0; reihen.forEach(function (r) { r.punkte.forEach(function (p) { max = Math.max(max, p.y); }); });
  max = max || 1;
  const stufe = Math.pow(10, Math.floor(Math.log10(max)));
  const schritt = [1, 2, 2.5, 5, 10].map(function (f) { return f * stufe; }).find(function (s2) { return max / s2 <= 5; }) || stufe * 10;
  const oben = Math.ceil(max / schritt) * schritt;
  function x(m) { return L + (B - L - R) * (n ? m / n : 0); }
  function y(v) { return O + (H - O - U) * (1 - v / oben); }
  let svg = '<svg viewBox="0 0 ' + B + " " + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="Verlauf des Depotwerts">';
  for (let v = 0; v <= oben + 1; v += schritt) {
    svg += '<line x1="' + L + '" x2="' + (B - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#2a2a2c"/>' +
      '<text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" fill="#8e8e93" font-size="12" text-anchor="end">' + kurzEuro(v) + "</text>";
  }
  const jahr0 = new Date().getFullYear();
  const jahre = Math.ceil(n / 12); const tick = jahre > 20 ? 5 : jahre > 8 ? 2 : 1;
  for (let j = 0; j <= jahre; j += tick) {
    svg += '<text x="' + x(Math.min(n, j * 12)) + '" y="' + (H - 8) + '" fill="#8e8e93" font-size="12" text-anchor="middle">' + (jahr0 + j) + "</text>";
  }
  reihen.forEach(function (r) {
    svg += '<polyline fill="none" stroke="' + r.farbe + '" stroke-width="' + (r.dick ? 3 : 2) + '"' + (r.strich ? ' stroke-dasharray="6 5"' : "") + ' points="' +
      r.punkte.map(function (p) { return x(p.x).toFixed(1) + "," + y(p.y).toFixed(1); }).join(" ") + '"/>';
  });
  return svg + "</svg>";
}
function kurzEuro(v) {
  if (v >= 1e6) return (v / 1e6).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " Mio";
  if (v >= 1e3) return (v / 1e3).toLocaleString("de-DE", { maximumFractionDigits: 0 }) + " T€";
  return Math.round(v) + " €";
}
function seiteZukunft() {
  const zk = zustand.zukunft;
  let html = '<div class="karte klein hinweis">Alle Zahlen hier sind <b>Rechenbeispiele</b> mit einer angenommenen Rendite, keine Vorhersage. Wie sich die Märkte entwickeln, weiß niemand. Darum zeigt die App drei Szenarien nebeneinander.</div>';
  html += '<div class="karte"><div class="raster2"><div><label class="feld">Bis wann?</label><input type="date" value="' + esc(zk.zieldatum) + '" onchange="setzeZukunft(\'zieldatum\', this.value)"></div>' +
    '<div><label class="feld">Hauptszenario Rendite p.a. (%)</label><input type="number" inputmode="decimal" step="0.5" value="' + zk.szenario + '" onchange="setzeZukunft(\'szenario\', this.value)"></div></div>' +
    '<div class="raster2"><div><label class="feld">Inflation p.a. (%)</label><input type="number" inputmode="decimal" step="0.5" value="' + zk.inflation + '" onchange="setzeZukunft(\'inflation\', this.value)"></div>' +
    '<div><label class="feld">Anzeige</label><div class="segment" style="margin:0"><button class="' + (zk.real ? "" : "aktiv") + '" onclick="setzeZukunft(\'real\', 0)">Nominal</button><button class="' + (zk.real ? "aktiv" : "") + '" onclick="setzeZukunft(\'real\', 1)">Heutige Kaufkraft</button></div></div></div>' +
    '<label class="feld">Verteilung der Sparrate</label><div class="segment" style="margin:0"><button class="' + (zk.plan === "aktuell" ? "aktiv" : "") + '" onclick="setzeZukunft(\'plan\', \'aktuell\')">Aktueller Sparplan</button><button class="' + (zk.plan === "regeln" ? "aktiv" : "") + '" onclick="setzeZukunft(\'plan\', \'regeln\')">Nach meinen Regeln</button></div></div>';
  if (!zk.zieldatum) return html + '<div class="karte klein">Bitte ein Datum eintragen.</div>';
  if (!gesamt()) return html + '<div class="karte klein">Bitte zuerst im Tab „Depot“ Werte eintragen.</div>';

  const n = monateBis(zk.zieldatum);
  const lo = Math.max(0, zk.szenario - 2), hi = zk.szenario + 2;
  const sims = [lo, zk.szenario, hi].map(function (r) { return { r: r, s: simuliere(r, false) }; });
  const haupt = sims[1].s;
  const endHaupt = kaufkraft(haupt.verlauf[haupt.verlauf.length - 1].wert, n);
  html += '<div class="karte"><div class="klein">Gesamtdepot am ' + new Date(zk.zieldatum).toLocaleDateString("de-DE") + " (in " + Math.floor(n / 12) + " Jahren, " + (n % 12) + " Monaten) bei " + pz(zk.szenario) + ' p.a.</div>' +
    '<div class="gross">' + euro(endHaupt) + '</div><div class="klein">eingezahlt insgesamt ' + euro(haupt.eingezahlt) + (zk.real ? " · in heutiger Kaufkraft bei " + pz(zk.inflation) + " Inflation" : "") + '</div>' +
    '<div style="margin-top:12px;max-width:640px">' + diagramm([
      { farbe: "#3a3a3c", strich: true, punkte: haupt.verlauf.map(function (p) { return { x: p.m, y: kaufkraft(p.ein, p.m) }; }) },
      { farbe: "#4f8cff", punkte: sims[0].s.verlauf.map(function (p) { return { x: p.m, y: kaufkraft(p.wert, p.m) }; }) },
      { farbe: "#34c759", dick: true, punkte: haupt.verlauf.map(function (p) { return { x: p.m, y: kaufkraft(p.wert, p.m) }; }) },
      { farbe: "#ffd60a", punkte: sims[2].s.verlauf.map(function (p) { return { x: p.m, y: kaufkraft(p.wert, p.m) }; }) }
    ], n) + '</div><div class="klein" style="margin-top:6px"><span style="color:#ffd60a">━</span> ' + pz(hi) + ' &nbsp; <span class="gruen">━</span> ' + pz(zk.szenario) + ' &nbsp; <span style="color:#4f8cff">━</span> ' + pz(lo) + ' &nbsp; <span style="color:#8e8e93">┅</span> eingezahlt</div>' +
    '<div class="wrap" style="margin-top:10px"><table class="matrix"><tr><th>Szenario</th><th>Endwert</th><th>davon Ertrag</th></tr>' +
    sims.map(function (x) {
      const e = kaufkraft(x.s.verlauf[x.s.verlauf.length - 1].wert, n);
      return "<tr><td>" + pz(x.r) + "</td><td><b>" + euro(e) + "</b></td><td>" + euro(e - kaufkraft(x.s.eingezahlt, n)) + "</td></tr>";
    }).join("") + "</table></div></div>";

  // je Position
  html += '<h2>Je Position</h2><div class="karte"><div class="klein" style="margin-bottom:6px">Endwert im Hauptszenario. Du kannst pro Position eine eigene Annahme eintragen (leer = Hauptszenario).</div>';
  HAUPT_IDS.forEach(function (id) {
    html += '<div class="zeile"><div class="links"><div class="name">' + esc(P[id].kurz) + '</div><div class="klein">heute ' + euro(pos(id).wert) + '</div></div>' +
      '<div class="rechts"><b>' + euro(kaufkraft(haupt.werte[id], n)) + '</b><div class="klein"><input class="eingabe-klein" style="width:64px!important;padding:4px 6px" type="number" inputmode="decimal" step="0.5" placeholder="' + zk.szenario + '" value="' + (zk.renditen[id] !== undefined ? zk.renditen[id] : "") + '" onchange="setzeRendite(\'' + id + '\', this.value)"> %</div></div></div>';
  });
  html += "</div>";

  // Sparraten-Rechner
  const mit = simuliere(zk.szenario, true);
  const endMit = kaufkraft(mit.verlauf[mit.verlauf.length - 1].wert, n);
  const basisRate = zk.plan === "regeln" ? zustand.rate : (zustand.depot.reduce(function (s, p) { return s + p.spar; }, 0) || zustand.rate);
  html += '<h2>Was wäre, wenn ich mehr spare?</h2><div class="karte"><div class="klein">Heute: ' + euro(basisRate) + ' pro Monat</div>' +
    '<label class="feld">Neue Sparrate: <b>' + euro(zk.neueRate) + '</b> / Monat</label><input type="range" min="0" max="1000" step="10" value="' + zk.neueRate + '" onchange="setzeZukunft(\'neueRate\', this.value)" oninput="this.previousElementSibling.querySelector(\'b\').textContent=Number(this.value).toLocaleString(\'de-DE\',{style:\'currency\',currency:\'EUR\'})">' +
    '<div class="raster2"><div><label class="feld">Ab in … Monaten</label><input type="number" inputmode="numeric" value="' + zk.abMonat + '" onchange="setzeZukunft(\'abMonat\', this.value)"></div>' +
    '<div><label class="feld">Jährliche Erhöhung (%)</label><input type="number" inputmode="decimal" step="0.5" value="' + zk.dynamik + '" onchange="setzeZukunft(\'dynamik\', this.value)"></div></div>' +
    '<div class="wrap" style="margin-top:12px"><table class="matrix"><tr><th></th><th>Wie bisher</th><th>Mit neuer Rate</th></tr>' +
    "<tr><td>Endwert (" + pz(zk.szenario) + ")</td><td>" + euro(endHaupt) + "</td><td><b>" + euro(endMit) + "</b></td></tr>" +
    "<tr><td>Eingezahlt</td><td>" + euro(haupt.eingezahlt) + "</td><td>" + euro(mit.eingezahlt) + "</td></tr>" +
    "<tr><td>Mehr am Ende</td><td>–</td><td class=\"gruen\"><b>+" + euro(endMit - endHaupt) + "</b></td></tr></table></div>" +
    '<div class="klein" style="margin-top:8px">Die Erhöhung wird im Verhältnis deines gewählten Plans auf die Positionen verteilt.</div></div>';
  return html;
}

function seiteAend() {
  let html = '<div class="karte klein hinweis">Hier siehst du, wie sich die Bestandteile deiner ETFs zwischen zwei Datenständen verändert haben. Bei jedem Update ergänze ich neue Daten. Genauer wird es, wenn du die komplette Bestandsliste als CSV importierst (bei iShares auf der ETF-Seite unter „Positionen“ → „Download“).</div>';
  ETF_IDS.forEach(function (id) {
    const s = schnappschuesse(id);
    html += '<div class="karte"><h3>' + esc(P[id].kurz) + '</h3><div class="klein">' + esc(P[id].name) + " · " + esc(P[id].isin) + " · ca. " + P[id].positionen + " Firmen</div>";
    const akt = s[s.length - 1];
    html += '<div class="klein" style="margin-top:6px">Aktueller Stand: <b>' + esc(akt.stand) + "</b> (" + esc(akt.quelle) + ") · bekannt: " + pz(abdeckung(id)) + " des ETFs</div>";
    if (s.length >= 2) {
      const vor = s[s.length - 2];
      const nurTop = !(vor.vollstaendig && akt.vollstaendig);
      const a = {}, b = {};
      vor.liste.forEach(function (e) { a[schluessel(e[0])] = { n: e[0], w: e[1] }; });
      akt.liste.forEach(function (e) { b[schluessel(e[0])] = { n: e[0], w: e[1] }; });
      const neu = Object.keys(b).filter(function (k) { return !a[k]; });
      const raus = Object.keys(a).filter(function (k) { return !b[k]; });
      const veraendert = Object.keys(b).filter(function (k) { return a[k] && Math.abs(b[k].w - a[k].w) >= 0.3; });
      html += '<div style="margin-top:10px"><b>Vergleich ' + esc(vor.stand) + " → " + esc(akt.stand) + "</b>" + (nurTop ? ' <span class="klein">(nur Top-Positionen)</span>' : "") + "</div>";
      html += '<div class="klein" style="margin-top:6px">' + (nurTop ? "Neu unter den größten:" : "Neu aufgenommen:") + "</div><div>" +
        (neu.length ? neu.map(function (k) { return '<span class="chip neu">+ ' + esc(b[k].n) + " " + pz(b[k].w, 2) + "</span>"; }).join("") : '<span class="klein">keine</span>') + "</div>";
      html += '<div class="klein" style="margin-top:6px">' + (nurTop ? "Nicht mehr unter den größten:" : "Entfernt:") + "</div><div>" +
        (raus.length ? raus.map(function (k) { return '<span class="chip raus">− ' + esc(a[k].n) + "</span>"; }).join("") : '<span class="klein">keine</span>') + "</div>";
      if (veraendert.length) {
        html += '<div class="klein" style="margin-top:6px">Gewicht deutlich verändert:</div><div>' + veraendert.map(function (k) {
          const d = b[k].w - a[k].w;
          return '<span class="chip">' + esc(b[k].n) + ' <span class="' + (d > 0 ? "gruen" : "rot") + '">' + (d > 0 ? "+" : "") + d.toFixed(2).replace(".", ",") + "</span></span>";
        }).join("") + "</div>";
      }
      if (nurTop) html += '<div class="klein" style="margin-top:6px">„Nicht mehr unter den größten“ heißt nicht, dass die Firma aus dem ETF geflogen ist – nur dass sie nicht mehr zu den Top 10 gehört.</div>';
    } else {
      html += '<div class="klein" style="margin-top:6px">Noch kein zweiter Datenstand zum Vergleichen.</div>';
    }
    html += '<button class="knopf" onclick="csvImport(\'' + id + '\')">CSV importieren</button>';
    if ((zustand.importe[id] || []).length) html += '<button class="knopf" onclick="importeLoeschen(\'' + id + '\', this)">Eigene Importe löschen</button>';
    html += "</div>";
  });
  return html;
}

function monateBis18(geburt) {
  const g = new Date(geburt); if (isNaN(g)) return 0;
  const ziel = new Date(g.getFullYear() + 18, g.getMonth(), g.getDate());
  const j = new Date();
  return Math.max(0, (ziel.getFullYear() - j.getFullYear()) * 12 + (ziel.getMonth() - j.getMonth()) - (ziel.getDate() < j.getDate() ? 1 : 0));
}
function endwert(start, spar, monate, jahresRendite) {
  const r = Math.pow(1 + jahresRendite / 100, 1 / 12) - 1;
  if (r === 0) return start + spar * monate;
  return start * Math.pow(1 + r, monate) + spar * (Math.pow(1 + r, monate) - 1) / r;
}
function seiteKinder() {
  let html = '<div class="karte klein">Kinderdepots: ' + esc(P.allworld.name) + " (TER " + pz(P.allworld.ter, 2) + "). Die Szenarien zeigen nur, was bei einer angenommenen Rendite herauskäme – keine Vorhersage.</div>";
  if (!zustand.kinder.length) html += '<div class="karte klein">Noch keine Kinder angelegt. Lade die Startwerte (Info-Knopf oben) oder lege eins an.</div>';
  zustand.kinder.forEach(function (k, i) {
    const n = monateBis18(k.geburt);
    const g = new Date(k.geburt);
    const datum18 = isNaN(g) ? "–" : new Date(g.getFullYear() + 18, g.getMonth(), g.getDate()).toLocaleDateString("de-DE");
    html += '<div class="karte"><h3>' + esc(k.name || "Kind") + '</h3><div class="klein">18 am ' + datum18 + " · noch " + n + " Monate</div>" +
      '<div style="display:flex;gap:8px"><div style="flex:1"><label class="feld">Aktueller Wert (€)</label><input type="number" inputmode="decimal" step="0.01" value="' + k.wert + '" onchange="setzeKind(' + i + ',\'wert\',this.value)"></div>' +
      '<div style="flex:1"><label class="feld">Sparrate (€/Monat)</label><input type="number" inputmode="decimal" value="' + k.spar + '" onchange="setzeKind(' + i + ',\'spar\',this.value)"></div></div>' +
      '<label class="feld">Name</label><input type="text" value="' + esc(k.name) + '" onchange="setzeKind(' + i + ',\'name\',this.value)">' +
      '<label class="feld">Geburtstag</label><input type="date" value="' + esc(k.geburt) + '" onchange="setzeKind(' + i + ',\'geburt\',this.value)">' +
      '<div class="wrap" style="margin-top:10px"><table class="matrix"><tr><th>Annahme p.a.</th><th>Mit 18</th><th>Eingezahlt</th><th>Ertrag</th></tr>';
    const eingezahlt = k.wert + k.spar * n;
    [0, 3, 5, 7].forEach(function (r) {
      const e = endwert(k.wert, k.spar, n, r);
      html += "<tr><td>" + r + " %</td><td><b>" + euro(e) + "</b></td><td>" + euro(eingezahlt) + "</td><td>" + euro(e - eingezahlt) + "</td></tr>";
    });
    html += '</table></div><button class="knopf" onclick="kindLoeschen(' + i + ', this)">Entfernen</button></div>';
  });
  html += '<button class="knopf voll" onclick="kindNeu()">+ Kind hinzufügen</button>';
  return html;
}

function infoBlatt() {
  let html = '<div class="overlay" onclick="if(event.target===this)this.remove()"><div class="blatt"><h2 style="margin-top:0">Marktnotizen</h2>';
  MARKTDATEN.notizen.forEach(function (n) { html += '<div class="karte" style="background:#1c1c1e"><div class="klein">' + esc(n.datum) + "</div><div>" + esc(n.text) + "</div></div>"; });
  html += "<h2>Datenstand je ETF</h2><div class=\"karte\" style=\"background:#1c1c1e\">";
  ETF_IDS.forEach(function (id) {
    const a = aktuell(id);
    html += '<div class="zeile"><div class="links"><div class="name">' + esc(P[id].kurz) + '</div><div class="klein">Bestände ' + esc(a.stand) + " · Sektoren " + esc(P[id].sektorStand) + '</div></div><div class="rechts klein">' + esc(a.quelle) + "</div></div>";
  });
  html += '</div><h2>Sicherung</h2><button class="knopf voll" onclick="jsonExport()">Daten sichern (JSON)</button>' +
    '<button class="knopf voll" onclick="jsonKopieren()">Sicherung kopieren</button><button class="knopf voll" onclick="jsonImport()">Sicherung / Startwerte laden</button>' +
    '<button class="knopf voll" onclick="allesLoeschen(this)">Alle Daten auf diesem Gerät löschen</button>' +
    '<div class="karte klein hinweis" style="margin-top:14px;background:#1c1c1e">Die App rechnet und stellt dar – sie ist keine Anlageberatung und gibt keine Kauf- oder Verkaufsempfehlungen. Daten aus öffentlichen Quellen (justETF, iShares, MarketScreener, Trackinsight, StockAnalysis), Stand siehe oben. Deine Depotwerte werden nur lokal auf diesem Gerät gespeichert.</div>' +
    '<button class="knopf haupt voll" onclick="this.closest(\'.overlay\').remove()">Schließen</button></div></div>';
  document.body.insertAdjacentHTML("beforeend", html);
}

// ---------- Aktionen ----------
function setzeWert(id, v) { pos(id).wert = zahl(v); speichern(); zeige(); }
function setzeSpar(id, v) { pos(id).spar = zahl(v); speichern(); zeige(); }
function setzeFeld(f, v) { zustand[f] = Math.max(0, zahl(v)); speichern(); zeige(); }
function setzeModus(m) { zustand.sparModus = m; speichern(); zeige(); }
function setzeZiel(id, v) { const z = aktuelleZiele(); zustand.ziele = Object.assign({}, z); zustand.ziele[id] = zahl(v); speichern(); zeige(); }
function setzePause(id, an) { if (an) zustand.pausiert[id] = true; else delete zustand.pausiert[id]; speichern(); zeige(); }
function setzeGrenze(v) { zustand.grenze = String(v).trim() === "" ? null : zahl(v); speichern(); zeige(); }
function setzeZukunft(f, v) { zustand.zukunft[f] = (f === "zieldatum" || f === "plan") ? v : (f === "real" ? !!v : zahl(v)); speichern(); const y = window.scrollY; zeige(); window.scrollTo(0, y); }
function setzeRendite(id, v) { if (String(v).trim() === "") delete zustand.zukunft.renditen[id]; else zustand.zukunft.renditen[id] = zahl(v); speichern(); const y = window.scrollY; zeige(); window.scrollTo(0, y); }
function zuTab(t) { aktiverTab = t; zeige(); window.scrollTo(0, 0); }
function zieleZuruecksetzen() { zustand.ziele = null; speichern(); zeige(); }
function setzeFrei(id, v, neuZeichnen) {
  zustand.frei[id] = Math.round(zahl(v));
  if (neuZeichnen) { speichern(); const y = window.scrollY; zeige(); window.scrollTo(0, y); }
}
function freiWieSparplan() { zustand.frei = {}; zustand.depot.forEach(function (p) { zustand.frei[p.id] = p.spar; }); speichern(); zeige(); }
function setzeKind(i, f, v) { zustand.kinder[i][f] = (f === "geburt" || f === "name") ? v : zahl(v); speichern(); zeige(); }
function kindNeu() { zustand.kinder.push({ name: "Kind", geburt: "", wert: 0, spar: 0 }); speichern(); zeige(); }
function kindLoeschen(i, k) { sicher(k, function () { zustand.kinder.splice(i, 1); speichern(); zeige(); }); }
function importeLoeschen(id, k) { sicher(k, function () { delete zustand.importe[id]; speichern(); zeige(); }); }
function allesLoeschen(k) { sicher(k, function () { zustand = leererZustand(); speichern(); const o = document.querySelector(".overlay"); if (o) o.remove(); zeige(); }); }

let dateiZiel = null;
function dateiWaehlen(ziel) { dateiZiel = ziel; const f = document.getElementById("dateiWahl"); f.value = ""; f.click(); }
function csvImport(id) { dateiWaehlen({ art: "csv", id: id }); }
function jsonImport() { dateiWaehlen({ art: "json" }); }
document.getElementById("dateiWahl").addEventListener("change", function (e) {
  const datei = e.target.files[0]; if (!datei || !dateiZiel) return;
  const r = new FileReader();
  r.onload = function () {
    try {
      if (dateiZiel.art === "json") jsonEinlesen(r.result); else csvEinlesen(dateiZiel.id, r.result);
    } catch (err) { hinweis("Datei konnte nicht gelesen werden: " + err.message); }
  };
  r.readAsText(datei);
});

function jsonEinlesen(text) {
  const d = JSON.parse(text);
  if (d.depot) {
    d.depot.forEach(function (x) { const p = pos(x.id); if (p) { p.wert = zahl(x.wert); p.spar = zahl(x.spar); } });
  }
  if (d.kinder) zustand.kinder = d.kinder;
  if (d.ziele !== undefined) zustand.ziele = d.ziele;
  if (d.importe) zustand.importe = d.importe;
  if (d.rate) zustand.rate = zahl(d.rate);
  if (d.zukunft) zustand.zukunft = Object.assign(zustand.zukunft, d.zukunft);
  if (d.pausiert) zustand.pausiert = d.pausiert;
  if (d.grenze !== undefined) zustand.grenze = d.grenze;
  speichern();
  const o = document.querySelector(".overlay"); if (o) o.remove();
  zeige();
  hinweis("Daten geladen.");
}
function sicherungsText() {
  return JSON.stringify({ typ: "depotKompass", gespeichert: heute(), depot: zustand.depot, kinder: zustand.kinder, ziele: zustand.ziele, importe: zustand.importe, rate: zustand.rate, zukunft: zustand.zukunft, pausiert: zustand.pausiert, grenze: zustand.grenze }, null, 2);
}
function jsonKopieren() {
  try { navigator.clipboard.writeText(sicherungsText()).then(function () { hinweis("Sicherung kopiert – z. B. in Notizen einfügen."); }, function () { hinweis("Kopieren nicht möglich."); }); }
  catch (e) { hinweis("Kopieren nicht möglich."); }
}
function jsonExport() {
  const text = sicherungsText();
  const blob = new Blob([text], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "Depot_Sicherung_" + heute().replace(/\./g, "-") + ".json";
  document.body.appendChild(a); a.click(); a.remove();
}

// CSV der Anbieter einlesen (iShares, Amundi u. a.): sucht Spalte mit Namen und Gewicht
function csvZeile(z, trenner) {
  const out = []; let cur = "", q = false;
  for (let i = 0; i < z.length; i++) {
    const c = z[i];
    if (c === '"') { if (q && z[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (c === trenner && !q) { out.push(cur.trim()); cur = ""; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}
function csvEinlesen(id, text) {
  const zeilen = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const trenner = (text.split(";").length > text.split(",").length) ? ";" : ",";
  let kopf = -1, iName = -1, iGew = -1, iArt = -1;
  for (let i = 0; i < Math.min(zeilen.length, 40); i++) {
    const z = csvZeile(zeilen[i], trenner).map(function (x) { return x.toLowerCase(); });
    let n = z.findIndex(function (x) { return x === "name" || x === "bezeichnung" || x === "security name" || x === "wertpapiername"; });
    if (n < 0) n = z.findIndex(function (x) { return /name|bezeichnung|wertpapier/.test(x) && !/ticker/.test(x); });
    const g = z.findIndex(function (x) { return /gewicht|weight|anteil/.test(x); });
    if (n >= 0 && g >= 0) { kopf = i; iName = n; iGew = g; iArt = z.findIndex(function (x) { return /anlageklasse|asset class/.test(x); }); break; }
  }
  if (kopf < 0) throw new Error("Keine Spalten für Name und Gewicht gefunden.");
  const liste = [];
  for (let i = kopf + 1; i < zeilen.length; i++) {
    if (!zeilen[i].trim()) continue;
    const z = csvZeile(zeilen[i], trenner);
    if (z.length <= Math.max(iName, iGew)) continue;
    if (iArt >= 0 && z[iArt] && !/aktie|equity/i.test(z[iArt])) continue;
    let w = z[iGew].replace("%", "").trim();
    if (trenner === ";" || /^\d+,\d+$/.test(w)) w = w.replace(/\./g, "").replace(",", ".");
    const gew = parseFloat(w);
    if (!z[iName] || isNaN(gew) || gew <= 0) continue;
    liste.push([z[iName], gew]);
  }
  if (liste.length < 5) throw new Error("Zu wenige Positionen erkannt (" + liste.length + ").");
  if (!zustand.importe[id]) zustand.importe[id] = [];
  zustand.importe[id].push({ stand: heute(), quelle: "CSV-Import (" + liste.length + " Firmen)", vollstaendig: true, liste: liste });
  speichern(); zeige();
  hinweis(liste.length + " Positionen für " + P[id].kurz + " importiert.");
}

// ---------- Start ----------
document.querySelectorAll(".leiste button").forEach(function (b) {
  b.addEventListener("click", function () { aktiverTab = b.dataset.tab; zeige(); window.scrollTo(0, 0); });
});
document.getElementById("infoKnopf").addEventListener("click", infoBlatt);
zeige();
