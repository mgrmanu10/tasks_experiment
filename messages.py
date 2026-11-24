#!/usr/bin/env python3
"""
Supervisor messages for one participant session, to paste into Teams (ADR 0001).

    python messages.py [lang] [version] [seed] [--desde N]

The version (A or B) is the participant's counterbalancing group (ADR 0003): it
decides which set of cases each block hands out. Each call and difficulty has two
dossiers, set 1 (internal key ..._NI_...) and set 2 (..._I_...). Version A meets set
1 without interruptions and set 2 with them; version B, the other way round. The
same seed gives the same block order and the same shuffles in both versions.

It runs on the experimenter's computer and guides them message by message: when to
send it, what the participant should do after reading it, and the text, already on
the clipboard. Enter marks the message as sent, and the log in logs/ gets its line
with the time of this computer's clock at once. `--desde N` resumes a session at
message N with the same seed, in a new log.
"""
import json, os, random, re, sys
from collections import namedtuple
from datetime import datetime

BASE = os.path.dirname(os.path.abspath(__file__))
LOGS_DIR = os.path.join(BASE, "logs")
DOSSIERS_JSON = os.path.join(BASE, "arstotzka", "prisma", "seed", "seed_data", "dossiers.json")

VALID_LANGS = {
    "es": "Espanol",
    "gb": "English",
    "de": "Deutsch",
    "it": "Italiano",
    "fr": "Francais",
}

VERSIONS = ("A", "B")

# The four blocks, one per cell of the 2x2 the participant lives. True: the
# messages of the block go out shuffled (blocks without interruptions).
BLOCK_CONFIG = {
    "E_NI": True,
    "E_I": False,
    "D_NI": True,
    "D_I": False,
}

CALLS = {"1": "IntPhD", "2": "Prof", "3": "SpinOff"}

# The call each message of a block without interruptions asks for, by its place in
# MESSAGES[lang]["NI"].
NI_CALLS = ("IntPhD", "Prof", "SpinOff")

# The two warmup dossiers, in the order the warmup messages hand them out.
WARMUP_DOSSIERS = ("Exp 10-001 LibExt", "Exp 10-002 ConfFund")

# Wait between the NASA-TLX of a finished dossier and the next message that is not
# urgent, in the experimental blocks and between them. The experimenter times it.
WAIT_AFTER_NASA_TLX_S = 60

SET_LABELS = {"es": "set", "gb": "set", "de": "Satz", "it": "set", "fr": "jeu"}

HEADER_LABELS = {
    "es": {"warmup": "WARMUP", "block": "BLOQUE"},
    "gb": {"warmup": "WARMUP", "block": "BLOCK"},
    "de": {"warmup": "WARMUP", "block": "BLOCK"},
    "it": {"warmup": "WARMUP", "block": "BLOCCO"},
    "fr": {"warmup": "WARMUP", "block": "BLOC"},
}

LOG_HEADERS = {
    "es": {
        "seed": "Seed", "date": "Fecha", "lang": "Idioma", "version": "Version",
        "total": "Total mensajes", "messages": "MENSAJES",
        "fixed_order": "orden fijo", "random_order": "orden aleatorio",
        "repeat": "Para repetir la misma secuencia: python messages.py",
        "log_saved": "Log guardado en", "banner": "EXPERIMENTO TASKS",
        "instr": "Cada mensaje se copia solo: pegalo en Teams (Ctrl+V), envialo y pulsa Enter aqui.",
    },
    "gb": {
        "seed": "Seed", "date": "Date", "lang": "Language", "version": "Version",
        "total": "Total messages", "messages": "MESSAGES",
        "fixed_order": "fixed order", "random_order": "random order",
        "repeat": "To repeat the same sequence: python messages.py",
        "log_saved": "Log saved to", "banner": "TASKS EXPERIMENT",
        "instr": "Each message is copied for you: paste it in Teams (Ctrl+V), send it and press Enter here.",
    },
    "de": {
        "seed": "Seed", "date": "Datum", "lang": "Sprache", "version": "Version",
        "total": "Nachrichten insgesamt", "messages": "NACHRICHTEN",
        "fixed_order": "feste Reihenfolge", "random_order": "zufallige Reihenfolge",
        "repeat": "Um dieselbe Reihenfolge zu wiederholen: python messages.py",
        "log_saved": "Log gespeichert unter", "banner": "TASKS EXPERIMENT",
        "instr": "Jede Nachricht wird kopiert: in Teams einfuegen (Strg+V), senden und hier Enter druecken.",
    },
    "it": {
        "seed": "Seed", "date": "Data", "lang": "Lingua", "version": "Versione",
        "total": "Totale messaggi", "messages": "MESSAGGI",
        "fixed_order": "ordine fisso", "random_order": "ordine casuale",
        "repeat": "Per ripetere la stessa sequenza: python messages.py",
        "log_saved": "Log salvato in", "banner": "ESPERIMENTO TASKS",
        "instr": "Ogni messaggio viene copiato: incollalo in Teams (Ctrl+V), invialo e premi Invio qui.",
    },
    "fr": {
        "seed": "Seed", "date": "Date", "lang": "Langue", "version": "Version",
        "total": "Total messages", "messages": "MESSAGES",
        "fixed_order": "ordre fixe", "random_order": "ordre aleatoire",
        "repeat": "Pour repeter la meme sequence : python messages.py",
        "log_saved": "Log enregistre dans", "banner": "EXPERIENCE TASKS",
        "instr": "Chaque message est copie : collez-le dans Teams (Ctrl+V), envoyez-le et appuyez sur Entree ici.",
    },
}

