"""
Tests of the supervisor messages generator (messages.py).

    python3 -m unittest test_messages
"""
import importlib.util
import json
import os
import re
import unittest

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

    def test_every_message_of_a_block_names_a_dossier_of_the_seed_data(self):
        names = messages.load_dossier_names()
        for lang in messages.VALID_LANGS:
            for version in messages.VERSIONS:
                for block, case_set, text in messages.build_sequence(lang, version, 3, names)[0]:
                    self.assertNotIn("{", text)
                    if block != "WARMUP":
                        difficulty = block.split("_")[0]
                        self.assertTrue(any(n in text for n in names[(difficulty, case_set)].values()), text)


class ArgsTest(unittest.TestCase):
    def test_lang_version_and_seed_are_read_in_that_order_and_each_is_optional(self):
        self.assertEqual(messages.parse_args(["es", "B", "123"]), ("es", "B", 123))
        self.assertEqual(messages.parse_args(["gb", "a"]), ("gb", "A", None))
        self.assertEqual(messages.parse_args(["B", "9"]), (None, "B", 9))
        self.assertEqual(messages.parse_args(["fr", "77"]), ("fr", None, 77))
        self.assertEqual(messages.parse_args([]), (None, None, None))


if __name__ == "__main__":
    unittest.main()
