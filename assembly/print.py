"""Generate printable player materials from the shared project catalogue."""

import base64
import html
import json
from pathlib import Path

from guide import topics

HERE = Path(__file__).resolve().parent
CONFIG = json.loads((HERE / "config.json").read_text())

COPY = {
    "en": {
        "title": "AlmostHalfEarth · Assembly kit",
        "projects": "Project cards",
        "capital": "political capital",
        "years": "years",
        "requires": "Requires project",
        "regions": "Regional briefs",
        "roles": "Ministry cards",
        "objective": "Personal objective",
        "prompt": "What outcome would make this assembly a success? What are you unwilling to sacrifice? Keep this private until the debrief.",
        "region_names": [
            "Industrial Federation",
            "Equatorial Union",
            "Coastal Alliance",
            "Agricultural Commonwealth",
            "Emerging Republics",
        ],
        "region_text": [
            "Protect livelihoods while transforming an energy-intensive economy.",
            "Protect ecosystems while improving material conditions.",
            "Cut warming and protect vulnerable coastal communities.",
            "Secure food and care for agricultural land.",
            "Expand access to energy and basic services.",
        ],
        "role_names": [
            "Environment",
            "Energy",
            "Agriculture",
            "Social affairs",
            "Industry and research",
        ],
        "role_text": [
            "How will this affect biodiversity and land?",
            "Will energy remain available as emissions fall?",
            "Can people be fed within land and water limits?",
            "Who bears the costs? What happens to contentedness?",
            "What production and research will this future need?",
        ],
    },
    "ca": {
        "title": "AlmostHalfEarth · Kit de l’assemblea",
        "projects": "Cartes de projectes",
        "capital": "capital polític",
        "years": "anys",
        "requires": "Requereix el projecte",
        "regions": "Regions",
        "roles": "Ministeris",
        "objective": "Objectiu personal",
        "prompt": "Quin resultat faria que aquesta assemblea fos un èxit? Què no sacrificaries? Guarda-ho en secret fins al debat final.",
        "region_names": [
            "Federació Industrial",
            "Unió Equatorial",
            "Aliança Costanera",
            "Mancomunitat Agrícola",
            "Repúbliques Emergents",
        ],
        "region_text": [
            "Protegiu els mitjans de vida mentre transformeu una economia intensiva en energia.",
            "Protegiu els ecosistemes i milloreu les condicions materials.",
            "Reduïu l’escalfament i protegiu les comunitats costaneres vulnerables.",
            "Garantiu l’alimentació i cuideu les terres agrícoles.",
            "Amplieu l’accés a l’energia i als serveis bàsics.",
        ],
        "role_names": [
            "Medi ambient",
            "Energia",
            "Agricultura",
            "Afers socials",
            "Indústria i recerca",
        ],
        "role_text": [
            "Com afectarà això la biodiversitat i el sòl?",
            "Hi haurà prou energia mentre baixin les emissions?",
            "Podrem alimentar tothom dins dels límits de sòl i aigua?",
            "Qui assumeix els costos? Què passa amb la satisfacció?",
            "Quina producció i recerca necessita aquest futur?",
        ],
    },
    "es": {
        "title": "AlmostHalfEarth · Kit de la asamblea",
        "projects": "Cartas de proyectos",
        "capital": "capital político",
        "years": "años",
        "requires": "Requiere el proyecto",
        "regions": "Regiones",
        "roles": "Ministerios",
        "objective": "Objetivo personal",
        "prompt": "¿Qué resultado haría que esta asamblea fuera un éxito? ¿Qué no sacrificarías? Guárdalo en secreto hasta el debate final.",
        "region_names": [
            "Federación Industrial",
            "Unión Ecuatorial",
            "Alianza Costera",
            "Mancomunidad Agrícola",
            "Repúblicas Emergentes",
        ],
        "region_text": [
            "Proteged los medios de vida mientras transformáis una economía intensiva en energía.",
            "Proteged los ecosistemas y mejorad las condiciones materiales.",
            "Reducid el calentamiento y proteged las comunidades costeras vulnerables.",
            "Garantizad la alimentación y cuidad las tierras agrícolas.",
            "Ampliad el acceso a la energía y a los servicios básicos.",
        ],
        "role_names": [
            "Medio ambiente",
            "Energía",
            "Agricultura",
            "Asuntos sociales",
            "Industria e investigación",
        ],
        "role_text": [
            "¿Cómo afectará esto a la biodiversidad y al suelo?",
            "¿Habrá suficiente energía mientras bajan las emisiones?",
            "¿Podremos alimentar a todo el mundo dentro de los límites de suelo y agua?",
            "¿Quién asume los costes? ¿Qué ocurre con la satisfacción?",
            "¿Qué producción e investigación necesita este futuro?",
        ],
    },
}

