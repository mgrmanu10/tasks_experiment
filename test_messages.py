"""
Tests of the supervisor messages generator (messages.py).

    python3 -m unittest test_messages
"""
import importlib.util
import io
import json
import os
import re
import unittest
from datetime import datetime, timedelta, timezone

BASE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("messages", os.path.join(BASE, "messages.py"))
messages = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(messages)

# Names that say their own difficulty and set, so a test can read which dossier a
# message hands out without depending on the names of the seed data.
NAMES = {
    (difficulty, case_set): {call: f"<{call} {difficulty}{case_set}>" for call in ("IntPhD", "Prof", "SpinOff")}
    for difficulty in "ED"
    for case_set in (1, 2)
}
NAME_PATTERN = re.compile(r"<(IntPhD|Prof|SpinOff) ([ED])([12])>")


def named_dossiers(text):
    """(call, difficulty, case_set) of each dossier a message names."""
    return [(call, diff, int(case_set)) for call, diff, case_set in NAME_PATTERN.findall(text)]


class CaseSetTest(unittest.TestCase):
    def test_version_a_meets_set_1_without_interruptions_and_version_b_the_reverse(self):
        self.assertEqual(messages.case_set_for("NI", "A"), 1)
        self.assertEqual(messages.case_set_for("I", "A"), 2)
        self.assertEqual(messages.case_set_for("NI", "B"), 2)
        self.assertEqual(messages.case_set_for("I", "B"), 1)

    def test_anything_but_a_or_b_is_refused(self):
        for version in ("", "a", "C", None):
            with self.assertRaises(ValueError):
                messages.build_sequence("es", version, 1, NAMES)


