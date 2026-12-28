"""Facilitator and printing guides. The printable kit lives in print.py.

A section is (key, heading, blocks). A block is a paragraph (str), a bullet
list (list), numbered steps (("steps", [...])) or a table (("table", [rows])).
"Term: text" list items show the term in bold.
"""

import html
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONFIG = json.loads((HERE / "config.json").read_text())
LANGS = ("en", "ca", "es")

GUIDE = {
    "en": {
        "title": "Facilitator guide",
        "parts": ["Before you start", "Playing", "Understanding the results"],
        "print_link": "Printing guide and files",
        "print_note": "Need the cards and other paper materials?",
        "sections": [
            [
                (
                    "story",
                    "The situation",
                    [
                        "2027. The world is starting to move beyond capitalism. A world assembly has formed, and its main goal is to fight climate change, but the world has already warmed by 1.5 °C. We still depend on fossil fuels, industrial farming and unequal supply chains. You can change them. Who should carry the cost?",
                    ],
                ),
                (
                    "glance",
                    "At a glance",
                    [
                        [
                            "People: 12–30, in four or five regional tables.",
                            "Time: 150 minutes. Opening 30, five rounds of 18, final debate 30.",
                            "Story: 2027 to 2052. Each round covers five years.",
                            "You need: a laptop, a projector and the printed materials.",
                        ]
                    ],
                ),
                (
                    "tables",
                    "Tables and ministries",
                    [
                        "Each table is a region. Each person at the table runs a ministry. Use four balanced tables for 12–20 people and five for 21–30.",
                        [
                            "Three at a table: combine energy with industry and research, and environment with agriculture.",
                            "Four: combine energy with industry and research.",
                            "Five: one ministry each.",
                            "Six: split industry and research.",
                        ],
                        "Always keep social affairs covered. Rotate second ministries where practical.",
                    ],
                ),
                (
                    "opening",
                    "Opening · 30 minutes",
                    [
                        (
                            "steps",
                            [
                                "Show the introduction in the app. It covers the situation, regions, ministries, rounds and indicators. The story starts as the world begins to move beyond capitalism. Tell the group that nobody has to agree with it.",
                                "Assign regions and ministries.",
                                "Show one card and explain its cost, time and effects.",
                                "Start the session, then choose “Practise on a copy” in the app. Tables discuss, name a representative and vote on a small proposal. Enter one rejected plan too, so everyone sees what gets funded.",
                                "Restore the original session.",
                                "Give each person an objective card to fill in privately.",
                            ],
                        )
                    ],
                ),
            ],
            [
                (
                    "round",
                    "Each round · 18 minutes",
                    [
                        (
                            "table",
                            [
                                ["Reveal", "2 min", "Show the eight projects, or ten in rounds 4 and 5."],
                                ["Tables", "5 min", "Agree what you want and your conditions for a yes."],
                                ["Negotiation", "5 min", "Representatives negotiate one shared plan. They may consult their tables."],
                                ["Vote", "2 min", "Each table writes yes or no and its top three projects on paper, in order. Reveal all votes together."],
                                ["Resolution", "2 min", "Enter the votes, then the top three of the two agenda regions. If the plan fails, enter every region’s top three. Check the reserves."],
                                ["Results", "2 min", "See how the world has changed. Ask the three questions in “Reading the results”."],
                            ],
                        ),
                        "Change representatives each round so everyone serves before anyone repeats.",
                    ],
                ),
                (
                    "vote",
                    "Proposal and vote",
                    [
                        [
                            "The plan: the assembly controls production. The presidency drafts one plan.",
                            "Inside each table: simple majority. The representative breaks ties.",
                            "In the assembly: each region has one vote. More than half must say yes.",
                            "A 2–2 tie with four regions: the presiding region’s vote decides. If the facilitator presides, the plan fails.",
                            "Promises: non-binding.",
                        ],
                        "The app draws the order of the presidency. With five tables each region presides once. With four the facilitator presides in round one, then each region presides once.",
                    ],
                ),
                (
                    "before",
                    "Before each vote",
                    [
                        (
                            "steps",
                            [
                                "Each representative names one condition for voting yes.",
                                "The presidency makes one change to the plan, or explains why not.",
                                "Read aloud: “If this plan fails, we lose a quarter of the budget. The rest pays only for projects on your top-three lists that the regions choosing them can afford together.”",
                            ],
                        ),
                        "The first two steps fit within the five minutes of negotiation.",
                    ],
                ),
                (
                    "budget",
                    "Budget",
                    [
                        "Projects cost political capital (PC). World contentedness sets how much you receive each round.",
                        (
                            "table",
                            [
                                ["Contentedness", "Below 10", "10 to 19", "20 to 29", "30 or more"],
                                ["Budget", "130 PC", "140 PC", "150 PC", "160 PC"],
                            ],
                        ),
                        "Up to 20 unused PC carry over to the next round.",
                    ],
                ),
                (
                    "fail",
                    "If the plan is rejected",
                    [
                        "75% of the budget remains, split equally between regions. It goes towards projects on the regions’ priority lists.",
                        "First choices count first, then second and third. A project is funded once the regions that chose it can pay for it together. Most projects need two or more regions.",
                    ],
                ),
                (
                    "keep",
                    "Saving projects for later",
                    [
                        "Two regions can each save one project that was not funded. The app shows which two regions and suggests each one’s first choice that can be saved. They can pick another.",
                        "Saved projects take up places in the next round. A project cannot be saved twice. Nothing is saved after round five.",
                    ],
                ),
                (
                    "mandates",
                    "Regional mandates",
                    [
                        "Each region has public conditions for 2052 and a red line. A region fulfils its mandate if the world meets every condition in 2052 and none of its red-line projects was ever funded, even after a failed vote.",
                        [
                            "Red lines do not forbid a project. They show what a region would be giving up. Ask for something in return.",
                            "All five mandates can be fulfilled together, but it is difficult. Nobody wins alone.",
                            "With four tables everyone shares the Emerging Republics’ mandate.",
                        ],
                    ],
                ),
                (
                    "summit",
                    "Ministry summit · round three",
                    [
                        "People with the same ministry meet briefly across regions, within the normal round time. Anyone with two ministries joins their main one. Return to the tables with recommendations.",
                    ],
                ),
                (
                    "keys",
                    "Using the app",
                    [
                        [
                            "Introduction: use the arrow keys or a presenter remote to change slides. Press Esc to skip it. The Introduction button at the bottom of the page reopens it.",
                            "Choose projects: click them.",
                            "Vote: tick only the regions that said yes.",
                            "If the plan fails: click each region’s three projects in order. The app shows what is funded and who pays.",
                            "Reserves: the app selects them from the top three of the agenda regions. Click to change them.",
                            "Confirm: only after checking the reserves.",
                            "Results: after each vote the app shows the funded projects, how the world changed and what is still to come. To see a round again, open the decision history at the bottom of the page and use its Results button.",
                            "Timer: reset it each round.",
                            "Cards: the button at the top shows a QR code. It opens almosthalf.earth/cards, where players can look up every project on their phones. The table reference has the same code. Phones need an internet connection. To use the app without one, open it beforehand on the same computer and browser, wait a minute and reload it.",
                            *(["Share your game: after the last slide, you can send the decisions, results and comments to help improve the game. The QR code there lets players comment from their phones. Sending needs an internet connection."] if CONFIG["feedbackUrl"] else []),
                            "Practice or replay: restore the original session afterwards.",
                        ],
                        "Funded projects are permanent.",
                    ],
                ),
            ],
            [
                (
                    "metrics",
                    "What the indicators mean",
                    [
                        [
                            "Warming: temperature rise since preindustrial times. Lower is better.",
                            "Emissions: greenhouse gases per year, in Gt of CO₂ equivalent. Lower is better.",
                            "Biodiversity pressure: a model index of harm to nature. Lower is better.",
                            "Contentedness: a model index of how satisfied people are. Higher is better.",
                        ],
                        "Warnings appear when food, electricity or fuel runs short, and when land or water use passes 90%.",
                    ],
                ),
                (
                    "questions",
                    "Reading the results · three questions",
                    [
                        "After each round, ask the group:",
                        [
                            "What changed? Which indicators moved, and which decisions might explain it?",
                            "What do the numbers not show? They describe the whole world. They can hide inequality between regions, working conditions or conflict.",
                            "Who lost out? When an indicator improves, which people, regions or ecosystems carried the cost?",
                        ],
                    ],
                ),
                (
                    "debrief",
                    "Final debate · 30 minutes",
                    [
                        (
                            "table",
                            [
                                ["5 min", "Compare the final world with the world without intervention. The screen shows which projects changed each indicator most."],
                                ["5 min", "Open the personal objectives at the tables."],
                                ["10 min", "Discuss together. What did we sacrifice? What surprised us? Whose voices were heard? Which promises were broken, and why? If you cooled the planet artificially, which risks did the model leave out?"],
                                ["5 min", "Replay a disputed decision."],
                                ["5 min", "Show the last slide, which compares our world with Half-Earth Socialism. Is this a world we want to leave to future generations? What would you do with thirty more years?"],
                            ],
                        )
                    ],
                ),
                (
                    "rehearsal",
                    "Rehearsal · what to note",
                    [
                        "For each round, write down:",
                        [
                            "Votes: how each region voted, with one sentence on why.",
                            "First choices: whether each region’s first choice was in the plan.",
                            "Each region that voted no: ask “Did you expect to get your project anyway?”",
                            "Negotiation: whether time ran out, and whether the presidency’s change altered any vote.",
                        ],
                        "Keep the 75% rule for the rehearsal. If two or more plans fail and the regions that voted no expected to get their project anyway, try a lower share next time, for example 50%.",
                    ],
                ),
            ],
        ],
    },
    "ca": {
        "title": "Guia de facilitació",
        "parts": ["Abans de començar", "El joc", "Entendre els resultats"],
        "print_link": "Guia d’impressió i fitxers",
        "print_note": "Necessiteu les cartes i la resta de materials en paper?",
        "sections": [
            [
                (
                    "story",
                    "La situació",
                    [
                        "2027. El món comença a superar el capitalisme. S’ha format una assemblea mundial i el seu principal objectiu és combatre el canvi climàtic, però el món ja s’ha escalfat 1,5 °C. Encara depenem dels combustibles fòssils, de l’agricultura industrial i de cadenes de subministrament desiguals. Podeu canviar-ho. Qui n’hauria d’assumir el cost?",
                    ],
                ),
                (
                    "glance",
                    "En resum",
                    [
                        [
                            "Persones: de 12 a 30, en quatre o cinc taules regionals.",
                            "Temps: 150 minuts. Obertura de 30, cinc rondes de 18 i debat final de 30.",
                            "Història: del 2027 al 2052. Cada ronda són cinc anys.",
                            "Necessiteu: un ordinador portàtil, un projector i els materials impresos.",
                        ]
                    ],
                ),
                (
                    "tables",
                    "Taules i ministeris",
                    [
                        "Cada taula és una regió. Cada persona de la taula porta un ministeri. Feu quatre taules equilibrades per a 12–20 persones i cinc per a 21–30.",
                        [
                            "Tres per taula: combineu energia amb indústria i recerca, i medi ambient amb agricultura.",
                            "Quatre: combineu energia amb indústria i recerca.",
                            "Cinc: un ministeri per persona.",
                            "Sis: separeu indústria i recerca.",
                        ],
                        "Afers socials ha d’estar sempre cobert. Feu rotar els segons ministeris quan sigui possible.",
                    ],
                ),
                (
                    "opening",
                    "Obertura · 30 minuts",
                    [
                        (
                            "steps",
                            [
                                "Mostreu la introducció de l’aplicació. Presenta la situació, les regions, els ministeris, les rondes i els indicadors. La història arrenca quan el món comença a superar el capitalisme. Expliqueu al grup que no cal estar-hi d’acord.",
                                "Assigneu les regions i els ministeris.",
                                "Mostreu una carta i expliqueu-ne el cost, el temps i els efectes.",
                                "Comenceu la sessió i trieu «Practica amb una còpia» a l’aplicació. Les taules debaten, trien representant i voten una proposta petita. Introduïu també un pla rebutjat, perquè tothom vegi què es finança.",
                                "Recupereu la sessió original.",
                                "Doneu a cada persona una targeta d’objectiu perquè l’ompli en privat.",
                            ],
                        )
                    ],
                ),
            ],
            [
                (
                    "round",
                    "Cada ronda · 18 minuts",
                    [
                        (
                            "table",
                            [
                                ["Presentació", "2 min", "Mostreu els vuit projectes, o deu a les rondes 4 i 5."],
                                ["Taules", "5 min", "Acordeu què voleu i amb quines condicions votaríeu que sí."],
                                ["Negociació", "5 min", "Les persones representants negocien un sol pla comú. Poden consultar la seva taula."],
                                ["Votació", "2 min", "Cada taula escriu en un paper sí o no i els seus tres projectes prioritaris, en ordre. Mostreu tots els vots alhora."],
                                ["Resolució", "2 min", "Introduïu els vots i els tres projectes de les dues regions amb agenda. Si el pla es rebutja, introduïu els de totes les regions. Reviseu les reserves."],
                                ["Resultats", "2 min", "Mireu com ha quedat el món. Feu les tres preguntes de «Llegir els resultats»."],
                            ],
                        ),
                        "Canvieu de representant a cada ronda perquè tothom ho sigui abans de repetir.",
                    ],
                ),
                (
                    "vote",
                    "Proposta i votació",
                    [
                        [
                            "El pla: l’assemblea controla la producció. La presidència redacta un sol pla.",
                            "Dins de cada taula: majoria simple. Qui la representa desfà els empats.",
                            "A l’assemblea: cada regió té un vot. Cal que més de la meitat votin que sí.",
                            "Empat a dos amb quatre regions: decideix el vot de la regió que presideix. Si presideix la facilitació, el pla es rebutja.",
                            "Promeses: no són vinculants.",
                        ],
                        "L’aplicació sorteja l’ordre de la presidència. Amb cinc taules, cada regió presideix una vegada. Amb quatre, la facilitació presideix la primera ronda i després cada regió una vegada.",
                    ],
                ),
                (
                    "before",
                    "Abans de cada votació",
                    [
                        (
                            "steps",
                            [
                                "Cada representant diu una condició per votar que sí.",
                                "La presidència fa un canvi al pla o explica per què no el fa.",
                                "Llegiu en veu alta: «Si aquest pla es rebutja, perdem una quarta part del pressupost. La resta només paga projectes de les vostres llistes de tres que puguin pagar juntes les regions que els han triat.»",
                            ],
                        ),
                        "Els dos primers passos es fan dins dels cinc minuts de negociació.",
                    ],
                ),
                (
                    "budget",
                    "Pressupost",
                    [
                        "Els projectes costen capital polític (CP). La satisfacció del món determina quant en rebeu a cada ronda.",
                        (
                            "table",
                            [
                                ["Satisfacció", "Menys de 10", "De 10 a 19", "De 20 a 29", "30 o més"],
                                ["Pressupost", "130 CP", "140 CP", "150 CP", "160 CP"],
                            ],
                        ),
                        "Fins a 20 CP sobrants passen a la ronda següent.",
                    ],
                ),
                (
                    "fail",
                    "Si el pla es rebutja",
                    [
                        "Queda el 75% del pressupost, repartit a parts iguals entre les regions. Serveix per pagar projectes de les llistes de prioritats de les regions.",
                        "Primer compten les primeres opcions, després les segones i les terceres. Un projecte es finança quan les regions que l’han triat el poden pagar juntes. La majoria necessiten dues regions o més.",
                    ],
                ),
                (
                    "keep",
                    "Reservar projectes per a més endavant",
                    [
                        "Dues regions poden reservar cadascuna un projecte que no s’hagi finançat. L’aplicació mostra quines dues regions són i proposa la primera opció de cadascuna que es pugui reservar. En poden triar una altra.",
                        "Els projectes reservats ocupen lloc a la ronda següent. No es pot reservar cap projecte dos cops. Després de la cinquena ronda no se’n reserva cap.",
                    ],
                ),
                (
                    "mandates",
                    "Mandats regionals",
                    [
                        "Cada regió té unes condicions públiques per al 2052 i una línia vermella. Compleix el mandat si el 2052 el món assoleix totes les condicions i no s’ha finançat mai cap projecte de la seva línia vermella, tampoc després d’una votació fallida.",
                        [
                            "Les línies vermelles no prohibeixen cap projecte. Mostren a què renunciaria la regió. Demaneu alguna cosa a canvi.",
                            "Es poden complir tots cinc mandats alhora, però és difícil. Ningú no guanya sol.",
                            "Amb quatre taules, tothom comparteix el mandat de les Repúbliques Emergents.",
                        ],
                    ],
                ),
                (
                    "summit",
                    "Trobada de ministeris · tercera ronda",
                    [
                        "Les persones de regions diferents que porten el mateix ministeri es reuneixen breument, dins del temps normal de la ronda. Qui té dos ministeris va al principal. Després torneu a les taules amb recomanacions.",
                    ],
                ),
                (
                    "keys",
                    "Fer servir l’aplicació",
                    [
                        [
                            "Introducció: canvieu de diapositiva amb les fletxes o un comandament de presentacions. Premeu Esc per ometre-la. El botó Introducció, al peu de la pàgina, la torna a obrir.",
                            "Triar projectes: feu-hi clic.",
                            "Votar: marqueu només les regions que han votat que sí.",
                            "Si el pla es rebutja: feu clic als tres projectes de cada regió, en ordre. L’aplicació mostra què es finança i qui ho paga.",
                            "Reserves: l’aplicació les selecciona a partir dels tres projectes de les regions amb agenda. Feu-hi clic per canviar-les.",
                            "Confirmar: només després de revisar les reserves.",
                            "Resultats: després de cada votació, l’aplicació mostra els projectes finançats, com ha canviat el món i què encara ha d’arribar. Per tornar a veure una ronda, obriu l’historial, al peu de la pàgina, i feu servir el botó Resultats.",
                            "Temps: reinicieu-lo a cada ronda.",
                            "Cartes: el botó de dalt mostra un codi QR. Obre almosthalf.earth/cards, on es pot consultar cada projecte des del mòbil. La referència de taula porta el mateix codi. Els mòbils necessiten connexió a internet. Per fer servir l’aplicació sense connexió, obriu-la abans al mateix ordinador i navegador, espereu un minut i torneu-la a carregar.",
                            *(["Compartiu la partida: després de l’última pantalla, podeu enviar les decisions, els resultats i els comentaris per ajudar a millorar el joc. Amb el codi QR que hi surt, tothom pot comentar des del mòbil. Per enviar-ho cal connexió a internet."] if CONFIG["feedbackUrl"] else []),
                            "Pràctica o repetició: en acabar, recupereu la sessió original.",
                        ],
                        "Els projectes finançats són permanents.",
                    ],
                ),
            ],
            [
                (
                    "metrics",
                    "Què volen dir els indicadors",
                    [
                        [
                            "Escalfament: augment de la temperatura des de l’època preindustrial. Com més baix, millor.",
                            "Emissions: gasos d’efecte hivernacle per any, en Gt de CO₂ equivalent. Com més baixes, millor.",
                            "Pressió sobre la biodiversitat: índex del model sobre el dany a la natura. Com més baixa, millor.",
                            "Satisfacció: índex del model sobre com de satisfeta està la gent. Com més alta, millor.",
                        ],
                        "Apareixen avisos quan falten aliments, electricitat o combustible, i quan l’ús del sòl o de l’aigua supera el 90%.",
                    ],
                ),
                (
                    "questions",
                    "Llegir els resultats · tres preguntes",
                    [
                        "Després de cada ronda, pregunteu al grup:",
                        [
                            "Què ha canviat? Quins indicadors s’han mogut i quines decisions ho poden explicar?",
                            "Què no mostren els números? Descriuen el món sencer. Poden amagar desigualtats entre regions, condicions de treball o conflictes.",
                            "Qui hi ha sortit perdent? Quan un indicador millora, quines persones, regions o ecosistemes n’han assumit el cost?",
                        ],
                    ],
                ),
                (
                    "debrief",
                    "Debat final · 30 minuts",
                    [
                        (
                            "table",
                            [
                                ["5 min", "Compareu el món final amb el món sense intervenció. La pantalla mostra quins projectes han canviat més cada indicador."],
                                ["5 min", "Obriu els objectius personals a les taules."],
                                ["10 min", "Debateu en comú. Què hem sacrificat? Què ens ha sorprès? Quines veus s’han escoltat? Quines promeses s’han trencat i per què? Si heu refredat el planeta artificialment, quins riscos omet el model?"],
                                ["5 min", "Proveu una alternativa a una decisió controvertida."],
                                ["5 min", "Mostreu l’última pantalla, que compara el nostre món amb Half-Earth Socialism. És aquest el món que volem deixar a les generacions futures? Què faríeu amb trenta anys més?"],
                            ],
                        )
                    ],
                ),
                (
                    "rehearsal",
                    "Assaig · què cal anotar",
                    [
                        "A cada ronda, anoteu:",
                        [
                            "Vots: què ha votat cada regió, amb una frase que expliqui per què.",
                            "Primeres opcions: si la primera opció de cada regió era al pla.",
                            "Cada regió que ha votat que no: pregunteu «Esperàveu aconseguir el vostre projecte igualment?»",
                            "Negociació: si ha faltat temps i si el canvi de la presidència ha fet variar algun vot.",
                        ],
                        "Manteniu la regla del 75% durant l’assaig. Si es rebutgen dos plans o més i les regions que van votar «no» esperaven aconseguir el seu projecte igualment, proveu un percentatge més baix la propera vegada, per exemple el 50%.",
                    ],
                ),
            ],
        ],
    },
    "es": {
        "title": "Guía de facilitación",
        "parts": ["Antes de empezar", "El juego", "Entender los resultados"],
        "print_link": "Guía de impresión y archivos",
        "print_note": "¿Necesitáis las cartas y el resto de materiales en papel?",
        "sections": [
            [
                (
                    "story",
                    "La situación",
                    [
                        "2027. El mundo empieza a superar el capitalismo. Se ha formado una asamblea mundial y su principal objetivo es combatir el cambio climático, pero el mundo ya se ha calentado 1,5 °C. Aún dependemos de los combustibles fósiles, de la agricultura industrial y de cadenas de suministro desiguales. Podéis cambiarlo. ¿Quién debería asumir el coste?",
                    ],
                ),
                (
                    "glance",
                    "En resumen",
                    [
                        [
                            "Personas: de 12 a 30, en cuatro o cinco mesas regionales.",
                            "Tiempo: 150 minutos. Apertura de 30, cinco rondas de 18 y debate final de 30.",
                            "Historia: de 2027 a 2052. Cada ronda son cinco años.",
                            "Necesitáis: un ordenador portátil, un proyector y los materiales impresos.",
                        ]
                    ],
                ),
                (
                    "tables",
                    "Mesas y ministerios",
                    [
                        "Cada mesa es una región. Cada persona de la mesa lleva un ministerio. Formad cuatro mesas equilibradas para 12–20 personas y cinco para 21–30.",
                        [
                            "Tres por mesa: combinad energía con industria e investigación, y medio ambiente con agricultura.",
                            "Cuatro: combinad energía con industria e investigación.",
                            "Cinco: un ministerio por persona.",
                            "Seis: separad industria e investigación.",
                        ],
                        "Asuntos sociales debe estar siempre cubierto. Rotad los segundos ministerios cuando sea posible.",
                    ],
                ),
                (
                    "opening",
                    "Apertura · 30 minutos",
                    [
                        (
                            "steps",
                            [
                                "Mostrad la introducción de la aplicación. Presenta la situación, las regiones, los ministerios, las rondas y los indicadores. La historia arranca cuando el mundo empieza a superar el capitalismo. Explicad al grupo que no hace falta estar de acuerdo.",
                                "Asignad las regiones y los ministerios.",
                                "Mostrad una carta y explicad su coste, tiempo y efectos.",
                                "Empezad la sesión y elegid «Practicar con una copia» en la aplicación. Las mesas debaten, eligen representante y votan una propuesta pequeña. Introducid también un plan rechazado, para que todo el mundo vea qué se financia.",
                                "Recuperad la sesión original.",
                                "Dad a cada persona una tarjeta de objetivo para que la rellene en privado.",
                            ],
                        )
                    ],
                ),
            ],
            [
                (
                    "round",
                    "Cada ronda · 18 minutos",
                    [
                        (
                            "table",
                            [
                                ["Presentación", "2 min", "Mostrad los ocho proyectos, o diez en las rondas 4 y 5."],
                                ["Mesas", "5 min", "Acordad qué queréis y con qué condiciones votaríais que sí."],
                                ["Negociación", "5 min", "Las personas representantes negocian un solo plan común. Pueden consultar a su mesa."],
                                ["Votación", "2 min", "Cada mesa escribe en un papel sí o no y sus tres proyectos prioritarios, en orden. Mostrad todos los votos a la vez."],
                                ["Resolución", "2 min", "Introducid los votos y los tres proyectos de las dos regiones con agenda. Si el plan se rechaza, introducid los de todas las regiones. Revisad las reservas."],
                                ["Resultados", "2 min", "Mirad cómo ha quedado el mundo. Haced las tres preguntas de «Leer los resultados»."],
                            ],
                        ),
                        "Cambiad de representante en cada ronda para que todo el mundo lo sea antes de repetir.",
                    ],
                ),
                (
                    "vote",
                    "Propuesta y votación",
                    [
                        [
                            "El plan: la asamblea controla la producción. La presidencia redacta un solo plan.",
                            "Dentro de cada mesa: mayoría simple. Quien la representa desempata.",
                            "En la asamblea: cada región tiene un voto. Más de la mitad debe votar que sí.",
                            "Empate a dos con cuatro regiones: decide el voto de la región que preside. Si preside la facilitación, el plan se rechaza.",
                            "Promesas: no son vinculantes.",
                        ],
                        "La aplicación sortea el orden de la presidencia. Con cinco mesas, cada región preside una vez. Con cuatro, la facilitación preside la primera ronda y después cada región una vez.",
                    ],
                ),
                (
                    "before",
                    "Antes de cada votación",
                    [
                        (
                            "steps",
                            [
                                "Cada representante dice una condición para votar que sí.",
                                "La presidencia hace un cambio en el plan o explica por qué no lo hace.",
                                "Leed en voz alta: «Si este plan se rechaza, perdemos una cuarta parte del presupuesto. El resto solo paga proyectos de vuestras listas de tres que puedan pagar juntas las regiones que los han elegido.»",
                            ],
                        ),
                        "Los dos primeros pasos se hacen dentro de los cinco minutos de negociación.",
                    ],
                ),
                (
                    "budget",
                    "Presupuesto",
                    [
                        "Los proyectos cuestan capital político (CP). La satisfacción del mundo determina cuánto recibís en cada ronda.",
                        (
                            "table",
                            [
                                ["Satisfacción", "Menos de 10", "De 10 a 19", "De 20 a 29", "30 o más"],
                                ["Presupuesto", "130 CP", "140 CP", "150 CP", "160 CP"],
                            ],
                        ),
                        "Hasta 20 CP sobrantes pasan a la ronda siguiente.",
                    ],
                ),
                (
                    "fail",
                    "Si el plan se rechaza",
                    [
                        "Queda el 75% del presupuesto, repartido a partes iguales entre las regiones. Sirve para pagar proyectos de las listas de prioridades de las regiones.",
                        "Primero cuentan las primeras opciones, después las segundas y las terceras. Un proyecto se financia cuando las regiones que lo han elegido pueden pagarlo juntas. La mayoría necesitan dos regiones o más.",
                    ],
                ),
                (
                    "keep",
                    "Reservar proyectos para más adelante",
                    [
                        "Dos regiones pueden reservar cada una un proyecto que no se haya financiado. La aplicación muestra qué dos regiones son y propone la primera opción de cada una que se pueda reservar. Pueden elegir otra.",
                        "Los proyectos reservados ocupan sitio en la ronda siguiente. No se puede reservar ningún proyecto dos veces. Tras la quinta ronda no se reserva ninguno.",
                    ],
                ),
                (
                    "mandates",
                    "Mandatos regionales",
                    [
                        "Cada región tiene unas condiciones públicas para 2052 y una línea roja. Cumple su mandato si en 2052 el mundo alcanza todas las condiciones y nunca se ha financiado ningún proyecto de su línea roja, tampoco tras una votación fallida.",
                        [
                            "Las líneas rojas no prohíben ningún proyecto. Muestran a qué renunciaría la región. Pedid algo a cambio.",
                            "Se pueden cumplir los cinco mandatos a la vez, pero es difícil. Nadie gana en solitario.",
                            "Con cuatro mesas, todas comparten el mandato de las Repúblicas Emergentes.",
                        ],
                    ],
                ),
                (
                    "summit",
                    "Reunión de ministerios · tercera ronda",
                    [
                        "Las personas de distintas regiones que llevan el mismo ministerio se reúnen brevemente, dentro del tiempo normal de la ronda. Quien tenga dos ministerios va al principal. Después volved a las mesas con recomendaciones.",
                    ],
                ),
                (
                    "keys",
                    "Usar la aplicación",
                    [
                        [
                            "Introducción: cambiad de diapositiva con las flechas o un mando de presentaciones. Pulsad Esc para omitirla. El botón Introducción, al pie de la página, la vuelve a abrir.",
                            "Elegir proyectos: haced clic en ellos.",
                            "Votar: marcad solo las regiones que han votado que sí.",
                            "Si el plan se rechaza: haced clic en los tres proyectos de cada región, en orden. La aplicación muestra qué se financia y quién lo paga.",
                            "Reservas: la aplicación las selecciona a partir de los tres proyectos de las regiones con agenda. Haced clic para cambiarlas.",
                            "Confirmar: solo después de revisar las reservas.",
                            "Resultados: después de cada votación, la aplicación muestra los proyectos financiados, cómo ha cambiado el mundo y qué está todavía por llegar. Para volver a ver una ronda, abrid el historial, al pie de la página, y usad su botón Resultados.",
                            "Tiempo: reiniciadlo en cada ronda.",
                            "Cartas: el botón de arriba muestra un código QR. Abre almosthalf.earth/cards, donde se puede consultar cada proyecto desde el móvil. La referencia de mesa lleva el mismo código. Los móviles necesitan conexión a internet. Para usar la aplicación sin conexión, abridla antes en el mismo ordenador y navegador, esperad un minuto y volved a cargarla.",
                            *(["Compartid la partida: después de la última pantalla, podéis enviar las decisiones, los resultados y los comentarios para ayudar a mejorar el juego. Con el código QR que aparece ahí, cualquiera puede comentar desde el móvil. Para enviarlo hace falta conexión a internet."] if CONFIG["feedbackUrl"] else []),
                            "Práctica o repetición: al terminar, recuperad la sesión original.",
                        ],
                        "Los proyectos financiados son permanentes.",
                    ],
                ),
            ],
            [
                (
                    "metrics",
                    "Qué significan los indicadores",
                    [
                        [
                            "Calentamiento: aumento de la temperatura desde la época preindustrial. Cuanto más bajo, mejor.",
                            "Emisiones: gases de efecto invernadero al año, en Gt de CO₂ equivalente. Cuanto más bajas, mejor.",
                            "Presión sobre la biodiversidad: índice del modelo sobre el daño a la naturaleza. Cuanto más baja, mejor.",
                            "Satisfacción: índice del modelo sobre lo satisfecha que está la gente. Cuanto más alta, mejor.",
                        ],
                        "Aparecen avisos cuando faltan alimentos, electricidad o combustible, y cuando el uso del suelo o del agua supera el 90%.",
                    ],
                ),
                (
                    "questions",
                    "Leer los resultados · tres preguntas",
                    [
                        "Después de cada ronda, preguntad al grupo:",
                        [
                            "¿Qué ha cambiado? ¿Qué indicadores se han movido y qué decisiones pueden explicarlo?",
                            "¿Qué no muestran los números? Describen el mundo entero. Pueden ocultar desigualdades entre regiones, condiciones de trabajo o conflictos.",
                            "¿Quién ha salido perdiendo? Cuando un indicador mejora, ¿qué personas, regiones o ecosistemas han asumido el coste?",
                        ],
                    ],
                ),
                (
                    "debrief",
                    "Debate final · 30 minutos",
                    [
                        (
                            "table",
                            [
                                ["5 min", "Comparad el mundo final con el mundo sin intervención. La pantalla muestra qué proyectos han cambiado más cada indicador."],
                                ["5 min", "Abrid los objetivos personales en las mesas."],
                                ["10 min", "Debatid en común. ¿Qué hemos sacrificado? ¿Qué nos ha sorprendido? ¿Qué voces se han escuchado? ¿Qué promesas se han roto y por qué? Si habéis enfriado el planeta artificialmente, ¿qué riesgos omite el modelo?"],
                                ["5 min", "Probad una alternativa a una decisión controvertida."],
                                ["5 min", "Mostrad la última pantalla, que compara nuestro mundo con Half-Earth Socialism. ¿Es este el mundo que queremos dejar a las generaciones futuras? ¿Qué haríais con treinta años más?"],
                            ],
                        )
                    ],
                ),
                (
                    "rehearsal",
                    "Ensayo · qué hay que anotar",
                    [
                        "En cada ronda, anotad:",
                        [
                            "Votos: qué ha votado cada región, con una frase que explique por qué.",
                            "Primeras opciones: si la primera opción de cada región estaba en el plan.",
                            "Cada región que ha votado que no: preguntad «¿Esperabais conseguir vuestro proyecto igualmente?»",
                            "Negociación: si ha faltado tiempo y si el cambio de la presidencia ha hecho variar algún voto.",
                        ],
                        "Mantened la regla del 75% durante el ensayo. Si se rechazan dos planes o más y las regiones que votaron «no» esperaban conseguir su proyecto igualmente, probad un porcentaje más bajo la próxima vez, por ejemplo el 50%.",
                    ],
                ),
            ],
        ],
    },
}

