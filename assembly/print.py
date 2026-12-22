"""Generate printable player materials from the shared project catalogue."""

import base64
import html
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent

COPY = {
    "en": {
        "title": "Quarter Earth · Assembly kit",
        "projects": "Project cards",
        "capital": "political capital",
        "years": "years",
        "requires": "Requires project",
        "regions": "Regional briefs",
        "roles": "Ministry cards",
        "objective": "Personal objective",
        "prompt": "What outcome would make this assembly a success? What are you unwilling to sacrifice? Keep this private until the debrief.",
        "yes": "YES",
        "no": "NO",
        "agenda": "AGENDA",
        "president": "PRESIDENT",
        "representative": "REPRESENTATIVE",
        "region_names": [
            "Industrial Federation",
            "Equatorial Union",
            "Coastal Alliance",
            "Agricultural Confederation",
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
            "Who bears the costs? What happens to wellbeing?",
            "What production and research will this future need?",
        ],
        "guide": "Facilitator guide",
        "intro": "Prepare a laptop, projector, printed project cards for each table, voting cards and a timer. Arrange four or five balanced tables. Shuffle the presidency order. With four tables the moderator chairs round one, then each region chairs once. With five tables each region chairs once.",
        "start": "Explain the world and indicators, assign regions and ministries, demonstrate a card and run a practice vote. Reset the simulation. Give each person an objective card. Allow 30 minutes.",
        "round": "Each round takes 18 minutes. Reveal cards for 2 minutes, table discussion for 5, representatives negotiate for 5, ratification for 2, resolution for 2, then results for 2. Representatives may consult their tables. Rotate representatives so everyone serves before anyone repeats. People at tables prepare conditions for approval and a fallback plan.",
        "vote": "Each region votes once. Three yes votes pass with five regions. With four regions a 2–2 tie follows the presiding region’s vote. A tie under the moderator fails. Promises are non-binding. If the vote fails, use the app to calculate the reduced equal regional budgets. Regions may pool funds.",
        "keep": "Two regions retain one unselected eligible project each using agenda tokens. Follow the order shown by the app. Retained cards occupy slots next round. No retention after round five.",
        "summit": "During round three, hold a short ministry summit within the existing time. People with combined roles attend their primary ministry. Return to tables with recommendations.",
        "attendance": "Use four balanced tables for 12–20 people and five for 21–30. At three-person tables combine energy with industry and environment with agriculture. At four, combine energy and industry. At six, split industry and research. Rotate a secondary role where practical. Keep social affairs covered.",
        "debrief": "Spend 30 minutes on the ending. Show the final world and no-action comparison. Open objectives at tables. Discuss tradeoffs, surprises, whose interests were heard and whether this is a world participants want to leave to future generations. Replay a disputed decision if time permits.",
        "copy": "Print one complete project set per table plus a central set. Print the remaining cards as needed. Print at 100% scale. Check the square below measures 50 mm.",
    },
    "ca": {
        "title": "Quarter Earth · Kit de l’assemblea",
        "projects": "Cartes de projectes",
        "capital": "capital polític",
        "years": "anys",
        "requires": "Requereix el projecte",
        "regions": "Regions",
        "roles": "Ministeris",
        "objective": "Objectiu personal",
        "prompt": "Quin resultat faria que aquesta assemblea fos un èxit? Què no estàs disposat a sacrificar? Guarda-ho en secret fins al debat final.",
        "yes": "SÍ",
        "no": "NO",
        "agenda": "AGENDA",
        "president": "PRESIDÈNCIA",
        "representative": "REPRESENTANT",
        "region_names": [
            "Federació Industrial",
            "Unió Equatorial",
            "Aliança Costanera",
            "Confederació Agrícola",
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
            "Qui assumeix els costos? Què passa amb el benestar?",
            "Quina producció i recerca necessita aquest futur?",
        ],
        "guide": "Guia de facilitació",
        "intro": "Prepareu un ordinador, projector, cartes per a cada taula, targetes de vot i cronòmetre. Formeu quatre o cinc taules equilibrades. Sortegeu l’ordre de presidència. Amb quatre taules, el moderador presideix la primera ronda i després cada regió una vegada. Amb cinc, cada regió presideix una vegada.",
        "start": "Expliqueu el món i els indicadors, assigneu regions i ministeris, mostreu una carta i feu un vot de pràctica. Reinicieu la simulació. Doneu una targeta d’objectiu a cada persona. Dediqueu-hi 30 minuts.",
        "round": "Cada ronda dura 18 minuts. Presentació de cartes 2 minuts, debat de taula 5, negociació 5, ratificació 2, resolució 2 i resultats 2. Les persones representants poden consultar la seva taula. Feu-les rotar perquè tothom participi abans de repetir. La resta prepara condicions per aprovar i un pla alternatiu.",
        "vote": "Cada regió té un vot. Amb cinc regions calen tres vots a favor. Amb quatre, un empat a dos segueix el vot de la presidència. Si presideix el moderador, l’empat rebutja la proposta. Les promeses no són vinculants. Si falla el vot, l’aplicació calcula els pressupostos reduïts i iguals. Les regions poden unir recursos.",
        "keep": "Dues regions conserven cadascuna un projecte elegible no aprovat amb la fitxa d’agenda. Seguiu l’ordre de l’aplicació. Les cartes conservades ocupen espai a la ronda següent. No se’n conserva cap després de la cinquena.",
        "summit": "A la tercera ronda, feu una trobada breu de ministeris dins del temps previst. Les persones amb dos càrrecs van al ministeri principal. Torneu a les taules amb recomanacions.",
        "attendance": "Feu quatre taules equilibrades per a 12–20 persones i cinc per a 21–30. Amb tres persones combineu energia amb indústria i medi ambient amb agricultura. Amb quatre, energia i indústria. Amb sis, separeu indústria i recerca. Feu rotar les responsabilitats secundàries quan sigui possible. Manteniu afers socials.",
        "debrief": "Dediqueu 30 minuts al final. Mostreu el món resultant i la comparació sense acció. Obriu els objectius a les taules. Debatiu els sacrificis, les sorpreses, les veus escoltades i el món que voleu deixar a les generacions futures. Si hi ha temps, repetiu una decisió controvertida.",
        "copy": "Imprimiu un joc complet de projectes per taula i un de central. Imprimiu la resta segons les necessitats. Imprimiu al 100 %. Comproveu que el quadrat fa 50 mm.",
    },
    "es": {
        "title": "Quarter Earth · Kit de la asamblea",
        "projects": "Cartas de proyectos",
        "capital": "capital político",
        "years": "años",
        "requires": "Requiere el proyecto",
        "regions": "Regiones",
        "roles": "Ministerios",
        "objective": "Objetivo personal",
        "prompt": "¿Qué resultado haría que esta asamblea fuera un éxito? ¿Qué no estás dispuesto a sacrificar? Guárdalo en secreto hasta el debate final.",
        "yes": "SÍ",
        "no": "NO",
        "agenda": "AGENDA",
        "president": "PRESIDENCIA",
        "representative": "REPRESENTANTE",
        "region_names": [
            "Federación Industrial",
            "Unión Ecuatorial",
            "Alianza Costera",
            "Confederación Agrícola",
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
            "¿Podremos alimentar a todos dentro de los límites de suelo y agua?",
            "¿Quién asume los costes? ¿Qué ocurre con el bienestar?",
            "¿Qué producción e investigación necesita este futuro?",
        ],
        "guide": "Guía de facilitación",
        "intro": "Preparad un ordenador, proyector, cartas para cada mesa, tarjetas de voto y cronómetro. Formad cuatro o cinco mesas equilibradas. Sortead el orden de presidencia. Con cuatro mesas, el moderador preside la primera ronda y después cada región una vez. Con cinco, cada región preside una vez.",
        "start": "Explicad el mundo y los indicadores, asignad regiones y ministerios, mostrad una carta y haced una votación de práctica. Reiniciad la simulación. Entregad una tarjeta de objetivo a cada persona. Dedicad 30 minutos.",
        "round": "Cada ronda dura 18 minutos. Presentación de cartas 2 minutos, debate de mesa 5, negociación 5, ratificación 2, resolución 2 y resultados 2. Los representantes pueden consultar a su mesa. Rotad para que todos participen antes de repetir. El resto prepara condiciones para aprobar y un plan alternativo.",
        "vote": "Cada región tiene un voto. Con cinco regiones hacen falta tres votos a favor. Con cuatro, un empate a dos sigue el voto de la presidencia. Si preside el moderador, el empate rechaza la propuesta. Las promesas no son vinculantes. Si falla el voto, la aplicación calcula los presupuestos reducidos e iguales. Las regiones pueden unir recursos.",
        "keep": "Dos regiones conservan cada una un proyecto elegible no aprobado con la ficha de agenda. Seguid el orden de la aplicación. Las cartas conservadas ocupan espacio en la ronda siguiente. No se conserva ninguna tras la quinta.",
        "summit": "En la tercera ronda, celebrad una breve reunión de ministerios dentro del tiempo previsto. Quienes tengan dos cargos asisten a su ministerio principal. Volved a las mesas con recomendaciones.",
        "attendance": "Formad cuatro mesas equilibradas para 12–20 personas y cinco para 21–30. Con tres personas combinad energía con industria y medio ambiente con agricultura. Con cuatro, energía e industria. Con seis, separad industria e investigación. Rotad las responsabilidades secundarias cuando sea posible. Mantened asuntos sociales.",
        "debrief": "Dedicad 30 minutos al cierre. Mostrad el mundo resultante y la comparación sin acción. Abrid los objetivos en las mesas. Debatid los sacrificios, sorpresas, voces escuchadas y el mundo que queréis dejar a las generaciones futuras. Si hay tiempo, repetid una decisión controvertida.",
        "copy": "Imprimid un juego completo de proyectos por mesa y uno central. Imprimid el resto según necesitéis. Imprimid al 100 %. Comprobad que el cuadrado mide 50 mm.",
    },
}