LOG_ORDER_TEMPLATES = {
    "es": {
        "warmup": "WARMUP: mensaje 1, mensaje 2 (orden fijo)",
        "block_random": "BLOQUE {blk} (set {case_set}): {n} mensajes (orden aleatorio)",
        "block_fixed": "BLOQUE {blk} (set {case_set}): {n} mensajes (orden fijo)",
    },
    "gb": {
        "warmup": "WARMUP: message 1, message 2 (fixed order)",
        "block_random": "BLOCK {blk} (set {case_set}): {n} messages (random order)",
        "block_fixed": "BLOCK {blk} (set {case_set}): {n} messages (fixed order)",
    },
    "de": {
        "warmup": "WARMUP: Nachricht 1, Nachricht 2 (feste Reihenfolge)",
        "block_random": "BLOCK {blk} (Satz {case_set}): {n} Nachrichten (zufallige Reihenfolge)",
        "block_fixed": "BLOCK {blk} (Satz {case_set}): {n} Nachrichten (feste Reihenfolge)",
    },
    "it": {
        "warmup": "WARMUP: messaggio 1, messaggio 2 (ordine fisso)",
        "block_random": "BLOCCO {blk} (set {case_set}): {n} messaggi (ordine casuale)",
        "block_fixed": "BLOCCO {blk} (set {case_set}): {n} messaggi (ordine fisso)",
    },
    "fr": {
        "warmup": "WARMUP : message 1, message 2 (ordre fixe)",
        "block_random": "BLOC {blk} (jeu {case_set}) : {n} messages (ordre aleatoire)",
        "block_fixed": "BLOC {blk} (jeu {case_set}) : {n} messages (ordre fixe)",
    },
}