# Page numbers follow the order in print.py. test_game.py checks them.
PRINTING = {
    "en": {
        "title": "Printing guide",
        "back": "Back to the facilitator guide",
        "files": "1. Choose a file",
        "file_list": [
            ("", "Colour", "For a home or office printer. A4."),
            ("-bw", "Black and white", "For a laser printer. Patterns replace colour. A4."),
            ("-press", "Print shop", "Colour, with backgrounds extended 3 mm past dotted trim lines. A4."),
        ],
        "sections": [
            (
                "scale",
                "2. Print a test page",
                [
                    "Print page 9 at 100% or “actual size”, never “fit to page”. The square on it must measure 50 mm. Then print the rest, on one side only.",
                ],
            ),
            (
                "copies",
                "3. Print the copies",
                [
                    (
                        "table",
                        [
                            ["Pages", "Material", "Copies"],
                            ["1–7", "55 project cards", "One set per table plus one for the assembly. Six sets for five tables, five for four."],
                            ["8", "Regions", "One per table"],
                            ["9", "Ministries", "One per table"],
                            ["10", "Table reference", "One per table"],
                            ["11", "Personal objectives", "One card per person. Six cards per sheet."],
                            ["12", "Name tags", "Three sheets"],
                        ],
                    ),
                ],
            ),
            (
                "cut",
                "4. Cut and sort",
                [
                    [
                        "Project cards: cut along the borders and sort each set by number.",
                        "Each table gets: its region’s six representative tags, one per round and a spare. Each round, whoever represents the region writes their name on one and wears it.",
                    ],
                ],
            ),
        ],
    },
    "ca": {
        "title": "Guia d’impressió",
        "back": "Torna a la guia de facilitació",
        "files": "1. Trieu un fitxer",
        "file_list": [
            ("", "Color", "Per a una impressora de casa o d’oficina. A4."),
            ("-bw", "Blanc i negre", "Per a una impressora làser. Les trames substitueixen el color. A4."),
            ("-press", "Copisteria o impremta", "En color, amb els fons ampliats 3 mm més enllà de les línies de tall puntejades. A4."),
        ],
        "sections": [
            (
                "scale",
                "2. Feu una pàgina de prova",
                [
                    "Imprimiu la pàgina 9 al 100% o a «mida real», mai amb «ajusta a la pàgina». El quadrat que hi surt ha de fer 50 mm. Després imprimiu la resta, a una sola cara.",
                ],
            ),
            (
                "copies",
                "3. Imprimiu les còpies",
                [
                    (
                        "table",
                        [
                            ["Pàgines", "Material", "Còpies"],
                            ["1–7", "55 cartes de projectes", "Un joc per taula i un per a l’assemblea. Sis jocs per a cinc taules, cinc per a quatre."],
                            ["8", "Regions", "Una per taula"],
                            ["9", "Ministeris", "Una per taula"],
                            ["10", "Referència de taula", "Una per taula"],
                            ["11", "Objectius personals", "Una targeta per persona. Sis targetes per full."],
                            ["12", "Etiquetes", "Tres fulls"],
                        ],
                    ),
                ],
            ),
            (
                "cut",
                "4. Retalleu i ordeneu",
                [
                    [
                        "Cartes de projectes: retalleu-les per les vores i ordeneu cada joc per número.",
                        "Cada taula rep: les sis etiquetes de representant de la seva regió, una per ronda i una de recanvi. A cada ronda, qui la representa n’omple una amb el seu nom i se la posa.",
                    ],
                ],
            ),
        ],
    },
    "es": {
        "title": "Guía de impresión",
        "back": "Volver a la guía de facilitación",
        "files": "1. Elegid un archivo",
        "file_list": [
            ("", "Color", "Para una impresora de casa o de oficina. A4."),
            ("-bw", "Blanco y negro", "Para una impresora láser. Las tramas sustituyen al color. A4."),
            ("-press", "Copistería o imprenta", "En color, con los fondos ampliados 3 mm más allá de las líneas de corte punteadas. A4."),
        ],
        "sections": [
            (
                "scale",
                "2. Haced una página de prueba",
                [
                    "Imprimid la página 9 al 100% o a «tamaño real», nunca con «ajustar a la página». El cuadrado que aparece debe medir 50 mm. Después imprimid el resto, a una sola cara.",
                ],
            ),
            (
                "copies",
                "3. Imprimid las copias",
                [
                    (
                        "table",
                        [
                            ["Páginas", "Material", "Copias"],
                            ["1–7", "55 cartas de proyectos", "Un juego por mesa y uno para la asamblea. Seis juegos para cinco mesas, cinco para cuatro."],
                            ["8", "Regiones", "Una por mesa"],
                            ["9", "Ministerios", "Una por mesa"],
                            ["10", "Referencia de mesa", "Una por mesa"],
                            ["11", "Objetivos personales", "Una tarjeta por persona. Seis tarjetas por hoja."],
                            ["12", "Etiquetas", "Tres hojas"],
                        ],
                    ),
                ],
            ),
            (
                "cut",
                "4. Recortad y ordenad",
                [
                    [
                        "Cartas de proyectos: recortadlas por los bordes y ordenad cada juego por número.",
                        "Cada mesa recibe: las seis etiquetas de representante de su región, una por ronda y una de repuesto. En cada ronda, quien la representa escribe su nombre en una y se la pone.",
                    ],
                ],
            ),
        ],
    },
}