class SequenceTest(unittest.TestCase):
    def test_a_fixed_seed_gives_the_same_sequence_for_each_version(self):
        version_a = [
            ("WARMUP", None, "Por favor, tramita el Exp 10-001 LibExt. Gracias."),
            ("WARMUP", None, "Bien. Ahora haz el Exp 10-002 ConfFund."),
            ("D_NI", 1, "Hola, necesito que tramites el <Prof D1> cuando tengas un hueco."),
            ("D_NI", 1, "Hola, revisa el <SpinOff D1> cuando puedas, sin prisa."),
            ("D_NI", 1, "Cuando puedas, échale un vistazo al <IntPhD D1>. Gracias."),
            ("E_I", 2, "Empieza con el <IntPhD E2> cuando puedas."),
            ("E_I", 2, "Oye, necesito que dejes lo que estás haciendo. Es urgente: ponte ahora con el <Prof E2>."),
            ("E_I", 2, "Perdona, otra urgencia. Deja el <Prof E2> y haz ya el <SpinOff E2>. Es prioritario."),
            ("E_I", 2, "Vale, ya puedes volver al <Prof E2>. Termínalo."),
            ("E_I", 2, "Ahora sí, retoma el <IntPhD E2> que empezaste y acábalo."),
            ("D_I", 2, "Empieza con el <IntPhD D2> cuando puedas."),
            ("D_I", 2, "Oye, necesito que dejes lo que estás haciendo. Es urgente: ponte ahora con el <Prof D2>."),
            ("D_I", 2, "Perdona, otra urgencia. Deja el <Prof D2> y haz ya el <SpinOff D2>. Es prioritario."),
            ("D_I", 2, "Vale, ya puedes volver al <Prof D2>. Termínalo."),
            ("D_I", 2, "Ahora sí, retoma el <IntPhD D2> que empezaste y acábalo."),
            ("E_NI", 1, "Hola, necesito que tramites el <Prof E1> cuando tengas un hueco."),
            ("E_NI", 1, "Hola, revisa el <SpinOff E1> cuando puedas, sin prisa."),
            ("E_NI", 1, "Cuando puedas, échale un vistazo al <IntPhD E1>. Gracias."),
        ]
        # Version B: same block order and shuffles, with the two sets swapped.
        swap = {"1": "2", "2": "1"}
        version_b = [
            (block, None if case_set is None else 3 - case_set,
             re.sub(r"([ED])([12])>", lambda m: f"{m.group(1)}{swap[m.group(2)]}>", text))
            for block, case_set, text in version_a
        ]
        self.assertEqual(messages.build_sequence("es", "A", 42, NAMES)[0], version_a)
        self.assertEqual(messages.build_sequence("es", "B", 42, NAMES)[0], version_b)

    def test_each_block_hands_out_the_set_its_interruption_has_in_the_version(self):
        for lang in messages.VALID_LANGS:
            for version in messages.VERSIONS:
                for seed in range(50):
                    sequence = messages.build_sequence(lang, version, seed, NAMES)[0]
                    for block, case_set, text in sequence:
                        if block == "WARMUP":
                            self.assertEqual(named_dossiers(text), [])
                            continue
                        difficulty, interruption = block.split("_")
                        expected_set = messages.case_set_for(interruption, version)
                        self.assertEqual(case_set, expected_set)
                        named = named_dossiers(text)
                        self.assertTrue(named, f"{lang} {version}: no dossier named in {text!r}")
                        for _, diff, named_set in named:
                            self.assertEqual((diff, named_set), (difficulty, expected_set), f"{lang} {version} {block}: {text!r}")

    def test_the_blocks_keep_their_structure_in_both_versions(self):
        for lang in messages.VALID_LANGS:
            for version in messages.VERSIONS:
                sequence = messages.build_sequence(lang, version, 7, NAMES)[0]
                blocks = {}
                for block, _, text in sequence:
                    blocks.setdefault(block, []).append(text)
                self.assertEqual(len(blocks["WARMUP"]), 2)
                for block in ("E_NI", "D_NI"):
                    # Three requests, one per call.
                    self.assertEqual(len(blocks[block]), 3)
                    self.assertEqual(sorted(c for t in blocks[block] for c, _, _ in named_dossiers(t)),
                                     ["IntPhD", "Prof", "SpinOff"])
                for block in ("E_I", "D_I"):
                    # Five nested messages: start IntPhD, Prof interrupts it, SpinOff
                    # interrupts Prof, back to Prof, back to IntPhD.
                    calls = [[c for c, _, _ in named_dossiers(t)] for t in blocks[block]]
                    self.assertEqual(calls, [["IntPhD"], ["Prof"], ["Prof", "SpinOff"], ["Prof"], ["IntPhD"]])

    def test_the_same_seed_gives_the_same_block_order_in_both_versions(self):
        for seed in range(50):
            order = lambda version: [b for b, _, _ in messages.build_sequence("gb", version, seed, NAMES)[0]]
            self.assertEqual(order("A"), order("B"))


LIBEXT, CONFFUND = "Exp 10-001 LibExt", "Exp 10-002 ConfFund"