# What the experimenter reads for each message: when to send it and what the
# participant should do. Without accents, like the rest of the terminal.
GUIDE_LABELS = {
    "es": {
        "when": "CUANDO", "expect": "DEBE", "message": "MENSAJE", "urgent": "URGENTE",
        "when_tutorial": "cuando cierre el tutorial y este en la lista de expedientes",
        "when_nasa_tlx_now": "tras el NASA-TLX de {d}, sin espera fija",
        "when_nasa_tlx": "{s} s tras el NASA-TLX de {d}",
        "when_baseline": "cuando vuelva a la lista tras la linea base (2 min de acuario tras el NASA-TLX de {d})",
        "when_first_mark": "en la PRIMERA MARCA del caso 2 de {d}",
        "expect_open": "abrir {d}",
        "expect_switch": "dejar {a} en el caso 2 y abrir {b}",
        "expect_resume": "volver a {d} y terminarlo",
        "copied": "(copiado: Ctrl+V en Teams | Enter = enviado | c = copiar otra vez)",
        "not_copied": "(NO se ha podido copiar: copialo a mano | Enter = enviado | c = reintentar)",
        "copied_again": "Copiado otra vez.",
        "keys": "Enter = enviado, c = copiar otra vez.",
        "resumed": "Retomada desde el mensaje {n}",
        "resume": "Para retomar la sesion",
        "stopped": "Sesion detenida en el mensaje {n}, que no se ha marcado como enviado.",
        "start_out_of_range": "--desde {n}: la sesion tiene los mensajes 1 a {total}.",
    },
    "gb": {
        "when": "WHEN", "expect": "EXPECT", "message": "MESSAGE", "urgent": "URGENT",
        "when_tutorial": "when they close the tutorial and are on the dossier list",
        "when_nasa_tlx_now": "after the NASA-TLX of {d}, no fixed wait",
        "when_nasa_tlx": "{s} s after the NASA-TLX of {d}",
        "when_baseline": "when they are back on the list after the baseline (2 min of aquarium after the NASA-TLX of {d})",
        "when_first_mark": "at the FIRST MARK on case 2 of {d}",
        "expect_open": "open {d}",
        "expect_switch": "leave {a} on case 2 and open {b}",
        "expect_resume": "go back to {d} and finish it",
        "copied": "(copied: Ctrl+V in Teams | Enter = sent | c = copy again)",
        "not_copied": "(could NOT copy: copy it by hand | Enter = sent | c = retry)",
        "copied_again": "Copied again.",
        "keys": "Enter = sent, c = copy again.",
        "resumed": "Resumed from message {n}",
        "resume": "To resume the session",
        "stopped": "Session stopped at message {n}, which is not marked as sent.",
        "start_out_of_range": "--desde {n}: the session has messages 1 to {total}.",
    },
    "de": {
        "when": "WANN", "expect": "SOLL", "message": "NACHRICHT", "urgent": "DRINGEND",
        "when_tutorial": "wenn das Tutorial geschlossen ist und die Dossierliste zu sehen ist",
        "when_nasa_tlx_now": "nach dem NASA-TLX von {d}, ohne feste Wartezeit",
        "when_nasa_tlx": "{s} s nach dem NASA-TLX von {d}",
        "when_baseline": "wenn nach der Ruhephase wieder die Liste zu sehen ist (2 min Aquarium nach dem NASA-TLX von {d})",
        "when_first_mark": "bei der ERSTEN MARKIERUNG in Fall 2 von {d}",
        "expect_open": "{d} oeffnen",
        "expect_switch": "{a} in Fall 2 verlassen und {b} oeffnen",
        "expect_resume": "zu {d} zurueckkehren und es abschliessen",
        "copied": "(kopiert: Strg+V in Teams | Enter = gesendet | c = erneut kopieren)",
        "not_copied": "(konnte NICHT kopiert werden: von Hand kopieren | Enter = gesendet | c = erneut versuchen)",
        "copied_again": "Erneut kopiert.",
        "keys": "Enter = gesendet, c = erneut kopieren.",
        "resumed": "Fortgesetzt ab Nachricht {n}",
        "resume": "Um die Sitzung fortzusetzen",
        "stopped": "Sitzung bei Nachricht {n} angehalten; sie ist nicht als gesendet markiert.",
        "start_out_of_range": "--desde {n}: die Sitzung hat die Nachrichten 1 bis {total}.",
    },
    "it": {
        "when": "QUANDO", "expect": "DEVE", "message": "MESSAGGIO", "urgent": "URGENTE",
        "when_tutorial": "quando chiude il tutorial ed e nella lista delle pratiche",
        "when_nasa_tlx_now": "dopo il NASA-TLX di {d}, senza attesa fissa",
        "when_nasa_tlx": "{s} s dopo il NASA-TLX di {d}",
        "when_baseline": "quando torna alla lista dopo la linea di base (2 min di acquario dopo il NASA-TLX di {d})",
        "when_first_mark": "alla PRIMA MARCATURA nel caso 2 di {d}",
        "expect_open": "aprire {d}",
        "expect_switch": "lasciare {a} al caso 2 e aprire {b}",
        "expect_resume": "tornare a {d} e finirlo",
        "copied": "(copiato: Ctrl+V in Teams | Invio = inviato | c = copia di nuovo)",
        "not_copied": "(NON e stato possibile copiarlo: copialo a mano | Invio = inviato | c = riprova)",
        "copied_again": "Copiato di nuovo.",
        "keys": "Invio = inviato, c = copia di nuovo.",
        "resumed": "Ripresa dal messaggio {n}",
        "resume": "Per riprendere la sessione",
        "stopped": "Sessione fermata al messaggio {n}, che non e segnato come inviato.",
        "start_out_of_range": "--desde {n}: la sessione ha i messaggi da 1 a {total}.",
    },
    "fr": {
        "when": "QUAND", "expect": "DOIT", "message": "MESSAGE", "urgent": "URGENT",
        "when_tutorial": "quand il ferme le tutoriel et est sur la liste des dossiers",
        "when_nasa_tlx_now": "apres le NASA-TLX de {d}, sans attente fixe",
        "when_nasa_tlx": "{s} s apres le NASA-TLX de {d}",
        "when_baseline": "quand il revient a la liste apres la ligne de base (2 min d'aquarium apres le NASA-TLX de {d})",
        "when_first_mark": "au PREMIER MARQUAGE du cas 2 de {d}",
        "expect_open": "ouvrir {d}",
        "expect_switch": "laisser {a} au cas 2 et ouvrir {b}",
        "expect_resume": "revenir a {d} et le terminer",
        "copied": "(copie : Ctrl+V dans Teams | Entree = envoye | c = copier a nouveau)",
        "not_copied": "(copie IMPOSSIBLE : copiez-le a la main | Entree = envoye | c = reessayer)",
        "copied_again": "Copie a nouveau.",
        "keys": "Entree = envoye, c = copier a nouveau.",
        "resumed": "Reprise au message {n}",
        "resume": "Pour reprendre la session",
        "stopped": "Session arretee au message {n}, qui n'est pas marque comme envoye.",
        "start_out_of_range": "--desde {n} : la session a les messages 1 a {total}.",
    },
}

