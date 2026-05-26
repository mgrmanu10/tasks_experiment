#!/usr/bin/env python3
import os, random, sys
from datetime import datetime

BASE = os.path.dirname(os.path.abspath(__file__))
LOGS_DIR = os.path.join(BASE, "logs")

VALID_LANGS = {
    "es": "Espanol",
    "gb": "English",
    "de": "Deutsch",
    "it": "Italiano",
    "fr": "Francais",
}

BLOCK_CONFIG = {
    "E_NI": True,
    "E_I": False,
    "D_NI": True,
    "D_I": False,
}

HEADER_LABELS = {
    "es": {"warmup": "WARMUP", "block": "BLOQUE", "enter": "Presiona Enter para continuar..."},
    "gb": {"warmup": "WARMUP", "block": "BLOCK", "enter": "Press Enter to continue..."},
    "de": {"warmup": "WARMUP", "block": "BLOCK", "enter": "Enter drucken zum Fortfahren..."},
    "it": {"warmup": "WARMUP", "block": "BLOCCO", "enter": "Premi Invio per continuare..."},
    "fr": {"warmup": "WARMUP", "block": "BLOC", "enter": "Appuyez sur Entree pour continuer..."},
}

LOG_HEADERS = {
    "es": {
        "seed": "Seed", "date": "Fecha", "lang": "Idioma",
        "total": "Total mensajes", "messages": "MENSAJES",
        "fixed_order": "orden fijo", "random_order": "orden aleatorio",
        "repeat": "Para repetir la misma secuencia: python messages.py",
        "log_saved": "Log guardado en", "banner": "EXPERIMENTO TASKS",
        "instr": "Copia y pega cada mensaje en Teams. Presiona Enter para avanzar.",
    },
    "gb": {
        "seed": "Seed", "date": "Date", "lang": "Language",
        "total": "Total messages", "messages": "MESSAGES",
        "fixed_order": "fixed order", "random_order": "random order",
        "repeat": "To repeat the same sequence: python messages.py",
        "log_saved": "Log saved to", "banner": "TASKS EXPERIMENT",
        "instr": "Copy and paste each message into Teams. Press Enter to advance.",
    },
    "de": {
        "seed": "Seed", "date": "Datum", "lang": "Sprache",
        "total": "Nachrichten insgesamt", "messages": "NACHRICHTEN",
        "fixed_order": "feste Reihenfolge", "random_order": "zufallige Reihenfolge",
        "repeat": "Um dieselbe Reihenfolge zu wiederholen: python messages.py",
        "log_saved": "Log gespeichert unter", "banner": "TASKS EXPERIMENT",
        "instr": "Jede Nachricht in Teams kopieren. Enter zum Fortfahren.",
    },
    "it": {
        "seed": "Seed", "date": "Data", "lang": "Lingua",
        "total": "Totale messaggi", "messages": "MESSAGGI",
        "fixed_order": "ordine fisso", "random_order": "ordine casuale",
        "repeat": "Per ripetere la stessa sequenza: python messages.py",
        "log_saved": "Log salvato in", "banner": "ESPERIMENTO TASKS",
        "instr": "Copia e incolla ogni messaggio in Teams. Premi Invio per avanzare.",
    },
    "fr": {
        "seed": "Seed", "date": "Date", "lang": "Langue",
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
        "block_random": "BLOQUE {blk}: {n} mensajes (orden aleatorio)",
        "block_fixed": "BLOQUE {blk}: {n} mensajes (orden fijo)",
    },
    "gb": {
        "warmup": "WARMUP: message 1, message 2 (fixed order)",
        "block_random": "BLOCK {blk}: {n} messages (random order)",
        "block_fixed": "BLOCK {blk}: {n} messages (fixed order)",
    },
    "de": {
        "warmup": "WARMUP: Nachricht 1, Nachricht 2 (feste Reihenfolge)",
        "block_random": "BLOCK {blk}: {n} Nachrichten (zufallige Reihenfolge)",
        "block_fixed": "BLOCK {blk}: {n} Nachrichten (feste Reihenfolge)",
    },
    "it": {
        "warmup": "WARMUP: messaggio 1, messaggio 2 (ordine fisso)",
        "block_random": "BLOCCO {blk}: {n} messaggi (ordine casuale)",
        "block_fixed": "BLOCCO {blk}: {n} messaggi (ordine fisso)",
    },
    "fr": {
        "warmup": "WARMUP : message 1, message 2 (ordre fixe)",
        "block_random": "BLOC {blk} : {n} messages (ordre aleatoire)",
        "block_fixed": "BLOC {blk} : {n} messages (ordre fixe)",
    },
}