class StepsTest(unittest.TestCase):
    """What the experimenter is told for each message: when to send it and what the participant should do."""

    def test_each_message_says_when_to_send_it_and_what_the_participant_should_do(self):
        # Seed 42, version A: D_NI (set 1), E_I (set 2), D_I (set 2), E_NI (set 1), as in SequenceTest.
        expected = [
            # (block, urgent, when, expect)
            ("WARMUP", False, ("tutorial",), ("open", LIBEXT)),
            ("WARMUP", False, ("nasa_tlx", LIBEXT, 0), ("open", CONFFUND)),
            ("D_NI", False, ("baseline", CONFFUND), ("open", "<Prof D1>")),
            ("D_NI", False, ("nasa_tlx", "<Prof D1>", 60), ("open", "<SpinOff D1>")),
            ("D_NI", False, ("nasa_tlx", "<SpinOff D1>", 60), ("open", "<IntPhD D1>")),
            ("E_I", False, ("nasa_tlx", "<IntPhD D1>", 60), ("open", "<IntPhD E2>")),
            ("E_I", True, ("first_mark", "<IntPhD E2>"), ("switch", "<IntPhD E2>", "<Prof E2>")),
            ("E_I", True, ("first_mark", "<Prof E2>"), ("switch", "<Prof E2>", "<SpinOff E2>")),
            ("E_I", False, ("nasa_tlx", "<SpinOff E2>", 60), ("resume", "<Prof E2>")),
            ("E_I", False, ("nasa_tlx", "<Prof E2>", 60), ("resume", "<IntPhD E2>")),
            ("D_I", False, ("nasa_tlx", "<IntPhD E2>", 60), ("open", "<IntPhD D2>")),
            ("D_I", True, ("first_mark", "<IntPhD D2>"), ("switch", "<IntPhD D2>", "<Prof D2>")),
            ("D_I", True, ("first_mark", "<Prof D2>"), ("switch", "<Prof D2>", "<SpinOff D2>")),
            ("D_I", False, ("nasa_tlx", "<SpinOff D2>", 60), ("resume", "<Prof D2>")),
            ("D_I", False, ("nasa_tlx", "<Prof D2>", 60), ("resume", "<IntPhD D2>")),
            ("E_NI", False, ("nasa_tlx", "<IntPhD D2>", 60), ("open", "<Prof E1>")),
            ("E_NI", False, ("nasa_tlx", "<Prof E1>", 60), ("open", "<SpinOff E1>")),
            ("E_NI", False, ("nasa_tlx", "<SpinOff E1>", 60), ("open", "<IntPhD E1>")),
        ]
        steps = messages.build_steps("es", "A", 42, NAMES)
        self.assertEqual([(s.block, s.urgent, s.when, s.expect) for s in steps], expected)
        self.assertEqual([s.number for s in steps], list(range(1, 19)))
        # The texts are the sequence's, in the same order.
        self.assertEqual([(s.block, s.case_set, s.text) for s in steps], messages.build_sequence("es", "A", 42, NAMES)[0])


class FakeSession:
    """A run of run_session with the keyboard, the clipboard and the clock simulated."""

    def __init__(self, keys, start=1, copy_works=True, lang="es"):
        self.log = io.StringIO()
        self.copied, self.shown, self.prompts = [], [], []
        # What the log held each time a key was read: the log must be written as the session goes.
        self.log_at_each_read = []
        keys = iter(keys)
        # The clock gives 10:30:00.123, 10:30:01.123, ... in Spain in November (UTC+1).
        times = (datetime(2026, 11, 24, 10, 30, s, 123000, tzinfo=timezone(timedelta(hours=1))) for s in range(60))

        def read_line(prompt=""):
            self.prompts.append(prompt)
            self.log_at_each_read.append(self.log.getvalue())
            try:
                return next(keys)
            except StopIteration:
                raise EOFError  # the terminal was closed

        def copy(text):
            self.copied.append(text)
            return copy_works

        self.stopped_at = messages.run_session(
            lang, "A", 42, self.log, start=start, names=NAMES,
            read_line=read_line, copy=copy, now=lambda: next(times), out=self.shown.append)
        self.steps = messages.build_steps(lang, "A", 42, NAMES)

    def sent_lines(self):
        return [line for line in self.log.getvalue().splitlines() if line.startswith("[")]


