#!/usr/bin/env python3
"""
Fill in all _fr fields with proper French translations.
"""
import json
import os
from collections import OrderedDict

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, '_intermediate.json')
DST = os.path.join(BASE, 'arstotzka', 'prisma', 'seed', 'seed_data', 'dossiers.json')

with open(SRC, 'r', encoding='utf-8') as f:
    data = json.load(f, object_pairs_hook=OrderedDict)

# ============================================================
# DOSSIER 0: W_T_1 - Library card renewal
# ============================================================
d = data[0]
d['description_fr'] = "Tâche d'entraînement : évaluer les demandes de renouvellement de carte de bibliothèque."

# Rules
d['rules'][0]['text_fr'] = "Le demandeur doit être actuellement inscrit en tant qu'étudiant ou membre du personnel."
d['rules'][1]['text_fr'] = "Le demandeur ne doit avoir aucun livre en retard dans les registres."
d['rules'][2]['text_fr'] = "La taxe de renouvellement de 5 EUR doit être payée."

# Case W1.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Note"
c['value_fr'] = "La demanderesse est actuellement inscrite à l'université. Les registres de la bibliothèque ne montrent aucun livre en retard. La taxe de renouvellement de 5 EUR a été payée. La demanderesse sollicite le renouvellement de sa carte de bibliothèque pour la prochaine année académique."

# Case W1.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Note"
c['value_fr'] = "Le demandeur est actuellement inscrit comme étudiant. Les registres de la bibliothèque montrent 2 livres en retard qui n'ont pas été restitués. La taxe de renouvellement de 5 EUR a été payée. Les livres en souffrance ont été empruntés pendant le semestre précédent et n'ont pas été restitués."

# Case W1.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Note"
c['value_fr'] = "Le demandeur est un chercheur externe en visite sur le campus et n'est pas inscrit comme étudiant ni comme membre du personnel. Les registres de la bibliothèque ne montrent aucun livre en retard. La taxe de renouvellement de 5 EUR n'a pas été payée. Le demandeur sollicite un renouvellement à titre gracieux en tant que visiteur non affilié à l'institution."

# ============================================================
# DOSSIER 1: W_T_2 - Cafeteria discount
# ============================================================
d = data[1]
d['description_fr'] = "Tâche d'entraînement : évaluer les demandes de réduction à la cafétéria."

d['rules'][0]['text_fr'] = "Le demandeur doit être un étudiant inscrit de la présente année académique."
d['rules'][1]['text_fr'] = "Le revenu annuel du ménage doit être inférieur à 30 000 EUR."
d['rules'][2]['text_fr'] = "Le formulaire doit être signé et daté dans les 30 derniers jours."
d['rules'][3]['text_fr'] = "Une copie de la déclaration de revenus la plus récente doit être jointe."

# Case W2.1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Note"
c['value_fr'] = "La demanderesse est inscrite comme étudiante pour l'année académique 2025-2026. Le revenu annuel du ménage s'élève à 22 000 EUR. Le formulaire a été signé et daté il y a 12 jours. Une copie de la déclaration de revenus la plus récente est jointe à la demande. Toutes les conditions semblent être remplies."

# Case W2.2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Note"
c['value_fr'] = "Le demandeur est inscrit comme étudiant pour l'année académique 2025-2026. Le revenu annuel du ménage s'élève à 45 000 EUR, dépassant le seuil de 30 000 EUR. Le formulaire a été signé et daté il y a 8 jours. Une copie de la déclaration de revenus la plus récente est jointe."

# Case W2.3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Note"
c['value_fr'] = "La demanderesse n'est pas inscrite comme étudiante pour l'année académique en cours. Le revenu annuel du ménage s'élève à 18 000 EUR. Le formulaire a été signé et daté il y a 65 jours, dépassant la limite de 30 jours. Aucune déclaration de revenus n'a été jointe à la demande."

