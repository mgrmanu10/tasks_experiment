#!/usr/bin/env python3
"""Part 3: 1_E_I and 1_D_I International Mobility dossiers + all Assistant Professor dossiers + Tech Transfer dossiers"""
import json
import os
from collections import OrderedDict

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, '_intermediate.json')

with open(SRC, 'r', encoding='utf-8') as f:
    data = json.load(f, object_pairs_hook=OrderedDict)

# ============================================================
# DOSSIER 5: 1_E_I_International Mobility (Ph.D.)
# ============================================================
d = data[5]
d['description_fr'] = "Évaluer les demandes de mobilité internationale pour les séjours doctoraux."

d['rules'][0]['text_fr'] = "Le plan de travail doit démontrer la valeur différentielle de recherche que ce séjour apporte au projet de thèse du candidat."
d['rules'][1]['text_fr'] = "Le groupe de recherche d'accueil doit avoir un caractère international."
d['rules'][2]['text_fr'] = "Le thème du mémoire et le plan de recherche doivent être liés à l'Informatique."

# Case 1_E_I_1.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale au Politecnico di Milano (Italie) du 1ᵉʳ mai au 7 septembre 2026. Ma thèse doctorale se concentre sur les réseaux neuronaux sur graphes appliqués aux graphes de connaissances hétérogènes, thème central de l'informatique. La validation expérimentale requiert l'accès à une collection propriétaire d'ensembles de données de référence sur graphes de domaine spécifique développée par le groupe du Prof. Rossi sur plusieurs années, qui n'est disponible ni dans mon institution d'origine ni dans aucun dépôt public. Cet accès exclusif constitue la valeur différentielle de ce séjour : sans ces benchmarks, l'évaluation comparative de l'architecture de ma thèse ne peut être achevée avec la profondeur requise. Je travaillerai sous la supervision du Prof. Rossi dans le groupe de Machine Learning et Calcul sur Graphes, en réalisant des études d'ablation sur une architecture GNN développée conjointement, en utilisant le cluster GPU du groupe. Les activités collaboratives et le programme de séminaires du groupe impliquent principalement des partenaires régionaux et nationaux du contexte académique italien, et la majeure partie de sa production scientifique est publiée dans des actes de conférences en italien et dans des forums de portée nationale. Le budget demandé s'élève à 8 500 EUR, couvrant les vols, l'hébergement en résidence universitaire, la subsistance et les frais d'inscription aux conférences."

# Case 1_E_I_1.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale à l'ETH Zurich (Suisse) du 1ᵉʳ juin au 15 septembre 2026. Ma thèse doctorale se concentre sur les algorithmes distribués pour le consensus tolérant aux pannes dans les systèmes en réseau à grande échelle, thème relevant du domaine de l'informatique. Je travaillerai au sein du groupe de Calcul Distribué du Prof. Müller, qui jouit d'une projection internationale consolidée : le groupe entretient des collaborations actives avec des partenaires du MIT, de l'EPFL et de l'Université de Washington, et publie régulièrement dans des conférences de premier niveau comme OSDI, SOSP et IEEE TPDS. La valeur différentielle de recherche de ce séjour est spécifique et irremplaçable : le groupe dispose d'un banc d'essai propriétaire qui reproduit des scénarios de pannes byzantines réels à l'échelle, un environnement qui n'est disponible ni dans mon institution d'origine ni dans aucun autre groupe de recherche européen que j'aie identifié. L'intégration de mon prototype logiciel avec ce banc d'essai est essentielle pour achever le chapitre de validation empirique de ma thèse. Le budget demandé est de 5 000 EUR pour l'hébergement à Zurich, la subsistance et les vols aller-retour."

# Case 1_E_I_1.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale à l'Université de Lisbonne (Portugal) du 10 avril au 25 août 2026. Ma thèse examine l'émergence du modernisme lyrique dans la littérature lusophone du début du XXᵉ siècle, en se concentrant sur la tension entre l'héritage symboliste et la rupture d'avant-garde dans l'œuvre de Fernando Pessoa et de ses contemporains. La Bibliothèque Nationale du Portugal conserve des variantes manuscrites inédites de plusieurs œuvres clés de mon corpus — y compris des brouillons précoces du Livro do Desassossego et des cycles de poésie hétéronymique — qui ne sont disponibles dans aucune édition en fac-similé ni archive numérique accessible depuis mon institution d'origine. L'accès direct à ces sources constitue la valeur différentielle spécifique de ce séjour : la comparaison philologique que je mène requiert les documents originaux. Je travaillerai avec la Pre Costa au Département de Littérature Comparée, dont le groupe participe au Réseau Européen de Littérature Comparée et d'Études Lusophones et entretient des collaborations actives avec des chercheurs de l'Université de Paris III et de l'Université de São Paulo. Ma méthodologie de recherche est solidement fondée sur la lecture rapprochée, la comparaison philologique et la théorie littéraire, sans aucune composante computationnelle ou technique. Le budget demandé est de 4 200 EUR pour l'hébergement, la subsistance et les déplacements à l'intérieur du pays."