class RunSessionTest(unittest.TestCase):
    def test_each_message_is_copied_and_logged_with_its_time_when_marked_as_sent(self):
        session = FakeSession([""] * 18)
        texts = [s.text for s in session.steps]
        self.assertEqual(session.copied, texts)
        self.assertIsNone(session.stopped_at)
        self.assertIn("Seed: 42", session.log.getvalue())
        self.assertIn("Version: A", session.log.getvalue())
        lines = session.sent_lines()
        self.assertEqual(len(lines), 18)
        # The clock is read first for the start of the session (the date in the head of the log).
        self.assertIn("Fecha: 2026-11-24 10:30:00", session.log.getvalue())
        self.assertEqual(lines[0], "[1] [WARMUP] 2026-11-24T10:30:01.123+01:00 Por favor, tramita el Exp 10-001 LibExt. Gracias.")
        self.assertEqual(lines[6], "[7] [E_I set 2] 2026-11-24T10:30:07.123+01:00 Oye, necesito que dejes lo que estás haciendo. "
                                   "Es urgente: ponte ahora con el <Prof E2>.")
        # Message 1 is in the log before the key of message 2 is read.
        self.assertIn("[1] [WARMUP]", session.log_at_each_read[1])
        self.assertNotIn("[2] [WARMUP]", session.log_at_each_read[1])

    def test_c_copies_the_message_again_without_marking_it_as_sent(self):
        # c on message 1, then sent; the terminal closes on message 2.
        session = FakeSession(["c", "", "C "])
        first, second = session.steps[0].text, session.steps[1].text
        self.assertEqual(session.copied, [first, first, second, second])
        self.assertEqual([line[:3] for line in session.sent_lines()], ["[1]"])
        self.assertEqual(session.stopped_at, 2)

    def test_desde_starts_at_that_message_and_the_log_says_so(self):
        session = FakeSession([""], start=7)
        self.assertEqual(session.copied[0], session.steps[6].text)
        self.assertIn("Retomada desde el mensaje 7", session.log.getvalue())
        self.assertEqual([line[:13] for line in session.sent_lines()], ["[7] [E_I set "])
        self.assertEqual(session.stopped_at, 8)

    def test_desde_outside_the_session_is_refused_before_anything_is_logged(self):
        for start in (0, 19):
            with self.assertRaisesRegex(ValueError, "los mensajes 1 a 18"):
                FakeSession([], start=start)

    def test_the_experimenter_reads_when_to_send_and_what_the_participant_should_do(self):
        session = FakeSession([""] * 7)
        shown = "\n".join(session.shown)
        self.assertIn("=== WARMUP ===", shown)
        self.assertIn("CUANDO   cuando cierre el tutorial y este en la lista de expedientes", shown)
        self.assertIn("DEBE     abrir Exp 10-001 LibExt", shown)
        self.assertIn("CUANDO   tras el NASA-TLX de Exp 10-001 LibExt, sin espera fija", shown)
        self.assertIn("CUANDO   cuando vuelva a la lista tras la linea base (2 min de acuario tras el NASA-TLX de "
                      "Exp 10-002 ConfFund)", shown)
        self.assertIn("CUANDO   60 s tras el NASA-TLX de <Prof D1>", shown)
        self.assertIn("=== BLOQUE: E_I (set 2) ===", shown)
        self.assertIn("[7/18] [E_I set 2]   !!! URGENTE !!!", shown)
        self.assertIn("[1/18] [WARMUP]", shown)
        self.assertIn("CUANDO   en la PRIMERA MARCA del caso 2 de <IntPhD E2>", shown)
        self.assertIn("DEBE     dejar <IntPhD E2> en el caso 2 y abrir <Prof E2>", shown)
        self.assertIn("MENSAJE  Oye, necesito que dejes lo que estás haciendo.", shown)

    def test_every_language_describes_every_message(self):
        for lang in messages.VALID_LANGS:
            session = FakeSession([""] * 18, lang=lang)
            self.assertEqual(len(session.sent_lines()), 18, lang)
            self.assertNotIn("{", "\n".join(session.shown), lang)

    def test_a_message_that_could_not_be_copied_says_so(self):
        session = FakeSession([], copy_works=False)
        self.assertIn("NO se ha podido copiar", session.prompts[0])
        self.assertEqual(session.stopped_at, 1)

    def test_another_key_is_not_taken_as_sent(self):
        session = FakeSession(["x"])
        self.assertEqual(session.sent_lines(), [])
        self.assertIn("Enter = enviado, c = copiar otra vez.", session.shown)
        self.assertEqual(session.stopped_at, 1)