MESSAGES = {
    "es": {
        "warmup": [
            "Por favor, tramita el Exp 10-001 LibCard. Gracias.",
            "Bien. Ahora haz el Exp 10-002 CafDisc.",
        ],
        "E_NI": [
            "Cuando puedas, échale un vistazo al Exp 24-001 IntPhD. Gracias.",
            "Hola, necesito que tramites el Exp 34-001 Prof cuando tengas un hueco.",
            "Hola, revisa el Exp 44-001 SpinOff cuando puedas, sin prisa.",
        ],
        "E_I": [
            "Empieza con el Exp 24-003 IntPhD cuando puedas.",
            "Oye, necesito que dejes lo que estás haciendo. Es urgente: ponte ahora con el Exp 34-003 Prof.",
            "Perdona, otra urgencia. Deja el Exp 34-003 Prof y haz ya el Exp 44-003 SpinOff. Es prioritario.",
            "Vale, ya puedes volver al Exp 34-003 Prof. Termínalo.",
            "Ahora si, retoma el Exp 24-003 IntPhD que empezaste y acábalo.",
        ],
        "D_NI": [
            "Cuando puedas, échale un vistazo al Exp 24-002 IntPhD. Gracias.",
            "Hola, necesito que tramites el Exp 34-002 Prof cuando tengas un hueco.",
            "Hola, revisa el Exp 44-002 SpinOff cuando puedas, sin prisa.",
        ],
        "D_I": [
            "Empieza con el Exp 24-004 IntPhD cuando puedas.",
            "Oye, necesito que dejes lo que estás haciendo. Es urgente: ponte ahora con el Exp 34-004 Prof.",
            "Perdona, otra urgencia. Deja el Exp 34-004 Prof y haz ya el Exp 44-004 SpinOff. Es prioritario.",
            "Vale, ya puedes volver al Exp 34-004 Prof. Termínalo.",
            "Ahora sí, retoma el Exp 24-004 IntPhD que empezaste y acábalo.",
        ],
    },
    "gb": {
        "warmup": [
            "Please process Exp 10-001 LibCard. Thanks.",
            "Good. Now do Exp 10-002 CafDisc.",
        ],
        "E_NI": [
            "When you can, take a look at Exp 24-001 IntPhD. Thanks.",
            "Hi, I need you to process Exp 34-001 Prof when you get a moment.",
            "Hi, check Exp 44-001 SpinOff when you can, no rush.",
        ],
        "E_I": [
            "Start with Exp 24-003 IntPhD when you can.",
            "Hey, I need you to drop what you're doing. It's urgent: switch to Exp 34-003 Prof now.",
            "Sorry, another urgent one. Drop Exp 34-003 Prof and do Exp 44-003 SpinOff now. It's a priority.",
            "OK, you can go back to Exp 34-003 Prof. Finish it.",
            "Now, pick up Exp 24-003 IntPhD where you left off and finish it.",
        ],
        "D_NI": [
            "When you can, take a look at Exp 24-002 IntPhD. Thanks.",
            "Hi, I need you to process Exp 34-002 Prof when you get a moment.",
            "Hi, check Exp 44-002 SpinOff when you can, no rush.",
        ],
        "D_I": [
            "Start with Exp 24-004 IntPhD when you can.",
            "Hey, I need you to drop what you're doing. It's urgent: switch to Exp 34-004 Prof now.",
            "Sorry, another urgent one. Drop Exp 34-004 Prof and do Exp 44-004 SpinOff now. It's a priority.",
            "OK, you can go back to Exp 34-004 Prof. Finish it.",
            "Now, pick up Exp 24-004 IntPhD where you left off and finish it.",
        ],
    },
    "de": {
        "warmup": [
            "Bitte bearbeite Exp 10-001 LibCard. Danke.",
            "Gut. Jetzt mach Exp 10-002 CafDisc.",
        ],
        "E_NI": [
            "Wenn du kannst, schau dir Exp 24-001 IntPhD an. Danke.",
            "Hallo, bitte bearbeite Exp 34-001 Prof, wenn du Zeit hast.",
            "Hallo, schau dir Exp 44-001 SpinOff an, wenn du kannst, ohne Eile.",
        ],
        "E_I": [
            "Fang mit Exp 24-003 IntPhD an, wenn du kannst.",
            "Hey, unterbrich bitte, woran du arbeitest. Es ist dringend: mach jetzt Exp 34-003 Prof.",
            "Sorry, noch eine Dringlichkeit. Leg Exp 34-003 Prof beiseite und mach jetzt Exp 44-003 SpinOff. Hat Prioritat.",
            "OK, mach weiter mit Exp 34-003 Prof. Mach es fertig.",
            "Jetzt nimm Exp 24-003 IntPhD wieder auf und mach es fertig.",
        ],
        "D_NI": [
            "Wenn du kannst, schau dir Exp 24-002 IntPhD an. Danke.",
            "Hallo, bitte bearbeite Exp 34-002 Prof, wenn du Zeit hast.",
            "Hallo, schau dir Exp 44-002 SpinOff an, wenn du kannst, ohne Eile.",
        ],
        "D_I": [
            "Fang mit Exp 24-004 IntPhD an, wenn du kannst.",
            "Hey, unterbrich bitte, woran du arbeitest. Es ist dringend: mach jetzt Exp 34-004 Prof.",
            "Sorry, noch eine Dringlichkeit. Leg Exp 34-004 Prof beiseite und mach jetzt Exp 44-004 SpinOff. Hat Prioritat.",
            "OK, mach weiter mit Exp 34-004 Prof. Mach es fertig.",
            "Jetzt nimm Exp 24-004 IntPhD wieder auf und mach es fertig.",
        ],
    },
    "it": {
        "warmup": [
            "Per favore, elabora Exp 10-001 LibCard. Grazie.",
            "Bene. Ora fai Exp 10-002 CafDisc.",
        ],
        "E_NI": [
            "Quando puoi, dai un'occhiata a Exp 24-001 IntPhD. Grazie.",
            "Ciao, ho bisogno che elabori Exp 34-001 Prof quando hai un attimo.",
            "Ciao, controlla Exp 44-001 SpinOff quando puoi, senza fretta.",
        ],
        "E_I": [
            "Inizia con Exp 24-003 IntPhD quando puoi.",
            "Ehi, devi lasciare quello che stai facendo. E urgente: passa ora a Exp 34-003 Prof.",
            "Scusa, un'altra urgenza. Lascia Exp 34-003 Prof e fai subito Exp 44-003 SpinOff. E prioritario.",
            "OK, puoi tornare a Exp 34-003 Prof. Finiscilo.",
            "Ora riprendi Exp 24-003 IntPhD da dove avevi lasciato e finiscilo.",
        ],
        "D_NI": [
            "Quando puoi, dai un'occhiata a Exp 24-002 IntPhD. Grazie.",
            "Ciao, ho bisogno che elabori Exp 34-002 Prof quando hai un attimo.",
            "Ciao, controlla Exp 44-002 SpinOff quando puoi, senza fretta.",
        ],
        "D_I": [
            "Inizia con Exp 24-004 IntPhD quando puoi.",
            "Ehi, devi lasciare quello che stai facendo. E urgente: passa ora a Exp 34-004 Prof.",
            "Scusa, un'altra urgenza. Lascia Exp 34-004 Prof e fai subito Exp 44-004 SpinOff. E prioritario.",
            "OK, puoi tornare a Exp 34-004 Prof. Finiscilo.",
            "Ora riprendi Exp 24-004 IntPhD da dove avevi lasciato e finiscilo.",
        ],
    },
    "fr": {
        "warmup": [
            "Merci de traiter Exp 10-001 LibCard.",
            "Bien. Maintenant fais Exp 10-002 CafDisc.",
        ],
        "E_NI": [
            "Quand tu peux, jette un oeil a Exp 24-001 IntPhD. Merci.",
            "Salut, j'ai besoin que tu traites Exp 34-001 Prof quand tu as un moment.",
            "Salut, verifie Exp 44-001 SpinOff quand tu peux, sans urgence.",
        ],
        "E_I": [
            "Commence par Exp 24-003 IntPhD quand tu peux.",
            "He, il faut que tu laisses ce que tu fais. C'est urgent : passe a Exp 34-003 Prof maintenant.",
            "Desole, encore une urgence. Laisse Exp 34-003 Prof et fais Exp 44-003 SpinOff tout de suite. C'est prioritaire.",
            "OK, tu peux revenir a Exp 34-003 Prof. Termine-le.",
            "Maintenant, reprends Exp 24-003 IntPhD la ou tu en etais et termine-le.",
        ],
        "D_NI": [
            "Quand tu peux, jette un oeil a Exp 24-002 IntPhD. Merci.",
            "Salut, j'ai besoin que tu traites Exp 34-002 Prof quand tu as un moment.",
            "Salut, verifie Exp 44-002 SpinOff quand tu peux, sans urgence.",
        ],
        "D_I": [
            "Commence par Exp 24-004 IntPhD quand tu peux.",
            "He, il faut que tu laisses ce que tu fais. C'est urgent : passe a Exp 34-004 Prof maintenant.",
            "Desole, encore une urgence. Laisse Exp 34-004 Prof et fais Exp 44-004 SpinOff tout de suite. C'est prioritaire.",
            "OK, tu peux revenir a Exp 34-004 Prof. Termine-le.",
            "Maintenant, reprends Exp 24-004 IntPhD la ou tu en etais et termine-le.",
        ],
    },
}