# ============================================================
# DOSSIER 6: 1_D_I_International Mobility (Ph.D.)
# ============================================================
d = data[6]
d['description_fr'] = "Évaluer les demandes de mobilité internationale pour les séjours doctoraux."

d['rules'][0]['text_fr'] = "Le plan de travail doit démontrer la valeur différentielle de recherche que ce séjour apporte au projet de thèse du candidat."
d['rules'][1]['text_fr'] = "Le groupe de recherche d'accueil doit avoir un caractère international."
d['rules'][2]['text_fr'] = "Le thème du mémoire et le plan de recherche doivent être liés à l'Informatique."
d['rules'][3]['text_fr'] = "L'institution d'accueil doit fournir des ressources, des données ou une infrastructure uniques et non disponibles à l'université d'origine."
d['rules'][4]['text_fr'] = "La description doit inclure une citation d'article qui relie le groupe d'accueil au sous-domaine de la thèse du candidat."
d['rules'][5]['text_fr'] = "Le plan de travail doit identifier un livrable concret et réalisable (publication, ensemble de données, résultats expérimentaux) attendu du séjour."

# Case 1_D_I_1.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale de 25 semaines à la KU Leuven, Belgique. Ma thèse se concentre sur la reconnaissance de gestes pour l'interaction personne-machine multimodale, thème relevant de l'informatique. Le séjour apporte une valeur différentielle de recherche claire : le Laboratoire HCI de la KU Leuven dispose d'une infrastructure dédiée de capture de gestes comprenant une matrice multi-caméras calibrée et des combinaisons de suivi de mouvement corps entier, indisponibles dans mon institution d'origine ou dans tout laboratoire partenaire de notre réseau. La réalisation des études utilisateur contrôlées requises pour mon chapitre expérimental exige l'accès physique à cet équipement. Le laboratoire HCI a un solide profil international, avec des collaborations actives avec des groupes de recherche du CMU, de la TU Delft et de l'University College London, et a publié dans les principales conférences HCI, notamment CHI et UIST. Une publication directement pertinente reliant le groupe d'accueil au sous-domaine de ma thèse est Vandenberghe et Coeckelbergh (2023, ACM CHI), qui présente une méthodologie d'élicitation de gestes pour les interfaces multimodales que j'adapterai et étendrai dans mes propres études utilisateur pendant le séjour. Le livrable attendu est un ensemble complet de données de sessions d'interaction gestuelle collectées avec l'infrastructure du laboratoire, accompagné d'un brouillon du chapitre de résultats expérimentaux destiné à être soumis à CHI 2027. La collaboration avec le groupe HCI de la KU Leuven a commencé il y a un an et a déjà produit des protocoles expérimentaux partagés. Budget : vols aller-retour, 180 EUR ; hébergement à 750 EUR/mois pendant cinq mois et demi ; assurance, 100 EUR ; matériel de recherche, 120 EUR — totalisant 4 525 EUR."