# What the supervisor writes. {IntPhD}, {Prof} and {SpinOff} take the name of the
# dossier of that call that the block hands out, read from the seed data, so the
# texts don't change when the names do.
MESSAGES = {
    "es": {
        "warmup": [
            "Por favor, tramita el Exp 10-001 LibExt. Gracias.",
            "Bien. Ahora haz el Exp 10-002 ConfFund.",
        ],
        # Without interruptions: one request per call, shuffled.
        "NI": [
            "Cuando puedas, échale un vistazo al {IntPhD}. Gracias.",
            "Hola, necesito que tramites el {Prof} cuando tengas un hueco.",
            "Hola, revisa el {SpinOff} cuando puedas, sin prisa.",
        ],
        # With interruptions: five nested messages, in this order. The Prof dossier
        # interrupts the IntPhD one, and the SpinOff dossier interrupts the Prof one.
        "I": [
            "Empieza con el {IntPhD} cuando puedas.",
            "Oye, necesito que dejes lo que estás haciendo. Es urgente: ponte ahora con el {Prof}.",
            "Perdona, otra urgencia. Deja el {Prof} y haz ya el {SpinOff}. Es prioritario.",
            "Vale, ya puedes volver al {Prof}. Termínalo.",
            "Ahora sí, retoma el {IntPhD} que empezaste y acábalo.",
        ],
    },
    "gb": {
        "warmup": [
            "Please process Exp 10-001 LibExt. Thanks.",
            "Good. Now do Exp 10-002 ConfFund.",
        ],
        # Without interruptions: one request per call, shuffled.
        "NI": [
            "When you can, take a look at {IntPhD}. Thanks.",
            "Hi, I need you to process {Prof} when you get a moment.",
            "Hi, check {SpinOff} when you can, no rush.",
        ],
        # With interruptions: five nested messages, in this order. The Prof dossier
        # interrupts the IntPhD one, and the SpinOff dossier interrupts the Prof one.
        "I": [
            "Start with {IntPhD} when you can.",
            "Hey, I need you to drop what you're doing. It's urgent: switch to {Prof} now.",
            "Sorry, another urgent one. Drop {Prof} and do {SpinOff} now. It's a priority.",
            "OK, you can go back to {Prof}. Finish it.",
            "Now, pick up {IntPhD} where you left off and finish it.",
        ],
    },
    "de": {
        "warmup": [
            "Bitte bearbeite Exp 10-001 LibExt. Danke.",
            "Gut. Jetzt mach Exp 10-002 ConfFund.",
        ],
        # Without interruptions: one request per call, shuffled.
        "NI": [
            "Wenn du kannst, schau dir {IntPhD} an. Danke.",
            "Hallo, bitte bearbeite {Prof}, wenn du Zeit hast.",
            "Hallo, schau dir {SpinOff} an, wenn du kannst, ohne Eile.",
        ],
        # With interruptions: five nested messages, in this order. The Prof dossier
        # interrupts the IntPhD one, and the SpinOff dossier interrupts the Prof one.
        "I": [
            "Fang mit {IntPhD} an, wenn du kannst.",
            "Hey, unterbrich bitte, woran du arbeitest. Es ist dringend: mach jetzt {Prof}.",
            "Sorry, noch eine Dringlichkeit. Leg {Prof} beiseite und mach jetzt {SpinOff}. Hat Prioritat.",
            "OK, mach weiter mit {Prof}. Mach es fertig.",
            "Jetzt nimm {IntPhD} wieder auf und mach es fertig.",
        ],
    },
    "it": {
        "warmup": [
            "Per favore, elabora Exp 10-001 LibExt. Grazie.",
            "Bene. Ora fai Exp 10-002 ConfFund.",
        ],
        # Without interruptions: one request per call, shuffled.
        "NI": [
            "Quando puoi, dai un'occhiata a {IntPhD}. Grazie.",
            "Ciao, ho bisogno che elabori {Prof} quando hai un attimo.",
            "Ciao, controlla {SpinOff} quando puoi, senza fretta.",
        ],
        # With interruptions: five nested messages, in this order. The Prof dossier
        # interrupts the IntPhD one, and the SpinOff dossier interrupts the Prof one.
        "I": [
            "Inizia con {IntPhD} quando puoi.",
            "Ehi, devi lasciare quello che stai facendo. E urgente: passa ora a {Prof}.",
            "Scusa, un'altra urgenza. Lascia {Prof} e fai subito {SpinOff}. E prioritario.",
            "OK, puoi tornare a {Prof}. Finiscilo.",
            "Ora riprendi {IntPhD} da dove avevi lasciato e finiscilo.",
        ],
    },
    "fr": {
        "warmup": [
            "Merci de traiter Exp 10-001 LibExt.",
            "Bien. Maintenant fais Exp 10-002 ConfFund.",
        ],
        # Without interruptions: one request per call, shuffled.
        "NI": [
            "Quand tu peux, jette un oeil a {IntPhD}. Merci.",
            "Salut, j'ai besoin que tu traites {Prof} quand tu as un moment.",
            "Salut, verifie {SpinOff} quand tu peux, sans urgence.",
        ],
        # With interruptions: five nested messages, in this order. The Prof dossier
        # interrupts the IntPhD one, and the SpinOff dossier interrupts the Prof one.
        "I": [
            "Commence par {IntPhD} quand tu peux.",
            "He, il faut que tu laisses ce que tu fais. C'est urgent : passe a {Prof} maintenant.",
            "Desole, encore une urgence. Laisse {Prof} et fais {SpinOff} tout de suite. C'est prioritaire.",
            "OK, tu peux revenir a {Prof}. Termine-le.",
            "Maintenant, reprends {IntPhD} la ou tu en etais et termine-le.",
        ],
    },
}


