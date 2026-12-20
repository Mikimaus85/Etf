// Depot Kompass – Marktdaten der ETFs (öffentliche Daten, keine persönlichen Werte)
// Wird bei jedem Update komplett ersetzt.
const MARKTDATEN = {
  stand: "20.12.2026",

  produkte: {
    world: {
      name: "iShares Core MSCI World", kurz: "MSCI World", isin: "IE00B4L5Y983", ter: 0.20, art: "ETF",
      positionen: 1213,
      sektoren: { "Technologie": 28.57, "Finanzen": 15.84, "Industrie": 10.93, "Gesundheit": 10.41, "Konsum": 14.65, "Kommunikation": 7.95, "Energie & Rohstoffe": 7.12, "Versorger & Immobilien": 4.53 },
      sektorStand: "17.12.2026",
      laender: { "USA": 70.32, "Japan": 5.79, "Großbritannien": 3.68, "Kanada": 3.39, "Übrige Industrieländer": 16.82 },
      laenderStand: "31.08.2026",
      holdings: [
        { stand: "31.08.2026", quelle: "justETF (Top 10)", vollstaendig: false, liste: [
          ["NVIDIA", 5.53], ["Apple", 5.07], ["Microsoft", 3.90], ["Amazon", 2.74], ["Alphabet", 3.88],
          ["Broadcom", 1.82], ["Meta Platforms", 1.37], ["Micron Technology", 1.18], ["Tesla", 1.15], ["SpaceX", 0.10]
        ] }
      ]
    },

    em: {
      name: "iShares Core MSCI EM IMI", kurz: "Emerging Markets", isin: "IE00BKM4GZ66", ter: 0.18, art: "ETF",
      positionen: 2816,
      sektoren: { "Technologie": 36.10, "Finanzen": 20.60, "Industrie": 7.66, "Gesundheit": 4.09, "Konsum": 11.82, "Kommunikation": 5.79, "Energie & Rohstoffe": 9.44, "Versorger & Immobilien": 4.50 },
      sektorStand: "17.12.2026",
      laender: { "Schwellenländer": 100 },
      laenderStand: "",
      holdings: [
        { stand: "31.08.2026", quelle: "Trackinsight (Top 10)", vollstaendig: false, liste: [
          ["Taiwan Semiconductor Manufacturing", 13.20], ["Samsung Electronics", 7.04], ["SK hynix", 4.77], ["Tencent", 2.51],
          ["Alibaba", 1.72], ["MediaTek", 1.26], ["Delta Electronics", 0.80], ["China Construction Bank", 0.72],
          ["Hon Hai Precision", 0.68], ["HDFC Bank", 0.60]
        ] }
      ]
    },

    robotics: {
      name: "Amundi MSCI Robotics & AI ESG Screened", kurz: "Robotics & AI", isin: "LU1861132840", ter: 0.40, art: "ETF",
      positionen: 182,
      sektoren: { "Technologie": 86.17, "Industrie": 8.84, "Gesundheit": 3.44, "Energie & Rohstoffe": 0.78, "Sonstige": 0.77 },
      sektorStand: "25.08.2026",
      laender: { "USA": 84.0, "Deutschland": 5.2, "Schweiz": 3.1, "Übrige Industrieländer": 7.7 },
      laenderStand: "11.12.2026",
      holdings: [
        { stand: "25.08.2026", quelle: "justETF (Top 10)", vollstaendig: false, liste: [
          ["Palo Alto Networks", 4.56], ["Arista Networks", 4.21], ["SAP", 3.83], ["CrowdStrike", 3.78], ["AMD", 3.73],
          ["Microsoft", 3.71], ["Apple", 3.34], ["ABB", 3.17], ["Western Digital", 3.11], ["NVIDIA", 3.11]
        ] },
        { stand: "11.12.2026", quelle: "MarketScreener (Top 10)", vollstaendig: false, liste: [
          ["Alphabet", 4.15], ["Cisco Systems", 3.99], ["Intuitive Surgical", 3.81], ["Apple", 3.80], ["Broadcom", 3.73],
          ["NVIDIA", 3.68], ["SAP", 3.67], ["Adobe", 3.62], ["Microsoft", 3.56], ["Arista Networks", 3.51]
        ] }
      ]
    },

    security: {
      name: "iShares Digital Security", kurz: "Digital Security", isin: "IE00BG0J4C88", ter: 0.40, art: "ETF",
      positionen: 116,
      sektoren: { "Technologie": 87.88, "Industrie": 6.89, "Finanzen": 4.95, "Sonstige": 0.28 },
      sektorStand: "31.08.2026",
      laender: { "USA": 71.72, "Japan": 11.91, "Israel": 3.20, "Schwellenländer": 2.94, "Übrige Industrieländer": 10.23 },
      laenderStand: "31.08.2026",
      holdings: [
        { stand: "04.12.2025", quelle: "StockAnalysis (Top 10)", vollstaendig: false, liste: [
          ["Ciena", 4.77], ["MongoDB", 3.41], ["NEC", 2.45], ["Arista Networks", 2.44], ["Datadog", 2.32],
          ["InterDigital", 2.28], ["Accton Technology", 2.14], ["Cisco Systems", 2.13], ["CyberArk", 2.11], ["Cloudflare", 2.04]
        ] },
        { stand: "31.08.2026", quelle: "justETF (Top 10)", vollstaendig: false, liste: [
          ["Zscaler", 3.12], ["Palo Alto Networks", 3.06], ["Okta", 3.01], ["CrowdStrike", 2.99], ["Nutanix", 2.82],
          ["Dynatrace", 2.79], ["MongoDB", 2.78], ["Rubrik", 2.71], ["Cloudflare", 2.70], ["Arista Networks", 2.68]
        ] }
      ]
    },

    gold: {
      name: "iShares Physical Gold", kurz: "Gold", isin: "IE00B4ND3602", ter: 0.12, art: "ETC",
      positionen: 1,
      sektoren: { "Edelmetalle": 100 }, sektorStand: "",
      laender: { "Rohstoff (kein Land)": 100 }, laenderStand: "",
      holdings: [{ stand: "–", quelle: "physisches Gold", vollstaendig: true, liste: [["Gold (physisch)", 100]] }]
    },

    silber: {
      name: "iShares Physical Silver", kurz: "Silber", isin: "IE00B4NCWG09", ter: 0.20, art: "ETC",
      positionen: 1,
      sektoren: { "Edelmetalle": 100 }, sektorStand: "",
      laender: { "Rohstoff (kein Land)": 100 }, laenderStand: "",
      holdings: [{ stand: "–", quelle: "physisches Silber", vollstaendig: true, liste: [["Silber (physisch)", 100]] }]
    },

    spacex: {
      name: "SpaceX (Einzelaktie)", kurz: "SpaceX", isin: "", ter: 0, art: "Aktie",
      positionen: 1,
      sektoren: { "Kommunikation": 100 }, sektorStand: "MSCI-Einstufung",
      laender: { "USA": 100 }, laenderStand: "",
      holdings: [{ stand: "–", quelle: "Einzelaktie", vollstaendig: true, liste: [["SpaceX", 100]] }]
    },

    allworld: {
      name: "Vanguard FTSE All-World (Acc)", kurz: "All-World", isin: "IE00BK5BQT80", ter: 0.14, art: "ETF",
      positionen: 3797,
      sektoren: {}, sektorStand: "", laender: {}, laenderStand: "",
      holdings: []
    }
  },

  // Neutrale Notizen zur Marktlage – keine Empfehlungen
  notizen: [
    { datum: "20.12.2026", text: "Robotics & AI: Die zehn größten Positionen haben sich seit August 2026 stark verändert. Neu oben: Alphabet, Cisco, Intuitive Surgical, Broadcom, Adobe. Nicht mehr unter den Top 10: Palo Alto Networks, CrowdStrike, AMD, ABB, Western Digital. Damit ist dieser ETF näher an die großen Namen des MSCI World gerückt (Apple, NVIDIA, Microsoft, Alphabet, Broadcom)." },
    { datum: "29.06.2026", text: "SpaceX ist seit dem 29.06.2026 im MSCI World enthalten (Startgewicht etwa 0,1 %). Über deinen World-ETF hältst du SpaceX also zusätzlich indirekt – zum Einzelaktien-Sparplan kommt ein sehr kleiner Anteil dazu." },
    { datum: "17.12.2026", text: "MSCI World: Technologie ist mit rund 28,6 % der größte Sektor, die USA machen rund 70 % aus. Die beiden Themen-ETFs (Robotics, Digital Security) bestehen zu über 86 % aus Technologie." },
    { datum: "Hinweis", text: "MSCI World und MSCI EM IMI überschneiden sich praktisch nicht: Der eine enthält Industrieländer, der andere Schwellenländer. Zusammen ergeben sie ungefähr das, was ein All-World-ETF abdeckt." }
  ]
};