# Case 1_D_I_1.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale de 13 semaines à l'Université de Sydney, Australie, accueilli par le groupe de la Pre Walker à la Faculté de Littérature Comparée. Ma thèse doctorale examine la représentation de la classe sociale et de l'agency morale dans le roman anglophone du XIXᵉ siècle, centrée sur un corpus d'œuvres britanniques et américaines de 1840 à 1900 — un projet de recherche solidement ancré dans les études littéraires et les sciences humaines, sans aucune composante computationnelle ou technique. Le groupe de recherche dirigé par la Pre Walker a une projection internationale, avec des projets collaboratifs avec des groupes d'Oxford, de Princeton et de l'Université de Toronto, et a publié dans les principales revues du domaine. Une publication particulièrement pertinente est Walker et Thornton (2021, Victorian Studies), qui développe un cadre d'annotation pour les marqueurs de classe dans la prose victorienne, qui constitue la base méthodologique de ma propre analyse de corpus. La valeur différentielle de ce séjour réside dans l'opportunité de travailler directement avec la Pre Walker et d'appliquer son cadre d'annotation sous sa supervision — un transfert méthodologique qui bénéficierait à ma thèse. En ce qui concerne les ressources physiques, il convient de noter que les premières éditions victoriennes de la collection Walker sont conservées en multiples exemplaires dans plusieurs bibliothèques nationales européennes, notamment la British Library, la Bibliothèque nationale de France et la Biblioteca Nacional de España, toutes accessibles depuis mon institution d'origine. La valeur ajoutée de la collection Walker est de nature intellectuelle — les annotations critiques et le croisement avec la correspondance du groupe — plutôt qu'infrastructurelle. Le livrable attendu est le chapitre empirique final achevé de ma thèse, basé sur l'analyse comparative du corpus. Budget : vols, 900 EUR ; hébergement, 2 400 EUR pour trois mois ; assurance, 150 EUR ; matériel, 200 EUR."

# Case 1_D_I_1.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Mémoire"
c['value_fr'] = "Je sollicite un séjour de recherche doctorale de 10 semaines à l'Université d'Athènes, Grèce. Ma thèse applique des architectures de modèles de langage à grande échelle basés sur les transformers à l'analyse de manuscrits en grec ancien avec des données d'entraînement limitées — thème relevant de l'informatique. Le groupe de Linguistique Computationnelle de l'Université d'Athènes a une projection internationale consolidée : il entretient des collaborations actives avec des groupes de recherche de l'Université de Cambridge, de l'Université de Bologne et du Centre National de Recherche d'Helsinki, et publie régulièrement dans des conférences internationales de NLP comme ACL, EMNLP et LREC. Le groupe d'accueil conserve une collection numérisée d'images de manuscrits en grec ancien avec des transcriptions alignées qui n'est pas accessible publiquement via un quelconque dépôt numérique et n'est pas reproduite dans mon institution d'origine ni dans d'autres laboratoires européens partenaires que j'ai consultés. La motivation principale pour choisir cette destination est d'élargir mes perspectives de recherche par l'exposition en présentiel à une culture de travail différente et d'établir des liens professionnels avec des chercheurs qui abordent des problèmes connexes. Les expériences planifiées et le pipeline computationnel peuvent être exécutés dans mon institution d'origine en utilisant les mêmes architectures de modèles, et aucune ressource ou méthodologie exclusive du groupe d'accueil n'est strictement nécessaire pour faire avancer ma thèse. Budget : vols aller-retour, 350 EUR ; hébergement, 2 250 EUR pour deux mois et demi ; assurance, 100 EUR ; matériel de recherche, 287 EUR."

print("Dossiers 5-6 done.")

# ============================================================
# DOSSIER 7: 2_E_NI_Assistant Professor Contract
# ============================================================
d = data[7]
d['description_fr'] = "Évaluer les candidatures aux postes de professeur suppléant."

d['rules'][0]['text_fr'] = "Le profil enseignant doit démontrer une compétence suffisante pour gérer les étudiants."
d['rules'][1]['text_fr'] = "Le profil du candidat doit démontrer une polyvalence suffisante pour s'adapter aux divers besoins d'enseignement dans le domaine."
d['rules'][2]['text_fr'] = "La proposition pédagogique doit intégrer des outils numériques et des méthodologies innovantes qui renforcent l'apprentissage actif et l'implication des étudiants."

# Case 2_E_NI_2.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis titulaire d'un Master en Mathématiques Appliquées avec spécialisation en méthodes numériques et théorie de l'optimisation. Mon expérience d'enseignement se limite à ce jour à avoir assisté à deux séances de tutorat pendant la dernière année académique, en couvrant l'absence d'un collègue et en distribuant des feuilles d'exercices préalablement préparées aux étudiants. Pendant cette période, je n'ai conçu aucune évaluation, je n'ai animé aucun groupe de discussion ni supervisé de manière indépendante aucun travail d'étudiants. En ce qui concerne mon profil enseignant, ma spécialisation est entièrement concentrée sur l'optimisation numérique, et je n'ai ni expérience d'enseignement ni formation dans d'autres domaines du programme d'Informatique : mon intention est d'enseigner exclusivement dans des matières liées à l'optimisation. En ce qui concerne la méthodologie pédagogique, je suis un fervent défenseur de l'apprentissage renforcé par la technologie : je prévois d'intégrer des plateformes de codage collaboratif comme GitHub Classroom, des outils de vote en temps réel pour obtenir un retour immédiat des étudiants, et des techniques de classe inversée pour maximiser la participation active pendant les séances en présentiel."