def lead(text):
    """Bold the opening term or question of a list item."""
    ends = [text.find(mark) for mark in (": ", "? ") if mark in text]
    if not ends:
        return html.escape(text)
    end = min(ends) + 1
    return f"<strong>{html.escape(text[:end])}</strong>{html.escape(text[end:])}"


def block(content):
    if isinstance(content, str):
        return f"<p>{html.escape(content)}</p>"
    if isinstance(content, list):
        return "<ul>" + "".join(f"<li>{lead(t)}</li>" for t in content) + "</ul>"
    kind, items = content
    if kind == "steps":
        return "<ol>" + "".join(f"<li>{html.escape(t)}</li>" for t in items) + "</ol>"
    return (
        "<table>"
        + "".join(
            f'<tr><th scope="row">{html.escape(row[0])}</th>'
            + "".join(
                f"<td>{html.escape(t)}</td>".replace(" min<", "\u00a0min<")
                for t in row[1:]
            )
            + "</tr>"
            for row in items
        )
        + "</table>"
    )


def topic(section):
    key, heading, blocks = section
    return (
        f'<div class="topic" id="{key}"><h3>{html.escape(heading)}</h3>'
        + "".join(map(block, blocks))
        + "</div>"
    )


def topics(lang, *keys):
    """Selected facilitator sections, for the printed table reference."""
    by_key = {s[0]: s for part in GUIDE[lang]["sections"] for s in part}
    return "".join(topic(by_key[k]) for k in keys)


