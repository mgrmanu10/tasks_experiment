#!/usr/bin/env python3
"""
Add French (_fr) translations to every field that has a Spanish (_es) sibling.
The _fr field is inserted AFTER the _it field (or after _es if no _it).
"""
import json
import os
from collections import OrderedDict

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, 'arstotzka', 'prisma', 'seed', 'seed_data', 'dossiers.json')

with open(SRC, 'r', encoding='utf-8') as f:
    data = json.load(f, object_pairs_hook=OrderedDict)


def insert_ordered(d, fr_key, fr_value, after_key):
    """Insert fr_key: fr_value into OrderedDict d after after_key."""
    items = list(d.items())
    new_items = []
    for k, v in items:
        new_items.append((k, v))
        if k == after_key:
            new_items.append((fr_key, fr_value))
    return OrderedDict(new_items)


def add_fr_fields(obj):
    """Recursively add _fr keys to all dicts in obj."""
    if isinstance(obj, OrderedDict):
        # Find keys ending in _es that need _fr counterparts
        to_add = []
        for k in list(obj.keys()):
            if k.endswith('_es'):
                base = k[:-3]
                fr_key = base + '_fr'
                if fr_key not in obj:
                    # Determine insertion point: after _it, or after _de, or after _es
                    it_key = base + '_it'
                    de_key = base + '_de'
                    if it_key in obj:
                        insert_after = it_key
                    elif de_key in obj:
                        insert_after = de_key
                    else:
                        insert_after = k  # after _es itself
                    to_add.append((fr_key, None, insert_after))

        for fr_key, _, after_key in to_add:
            obj = insert_ordered(obj, fr_key, None, after_key)

        # Recurse into values but replace actual _fr None with translations
        for k in list(obj.keys()):
            obj[k] = add_fr_fields(obj[k])

    elif isinstance(obj, list):
        return [add_fr_fields(item) for item in obj]

    return obj


# First pass: add the _fr keys structurally
data = add_fr_fields(data)

# Now verify structure
print("Preview of first dossier after adding _fr keys:")
d0 = data[0]
for k in d0:
    print(f"  {k}")
print(f"  Rule 0 keys: {[k for k in d0['rules'][0].keys()]}")
print(f"  Case 0 vd 0 keys: {[k for k in d0['cases'][0]['visibleData'][0].keys()]}")

# Save intermediate to verify
import copy
intermediate = copy.deepcopy(data)
with open(os.path.join(BASE, '_intermediate.json'), 'w', encoding='utf-8') as f:
    json.dump(intermediate, f, ensure_ascii=False, indent=2)
print("Intermediate saved.")
