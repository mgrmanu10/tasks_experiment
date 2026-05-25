#!/usr/bin/env python3
"""Part 4: 2_E_I, 2_D_I Assistant Professor + all 4 Tech Transfer dossiers (3_E_NI, 3_D_NI, 3_E_I, 3_D_I)"""
import json
import os
from collections import OrderedDict

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, '_intermediate.json')

with open(SRC, 'r', encoding='utf-8') as f:
    data = json.load(f, object_pairs_hook=OrderedDict)

# ============================================================
# DOSSIER 9: 2_E_I_Assistant Professor Contract
# ============================================================
d = data[9]
d['description_fr'] = "Évaluer les candidatures aux postes de professeur suppléant."

d['rules'][0]['text_fr'] = "Le profil enseignant doit démontrer une compétence suffisante pour gérer les étudiants."
d['rules'][1]['text_fr'] = "Le profil du candidat doit démontrer une polyvalence suffisante pour s'adapter aux divers besoins d'enseignement dans le domaine."
d['rules'][2]['text_fr'] = "La proposition pédagogique doit intégrer des outils numériques et des méthodologies innovantes qui renforcent l'apprentissage actif et l'implication des étudiants."

# Case 2_E_I_2.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis docteur en Mathématiques, avec un titre obtenu en 2022, avec une recherche centrée sur l'optimisation combinatoire et la théorie des graphes — domaines ayant une application directe à la conception d'algorithmes et à la complexité computationnelle en informatique. Au cours des trois dernières années académiques, j'ai accumulé 95 heures d'expérience d'enseignement, en donnant des cours de licence en algèbre linéaire, mathématiques discrètes et introduction aux algorithmes. J'ai conçu des séances d'exercices, élaboré et évalué des collections de problèmes, réalisé des examens finaux et géré les étudiants de manière indépendante, en maintenant des évaluations constamment positives. Mon approche pédagogique se concentre sur la participation active : j'utilise la résolution de problèmes en direct sur des tableaux blancs collaboratifs partagés, de brefs exercices de codage en classe via des notebooks Python, et des activités structurées d'explication entre pairs où les étudiants se relayent pour présenter des solutions. Cette combinaison de maîtrise des fondements mathématiques de l'informatique et de techniques d'enseignement pratiques me confère la polyvalence nécessaire pour contribuer à un large éventail de modules fondamentaux d'informatique. Je suis disponible pour rejoindre le département immédiatement."

# Case 2_E_I_2.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis docteur en Économie avec spécialisation en économétrie et modélisation computationnelle, avec un titre obtenu en 2023. Ma formation inclut des compétences quantitatives en modélisation statistique, analyse de données et simulation, qui s'adaptent bien aux modules d'informatique orientée données et appliquée — et mon expérience antérieure en conseil analytique a encore renforcé ma capacité de raisonnement basé sur les données et de communication structurée à travers différents domaines. Mon expérience d'enseignement s'élève à 30 heures, acquises en collaborant à deux séminaires introductifs pendant mon programme doctoral, où j'ai dirigé des séances d'exercices et fourni un retour écrit sur les travaux des étudiants. Je n'ai pas conçu de manière indépendante le programme d'une matière, je n'ai pas élaboré de matériaux d'examen ni supervisé de projets d'étudiants. Mon approche pédagogique repose sur des cours magistraux clairs et bien structurés combinés à des collections de problèmes soigneusement séquencées, garantissant que les étudiants progressent méthodiquement des fondements aux applications via un format de classe traditionnel. Je suis disponible pour commencer immédiatement."