def case_set_for(interruption, version):
    """Set of cases a participant of `version` meets with `interruption` ("NI" or "I")."""
    if version not in VERSIONS:
        raise ValueError(f"Invalid version {version!r}: expected A or B")
    if interruption not in ("NI", "I"):
        raise ValueError(f"Invalid interruption {interruption!r}: expected NI or I")
    first_set_uninterrupted = version == "A"
    return 1 if (interruption == "NI") == first_set_uninterrupted else 2


def load_dossier_names(path=DOSSIERS_JSON):
    """
    Name the participant sees for each experimental dossier, from the seed data:
    {(difficulty, case_set): {"IntPhD": ..., "Prof": ..., "SpinOff": ...}}.
    """
    with open(path, encoding="utf-8") as f:
        dossiers = json.load(f)
    names = {}
    for d in dossiers:
        match = re.match(r"^([123])_([ED])_(NI|I)_", d["name"])
        if not match:
            continue
        call, difficulty, segment = match.groups()
        case_set = 1 if segment == "NI" else 2
        names.setdefault((difficulty, case_set), {})[CALLS[call]] = d["displayName"]
    expected = {(diff, s) for diff in "ED" for s in (1, 2)}
    if set(names) != expected or any(set(v) != set(CALLS.values()) for v in names.values()):
        raise ValueError(f"{path} does not hold the 12 experimental dossiers")
    return names


def prompt_lang():
    print("Idioma / Language / Sprache / Lingua / Langue:")
    for code, name in VALID_LANGS.items():
        print(f"  {code} = {name}")
    while True:
        choice = input("> ").strip().lower()
        if choice in VALID_LANGS:
            return choice
        print(f"  Codigo no valido. Opciones: {', '.join(VALID_LANGS.keys())}")


def prompt_version():
    print("Version del participante / Participant version (A, B):")
    while True:
        choice = input("> ").strip().upper()
        if choice in VERSIONS:
            return choice
        print("  A o B / A or B")


def _plan(lang, version, seed, names):
    """
    The messages of a session in order, each as (block, case_set, slot, text,
    dossier_names): `slot` is its place in MESSAGES[lang][...] (in a block without
    interruptions, the call it asks for), and `dossier_names` the names of the block's
    dossiers by call (None in the warmup). Also returns the seed and the order log.
    """
    if version not in VERSIONS:
        raise ValueError(f"Invalid version {version!r}: expected A or B")
    if names is None:
        names = load_dossier_names()
    if seed is None:
        seed = random.randrange(2**32)
    rng = random.Random(seed)

    plan = []
    order_log = []
    tpl = LOG_ORDER_TEMPLATES[lang]

    for slot, text in enumerate(MESSAGES[lang]["warmup"]):
        plan.append(("WARMUP", None, slot, text, None))
    order_log.append(tpl["warmup"])

    block_names = list(BLOCK_CONFIG.keys())
    rng.shuffle(block_names)

    for blk in block_names:
        difficulty, interruption = blk.split("_")
        case_set = case_set_for(interruption, version)
        dossier_names = names[(difficulty, case_set)]
        templates = MESSAGES[lang][interruption]
        # Shuffling the slots gives the permutation shuffling the texts gave: it depends
        # only on the length, so a seed keeps the sequence it gave before.
        slots = list(range(len(templates)))

        if BLOCK_CONFIG[blk]:
            rng.shuffle(slots)
            order_log.append(tpl["block_random"].format(blk=blk, case_set=case_set, n=len(slots)))
        else:
            order_log.append(tpl["block_fixed"].format(blk=blk, case_set=case_set, n=len(slots)))

        for slot in slots:
            plan.append((blk, case_set, slot, templates[slot].format(**dossier_names), dossier_names))

    return plan, seed, order_log


def build_sequence(lang, version, seed=None, names=None):
    """
    The messages of a session: (block, case_set, text) for each one, in order. The
    block is the cell the participant lives ("E_I"); the case set, the dossiers that
    block hands out for this version (None in the warmup).
    """
    plan, seed, order_log = _plan(lang, version, seed, names)
    return [(block, case_set, text) for block, case_set, _, text, _ in plan], seed, order_log