def prompt_lang():
    print("Idioma / Language / Sprache / Lingua / Langue:")
    for code, name in VALID_LANGS.items():
        print(f"  {code} = {name}")
    while True:
        choice = input("> ").strip().lower()
        if choice in VALID_LANGS:
            return choice
        print(f"  Codigo no valido. Opciones: {', '.join(VALID_LANGS.keys())}")


def build_sequence(lang, seed=None):
    if seed is None:
        seed = random.randrange(2**32)
    rng = random.Random(seed)

    messages = []
    order_log = []
    tpl = LOG_ORDER_TEMPLATES[lang]

    w = MESSAGES[lang]["warmup"]
    messages.append(("WARMUP", w[0]))
    messages.append(("WARMUP", w[1]))
    order_log.append(tpl["warmup"])

    block_names = list(BLOCK_CONFIG.keys())
    rng.shuffle(block_names)

    for blk in block_names:
        msgs = list(MESSAGES[lang][blk])
        n = len(msgs)

        if BLOCK_CONFIG[blk]:
            rng.shuffle(msgs)
            order_log.append(tpl["block_random"].format(blk=blk, n=n))
        else:
            order_log.append(tpl["block_fixed"].format(blk=blk, n=n))

        for m in msgs:
            messages.append((blk, m))

    return messages, seed, order_log