SUPPLEMENT = {
    "en": {
        "reference": "Table reference",
        "reference_text": "2027–2052 · Five rounds of five years. Watch temperature, annual emissions, biodiversity pressure and wellbeing. Shortage warnings show when food, electricity, fuel, land or water is constrained. Political capital is set by wellbeing and any carryover shown on the screen. Select projects within the displayed budget. Each table has one vote. Promises are non-binding.",
        "schedule": "Round clock · Reveal 2 min · Table 5 · Negotiation 5 · Vote 2 · Resolution 2 · Results 2.",
        "practice": "Practice · Show an example card and explain cost, time and effects. Let tables discuss and appoint a representative. Build a small proposal, reveal votes and demonstrate the result. Reset the practice session before recording real objectives and starting round one.",
        "debrief_detail": "Debrief · 5 minutes for the final report and no-action comparison. 5 minutes to open objectives at tables. 10 minutes for a collective discussion. 5 minutes to replay a disputed decision. 5 minutes to reflect on the world left for future generations.",
        "counts": "Print six complete project sets for five tables and the assembly, or five for four tables. Print one regional sheet per region, one ministry card per person, one reference per table and one objective per person. Print one YES and one NO card per table, two agenda tokens, one presidency marker and one representative marker per table. Print capital tokens as needed. For a table of six split Industry and Research.",
        "research": "Research",
        "research_text": "What research will this future need? When will it produce results?",
        "industry": "Industry",
        "industry_text": "What production will this future need? What resources and workers does it require?",
        "capital_token": "POLITICAL CAPITAL",
    },
    "ca": {
        "reference": "Referència de taula",
        "reference_text": "2027–2052 · Cinc rondes de cinc anys. Observeu la temperatura, les emissions anuals, la pressió sobre la biodiversitat i el benestar. Els avisos indiquen les limitacions d’aliments, electricitat, combustible, sòl o aigua. El capital polític depèn del benestar i del romanent que mostra la pantalla. Trieu projectes dins del pressupost. Cada taula té un vot. Les promeses no són vinculants.",
        "schedule": "Temps de ronda · Presentació 2 min · Taula 5 · Negociació 5 · Vot 2 · Resolució 2 · Resultats 2.",
        "practice": "Pràctica · Mostreu una carta i expliqueu-ne el cost, el temps i els efectes. Les taules debaten i nomenen representant. Prepareu una proposta petita, reveleu els vots i mostreu el resultat. Reinicieu la pràctica abans d’escriure els objectius i començar la primera ronda.",
        "debrief_detail": "Debat final · 5 minuts per als resultats i la comparació sense acció. 5 minuts per obrir els objectius a les taules. 10 minuts de debat col·lectiu. 5 minuts per repetir una decisió controvertida. 5 minuts per reflexionar sobre el món que deixem a les generacions futures.",
        "counts": "Imprimiu sis jocs complets de projectes per a cinc taules i l’assemblea, o cinc per a quatre taules. Imprimiu un full regional per regió, una carta de ministeri per persona, una referència per taula i un objectiu per persona. Imprimiu una targeta SÍ i una NO per taula, dues fitxes d’agenda, una de presidència i una de representant per taula. Imprimiu capital segons calgui. Amb sis persones separeu indústria i recerca.",
        "research": "Recerca",
        "research_text": "Quina recerca necessita aquest futur? Quan donarà resultats?",
        "industry": "Indústria",
        "industry_text": "Quina producció necessita aquest futur? Quins recursos i treballadors calen?",
        "capital_token": "CAPITAL POLÍTIC",
    },
    "es": {
        "reference": "Referencia de mesa",
        "reference_text": "2027–2052 · Cinco rondas de cinco años. Observad la temperatura, las emisiones anuales, la presión sobre la biodiversidad y el bienestar. Los avisos indican limitaciones de alimentos, electricidad, combustible, suelo o agua. El capital político depende del bienestar y del remanente que muestra la pantalla. Elegid proyectos dentro del presupuesto. Cada mesa tiene un voto. Las promesas no son vinculantes.",
        "schedule": "Tiempo de ronda · Presentación 2 min · Mesa 5 · Negociación 5 · Voto 2 · Resolución 2 · Resultados 2.",
        "practice": "Práctica · Mostrad una carta y explicad su coste, tiempo y efectos. Las mesas debaten y nombran representante. Preparad una propuesta pequeña, revelad los votos y mostrad el resultado. Reiniciad la práctica antes de escribir los objetivos y empezar la primera ronda.",
        "debrief_detail": "Debate final · 5 minutos para los resultados y la comparación sin acción. 5 minutos para abrir objetivos en las mesas. 10 minutos de debate colectivo. 5 minutos para repetir una decisión controvertida. 5 minutos para reflexionar sobre el mundo que dejamos a las generaciones futuras.",
        "counts": "Imprimid seis juegos completos de proyectos para cinco mesas y la asamblea, o cinco para cuatro mesas. Imprimid una hoja regional por región, una carta de ministerio por persona, una referencia por mesa y un objetivo por persona. Imprimid una tarjeta SÍ y una NO por mesa, dos fichas de agenda, una de presidencia y una de representante por mesa. Imprimid capital según necesidad. Con seis personas separad industria e investigación.",
        "research": "Investigación",
        "research_text": "¿Qué investigación necesita este futuro? ¿Cuándo dará resultados?",
        "industry": "Industria",
        "industry_text": "¿Qué producción necesita este futuro? ¿Qué recursos y trabajadores hacen falta?",
        "capital_token": "CAPITAL POLÍTICO",
    },
}

