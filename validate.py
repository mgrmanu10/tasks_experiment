#!/usr/bin/env python3
import json, os
from collections import OrderedDict

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, 'arstotzka', 'prisma', 'seed', 'seed_data', 'dossiers.json')

with open(SRC, 'r', encoding='utf-8') as f:
    data = json.load(f, object_pairs_hook=OrderedDict)

def validate(obj, path=''):
    errors = []
    if isinstance(obj, OrderedDict):
        for k in list(obj.keys()):
            if k.endswith('_es'):
                base = k[:-3]
                fr_key = base + '_fr'
                if fr_key not in obj:
                    errors.append(f'{path}.{base}: missing _fr')
                elif obj[fr_key] is None:
                    errors.append(f'{path}.{base}: _fr is None')
            elif k.endswith('_fr'):
                base = k[:-3]
                es_key = base + '_es'
                if es_key not in obj:
                    errors.append(f'{path}.{base}: has _fr but no _es')
        for k, v in obj.items():
            errors.extend(validate(v, f'{path}.{k}'))
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            errors.extend(validate(item, f'{path}[{i}]'))
    return errors

errors = validate(data)
if errors:
    print('VALIDATION ERRORS:')
    for e in errors:
        print(' ', e)
else:
    print('ALL VALID!')

def count_fr(obj):
    count = 0
    if isinstance(obj, OrderedDict):
        for k in obj:
            if k.endswith('_fr'):
                count += 1
            count += count_fr(obj[k])
    elif isinstance(obj, list):
        for item in obj:
            count += count_fr(item)
    return count

print(f'Total _fr fields: {count_fr(data)}')
print(f'Total dossiers: {len(data)}')
for d in data:
    name = d['name']
    ok = 'OK' if d['description_fr'] else 'MISSING'
    print(f'  {name}: desc_fr={ok}, cases={len(d["cases"])}')
