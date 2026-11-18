#!/usr/bin/env python3
"""
Supervisor messages for one participant session, to paste into Teams (ADR 0001).

    python messages.py [lang] [version] [seed]

The version (A or B) is the participant's counterbalancing group (ADR 0003): it
decides which set of cases each block hands out. Each call and difficulty has two
dossiers, set 1 (internal key ..._NI_...) and set 2 (..._I_...). Version A meets set
1 without interruptions and set 2 with them; version B, the other way round. The
same seed gives the same block order and the same shuffles in both versions.
"""
import json, os, random, re, sys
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

SET_LABELS = {"es": "juego", "gb": "set", "de": "Satz", "it": "set", "fr": "jeu"}

HEADER_LABELS = {
    "es": {"warmup": "WARMUP", "block": "BLOQUE", "enter": "Presiona Enter para continuar..."},
    "gb": {"warmup": "WARMUP", "block": "BLOCK", "enter": "Press Enter to continue..."},
    "de": {"warmup": "WARMUP", "block": "BLOCK", "enter": "Enter drucken zum Fortfahren..."},
    "it": {"warmup": "WARMUP", "block": "BLOCCO", "enter": "Premi Invio per continuare..."},
    "fr": {"warmup": "WARMUP", "block": "BLOC", "enter": "Appuyez sur Entree pour continuer..."},
}

LOG_HEADERS = {
    "es": {
        "seed": "Seed", "date": "Fecha", "lang": "Idioma", "version": "Version",
        "total": "Total mensajes", "messages": "MENSAJES",
        "fixed_order": "orden fijo", "random_order": "orden aleatorio",
        "repeat": "Para repetir la misma secuencia: python messages.py",
        "log_saved": "Log guardado en", "banner": "EXPERIMENTO TASKS",
        "instr": "Copia y pega cada mensaje en Teams. Presiona Enter para avanzar.",
    },
    "gb": {
        "seed": "Seed", "date": "Date", "lang": "Language", "version": "Version",
        "total": "Total messages", "messages": "MESSAGES",
        "fixed_order": "fixed order", "random_order": "random order",
        "repeat": "To repeat the same sequence: python messages.py",
        "log_saved": "Log saved to", "banner": "TASKS EXPERIMENT",
        "instr": "Copy and paste each message into Teams. Press Enter to advance.",
    },
    "de": {
        "seed": "Seed", "date": "Datum", "lang": "Sprache", "version": "Version",
        "total": "Nachrichten insgesamt", "messages": "NACHRICHTEN",
        "fixed_order": "feste Reihenfolge", "random_order": "zufallige Reihenfolge",
        "repeat": "Um dieselbe Reihenfolge zu wiederholen: python messages.py",
        "log_saved": "Log gespeichert unter", "banner": "TASKS EXPERIMENT",
        "instr": "Jede Nachricht in Teams kopieren. Enter zum Fortfahren.",
    },
    "it": {
        "seed": "Seed", "date": "Data", "lang": "Lingua", "version": "Versione",
        "total": "Totale messaggi", "messages": "MESSAGGI",
        "fixed_order": "ordine fisso", "random_order": "ordine casuale",
        "repeat": "Per ripetere la stessa sequenza: python messages.py",
        "log_saved": "Log salvato in", "banner": "ESPERIMENTO TASKS",
        "instr": "Copia e incolla ogni messaggio in Teams. Premi Invio per avanzare.",
    },
    "fr": {
        "seed": "Seed", "date": "Date", "lang": "Langue", "version": "Version",
        "total": "Total messages", "messages": "MESSAGES",
        "fixed_order": "ordre fixe", "random_order": "ordre aleatoire",
        "repeat": "Pour repeter la meme sequence : python messages.py",
        "log_saved": "Log enregistre dans", "banner": "EXPERIENCE TASKS",
        "instr": "Copiez chaque message dans Teams. Appuyez sur Entree pour avancer.",
    },
}

