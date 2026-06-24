import json

with open('arstotzka/prisma/seed/seed_data/dossiers.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

def make_visible_data(label, value_en, value_es, value_de, value_it, value_fr):
    return [{
        "label": label,
        "label_es": "Nota",
        "label_de": "Notiz",
        "label_it": "Nota",
        "label_fr": "Note",
        "value": value_en,
        "value_es": value_es,
        "value_de": value_de,
        "value_it": value_it,
        "value_fr": value_fr,
        "fullWidth": True
    }]

def make_case(cn, correctDecision, failedRules, visibleData):
    return {
        "caseNumber": cn,
        "visibleData": visibleData,
        "correctDecision": correctDecision,
        "failedRules": failedRules
    }

# --- 2_E_NI Cases ---
c1 = make_case("2_E_NI_2.1", "REJECT", ["rule_2"], make_visible_data("Note",
    "I have been teaching at university level for four years. The department offices were renovated last summer. My teaching activity has accumulated a total of 180 hours of classroom teaching in undergraduate courses. My doctorate focused on the study of amphibian biodiversity in Mediterranean ecosystems. In my classes I use a virtual platform where students submit their practical work and access supplementary materials. The faculty building has an underground bicycle parking facility.",
    "Imparto docencia universitaria desde hace cuatro años. Los despachos del departamento se renovaron durante el verano pasado. Mi actividad docente ha acumulado un total de 180 horas de clase presencial en asignaturas de grado. Mi doctorado se centró en el estudio de la biodiversidad de anfibios en ecosistemas mediterráneos. En mis clases utilizo una plataforma virtual donde los estudiantes entregan sus prácticas y acceden al material complementario. El edificio de la facultad dispone de un aparcamiento subterráneo para bicicletas.",
    "Ich unterrichte seit vier Jahren auf Hochschulniveau. Die Fachbereichsbüros wurden im letzten Sommer renoviert. Meine Lehrtätigkeit umfasst insgesamt 180 Stunden Präsenzunterricht in grundständigen Studiengängen. Meine Promotion befasste sich mit der Untersuchung der Amphibien-Biodiversität in mediterranen Ökosystemen. In meinen Lehrveranstaltungen nutze ich eine virtuelle Plattform, auf der die Studierenden ihre praktischen Arbeiten einreichen und auf ergänzende Materialien zugreifen. Das Fakultätsgebäude verfügt über eine Tiefgarage für Fahrräder.",
    "Insegno a livello universitario da quattro anni. Gli uffici del dipartimento sono stati rinnovati la scorsa estate. La mia attività didattica ha accumulato un totale di 180 ore di lezione frontale in corsi di laurea. Il mio dottorato si è concentrato sullo studio della biodiversità degli anfibi negli ecosistemi mediterranei. Nelle mie lezioni utilizzo una piattaforma virtuale dove gli studenti consegnano i loro lavori pratici e accedono ai materiali supplementari. L'edificio della facoltà dispone di un parcheggio sotterraneo per biciclette.",
    "J'enseigne au niveau universitaire depuis quatre ans. Les bureaux du département ont été rénovés l'été dernier. Mon activité d'enseignement totalise 180 heures de cours en présentiel dans des matières de licence. Mon doctorat a porté sur l'étude de la biodiversité des amphibiens dans les écosystèmes méditerranéens. Dans mes cours, j'utilise une plateforme virtuelle où les étudiants remettent leurs travaux pratiques et accèdent aux ressources complémentaires. Le bâtiment de la faculté dispose d'un parking souterrain pour vélos.",
))

c2 = make_case("2_E_NI_2.2", "REJECT", ["rule_1", "rule_3"], make_visible_data("Note",
    "I have experience teaching at university for three academic years. I hold a PhD in Telecommunications Engineering from the Polytechnic University of Valencia. My teaching methodology is based on the face-to-face lecture, complemented by solving exercises on the blackboard and discussing readings in the classroom. The campus library extended its opening hours last semester. The classroom where I teach has capacity for sixty students.",
    "Tengo experiencia impartiendo clases en la universidad desde hace tres cursos académicos. Mi doctorado es en Ingeniería de Telecomunicaciones por la Universidad Politécnica de Valencia. Mi metodología docente se basa en la lección magistral presencial, complementada con la resolución de ejercicios en la pizarra y la discusión de lecturas en el aula. La biblioteca del campus amplió su horario de apertura el semestre pasado. El aula donde imparto mis clases tiene capacidad para sesenta estudiantes.",
    "Ich verfüge über Lehrerfahrung an der Universität seit drei akademischen Jahren. Ich besitze einen Doktortitel in Telekommunikationstechnik von der Polytechnischen Universität Valencia. Meine Lehrmethodik basiert auf der Präsenzvorlesung, ergänzt durch das Lösen von Übungen an der Tafel und die Diskussion von Fachtexten im Unterricht. Die Campusbibliothek hat ihre Öffnungszeiten im letzten Semester erweitert. Der Hörsaal, in dem ich unterrichte, bietet Platz für sechzig Studierende.",
    "Ho esperienza di insegnamento all'università da tre anni accademici. Possiedo un dottorato in Ingegneria delle Telecomunicazioni presso l'Università Politecnica di Valencia. La mia metodologia didattica si basa sulla lezione frontale in presenza, integrata dalla risoluzione di esercizi alla lavagna e dalla discussione di letture in aula. La biblioteca del campus ha ampliato l'orario di apertura il semestre scorso. L'aula dove insegno ha una capienza di sessanta studenti.",
    "J'ai de l'expérience dans l'enseignement universitaire depuis trois années académiques. Je suis titulaire d'un doctorat en Ingénierie des Télécommunications de l'Université Polytechnique de Valence. Ma méthodologie d'enseignement repose sur le cours magistral en présentiel, complété par la résolution d'exercices au tableau et la discussion de lectures en classe. La bibliothèque du campus a élargi ses horaires d'ouverture le semestre dernier. La salle où j'enseigne a une capacité de soixante étudiants.",
))

c3 = make_case("2_E_NI_2.3", "APPROVE", [], make_visible_data("Note",
    "I have been teaching undergraduate and master's degree courses for five years. The campus organises a welcome day for new students every September. My teaching experience totals 320 class hours, including both theoretical sessions and laboratory practicals. I hold a PhD in Computer Engineering from the Autonomous University of Barcelona. In my courses I combine face-to-face sessions with the use of a virtual campus where students complete self-assessment quizzes and submit their projects. The building reprography service closes at three in the afternoon.",
    "Llevo cinco años impartiendo docencia en estudios de grado y máster universitario. El campus organiza una jornada de bienvenida para los nuevos estudiantes cada septiembre. Mi experiencia docente acumula un total de 320 horas de clase, incluyendo tanto sesiones teóricas como prácticas de laboratorio. Soy doctor en Ingeniería Informática por la Universidad Autónoma de Barcelona. En mis asignaturas combino sesiones presenciales con el uso de un campus virtual donde los alumnos realizan cuestionarios autoevaluables y entregan sus proyectos. El servicio de reprografía del edificio cierra a las tres de la tarde.",
    "Ich unterrichte seit fünf Jahren in grundständigen und Master-Studiengängen. Der Campus veranstaltet jedes Jahr im September einen Willkommenstag für neue Studierende. Meine Lehrerfahrung umfasst insgesamt 320 Unterrichtsstunden, einschließlich sowohl theoretischer Sitzungen als auch Laborpraktika. Ich besitze einen Doktortitel in Informatik von der Autonomen Universität Barcelona. In meinen Lehrveranstaltungen kombiniere ich Präsenzsitzungen mit der Nutzung eines virtuellen Campus, auf dem die Studierenden Selbstbewertungstests absolvieren und ihre Projekte einreichen. Der Reprografiedienst des Gebäudes schließt um drei Uhr nachmittags.",
    "Insegno in corsi di laurea e laurea magistrale da cinque anni. Il campus organizza una giornata di benvenuto per i nuovi studenti ogni settembre. La mia esperienza di insegnamento ammonta a un totale di 320 ore di lezione, includendo sia sessioni teoriche che esercitazioni di laboratorio. Possiedo un dottorato in Ingegneria Informatica presso l'Università Autonoma di Barcellona. Nei miei corsi abbino sessioni in presenza all'uso di un campus virtuale dove gli studenti svolgono quiz di autovalutazione e consegnano i loro progetti. Il servizio di riproduzione dell'edificio chiude alle tre del pomeriggio.",
    "J'enseigne dans des formations de licence et de master depuis cinq ans. Le campus organise une journée d'accueil pour les nouveaux étudiants chaque mois de septembre. Mon expérience d'enseignement totalise 320 heures de cours, incluant à la fois des sessions théoriques et des travaux pratiques en laboratoire. Je suis titulaire d'un doctorat en Génie Informatique de l'Université Autonome de Barcelone. Dans mes cours, je combine des sessions en présentiel avec l'utilisation d'un campus virtuel où les étudiants réalisent des quiz d'auto-évaluation et remettent leurs projets. Le service de reprographie du bâtiment ferme à trois heures de l'après-midi.",
))

# Find and update dossier
for dossier in data:
    if dossier["name"] == "2_E_NI_Assistant Professor Contract":
        dossier["cases"] = [c1, c2, c3]
        print("Updated: 2_E_NI_Assistant Professor Contract (3 cases)")

with open('arstotzka/prisma/seed/seed_data/dossiers.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)
    f.write('\n')

print("Done!")