# Case 2_E_NI_2.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis docteur en Informatique de l'Universitat Politècnica de Catalunya, avec un titre obtenu en 2021 et une spécialisation en systèmes distribués et cloud computing. Au cours de trois années académiques, j'ai accumulé 115 heures d'expérience d'enseignement, en donnant des cours de licence en algorithmes et structures de données, systèmes d'exploitation et fondements du génie logiciel. J'ai dirigé des séances de laboratoire hebdomadaires, conçu et évalué des travaux pratiques, supervisé des projets d'étudiants du début à la fin et assuré des permanences de manière indépendante, en gérant des groupes allant jusqu'à 30 étudiants. Mon profil enseignant couvre des domaines fondamentaux du programme d'Informatique — des fondements théoriques aux systèmes et à la programmation appliquée — ce qui me confère la polyvalence nécessaire pour couvrir une grande variété de besoins d'enseignement au sein du département. Mon approche pédagogique intègre l'apprentissage actif dès le premier jour : j'utilise habituellement des plateformes de juge automatique pour le retour sur les exercices de programmation, GitHub Classroom pour la gestion collaborative de projets et des séances de programmation en binôme pour favoriser l'apprentissage entre pairs et la révision de code. Je suis disponible pour commencer immédiatement."

# Case 2_E_NI_2.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis titulaire d'un Master en Apprentissage Automatique, obtenu avec distinction en 2022. Mon expérience d'enseignement s'élève à 80 heures accumulées pendant la dernière année académique dans deux cours de licence sur les fondements de l'apprentissage automatique et la reconnaissance statistique de motifs. J'ai géré les deux cours de manière indépendante, j'ai donné des cours magistraux, élaboré et évalué des examens et assuré des permanences périodiques, en gérant des groupes d'étudiants sans supervision. Les évaluations des étudiants ont été constamment positives. Ma spécialisation et mon expérience d'enseignement sont entièrement concentrées sur l'apprentissage automatique et la statistique appliquée, et je n'ai ni enseigné ni reçu de formation dans d'autres domaines du programme d'Informatique. Mon approche pédagogique repose sur des explications magistrales claires, des collections de problèmes bien structurées et des séances de révision organisées avant les examens. Je suis partisan d'une présentation traditionnelle, rigoureuse et méthodique des contenus comme le moyen le plus efficace de garantir que les étudiants développent une compréhension solide de la matière. Je suis disponible pour commencer immédiatement."

# ============================================================
# DOSSIER 8: 2_D_NI_Assistant Professor Contract
# ============================================================
d = data[8]
d['description_fr'] = "Évaluer les candidatures aux postes de professeur suppléant."

d['rules'][0]['text_fr'] = "Le profil enseignant doit démontrer une compétence suffisante pour gérer les étudiants."
d['rules'][1]['text_fr'] = "Le profil du candidat doit démontrer une polyvalence suffisante pour s'adapter aux divers besoins d'enseignement dans le domaine."
d['rules'][2]['text_fr'] = "La proposition pédagogique doit intégrer des outils numériques et des méthodologies innovantes qui renforcent l'apprentissage actif et l'implication des étudiants."
d['rules'][3]['text_fr'] = "L'engagement d'incorporation doit garantir la stabilité et la continuité de l'enseignement dans le département d'Informatique."
d['rules'][4]['text_fr'] = "Le texte doit mentionner une expérience en Informatique, qui est le poste ouvert."
d['rules'][5]['text_fr'] = "L'expérience antérieure dans l'industrie doit apporter une valeur pratique transférable à l'environnement d'apprentissage universitaire."