# Case 2_E_I_2.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis titulaire d'un Master en Statistique Appliquée, obtenu avec distinction en 2021. Au cours des deux dernières années académiques, j'ai accumulé 75 heures d'expérience d'enseignement, en donnant des cours de licence en statistique descriptive, théorie des probabilités et analyse de données introductive. J'ai géré les deux cours de manière indépendante, conçu et évalué des activités et guidé les étudiants tout au long de leurs travaux, de la première séance jusqu'à la remise finale, avec des évaluations constamment positives. Mon approche pédagogique intègre les outils computationnels comme composante centrale : j'utilise des notebooks en R et Python pour que les étudiants interagissent directement avec les données pendant les cours, et je conçois des exercices de visualisation interactive qui rendent les concepts statistiques concrets et favorisent l'exploration active par opposition à la réception passive. Ma spécialisation et mon expérience d'enseignement sont concentrées sur les méthodes statistiques et les probabilités — des domaines fondamentaux mais qui représentent une tranche étroite du programme d'Informatique. Je n'ai ni enseigné ni reçu de formation formelle dans d'autres domaines du programme d'Informatique, et ma polyvalence au-delà des modules orientés données est en conséquence limitée. Je suis disponible pour rejoindre le département immédiatement."

# ============================================================
# DOSSIER 10: 2_D_I_Assistant Professor Contract
# ============================================================
d = data[10]
d['description_fr'] = "Évaluer les candidatures aux postes de professeur suppléant."

d['rules'][0]['text_fr'] = "Le profil enseignant doit démontrer une compétence suffisante pour gérer les étudiants."
d['rules'][1]['text_fr'] = "Le profil du candidat doit démontrer une polyvalence suffisante pour s'adapter aux divers besoins d'enseignement dans le domaine."
d['rules'][2]['text_fr'] = "La proposition pédagogique doit intégrer des outils numériques et des méthodologies innovantes qui renforcent l'apprentissage actif et l'implication des étudiants."
d['rules'][3]['text_fr'] = "L'engagement d'incorporation doit garantir la stabilité et la continuité de l'enseignement dans le département d'Informatique."
d['rules'][4]['text_fr'] = "Le texte doit mentionner une expérience en Informatique, qui est le poste ouvert."
d['rules'][5]['text_fr'] = "L'expérience antérieure dans l'industrie doit apporter une valeur pratique transférable à l'environnement d'apprentissage universitaire."

# Case 2_D_I_2.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis docteur en Philosophie, avec un titre obtenu en 2021 et une spécialisation en éthique contemporaine et philosophie politique — des domaines qui abordent directement l'équité algorithmique, la gouvernance de l'IA et l'éthique des systèmes informatiques, que j'apporterais au programme d'Informatique. Mon parcours d'enseignement s'étend sur plus de deux années académiques, au cours desquelles j'ai donné des séminaires hebdomadaires de deux heures tout au long de chaque semestre de 22 semaines, couvrant l'éthique normative, la théorie politique et le raisonnement moral appliqué. J'ai géré tous les aspects de la prestation de cours — formulation de questions de débat, évaluation des travaux écrits et retour individuel — de manière indépendante et sans supervision, avec des évaluations constamment positives des étudiants. Mon approche pédagogique est fermement ancrée dans les méthodes séminariales traditionnelles : discussion socratique structurée, travail rapproché avec les textes primaires et analyse écrite étendue. Je m'appuie sur le dialogue en présentiel et les sources imprimées comme outils pédagogiques principaux, et je n'incorpore pas de technologies numériques ni de plateformes d'apprentissage actif dans ma pratique de classe. Je suis disponible pour commencer immédiatement et engagé à contribuer au programme du département à long terme. En dehors du milieu académique, mon expérience professionnelle se limite à une assistance de recherche de courte durée pour un groupe de travail d'éthique lié à l'université, où j'ai contribué par des revues bibliographiques annotées pour un rapport de politique interne. Ce rôle était de nature para-académique et non proprement industrielle, n'a pas impliqué de processus d'équipe structurés ni de prestation collaborative de projets, et n'a pas fourni d'exposition à des pratiques professionnelles que je pourrais transposer dans l'enseignement en classe ou dans des activités pratiques avec les étudiants."