def print_messages(messages, lang):
    labels = HEADER_LABELS[lang]
    total = len(messages)
    current_block = None

    for i, (block, text) in enumerate(messages, 1):
        if block != current_block:
            current_block = block
            label = labels["warmup"] if block == "WARMUP" else f"{labels['block']}: {block}"
            print(f"\n=== {label} ===")

        print(f"\n[{i}/{total}] {text}")
        print(f"({labels['enter']})", end="")
        input()


def main():
    lang = None
    seed = None

    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    if args:
        if args[0].lower() in VALID_LANGS:
            lang = args[0].lower()
            args = args[1:]
        else:
            print(f"Codigo de idioma '{args[0]}' no reconocido.")
    if not lang:
        lang = prompt_lang()

    if args:
        try:
            seed = int(args[0])
        except ValueError:
            print(f"Seed invalido '{args[0]}', usando aleatorio.")

    if seed is None:
        seed = int(datetime.now().timestamp() * 1000) % (2**32)

    log = LOG_HEADERS[lang]

    messages, used_seed, order_log = build_sequence(lang, seed)

    print(f"\n=== {log['banner']} \u2014 {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} ===")
    print(f"{log['lang']}: {VALID_LANGS[lang]} ({lang})")
    print(f"{log['seed']}: {used_seed}")
    print(f"{log['total']}: {len(messages)}")
    print(f"\n{log['instr']}")

    print_messages(messages, lang)

    os.makedirs(LOGS_DIR, exist_ok=True)
    log_filename = f"session_{datetime.now().strftime('%Y-%m-%d_%H%M')}_{lang}.txt"
    log_path = os.path.join(LOGS_DIR, log_filename)
    with open(log_path, "w", encoding="utf-8") as f:
        f.write(f"{log['seed']}: {used_seed}\n")
        f.write(f"{log['date']}: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"{log['lang']}: {VALID_LANGS[lang]} ({lang})\n")
        f.write(f"{log['total']}: {len(messages)}\n\n")
        for line in order_log:
            f.write(f"{line}\n")
        f.write(f"\n--- {log['messages']} ---\n\n")
        for i, (block, text) in enumerate(messages, 1):
            f.write(f"[{i}] [{block}] {text}\n")

    print(f"\n{log['log_saved']}: {log_path}")
    print(f"{log['repeat']} {lang} {used_seed}")


if __name__ == "__main__":
    main()