SUPPLEMENT = {
    "en": {
        "reference": "Table reference",
        "research": "Research",
        "research_text": "What research will this future need? When will it produce results?",
        "industry": "Industry",
        "industry_text": "What production will this future need? What resources and workers does it require?",
    },
    "ca": {
        "reference": "Referència de taula",
        "research": "Recerca",
        "research_text": "Quina recerca necessita aquest futur? Quan donarà resultats?",
        "industry": "Indústria",
        "industry_text": "Quina producció necessita aquest futur? Quins recursos i quina mà d’obra calen?",
    },
    "es": {
        "reference": "Referencia de mesa",
        "research": "Investigación",
        "research_text": "¿Qué investigación necesita este futuro? ¿Cuándo dará resultados?",
        "industry": "Industria",
        "industry_text": "¿Qué producción necesita este futuro? ¿Qué recursos y mano de obra hacen falta?",
    },
}

# Name tags. The first line is printed, the second looks handwritten.
# The regions follow the order of region_names.
TAGS = {
    "en": {
        "title": "Name tags",
        "hello": "HELLO",
        "represent": "I represent",
        "hold": "I hold",
        "agenda": "the agenda",
        "president": "the presidency",
        "regions": ["the {}"] * 5,
    },
    "ca": {
        "title": "Etiquetes",
        "hello": "HOLA",
        "represent": "represento",
        "hold": "tinc",
        "agenda": "l’agenda",
        "president": "la presidència",
        "regions": ["la {}", "la {}", "l’{}", "la {}", "les {}"],
    },
    "es": {
        "title": "Etiquetas",
        "hello": "HOLA",
        "represent": "represento a",
        "hold": "tengo",
        "agenda": "la agenda",
        "president": "la presidencia",
        "regions": ["la {}", "la {}", "la {}", "la {}", "las {}"],
    },
}

MANDATE = {
    "en": {
        "by": "IN 2052",
        "never": "RED LINE · NEVER FUND",
        "rules": "Mandates are public. A region fulfils its mandate if the world meets every condition in 2052 and no red-line project was ever funded, including by contingency. Red lines do not forbid a project. They show what a region would be giving up. Ask for something in return. All five mandates can be fulfilled together, but it is difficult. At four tables everyone shares the Emerging Republics’ mandate. The app tracks all five. Discuss which promises were broken and why. Nobody wins alone.",
    },
    "ca": {
        "by": "EL 2052",
        "never": "LÍNIA VERMELLA · NO FINANCEU",
        "rules": "Els mandats són públics. Una regió compleix el mandat si el 2052 el món assoleix totes les condicions i mai no s’ha finançat cap projecte de la seva línia vermella, tampoc per contingència. Les línies vermelles no prohibeixen cap projecte. Mostren a què renunciaria la regió. Demaneu alguna cosa a canvi. Es poden complir tots cinc mandats alhora, però és difícil. Amb quatre taules, tothom comparteix el mandat de les Repúbliques Emergents. L’aplicació els segueix tots cinc. Debateu quines promeses s’han trencat i per què. Ningú no guanya sol.",
    },
    "es": {
        "by": "EN 2052",
        "never": "LÍNEA ROJA · NO FINANCIÉIS",
        "rules": "Los mandatos son públicos. Una región cumple su mandato si en 2052 el mundo alcanza todas las condiciones y nunca se ha financiado ningún proyecto de su línea roja, tampoco por contingencia. Las líneas rojas no prohíben ningún proyecto. Muestran a qué renunciaría la región. Pedid algo a cambio. Se pueden cumplir los cinco mandatos a la vez, pero es difícil. Con cuatro mesas, todas comparten el mandato de las Repúblicas Emergentes. La aplicación sigue los cinco. Debatid qué promesas se han roto y por qué. Nadie gana en solitario.",
    },
}


LOOKUP = {
    "en": (
        "Look up the cards",
        "Explanations, arguments for and against, and sources for every project.",
    ),
    "ca": (
        "Consulteu les cartes",
        "Explicacions, arguments a favor i en contra, i fonts de cada projecte.",
    ),
    "es": (
        "Consultad las cartas",
        "Explicaciones, argumentos a favor y en contra, y fuentes de cada proyecto.",
    ),
}