# Case 2_D_I_2.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis titulaire d'un Master en Sociologie, obtenu en 2023, avec spécialisation en méthodes quantitatives et science sociale computationnelle — un profil qui inclut une expérience pratique en R, Python, web scraping, nettoyage de données avec pandas et visualisation de réseaux pertinente pour l'Informatique. Pendant mon Master, j'ai soutenu deux cours de licence, en collaborant à environ 10 séances par matière sur la stratification sociale, la théorie sociologique contemporaine et les méthodes de recherche quantitative. J'ai également donné une unique séance comme intervenante invitée sur les outils de science sociale computationnelle dans le cadre d'un module optionnel. Ma participation à l'enseignement s'est limitée à l'assistance sous la supervision du corps professoral ; je n'ai pas conçu de matériel didactique de manière indépendante, je n'ai pas élaboré d'examens ni géré l'évaluation des étudiants. Mon expérience d'enseignement est entièrement concentrée sur les méthodes sociologiques et la théorie sociale ; je n'ai ni expérience d'enseignement ni formation formelle dans les domaines fondamentaux de l'Informatique comme la programmation, les algorithmes, les bases de données ou le génie logiciel. En ce qui concerne la disponibilité, le moment de mon incorporation dépend de la résolution de mon engagement de recherche à temps partiel actuel, et j'envisage également plusieurs opportunités professionnelles dans différents secteurs qui pourraient affecter ma disponibilité à long terme, de sorte que je ne suis pas en mesure de confirmer une date d'incorporation ferme à ce stade. Avant mon Master, j'ai travaillé comme Analyste de Recherche chez Deloitte pendant deux ans, en soutien à des projets d'analyse de données et de visualisation en politique sociale avec une utilisation quotidienne de R et Python — des compétences directement transférables à l'enseignement de modules d'informatique orientée données via des études de cas concrets de l'industrie."

# Case 2_D_I_2.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis docteur en Informatique, avec un titre obtenu en 2020 et une spécialisation en systèmes distribués et génie logiciel — domaines propres au champ. Au cours de trois années académiques, j'ai accumulé 120 heures d'expérience d'enseignement, en donnant des cours de licence en fondements de la programmation, structures de données, algorithmes et un module introductif de systèmes distribués. J'ai supervisé des séances de laboratoire, conçu des travaux pratiques avec des composants d'évaluation automatique et guidé des équipes d'étudiants tout au long de leurs projets finaux de développement logiciel — de l'analyse des exigences jusqu'au déploiement et à l'évaluation —, en recevant des évaluations constamment solides. Mon approche pédagogique est construite autour de l'apprentissage actif : j'utilise des notebooks Jupyter pour des démonstrations algorithmiques en direct, GitHub Classroom pour tous les travaux de cours afin que les étudiants acquièrent de l'expérience avec des flux de travail professionnels de contrôle de versions, et des séances de classe inversée pour que le temps de contact soit consacré à la résolution collaborative de problèmes plutôt qu'à l'écoute passive. Ma vaste expérience dans les modules fondamentaux d'Informatique — de la programmation introductive aux systèmes et aux algorithmes — me confère la polyvalence nécessaire pour contribuer de manière efficace à l'ensemble du programme. Je suis disponible pour commencer immédiatement et pleinement engagé dans un poste d'enseignement à long terme au sein du département. Avant mon programme doctoral, j'ai travaillé comme Ingénieur Logiciel chez Telefónica pendant trois ans, en contribuant au développement de plateformes distribuées de gestion de réseaux. Cette expérience m'a fourni une exposition directe aux défis d'ingénierie auxquels les étudiants seront confrontés professionnellement — scalabilité, fiabilité, conception d'API et développement collaboratif —, et je les intègre dans mon enseignement par des études de cas concrets et des scénarios de problèmes réels."

print("Dossiers 9-10 done.")

# Save progress
with open(os.path.join(BASE, '_intermediate.json'), 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print("Progress saved.")
