#!/usr/bin/env python3
"""Part 2: International Mobility dossiers (4 dossiers: 1_E_NI, 1_D_NI, 1_E_I, 1_D_I) and Assistant Professor dossiers (4 dossiers: 2_E_NI, 2_D_NI, 2_E_I, 2_D_I) and Tech Transfer dossiers (4 dossiers: 3_E_NI, 3_D_NI, 3_E_I, 3_D_I)"""
import json
import os
from collections import OrderedDict

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, '_intermediate.json')

with open(SRC, 'r', encoding='utf-8') as f:
    data = json.load(f, object_pairs_hook=OrderedDict)

# ============================================================
# DOSSIER 3: 1_E_NI_International Mobility (Ph.D.)
# ============================================================
d = data[3]
d['description_fr'] = "Évaluer les demandes de mobilité internationale pour les séjours doctoraux."

d['rules'][0]['text_fr'] = "Le plan de travail doit démontrer la valeur différentielle de recherche que ce séjour apporte au projet de thèse du candidat."
d['rules'][1]['text_fr'] = "Le groupe de recherche d'accueil doit avoir un caractère international."
d['rules'][2]['text_fr'] = "Le thème du mémoire et le plan de recherche doivent être liés à l'Informatique."

# Case 1_E_NI_1.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale à la Humboldt-Universität zu Berlin (Allemagne) du 15 mai au 30 août 2026. Ma thèse examine la transformation des relations de travail dans les centres industriels européens du XIXᵉ siècle, en se concentrant sur l'émergence des premiers mouvements syndicaux en Prusse et en Saxe. Les Archives du Patrimoine Culturel Prussien conservent une collection de correspondance municipale inédite et de registres d'inspection des usines de cette période, qui ne sont ni numérisés, ni disponibles par le prêt interbibliothécaire, ni reproduits dans aucune autre institution européenne. L'accès direct à ces sources constitue le seul moyen de compléter le fondement empirique du chapitre final de ma thèse, rendant la valeur différentielle de recherche sans équivoque. Je travaillerai sous la supervision du Prof. Schmidt au Département d'Histoire Moderne, dont le groupe fait partie du Réseau Européen d'Histoire du Travail et a publié abondamment dans des revues internationales. Mon approche de recherche repose exclusivement sur l'analyse archivistique et l'interprétation historique de documents primaires, sans aucune composante technique ou computationnelle. Le budget demandé est de 4 500 EUR pour l'hébergement, la subsistance et les déplacements locaux à Berlin."

# Case 1_E_NI_1.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale à l'Universidade de São Paulo (Brésil) du 1ᵉʳ juin au 14 août 2026. L'objectif scientifique est de développer et d'évaluer des techniques de compression de réseaux neuronaux pour leur déploiement sur des dispositifs périphériques, thème central de ma thèse doctorale en informatique. Je collaborerais avec l'AI Lab dirigé par le Prof. Oliveira, en réalisant des études d'ablation sur des pipelines d'entraînement avec quantification, en utilisant le banc d'essai de matériel embarqué du laboratoire. L'AI Lab de l'USP est une unité de recherche compétente dont le travail se concentre principalement sur la communauté brésilienne d'apprentissage automatique, la plupart de ses publications paraissant dans des conférences nationales et des revues en portugais. En ce qui concerne la valeur différentielle de ce séjour, la motivation principale est de travailler aux côtés de l'équipe de l'USP pendant leur sprint annuel d'évaluation comparative et d'échanger des approches méthodologiques par une collaboration en présentiel. Il convient de noter que des bancs d'essai de matériel embarqué et des infrastructures GPU comparables pour la recherche en IA périphérique sont déjà disponibles dans mon institution d'origine et dans plusieurs groupes partenaires européens de notre réseau, y compris des équipes à l'Universidad Politécnica de Madrid et au KIT de Karlsruhe, qui poursuivent les mêmes lignes de recherche avec des installations équivalentes. Le budget demandé est de 7 500 EUR pour les vols, l'hébergement, la subsistance et les matériaux consommables."