# A message, with what the experimenter needs to send it: whether it is urgent, when
# to send it and what the participant should do after reading it.
#   when:   ("tutorial",)              the participant closed the tutorial and is on the list
#           ("nasa_tlx", dossier, s)   s seconds after the NASA-TLX of dossier (0: no fixed wait)
#           ("baseline", dossier)      back on the list after the baseline that follows its NASA-TLX
#           ("first_mark", dossier)    the first rule mark on case 2 of dossier
#   expect: ("open", dossier) | ("switch", left, opened) | ("resume", dossier)
Step = namedtuple("Step", "number block case_set text urgent when expect")


def build_steps(lang, version, seed=None, names=None):
    """The messages of a session as Steps, in the order of build_sequence."""
    return _steps_of(_plan(lang, version, seed, names)[0])


def plan_session(lang, version, seed, names=None):
    """The Steps of a session and its order log, from one draw of the seed."""
    plan, _, order_log = _plan(lang, version, seed, names)
    return _steps_of(plan), order_log


def check_start(start, total, lang):
    """Raises ValueError when message `start` is not one of the `total` of the session."""
    if not 1 <= start <= total:
        raise ValueError(GUIDE_LABELS[lang]["start_out_of_range"].format(n=start, total=total))


def _steps_of(plan):
    steps = []
    # The dossier finished last: the next message that is not urgent waits for its NASA-TLX.
    last_finished = None

    def after_last_finished():
        if last_finished == WARMUP_DOSSIERS[-1]:
            return ("baseline", last_finished)
        return ("nasa_tlx", last_finished, WAIT_AFTER_NASA_TLX_S)

    for number, (block, case_set, slot, text, by_call) in enumerate(plan, 1):
        urgent = False
        if block == "WARMUP":
            dossier = WARMUP_DOSSIERS[slot]
            # No fixed wait in the warmup: the experimenter sends when the participant is ready.
            when = ("tutorial",) if slot == 0 else ("nasa_tlx", last_finished, 0)
            expect = ("open", dossier)
            last_finished = dossier
        elif block.endswith("_NI"):
            dossier = by_call[NI_CALLS[slot]]
            when, expect = after_last_finished(), ("open", dossier)
            last_finished = dossier
        else:
            intphd, prof, spinoff = (by_call[c] for c in NI_CALLS)
            # Prof interrupts IntPhD, SpinOff interrupts Prof; then back, last in first out.
            when, expect = [
                (after_last_finished(), ("open", intphd)),
                (("first_mark", intphd), ("switch", intphd, prof)),
                (("first_mark", prof), ("switch", prof, spinoff)),
                (("nasa_tlx", spinoff, WAIT_AFTER_NASA_TLX_S), ("resume", prof)),
                (("nasa_tlx", prof, WAIT_AFTER_NASA_TLX_S), ("resume", intphd)),
            ][slot]
            urgent = slot in (1, 2)
            if slot == 4:
                last_finished = intphd
        steps.append(Step(number, block, case_set, text, urgent, when, expect))
    return steps


def block_label(block, case_set, lang):
    if block == "WARMUP":
        return HEADER_LABELS[lang]["warmup"]
    return f"{HEADER_LABELS[lang]['block']}: {block} ({SET_LABELS[lang]} {case_set})"


def describe_when(step, lang):
    """When to send the message of `step`, in words."""
    kind, *args = step.when
    g = GUIDE_LABELS[lang]
    if kind == "tutorial":
        return g["when_tutorial"]
    if kind == "nasa_tlx":
        dossier, wait_s = args
        return g["when_nasa_tlx"].format(s=wait_s, d=dossier) if wait_s else g["when_nasa_tlx_now"].format(d=dossier)
    if kind == "baseline":
        return g["when_baseline"].format(d=args[0])
    if kind == "first_mark":
        return g["when_first_mark"].format(d=args[0])
    raise ValueError(f"Unknown moment {step.when!r}")


def describe_expect(step, lang):
    """What the participant should do after reading the message of `step`, in words."""
    kind, *args = step.expect
    g = GUIDE_LABELS[lang]
    if kind == "open":
        return g["expect_open"].format(d=args[0])
    if kind == "switch":
        return g["expect_switch"].format(a=args[0], b=args[1])
    if kind == "resume":
        return g["expect_resume"].format(d=args[0])
    raise ValueError(f"Unknown action {step.expect!r}")


def render_step(step, total, lang):
    """What the experimenter sees for a message."""
    g = GUIDE_LABELS[lang]
    urgent = f"   !!! {g['urgent']} !!!" if step.urgent else ""
    return "\n".join([
        f"\n[{step.number}/{total}] [{block_tag(step, lang)}]{urgent}",
        f"{g['when']:<9}{describe_when(step, lang)}",
        f"{g['expect']:<9}{describe_expect(step, lang)}",
        f"{g['message']:<9}{step.text}",
    ])