# ============================================================
# DOSSIER 2: B_T_Identities - Identity document verification
# ============================================================
d = data[2]
d['description_fr'] = "Tâche de référence : vérification des documents d'identité."

d['rules'][0]['text_fr'] = "Les valeurs figurant dans la déclaration doivent correspondre exactement à celles figurant sur le visa."

# Case B_T_1
c = d['cases'][0]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Je, <strong>KENJI TANAKA SATO</strong>, né le <strong>14/03/1987</strong>, de nationalité <strong>Japonaise</strong>, résidant à <strong>1-5-2 Shibuya, Shibuya-ku, Tokyo 150-0002, Japon</strong>, me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par les autorités d'Arstotzka, reste valide jusqu'au <strong>15/09/2028</strong>. Je me rends en Arstotzka pour motif de <strong>Tourisme</strong>, avec l'intention de séjourner dans le pays pour une durée de <strong>1 mois</strong>. Mon numéro de référence du visa est <strong>ARR-8742-0314-X</strong>."

# Case B_T_2
c = d['cases'][1]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Je, <strong>CARLOS ALBERTO RUIZ MORENO</strong>, né le <strong>22/07/1992</strong>, de nationalité <strong>Mexicaine</strong>, résidant à <strong>Av. Paseo de la Reforma 222, Cuauhtémoc, Mexique</strong>, me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par le bureau consulaire d'Arstotzka, reste valide jusqu'au <strong>03/11/2029</strong>. Je me rends en Arstotzka pour motif de <strong>Travail</strong>, ayant accepté un contrat de travail temporaire, avec l'intention de séjourner dans le pays pour une durée de <strong>6 mois</strong>. Mon numéro de référence du visa est <strong>ARR-3310-0722-Y</strong>."

# Case B_T_3
c = d['cases'][2]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Moi, <strong>ELENA MARTA MARTÍNEZ LÓPEZ</strong>, née le <strong>05/01/1995</strong>, de nationalité <strong>Espagnole</strong>, résidant à <strong>Calle Gran Vía 78, 28015 Madrid, Espagne</strong>, je me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par l'état civil d'Arstotzka, reste valide jusqu'au <strong>20/04/2027</strong>. Je me rends en Arstotzka pour motif de <strong>Visite Familiale</strong>, afin de passer du temps avec mes proches, avec l'intention de séjourner dans le pays pour une durée de <strong>3 jours</strong>. Mon numéro de référence du visa est <strong>ARR-5690-0105-Z</strong>."

# Case B_T_4
c = d['cases'][3]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Je, <strong>PIERRE LOUIS DUBOIS</strong>, né le <strong>30/11/1983</strong>, de nationalité <strong>Française</strong>, résidant à <strong>48 Rue du Faubourg, 75008 Paris, France</strong>, me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par l'administration d'Arstotzka, reste valide jusqu'au <strong>12/06/2030</strong>. Je me rends en Arstotzka pour motif de <strong>Tourisme</strong>, avec l'intention de séjourner dans le pays pour une durée de <strong>6 mois</strong>. Mon numéro de référence du visa est <strong>ARR-1288-1130-W</strong>."

# Case B_T_5
c = d['cases'][4]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Je, <strong>KLAUS DIETER WAGNER</strong>, né le <strong>18/09/1990</strong>, de nationalité <strong>Allemande</strong>, résidant à <strong>Unter den Linden 77, 10118 Berlin, Allemagne</strong>, me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par l'ambassade d'Arstotzka, reste valide jusqu'au <strong>07/03/2026</strong>. Je me rends en Arstotzka pour motif de <strong>Travail</strong>, en mission pour mon employeur, avec l'intention de séjourner dans le pays pour une durée de <strong>1 mois</strong>. Mon numéro de référence du visa est <strong>ARR-9034-0918-V</strong>."