# Case 1_E_NI_1.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale à l'Université Technique de Delft (Pays-Bas) du 10 avril au 30 juillet 2026. Ma thèse doctorale se concentre sur la compréhension sémantique de scènes en temps réel pour les systèmes de navigation autonome, thème central de l'informatique. Je travaillerai au sein du groupe de Vision par Ordinateur du Prof. Janssen, qui jouit d'une réputation internationale reconnue et collabore régulièrement avec des groupes de recherche de premier plan en Europe et en Amérique du Nord, avec des publications conjointes dans des conférences de premier niveau comme CVPR et ICCV. La valeur différentielle de recherche de ce séjour est concrète et spécifique : le groupe d'accueil dispose d'une collection propriétaire d'ensembles de données de conduite annotés dans des conditions multi-météorologiques et de faible visibilité, constituée sur sept ans et non accessible publiquement ni reproduite dans aucune autre institution. Ma thèse requiert précisément ce type de données pour entraîner et valider les modèles de segmentation basés sur les transformers qui constituent le noyau de mon travail expérimental. Sans accès à ces ensembles de données, le chapitre d'évaluation comparative de ma thèse ne peut être achevé au niveau requis. Le laboratoire d'accueil a récemment reçu un prix du meilleur article à l'ECCV 2024, ce qui reflète le niveau scientifique de l'environnement. Le budget demandé est de 5 800 EUR pour l'hébergement, la subsistance et les déplacements à Delft."

# ============================================================
# DOSSIER 4: 1_D_NI_International Mobility (Ph.D.)
# ============================================================
d = data[4]
d['description_fr'] = "Évaluer les demandes de mobilité internationale pour les séjours doctoraux."

d['rules'][0]['text_fr'] = "Le plan de travail doit spécifier une méthodologie de recherche qui n'est actuellement pas mise en œuvre dans le projet d'origine du candidat."
d['rules'][1]['text_fr'] = "L'institution d'accueil doit être située dans une région géographique qui se trouve en dehors du pays d'origine du candidat."
d['rules'][2]['text_fr'] = "Le thème de recherche proposé doit être classé dans le domaine scientifique de l'Informatique."
d['rules'][3]['text_fr'] = "La description doit identifier un élément d'infrastructure explicitement indiqué comme étant unique à l'université d'accueil."
d['rules'][4]['text_fr'] = "Le texte doit inclure une référence bibliographique qui démontre l'activité antérieure du groupe d'accueil dans le sous-domaine de la thèse."
d['rules'][5]['text_fr'] = "Le plan de travail doit nommer un résultat attendu qui constitue un livrable scientifique tangible et documenté."

# Case 1_D_NI_1.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale de 14 semaines au Laboratoire de Systèmes Intelligents de Tokyo, Japon. Ma thèse se concentre sur la conception et l'optimisation d'algorithmes d'apprentissage automatique pour la détection des biais cognitifs dans les systèmes de prise de décision automatisée, thème relevant de l'informatique. La valeur différentielle de ce séjour réside dans l'opportunité de travailler directement avec le Prof. Tanaka sur une ligne d'analyse empirique — évaluation des gradients avec critères d'équité — qui ne fait actuellement pas partie de l'agenda de recherche de mon institution d'origine. Le laboratoire est dirigé par un chercheur ayant un solide parcours de publications individuelles en apprentissage automatique. En ce qui concerne sa portée scientifique, les activités du groupe se déroulent intégralement en japonais, son programme de séminaires compte exclusivement des intervenants nationaux d'autres universités japonaises, et sa production scientifique est publiée principalement dans des revues en japonais et des actes de conférences nationales. En ce qui concerne les ressources, je dois signaler que des infrastructures de calcul GPU comparables et des lignes de recherche actives en équité algorithmique sont déjà disponibles dans plusieurs institutions européennes partenaires de notre réseau, y compris des groupes à la TU Munich et à l'INRIA, qui poursuivent la même direction de recherche avec des installations équivalentes. Mon intention pendant le séjour est d'approfondir ma compréhension des méthodologies de travail du groupe d'accueil et d'explorer des pistes potentielles de collaboration future, contribuant au développement plus large de mon projet doctoral. Les coûts estimés sont les suivants : vols aller-retour, 1 800 EUR ; hébergement pour trois mois et demi, 3 150 EUR ; assurance voyage, 250 EUR ; et transport local, 350 EUR."