def resume_command(lang, version, seed, start="N"):
    return f"python messages.py {lang} {version} {seed} --desde {start}"


def log_header(lang, version, seed, order_log, total, started_at, start=1):
    """The head of the log of a session; the sent messages follow it, one line each."""
    log = LOG_HEADERS[lang]
    lines = [
        f"{log['seed']}: {seed}",
        f"{log['version']}: {version}",
        f"{log['date']}: {started_at.strftime('%Y-%m-%d %H:%M:%S')}",
        f"{log['lang']}: {VALID_LANGS[lang]} ({lang})",
        f"{log['total']}: {total}",
    ]
    if start > 1:
        lines.append(GUIDE_LABELS[lang]["resumed"].format(n=start))
    lines.append("")
    lines.extend(order_log)
    lines.append("")
    lines.append(f"--- {log['messages']} ---")
    lines.append("")
    return "\n".join(lines) + "\n"


def sent_line(step, lang, sent_at):
    """The log line of a message marked as sent, with the time of the experimenter's clock."""
    return f"[{step.number}] [{block_tag(step, lang)}] {sent_at.isoformat(timespec='milliseconds')} {step.text}\n"


def block_tag(step, lang):
    """The block of a message with its set ("E_I set 2"), or WARMUP."""
    return step.block if step.case_set is None else f"{step.block} {SET_LABELS[lang]} {step.case_set}"


def _now():
    """The local time, with its offset from UTC."""
    return datetime.now().astimezone()


def run_session(lang, version, seed, log, *, start=1, names=None,
                read_line=input, copy=None, now=_now, out=print):
    """
    Guides the experimenter through the messages of a session, from message `start`.

    Each message is shown with when to send it and what the participant should do,
    and copied to the clipboard. Enter marks it as sent: its line, with the time, goes
    to `log` at once, so a session stopped halfway keeps what was sent. "c" copies it
    again. Returns None once every message is sent, or the number of the message the
    session stopped at when the terminal is closed or interrupted.
    """
    if copy is None:
        copy = copy_to_clipboard
    steps, order_log = plan_session(lang, version, seed, names)
    total = len(steps)
    g = GUIDE_LABELS[lang]
    check_start(start, total, lang)

    log.write(log_header(lang, version, seed, order_log, total, now(), start))
    log.flush()

    current_block = None
    for step in steps[start - 1:]:
        if step.block != current_block:
            current_block = step.block
            out(f"\n=== {block_label(step.block, step.case_set, lang)} ===")
        out(render_step(step, total, lang))
        copied = copy(step.text)
        while True:
            try:
                key = read_line(f"{g['copied'] if copied else g['not_copied']} ").strip().lower()
            except (EOFError, KeyboardInterrupt):
                return step.number
            if key == "c":
                copied = copy(step.text)
                if copied:
                    out(g["copied_again"])
                continue
            if key == "":
                break
            out(g["keys"])
        log.write(sent_line(step, lang, now()))
        log.flush()
    return None


def _copy_on_windows(text):
    """
    Puts `text` on the clipboard as Unicode through the Windows API. clip.exe is not
    enough: with a byte order mark, the mark reaches Teams as an invisible character,
    and without one clip guesses the encoding and gets short texts wrong ("ñ" as "±").
    """
    import ctypes
    import time
    from ctypes import wintypes

    CF_UNICODETEXT, GMEM_MOVEABLE = 13, 0x0002
    user32 = ctypes.WinDLL("user32", use_last_error=True)
    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    user32.OpenClipboard.argtypes = [wintypes.HWND]
    user32.OpenClipboard.restype = wintypes.BOOL
    user32.EmptyClipboard.restype = wintypes.BOOL
    user32.SetClipboardData.argtypes = [wintypes.UINT, wintypes.HANDLE]
    user32.SetClipboardData.restype = wintypes.HANDLE
    user32.CloseClipboard.restype = wintypes.BOOL
    kernel32.GlobalAlloc.argtypes = [wintypes.UINT, ctypes.c_size_t]
    kernel32.GlobalAlloc.restype = wintypes.HGLOBAL
    kernel32.GlobalLock.argtypes = [wintypes.HGLOBAL]
    kernel32.GlobalLock.restype = wintypes.LPVOID
    kernel32.GlobalUnlock.argtypes = [wintypes.HGLOBAL]
    kernel32.GlobalFree.argtypes = [wintypes.HGLOBAL]

    data = text.encode("utf-16-le") + b"\x00\x00"
    # Another program may hold the clipboard for a moment.
    for _ in range(10):
        if user32.OpenClipboard(None):
            break
        time.sleep(0.05)
    else:
        return False
    try:
        if not user32.EmptyClipboard():
            return False
        handle = kernel32.GlobalAlloc(GMEM_MOVEABLE, len(data))
        if not handle:
            return False
        pointer = kernel32.GlobalLock(handle)
        if not pointer:
            kernel32.GlobalFree(handle)
            return False
        ctypes.memmove(pointer, data, len(data))
        kernel32.GlobalUnlock(handle)
        # Once set, the clipboard owns the memory; it is freed only if setting fails.
        if not user32.SetClipboardData(CF_UNICODETEXT, handle):
            kernel32.GlobalFree(handle)
            return False
        return True
    finally:
        user32.CloseClipboard()