def document(lang, title, name, body):
    languages = " · ".join(
        f"<b>{label}</b>"
        if code == lang
        else f'<a href="{name}-{code}.html" lang="{code}">{label}</a>'
        for code, label in zip(LANGS, ("English", "Català", "Castellano"))
    )
    return (
        f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        f"<title>{html.escape(title)} · AlmostHalfEarth</title>"
        f'<style>{(HERE / "guide.css").read_text()}</style></head><body><main>'
        f'<nav class="languages">{languages}</nav>'
        f"<header><p>AlmostHalfEarth</p><h1>{html.escape(title)}</h1></header>"
        f"{body}</main></body></html>"
    )


def render_guide(lang):
    g = GUIDE[lang]
    shown = [
        [s for s in part if s[0] != "mandates" or CONFIG["regionalMandates"]]
        for part in g["sections"]
    ]
    contents = "".join(
        f"<li><strong>{html.escape(part)}</strong><ul>"
        + "".join(
            f'<li><a href="#{key}">{html.escape(heading)}</a></li>'
            for key, heading, _ in sections
        )
        + "</ul></li>"
        for part, sections in zip(g["parts"], shown)
    )
    link = (
        f'<p class="callout">{html.escape(g["print_note"])} '
        f'<a href="print/printing-{lang}.html">{html.escape(g["print_link"])}</a></p>'
    )
    parts = "".join(
        f"<section><h2>{html.escape(part)}</h2>{''.join(map(topic, sections))}</section>"
        for part, sections in zip(g["parts"], shown)
    )
    return document(
        lang, g["title"], "guide", f'<ul class="contents">{contents}</ul>{link}{parts}'
    )


def render_printing(lang, kit="pdf"):
    """`kit` is the extension of the kit files. The web version has no PDFs."""
    p = PRINTING[lang]
    kind = " (PDF)" if kit == "pdf" else ""
    files = "".join(
        f'<li><a href="kit-{lang}{suffix}.{kit}"><strong>{html.escape(name)}</strong>{kind}</a>'
        f"<br>{html.escape(text)}</li>"
        for suffix, name, text in p["file_list"]
    )
    return document(
        lang,
        p["title"],
        "printing",
        f'<p><a href="../guide-{lang}.html">← {html.escape(p["back"])}</a></p>'
        f'<section><div class="topic"><h3>{html.escape(p["files"])}</h3><ul class="files">{files}</ul></div>'
        + "".join(map(topic, p["sections"]))
        + "</section>",
    )


if __name__ == "__main__":
    out = Path(sys.argv[1])
    (out / "print").mkdir(parents=True, exist_ok=True)
    for lang in LANGS:
        (out / f"guide-{lang}.html").write_text(render_guide(lang))
        (out / "print" / f"printing-{lang}.html").write_text(render_printing(lang))