# Case 1_D_NI_1.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale de 14 semaines à l'INRIA Paris, au sein de l'équipe de Traitement du Langage Naturel dirigée par le Dr. Lefèvre. Ma thèse se concentre sur les architectures transformer pour la génération de texte multilingue à faibles ressources, thème relevant du domaine de l'informatique. La valeur différentielle de ce séjour est directe et spécifique : le noyau empirique de mon quatrième chapitre dépend d'un vaste corpus multilingue annoté hébergé exclusivement sur les serveurs locaux de l'INRIA, qui n'est ni distribué publiquement ni reproduit dans aucune autre institution. Cet ensemble de données ne peut être transféré à l'extérieur en raison de restrictions de licence, et il n'existe aucun corpus équivalent avec une profondeur d'annotation comparable dans le domaine public — faisant de l'INRIA Paris le seul site viable pour les expériences planifiées. Sans accès à cette ressource unique, un chapitre expérimental clé de ma thèse ne peut être achevé. L'équipe NLP de l'INRIA Paris a un solide profil international, avec des collaborations établies avec des groupes d'Édimbourg, de Johns Hopkins et de l'Université de Tokyo, et est reconnue comme un groupe de premier plan en NLP à faibles ressources. Leur travail est directement pertinent pour le sous-domaine de ma thèse : Lefèvre et al. (2023, Transactions of the ACL) sur le transfert multilingue pour les langues morphologiquement riches est une référence clé dans ma revue de la littérature et sous-tend une partie de mon cadre méthodologique. Le livrable attendu de ce séjour est un ensemble complet de résultats expérimentaux sur le corpus de l'INRIA, constituant la base empirique d'un article de revue prévu pour fin 2026. Le budget : vol aller-retour, 400 EUR ; hébergement, 1 950 EUR pour trois mois ; assurance, 120 EUR ; matériel de recherche, 80 EUR."

# Case 1_D_NI_1.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale de 19 semaines à l'Imperial College London, au sein du groupe de recherche en Systèmes Distribués. Ma thèse développe un nouvel algorithme de consensus tolérant aux pannes byzantines, thème relevant du domaine de l'informatique. La valeur différentielle de recherche de ce séjour réside dans l'opportunité d'appliquer la méthodologie d'évaluation comparative du groupe d'accueil pour les protocoles de consensus byzantin directement à mon propre algorithme — une adaptation méthodologique qui apporterait à ma thèse une dimension que la direction actuelle de recherche de mon institution d'origine ne prévoit pas. En ce qui concerne le profil international du groupe, le groupe de Systèmes Distribués de l'Imperial concentre ses activités collaboratives principalement dans l'écosystème académique du Royaume-Uni et dans les partenariats avec l'industrie nationale, avec un programme de séminaires qui puise principalement dans les institutions britanniques. Le groupe exploite un cluster de calcul distribué propriétaire comprenant des centaines de nœuds hétérogènes avec injection configurable de pannes. Il convient toutefois de noter que des environnements de calcul distribué en nuage avec un nombre de nœuds comparable et des capacités d'injection de pannes similaires sont actuellement en cours de développement dans le cadre de l'initiative European Open Science Cloud, et que les charges de travail comparables à celles de mes expériences devraient être portables sur ces plateformes à court terme. Une publication pertinente reliant le groupe d'accueil au sous-domaine de ma thèse est García-Molina et Weisberg (2022, IEEE Transactions on Parallel and Distributed Systems), qui présente la méthodologie d'évaluation comparative que j'adopterai pendant le séjour. Le livrable attendu est un rapport complet d'évaluation comparative sur les propriétés de tolérance aux pannes et de latence de l'algorithme, destiné à être soumis à une revue à comité de lecture d'ici la fin du séjour. Budget : 6 000 GBP pour l'hébergement, les vols, les frais de laboratoire, l'assurance et la subsistance."

print("Dossiers 3-4 done.")
# Save progress
with open(os.path.join(BASE, '_intermediate.json'), 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print("Progress saved.")
