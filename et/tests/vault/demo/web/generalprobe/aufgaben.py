# Generalprobe des erfundenen Moduls demo, im Format der Generalproben im Vault (nur fuer die Tests)
MINUTEN = 15
ABSCHNITTE = {"1.1": "Kapitel 1, Abschnitt 1.1 Widerstand"}
BLOECKE = ["Kapitel 1 Ohmsches Gesetz"]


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
]