# Case B_T_6
c = d['cases'][5]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Je, <strong>MARCO ALESSIO ROSSI BIANCHI</strong>, né le <strong>10/05/1985</strong>, de nationalité <strong>Espagnole</strong>, résidant à <strong>Via del Corso 320, 00186 Rome, Italie</strong>, me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par les autorités d'Arstotzka, reste valide jusqu'au <strong>25/08/2029</strong>. Je me rends en Arstotzka pour motif de <strong>Visite Familiale</strong>, afin d'assister mes proches âgés, avec l'intention de séjourner dans le pays pour une durée de <strong>6 mois</strong>. Mon numéro de référence du visa est <strong>ARR-4456-0510-U</strong>."

# Case B_T_7
c = d['cases'][6]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Je, <strong>JOÃO PEDRO SILVA SANTOS</strong>, né le <strong>14/03/1987</strong>, de nationalité <strong>Brésilienne</strong>, résidant à <strong>Av. Paulista 15, Bela Vista, 013 São Paulo, Brésil</strong>, me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par les services consulaires d'Arstotzka, reste valide jusqu'au <strong>19/01/2031</strong>. Je me rends en Arstotzka pour motif de <strong>Tourisme</strong>, afin de visiter les hautes terres du nord, avec l'intention de séjourner dans le pays pour une durée de <strong>3 jours</strong>. Mon numéro de référence du visa est <strong>ARR-7621-0314-T</strong>."

# Case B_T_8
c = d['cases'][7]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Je, <strong>YOUSSEF AMINE BENALI</strong>, né le <strong>03/12/1993</strong>, de nationalité <strong>Marocaine</strong>, résidant à <strong>2 Mohamed V, 20000 Casablanca, Maroc</strong>, me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par les autorités d'Arstotzka, reste valide jusqu'au <strong>30/07/2027</strong>. Je me rends en Arstotzka pour motif de <strong>Travail</strong>, ayant été recruté par une entreprise de technologie agricole, avec l'intention de séjourner dans le pays pour une durée de <strong>1 mois</strong>. Mon numéro de référence du visa est <strong>ARR-2189-1203-S</strong>."

# Case B_T_9
c = d['cases'][8]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Moi, <strong>EMILY ROSE JOHNSON</strong>, née le <strong>27/02/1979</strong>, de nationalité <strong>Canadienne</strong>, résidant à <strong>250 Front Street West, Toronto, Canada</strong>, je me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par l'état civil d'Arstotzka, reste valide jusqu'au <strong>15/09/2027</strong>. Je me rends en Arstotzka pour motif de <strong>Tourisme</strong>, pour explorer la capitale et ses musées, avec l'intention de séjourner dans le pays pour une durée de <strong>3 jours</strong>. Mon numéro de référence du visa est <strong>ARR-6558-0227-R</strong>."

# Case B_T_10
c = d['cases'][9]['visibleData'][0]
c['label_fr'] = "Déclaration"
c['value_fr'] = "Moi, <strong>LAURA MARTA VÁZQUEZ HERRERA</strong>, née le <strong>16/06/1989</strong>, de nationalité <strong>Argentine</strong>, résidant à <strong>Av. Corrientes 16, Buenos Aires, Argentine</strong>, je me présente devant l'agent des services d'immigration pour déclarer sous serment que les informations que j'ai fournies sont véridiques et exactes. Mon document d'identité, délivré par les autorités d'Arstotzka, reste valide jusqu'au <strong>08/12/2028</strong>. Je me rends en Arstotzka pour motif de <strong>Visite Familiale</strong>, pour voir mon frère et rencontrer ma nièce nouveau-née, avec l'intention de séjourner dans le pays pour une durée de <strong>1 mois</strong>. Mon numéro de référence du visa est <strong>ARR-3901-0616-Q</strong>."

print("Dossiers 0-2 done.")
# Save progress
with open(os.path.join(BASE, '_intermediate.json'), 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
print("Progress saved.")