LOG_ORDER_TEMPLATES = {
    "es": {
        "warmup": "WARMUP: mensaje 1, mensaje 2 (orden fijo)",
        "block_random": "BLOQUE {blk} (juego {case_set}): {n} mensajes (orden aleatorio)",
        "block_fixed": "BLOQUE {blk} (juego {case_set}): {n} mensajes (orden fijo)",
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


def build_sequence(lang, version, seed=None, names=None):
    """
    The messages of a session: (block, case_set, text) for each one, in order. The
    block is the cell the participant lives ("E_I"); the case set, the dossiers that
    block hands out for this version (None in the warmup).
    """
    if version not in VERSIONS:
        raise ValueError(f"Invalid version {version!r}: expected A or B")
    if names is None:
        names = load_dossier_names()
    if seed is None:
        seed = random.randrange(2**32)
    rng = random.Random(seed)

    messages = []
    order_log = []
    tpl = LOG_ORDER_TEMPLATES[lang]

    w = MESSAGES[lang]["warmup"]
    messages.append(("WARMUP", None, w[0]))
    messages.append(("WARMUP", None, w[1]))
    order_log.append(tpl["warmup"])

    block_names = list(BLOCK_CONFIG.keys())
    rng.shuffle(block_names)

    for blk in block_names:
        difficulty, interruption = blk.split("_")
        case_set = case_set_for(interruption, version)
        dossier_names = names[(difficulty, case_set)]
        msgs = [m.format(**dossier_names) for m in MESSAGES[lang][interruption]]
        n = len(msgs)

        if BLOCK_CONFIG[blk]:
            rng.shuffle(msgs)
            order_log.append(tpl["block_random"].format(blk=blk, case_set=case_set, n=n))
        else:
            order_log.append(tpl["block_fixed"].format(blk=blk, case_set=case_set, n=n))

        for m in msgs:
            messages.append((blk, case_set, m))

    return messages, seed, order_log


def block_label(block, case_set, lang):
    if block == "WARMUP":
        return HEADER_LABELS[lang]["warmup"]
    return f"{HEADER_LABELS[lang]['block']}: {block} ({SET_LABELS[lang]} {case_set})"


def print_messages(messages, lang):
    labels = HEADER_LABELS[lang]
    total = len(messages)
    current_block = None

    for i, (block, case_set, text) in enumerate(messages, 1):
        if block != current_block:
            current_block = block
            print(f"\n=== {block_label(block, case_set, lang)} ===")

        print(f"\n[{i}/{total}] {text}")
        print(f"({labels['enter']})", end="")
        input()


def parse_args(argv):
    """[lang] [version] [seed], each optional, in that order."""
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
    return lang, version, seed


def main():
    lang, version, seed = parse_args(sys.argv[1:])
    if not lang:
        lang = prompt_lang()
    if not version:
        version = prompt_version()
    if seed is None:
        seed = int(datetime.now().timestamp() * 1000) % (2**32)

    log = LOG_HEADERS[lang]

    messages, used_seed, order_log = build_sequence(lang, version, seed)

    print(f"\n=== {log['banner']} \u2014 {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} ===")
    print(f"{log['lang']}: {VALID_LANGS[lang]} ({lang})")
    print(f"{log['version']}: {version}")
    print(f"{log['seed']}: {used_seed}")
    print(f"{log['total']}: {len(messages)}")
    print(f"\n{log['instr']}")

    print_messages(messages, lang)

    os.makedirs(LOGS_DIR, exist_ok=True)
    log_filename = f"session_{datetime.now().strftime('%Y-%m-%d_%H%M')}_{lang}_{version}.txt"
    log_path = os.path.join(LOGS_DIR, log_filename)
    with open(log_path, "w", encoding="utf-8") as f:
        f.write(f"{log['seed']}: {used_seed}\n")
        f.write(f"{log['version']}: {version}\n")
        f.write(f"{log['date']}: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"{log['lang']}: {VALID_LANGS[lang]} ({lang})\n")
        f.write(f"{log['total']}: {len(messages)}\n\n")
        for line in order_log:
            f.write(f"{line}\n")
        f.write(f"\n--- {log['messages']} ---\n\n")
        for i, (block, case_set, text) in enumerate(messages, 1):
            tag = block if case_set is None else f"{block} {SET_LABELS[lang]} {case_set}"
            f.write(f"[{i}] [{tag}] {text}\n")

    print(f"\n{log['log_saved']}: {log_path}")
    print(f"{log['repeat']} {lang} {version} {used_seed}")


if __name__ == "__main__":
    main()
