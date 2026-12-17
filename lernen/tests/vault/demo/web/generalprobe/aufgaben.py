# Generalprobe des erfundenen Moduls demo, im Format der Generalproben im Vault (nur fuer die Tests)
MINUTEN = 15
ABSCHNITTE = {"1.1": "Kapitel 1, Abschnitt 1.1 Widerstand", "2.1": "Kapitel 2, Abschnitt 2.1 Gesamtwiderstand"}
BLOECKE = ["Kapitel 1 Ohmsches Gesetz", "Kapitel 2 Reihenschaltung"]


def o(text, warum, ok=False):
    return {"text": text, "warum": warum, "ok": ok}


FRAGEN = [
    {
        "id": "g1", "typ": "einfach", "kap": 1, "pkt": 1, "min": 2, "art": "Rechnung", "fs": "FS 1",
        "thema": "Strom", "abschnitt": "1.1", "figtext": "",
        "frage": "Welcher Strom fliesst bei $U = 6\\,\\mathrm{V}$ durch $R = 3\\,\\Omega$?",
        "hinweis": "Spannung durch Widerstand.",
        "optionen": [o("$2\\,\\mathrm{A}$", "$6 / 3 = 2$", True), o("$18\\,\\mathrm{A}$", "Produkt statt Quotient"),
                     o("$0.5\\,\\mathrm{A}$", "Kehrwert"), o("$9\\,\\mathrm{A}$", "Summe")],
        "rechenweg": ["$I = U / R$", "$I = 6 / 3 = 2\\,\\mathrm{A}$"],
    },
    {
        "id": "g2", "typ": "kprim", "kap": 1, "pkt": 2, "min": 3, "art": "Verständnis", "fs": "FS 1",
        "thema": "Leistung", "abschnitt": "1.1", "figtext": "",
        "frage": "Stimmen die Aussagen zur Leistung?",
        "hinweis": "$P = I^2 R$",
        "aussagen": [{"text": "$P$ wächst mit $I^2$.", "warum": "Quadrat", "r": True},
                     {"text": "$P = U \\cdot R$", "warum": "falsche Formel", "r": False},
                     {"text": "$P = U^2 / R$", "warum": "eingesetzt", "r": True},
                     {"text": "$P$ ist unabhängig von $R$.", "warum": "hängt ab", "r": False}],
        "rechenweg": ["$P = U I$", "$I = U / R$ einsetzen"],
    },
    {
        "id": "g3", "typ": "einfach", "kap": 2, "pkt": 2, "min": 3, "art": "Rechnung", "fs": "FS 2",
        "thema": "Reihenschaltung", "abschnitt": "2.1", "figtext": "",
        "frage": "Wie gross ist der Gesamtwiderstand von $3\\,\\Omega$ und $6\\,\\Omega$ in Reihe?",
        "hinweis": "In Reihe addieren.",
        "optionen": [o("$9\\,\\Omega$", "$3 + 6 = 9$", True), o("$2\\,\\Omega$", "Parallelschaltung gerechnet"),
                     o("$18\\,\\Omega$", "Produkt statt Summe"), o("$3\\,\\Omega$", "Differenz statt Summe")],
        "rechenweg": ["$R = R_1 + R_2$", "$R = 3 + 6 = 9\\,\\Omega$"],
    },
]