# Case 2_D_NI_2.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis docteur en Mathématiques Computationnelles, avec un titre obtenu en 2023, et le document d'accréditation qui accompagne cette candidature est signé par la Pre Isabel Fuentes, Professeure Titulaire de l'Université. Je suis disponible pour commencer immédiatement et je m'engage dans un poste à long terme au sein du département. Pendant mes études doctorales, j'ai participé à un atelier de formation pédagogique et j'ai assisté comme auditeur à plusieurs cours de licence, ce qui m'a donné une vision directe de la dynamique de l'enseignement universitaire et des défis auxquels les étudiants sont confrontés lorsqu'ils abordent des contenus techniques. Je suis un fervent défenseur de l'apprentissage actif et renforcé par la technologie : je prévois de faire un usage intensif de GitHub Classroom pour le travail en projet avec contrôle de versions, des démonstrations de codage en direct pour rendre tangibles les concepts abstraits, et des exercices d'évaluation entre pairs pour développer la pensée critique. Ma formation académique couvre l'optimisation numérique, les méthodes d'éléments finis et le calcul scientifique, des domaines ayant de fortes connexions avec l'informatique appliquée, qui, je crois, me permettront de m'impliquer de manière significative avec un large éventail de thèmes du programme. En ce qui concerne l'expérience professionnelle, je dispose d'une expérience professionnelle pertinente qui a complété ma formation académique et m'a donné une perspective pratique sur la résolution de problèmes dans des environnements techniques. Je suis enthousiaste à l'idée d'apporter tant mon esprit de recherche que mon exposition au secteur industriel au département d'Informatique et de contribuer à son programme d'enseignement."

# Case 2_D_NI_2.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis titulaire d'un Master en Histoire Médiévale Européenne avec spécialisation en humanités numériques et méthodes computationnelles — un profil qui inclut une expérience pratique en Python, fouille de textes et expressions régulières pertinente pour l'Informatique. Au cours des deux dernières années académiques, j'ai enseigné 3 heures par semaine tout au long de chaque semestre de 30 semaines, couvrant des séminaires d'histoire médiévale européenne, l'utilisation d'archives numériques et l'analyse computationnelle introductive de textes. J'ai supervisé les travaux des étudiants et géré les débats en séminaire de manière indépendante, avec des évaluations constamment excellentes. Mon approche pédagogique repose sur la discussion en séminaire, la lecture guidée et les ateliers d'écriture supervisée, en privilégiant les compétences analytiques et argumentatives via un format d'enseignement traditionnel. Mon expérience d'enseignement est concentrée en histoire et humanités numériques ; je n'ai ni expérience d'enseignement ni formation formelle dans les domaines fondamentaux de l'Informatique comme la programmation, les algorithmes, les bases de données ou le génie logiciel. En ce qui concerne la disponibilité, je pourrais commencer dans environ deux mois, une fois mon contrat semestriel actuel terminé — bien que ce délai dépende de négociations en cours avec mon département actuel et que j'explore également d'autres opportunités académiques en parallèle, je ne peux donc pas confirmer une date de début ferme à ce stade. Avant mon Master, j'ai effectué un conseil d'un an chez PwC en soutien à des projets d'analyse de données et de visualisation, acquérant des compétences en analyse structurée et communication avec les clients directement transférables à un contexte d'enseignement universitaire."

# Case 2_D_NI_2.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Candidature"
c['value_fr'] = "Je postule pour le poste en Informatique. Je suis docteur en Informatique, avec un titre obtenu en 2020 et une spécialisation en réseaux informatiques et systèmes distribués — domaines propres au champ. Au cours de trois années académiques, j'ai accumulé environ 140 heures d'expérience d'enseignement, en donnant des cours de licence en fondements de la programmation, structures de données, réseaux informatiques et systèmes d'exploitation introductif. J'ai supervisé des séances de laboratoire, conçu et évalué des travaux pratiques et guidé des équipes d'étudiants dans leurs projets finaux de développement logiciel, en recevant des évaluations constamment solides. Mon approche pédagogique intègre l'apprentissage actif comme principe structurel : j'utilise des notebooks Jupyter pour des démonstrations interactives de concepts algorithmiques, GitHub pour le travail de cours avec contrôle de versions et des séances de classe inversée où les étudiants travaillent sur des contenus pré-enregistrés afin que le temps de contact puisse être consacré à la résolution de problèmes et à la discussion entre pairs. Je suis disponible pour commencer immédiatement et pleinement engagé dans un poste d'enseignement à long terme au sein du département. Avant mon programme doctoral, j'ai travaillé comme Ingénieur Logiciel chez Telefónica pendant trois ans, en contribuant à la conception et au déploiement de systèmes de gestion de réseaux à grande échelle. Cette expérience m'a exposé à des défis réels d'ingénierie logicielle — scalabilité, tolérance aux pannes, surveillance des systèmes — que j'intègre désormais directement dans mon enseignement par des études de cas concrets de l'industrie et des exemples pratiques."

print("Dossiers 7-8 done.")

# Save progress
with open(os.path.join(BASE, '_intermediate.json'), 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print("Progress saved.")