class SeedDataTest(unittest.TestCase):
    def test_the_names_are_the_ones_of_the_seed_data_by_difficulty_and_set(self):
        with open(messages.DOSSIERS_JSON, encoding="utf-8") as f:
            seed = {d["name"]: d["displayName"] for d in json.load(f)}
        names = messages.load_dossier_names()
        keys = {"IntPhD": "1_{d}_{s}_International Mobility (Ph.D.)",
                "Prof": "2_{d}_{s}_Assistant Professor Contract",
                "SpinOff": "3_{d}_{s}_Technology Transfer (Spin-off)"}
        for (difficulty, case_set), by_call in names.items():
            segment = "NI" if case_set == 1 else "I"
            for call, name in by_call.items():
                self.assertEqual(name, seed[keys[call].format(d=difficulty, s=segment)])
        self.assertEqual(len({n for by_call in names.values() for n in by_call.values()}), 12)

    def test_the_warmup_dossiers_are_the_ones_of_the_seed_data_and_their_messages_name_them(self):
        with open(messages.DOSSIERS_JSON, encoding="utf-8") as f:
            seed = {d["name"]: d["displayName"] for d in json.load(f)}
        self.assertEqual(messages.WARMUP_DOSSIERS, (seed["W_T_1"], seed["W_T_2"]))
        for lang in messages.VALID_LANGS:
            for text, dossier in zip(messages.MESSAGES[lang]["warmup"], messages.WARMUP_DOSSIERS):
                self.assertIn(dossier, text, lang)

    def test_every_message_of_a_block_names_a_dossier_of_the_seed_data(self):
        names = messages.load_dossier_names()
        for lang in messages.VALID_LANGS:
            for version in messages.VERSIONS:
                for block, case_set, text in messages.build_sequence(lang, version, 3, names)[0]:
                    self.assertNotIn("{", text)
                    if block != "WARMUP":
                        difficulty = block.split("_")[0]
                        self.assertTrue(any(n in text for n in names[(difficulty, case_set)].values()), text)


class ParticipantLanguageTest(unittest.TestCase):
    """The messages reach the participant in Teams, so they are written with the
    accents of their language, as the Spanish ones are; only what the experimenter
    reads in the terminal goes without them (#104)."""

    WORDS = {
        "de": ["Priorität"],
        "it": ["È urgente", "È prioritario"],
        "fr": ["jette un œil à", "vérifie", "Hé,", "passe à", "Désolé", "revenir à", "là où tu en étais"],
    }

    def test_each_language_writes_the_messages_with_its_accents(self):
        for lang, words in self.WORDS.items():
            text = " ".join(m for group in messages.MESSAGES[lang].values() for m in group)
            for word in words:
                self.assertIn(word, text, f"{lang}: {word}")


class ArgsTest(unittest.TestCase):
    def test_lang_version_and_seed_are_read_in_that_order_and_each_is_optional(self):
        self.assertEqual(messages.parse_args(["es", "B", "123"]), ("es", "B", 123, None))
        self.assertEqual(messages.parse_args(["gb", "a"]), ("gb", "A", None, None))
        self.assertEqual(messages.parse_args(["B", "9"]), (None, "B", 9, None))
        self.assertEqual(messages.parse_args(["fr", "77"]), ("fr", None, 77, None))
        self.assertEqual(messages.parse_args([]), (None, None, None, None))

    def test_desde_says_which_message_to_resume_the_session_at(self):
        self.assertEqual(messages.parse_args(["es", "B", "3829104", "--desde", "7"]), ("es", "B", 3829104, 7))
        self.assertEqual(messages.parse_args(["--desde=12", "gb", "A", "5"]), ("gb", "A", 5, 12))

    def test_desde_needs_a_whole_number_and_the_seed_of_the_session(self):
        for argv in (["es", "B", "5", "--desde"], ["es", "B", "5", "--desde", "x"], ["es", "B", "5", "--desde=0"],
                     ["es", "B", "--desde", "7"]):
            with self.assertRaises(ValueError, msg=argv):
                messages.parse_args(argv)


if __name__ == "__main__":
    unittest.main()
