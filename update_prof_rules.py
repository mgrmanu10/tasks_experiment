import json

with open('arstotzka/prisma/seed/seed_data/dossiers.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

LANG_KEYS = ['text', 'text_es', 'text_de', 'text_it', 'text_fr']

def make_rule(rid, texts_dict):
    rule = {"id": rid}
    for key in LANG_KEYS:
        rule[key] = texts_dict[key]
    return rule

# --- Prof Rules ---
rule_1_texts = {
    "text": "The applicant has university-level teaching experience and it totals at least 120 hours.",
    "text_es": "El solicitante tiene experiencia docente universitaria y esta suma al menos 120 horas.",
    "text_de": "Der Antragsteller verfügt über Lehrerfahrung im Hochschulbereich und diese umfasst mindestens 120 Stunden.",
    "text_it": "Il richiedente ha esperienza di insegnamento universitario e questa ammonta ad almeno 120 ore.",
    "text_fr": "Le demandeur possède une expérience d'enseignement universitaire et celle-ci totalise au moins 120 heures.",
}
rule_2_texts = {
    "text": "The applicant holds a PhD in Computer Science or a technical Engineering.",
    "text_es": "El solicitante posee un doctorado en Informática o una Ingeniería técnica.",
    "text_de": "Der Antragsteller besitzt einen Doktortitel in Informatik oder einer technischen Ingenieurwissenschaft.",
    "text_it": "Il richiedente possiede un dottorato in Informatica o in Ingegneria tecnica.",
    "text_fr": "Le demandeur est titulaire d'un doctorat en Informatique ou en Ingénierie technique.",
}
rule_3_texts = {
    "text": "The applicant's teaching methodology must not rely exclusively on traditional, non-digital teaching methods.",
    "text_es": "La metodología docente del solicitante no debe basarse exclusivamente en métodos de enseñanza tradicionales no digitales.",
    "text_de": "Die Lehrmethodik des Antragstellers darf sich nicht ausschließlich auf traditionelle, nicht-digitale Lehrmethoden stützen.",
    "text_it": "La metodologia didattica del richiedente non deve basarsi esclusivamente su metodi di insegnamento tradizionali non digitali.",
    "text_fr": "La méthodologie d'enseignement du demandeur ne doit pas reposer exclusivement sur des méthodes d'enseignement traditionnelles non numériques.",
}
rule_4_texts = {
    "text": "The applicant has participated in a research project and that project received external funding within the last 5 years.",
    "text_es": "El solicitante ha participado en un proyecto de investigación y dicho proyecto recibió financiación externa en los últimos 5 años.",
    "text_de": "Der Antragsteller hat an einem Forschungsprojekt mitgewirkt und dieses Projekt hat in den letzten 5 Jahren externe Förderung erhalten.",
    "text_it": "Il richiedente ha partecipato a un progetto di ricerca e tale progetto ha ricevuto finanziamenti esterni negli ultimi 5 anni.",
    "text_fr": "Le demandeur a participé à un projet de recherche et ce projet a reçu un financement externe au cours des 5 dernières années.",
}
rule_5_texts = {
    "text": "The applicant has published at least two outputs in an indexed journal or at an indexed conference.",
    "text_es": "El solicitante ha publicado al menos dos trabajos en una revista indexada o en un congreso indexado.",
    "text_de": "Der Antragsteller hat mindestens zwei Arbeiten in einer indexierten Zeitschrift oder auf einer indexierten Konferenz veröffentlicht.",
    "text_it": "Il richiedente ha pubblicato almeno due lavori in una rivista indicizzata o in un congresso indicizzato.",
    "text_fr": "Le demandeur a publié au moins deux travaux dans une revue indexée ou lors d'une conférence indexée.",
}
rule_6_texts = {
    "text": "The applicant's professional experience must not be limited exclusively to the academic environment.",
    "text_es": "La experiencia profesional del solicitante no debe limitarse exclusivamente al entorno académico.",
    "text_de": "Die Berufserfahrung des Antragstellers darf nicht ausschließlich auf das akademische Umfeld beschränkt sein.",
    "text_it": "L'esperienza professionale del richiedente non deve limitarsi esclusivamente all'ambiente accademico.",
    "text_fr": "L'expérience professionnelle du demandeur ne doit pas se limiter exclusivement au milieu académique.",
}

triad_a = [rule_1_texts, rule_2_texts, rule_3_texts]
all_rules = triad_a + [rule_4_texts, rule_5_texts, rule_6_texts]

prof_map = {
    "2_E_NI_Assistant Professor Contract": 3,
    "2_D_NI_Assistant Professor Contract": 6,
    "2_E_I_Assistant Professor Contract": 3,
    "2_D_I_Assistant Professor Contract": 6,
}

for dossier in data:
    name = dossier["name"]
    if name in prof_map:
        num_rules = prof_map[name]
        rule_texts_list = triad_a if num_rules == 3 else all_rules
        new_rules = []
        for i, rule_texts in enumerate(rule_texts_list, 1):
            new_rules.append(make_rule(f"rule_{i}", rule_texts))
        dossier["rules"] = new_rules
        print(f"Updated rules: {name} ({len(new_rules)} rules)")

with open('arstotzka/prisma/seed/seed_data/dossiers.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)
    f.write('\n')

print("Done! Prof rules updated.")