def render(lang, press=False, bw=False):
    c = COPY[lang]
    extra = SUPPLEMENT[lang]
    i = ["en", "ca", "es"].index(lang)
    esc = html.escape

    def page(title, body):
        return f"<section><h2>{esc(title)}</h2>{body}</section>"

    def grid(items):
        return '<div class="grid">' + "".join(items) + "</div>"

    def card(name, text, top="", bottom="", kind=""):
        return f'<article class="{kind}"><small>{esc(top)}</small><h3>{esc(name)}</h3><p>{esc(text)}</p><b>{esc(bottom)}</b></article>'

    out = []
    projects = json.loads((HERE / "cards.json").read_text())
    for offset in range(0, len(projects), 9):
        items = []
        for x in projects[offset : offset + 9]:
            req = (
                " · " + c["requires"] + " " + ",".join(map(str, x["requires"]))
                if x["requires"]
                else ""
            )
            icon = (HERE / "photos" / f"{x['id']}.jpg").read_bytes()
            data=base64.b64encode(icon).decode()
            items.append(
                f'<article class="project {x["category"]}">'
                f'<div class="poster"><img class="photo-{x["id"]}" alt="" src="data:image/jpeg;base64,{data}"></div>'
                f'<small><span>#{x["id"]:02d}</span>{esc(x["theme"][i])}<span>{x["cost"]} {"PC" if lang == "en" else "CP"}</span></small>'
                f'<h3>{esc(x["name"][i])}</h3><p>{esc(x["text"][i])}</p>'
                f'<b>{x["delay"]} {esc(c["years"])}{esc(req)}</b></article>'
            )
        out.append(page(c["projects"] + f"    /    {offset//9+1}", grid(items)))
    terms = json.loads((HERE / "mandates.json").read_text())
    titles = {x["id"]: x["name"][i] for x in projects}

    def mandate(region):
        if not CONFIG["regionalMandates"]:
            return ""
        goals = [
            f'{terms["labels"][k][i]} {sign}\u00a0{v}{terms["units"][k]}'
            for sign, bound in (("≤", "max"), ("≥", "min"))
            for k, v in region[bound].items()
        ]
        avoid = [f"#{n} {titles[n]}" for n in region["avoid"]]
        return "".join(
            f"<h4>{esc(MANDATE[lang][k])}</h4><ul>"
            + "".join(f"<li>{esc(t)}</li>" for t in items)
            + "</ul>"
            for k, items in (("by", goals), ("never", avoid))
        )

    out.append(
        page(
            c["regions"],
            grid(
                [
                    f'<article class="region"><h3>{esc(name)}</h3><p>{esc(desc)}</p>{mandate(region)}</article>'
                    for name, desc, region in zip(
                        c["region_names"], c["region_text"], terms["regions"]
                    )
                ]
            )
            + (
                f'<p>{esc(MANDATE[lang]["rules"])}</p>'
                if CONFIG["regionalMandates"]
                else ""
            ),
        )
    )
    for group, names, descs in [
        ("roles", "role_names", "role_text"),
    ]:
        items = [card(name, desc, c[group]) for name, desc in zip(c[names], c[descs])]
        if group == "roles":
            items.extend(
                card(extra[k], extra[k + "_text"], c[group])
                for k in ("industry", "research")
            )
            # The printing guide uses this square to check the scale.
            items.append('<div class="square">50 mm</div>')
        out.append(page(c[group], grid(items)))
    out.append(
        page(
            extra["reference"],
            '<div class="reference">'
            + topics(lang, "round", "vote", "budget", "fail", "keep", "metrics", "questions")
            + f'<div class="topic lookup">{(HERE / "qr.svg").read_text()}<div><h3>{esc(LOOKUP[lang][0])}</h3>'
            f"<p>{esc(LOOKUP[lang][1])}</p><p><strong>almosthalf.earth/cards</strong></p></div></div>"
            + "</div>",
        )
    )
    out.append(
        page(
            c["objective"], grid([card(c["objective"], c["prompt"], kind="write")] * 6)
        )
    )
    tags = TAGS[lang]

    def tag(kind, line, name):
        return (
            f'<article class="tag {kind}"><header><strong>{esc(tags["hello"])}</strong>'
            f"<span>{esc(line)}</span></header><h3>{esc(name)}</h3></article>"
        )

    out.append(
        page(
            tags["title"],
            '<div class="grid tags">'
            + "".join(
                [
                    tag("representative", tags["represent"], article.format(name))
                    for article, name in zip(tags["regions"], c["region_names"])
                ]
                + [tag("president", tags["hold"], tags["president"])]
                + [tag("agenda", tags["hold"], tags["agenda"])] * 2
            )
            + "</div>",
        )
    )
    style = (HERE / "poster.css").read_text() + (HERE / "print.css").read_text()
    if bw:
        style += (HERE / "bw.css").read_text()
    return (
        f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><title>{esc(c["title"])}</title><style>{style}</style><body class="{"press" if press else "home"}{" bw" if bw else ""}">'
        + "".join(out)
        + "</body></html>"
    )


if __name__ == "__main__":
    for lang in COPY:
        for mode in ("", "-press", "-bw"):
            (HERE / f"kit-{lang}{mode}.html").write_text(
                render(lang, mode == "-press", mode == "-bw")
            )