BRIEF = [
    [
        "2027. The world assembly has voted to move beyond capitalism. We still depend on fossil fuels, industrial farming and unequal supply chains. You can change them. Who should carry the cost?",
        "2027. L’assemblea mundial ha decidit superar el capitalisme. Encara depenem dels combustibles fòssils, de l’agricultura industrial i de cadenes de subministrament desiguals. Podeu canviar-ho. Qui n’assumirà el cost?",
        "2027. La asamblea mundial ha decidido superar el capitalismo. Aún dependemos de los combustibles fósiles, de la agricultura industrial y de cadenas de suministro desiguales. Podéis cambiarlo. ¿Quién asumirá el coste?",
    ],
    [
        "The assembly controls production. The chair drafts one plan. Each table decides by simple majority. Its representative breaks internal ties. Reveal votes together. At four tables share the Emerging Republics’ concerns among the other regions.",
        "L’assemblea controla la producció. La presidència presenta un sol pla. Cada taula decideix per majoria simple. Qui la representa desfà els empats interns. Mostreu els vots alhora. Amb quatre taules, compartiu les prioritats de les Repúbliques Emergents.",
        "La asamblea controla la producción. La presidencia presenta un solo plan. Cada mesa decide por mayoría simple. Su representante desempata. Mostrad los votos a la vez. Con cuatro mesas, compartid las prioridades de las Repúblicas Emergentes.",
    ],
    [
        "Wellbeing below 10 gives 80 PC. From 10, 20 and 30 you get 90, 100 and 110 PC. Save up to 20 unused PC. Rejection leaves 75% of the budget. Round each share down to 5 PC and save the remainder. Pool tokens physically. Enter each funded card once.",
        "Amb un benestar inferior a 10 teniu 80 PC. A partir de 10, 20 i 30 teniu 90, 100 i 110 PC. Deseu fins a 20 PC sobrants. Si es rebutja el pla, queda el 75% del pressupost. Arrodoniu cada part a la baixa a múltiples de 5 i deseu la resta. Ajunteu les fitxes i introduïu cada carta finançada un sol cop.",
        "Con un bienestar inferior a 10 tenéis 80 PC. A partir de 10, 20 y 30 tenéis 90, 100 y 110 PC. Guardad hasta 20 PC sobrantes. Si se rechaza el plan, queda el 75% del presupuesto. Redondead cada parte hacia abajo a múltiplos de 5 y guardad el resto. Juntad las fichas e introducid cada carta financiada una sola vez.",
    ],
    [
        "Press 1–8 by screen position. Tick YES votes only. Confirm after choosing the fallback and optional reserves. Never reserve a project twice. Projects are permanent. Reset the timer each round. Restore the original after practice or replay.",
        "Premeu 1–8 segons la posició a la pantalla. Marqueu només els sí. Confirmeu després de triar les alternatives i les reserves opcionals. No reserveu cap projecte dos cops. Els projectes són permanents. Reinicieu el temps cada ronda. Recupereu l’original després de la pràctica o la repetició.",
        "Pulsad 1–8 según la posición en pantalla. Marcad solo los síes. Confirmad tras elegir las alternativas y las reservas opcionales. No reservéis ningún proyecto dos veces. Los proyectos son permanentes. Reiniciad el tiempo cada ronda. Recuperad el original tras la práctica o la repetición.",
    ],
    [
        "Warming is relative to preindustrial temperatures. Emissions are annual Gt CO₂e. Lower biodiversity pressure is better. Higher wellbeing is better. Both are model indices. Ask what changed, what remains unseen and who paid for each improvement.",
        "L’escalfament es compara amb l’època preindustrial. Les emissions són Gt de CO₂ equivalent anuals. Procureu reduir la pressió sobre la biodiversitat i augmentar el benestar. Tots dos són índexs del model. Què ha canviat? Què no veiem? Qui ha pagat cada millora?",
        "El calentamiento se compara con la época preindustrial. Las emisiones son Gt de CO₂ equivalente anuales. Intentad reducir la presión sobre la biodiversidad y aumentar el bienestar. Ambos son índices del modelo. ¿Qué ha cambiado? ¿Qué no vemos? ¿Quién ha pagado cada mejora?",
    ],
]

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