def copy_to_clipboard(text):
    """Puts `text` on the clipboard; False when it could not."""
    import subprocess
    try:
        if sys.platform == "win32":
            return _copy_on_windows(text)
        if sys.platform == "darwin":
            subprocess.run(["pbcopy"], input=text.encode("utf-8"), check=True)
        else:
            try:
                subprocess.run(["wl-copy"], input=text.encode("utf-8"), check=True)
            except FileNotFoundError:
                subprocess.run(["xclip", "-selection", "clipboard"], input=text.encode("utf-8"), check=True)
        return True
    except (OSError, subprocess.CalledProcessError):
        return False


def _take_start(argv):
    """
    The message to resume at (`--desde N` or `--desde=N`, from 1) and the other
    arguments. Raises ValueError when N is missing or not a whole number from 1.
    """
    rest, start = [], None
    i = 0
    while i < len(argv):
        arg = argv[i]
        if arg == "--desde" or arg.startswith("--desde="):
            if arg == "--desde":
                i += 1
                value = argv[i] if i < len(argv) else ""
            else:
                value = arg.split("=", 1)[1]
            if not value.isdigit() or int(value) < 1:
                raise ValueError(f"--desde necesita el numero de un mensaje / --desde needs a message number: {value!r}")
            start = int(value)
        else:
            rest.append(arg)
        i += 1
    return start, rest


def parse_args(argv):
    """
    [lang] [version] [seed], each optional, in that order, and `--desde N` anywhere:
    (lang, version, seed, start). Resuming needs the seed, or the sequence would be
    another one: ValueError without it.
    """
    start, argv = _take_start(argv)
    lang = version = seed = None
    args = [a for a in argv if not a.startswith("-")]
    if args and args[0].lower() in VALID_LANGS:
        lang = args.pop(0).lower()
    elif args and args[0].upper() not in VERSIONS and not args[0].isdigit():
        print(f"Codigo de idioma '{args.pop(0)}' no reconocido.")
    if args and args[0].upper() in VERSIONS:
        version = args.pop(0).upper()
    if args:
        try:
            seed = int(args[0])
        except ValueError:
            print(f"Seed invalido '{args[0]}', usando aleatorio.")
    if start is not None and seed is None:
        raise ValueError("--desde necesita la semilla de la sesion / --desde needs the seed of the session")
    return lang, version, seed, start


def main():
    try:
        lang, version, seed, start = parse_args(sys.argv[1:])
    except ValueError as err:
        print(err)
        sys.exit(2)
    if not lang:
        lang = prompt_lang()
    if not version:
        version = prompt_version()
    if seed is None:
        seed = int(datetime.now().timestamp() * 1000) % (2**32)
    start = start or 1

    log = LOG_HEADERS[lang]
    g = GUIDE_LABELS[lang]
    steps, order_log = plan_session(lang, version, seed)
    total = len(steps)
    try:
        check_start(start, total, lang)
    except ValueError as err:
        print(err)
        sys.exit(2)

    print(f"\n=== {log['banner']} \u2014 {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} ===")
    print(f"{log['lang']}: {VALID_LANGS[lang]} ({lang})")
    print(f"\n    >>> {log['version'].upper()}: {version} <<<\n")
    print(f"{log['seed']}: {seed}")
    print(f"{log['total']}: {total}")
    print()
    for line in order_log:
        print(f"    >>> {line}")
    if start > 1:
        print(g["resumed"].format(n=start))
    print(f"\n{g['resume']}: {resume_command(lang, version, seed)}")
    print(f"\n{log['instr']}")

    os.makedirs(LOGS_DIR, exist_ok=True)
    # To the second, so a session resumed in the same minute does not overwrite the log.
    log_filename = f"session_{datetime.now().strftime('%Y-%m-%d_%H%M%S')}_{lang}_{version}.txt"
    log_path = os.path.join(LOGS_DIR, log_filename)
    with open(log_path, "w", encoding="utf-8") as f:
        stopped_at = run_session(lang, version, seed, f, start=start)

    print(f"\n{log['log_saved']}: {log_path}")
    if stopped_at is not None:
        print(g["stopped"].format(n=stopped_at))
        print(f"{g['resume']}: {resume_command(lang, version, seed, stopped_at)}")
    else:
        print(f"{log['repeat']} {lang} {version} {seed}")


if __name__ == "__main__":
    main()