def render(lang, press=False, bw=False):
    c = COPY[lang]
    extra = SUPPLEMENT[lang]
    i = ["en", "ca", "es"].index(lang)
    esc = html.escape

    def page(title, body):
        return f"<section><h2>{esc(title)}</h2>{body}</section>"

    def grid(items):
        return '<div class="grid">' + "".join(items) + "</div>"

    def paragraphs(items):
        return "".join(f"<p>{esc(t)}</p>" for t in items)

    def card(name, text, top="", bottom="", kind=""):
        return f'<article class="{kind}"><small>{esc(top)}</small><h3>{esc(name)}</h3><p>{esc(text)}</p><b>{esc(bottom)}</b></article>'

    story, rules, budget, keys, metrics = [x[i] for x in BRIEF]
    out = [
        page(
            c["title"],
            paragraphs(
                [
                    story,
                    c["intro"],
                    c["attendance"],
                    c["start"],
                    extra["practice"],
                    metrics,
                    c["copy"],
                    extra["counts"],
                ]
            )
            + '<div class="square">50 mm</div>',
        ),
        page(
            c["guide"],
            paragraphs(
                [
                    extra["schedule"],
                    c["round"],
                    rules,
                    c["vote"],
                    budget,
                    c["keep"],
                    keys,
                    c["summit"],
                    MANDATE[lang]["rules"],
                    extra["debrief_detail"],
                    c["debrief"],
                ]
            ),
        ),
    ]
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
                f'<small><span>#{x["id"]:02d}</span>{esc(x["theme"][i])}<span>{x["cost"]} PC</span></small>'
                f'<h3>{esc(x["name"][i])}</h3><p>{esc(x["text"][i])}</p>'
                f'<b>{x["delay"]} {esc(c["years"])}{esc(req)}</b></article>'
            )
        out.append(page(c["projects"] + f"    /    {offset//9+1}", grid(items)))
    terms = json.loads((HERE / "mandates.json").read_text())
    titles = {x["id"]: x["name"][i] for x in projects}

    def mandate(region):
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
            + f'<p>{esc(MANDATE[lang]["rules"])}</p>',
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
        out.append(page(c[group], grid(items)))
    out.append(
        page(
            extra["reference"],
            paragraphs(
                [
                    story,
                    extra["reference_text"],
                    metrics,
                    extra["schedule"],
                    rules,
                    budget,
                    keys,
                    c["summit"],
                    c["keep"],
                ]
            ),
        )
    )
    out.append(
        page(
            c["objective"], grid([card(c["objective"], c["prompt"], kind="write")] * 6)
        )
    )
    out.append(
        page(
            c["title"],
            grid(
                [
                    card(c[k], "", kind="marker")
                    for k in ("yes", "no", "agenda", "president", "representative")
                    for _ in range(5)
                ]
            ),
        )
    )
    out.append(
        page(
            extra["capital_token"],
            grid(
                [
                    card(str(v), "", kind="marker")
                    for v in (5, 10, 20, 50)
                    for _ in range(6)
                ]
            ),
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
