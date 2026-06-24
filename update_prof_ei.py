import json

with open('arstotzka/prisma/seed/seed_data/dossiers.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

def make_vd(label, en, es, de, it, fr):
    return [{"label": label, "label_es": "Nota", "label_de": "Notiz", "label_it": "Nota", "label_fr": "Note",
             "value": en, "value_es": es, "value_de": de, "value_it": it, "value_fr": fr, "fullWidth": True}]

def case(cn, cd, fr, vd):
    return {"caseNumber": cn, "visibleData": vd, "correctDecision": cd, "failedRules": fr}

c1 = case("2_E_I_2.1", "REJECT", ["rule_1"], make_vd("Note",
    "I have been teaching at the university for three years, mainly in database and operating systems courses. The department has a shared computing server for teaching staff. I hold a PhD in Computer Engineering from the University of Granada. In the classroom I use an interactive digital whiteboard and students access materials through the virtual campus. The department meeting room has a tempered glass whiteboard.",
    "Imparto clases en la universidad desde hace tres años, principalmente en asignaturas de bases de datos y sistemas operativos. El departamento dispone de un servidor de cálculo compartido para los docentes. Mi doctorado es en Ingeniería Informática por la Universidad de Granada. En el aula utilizo una pizarra digital interactiva y los alumnos acceden a los materiales a través del campus virtual. La sala de reuniones del departamento tiene una pizarra de vidrio templado.",
    "Ich unterrichte seit drei Jahren an der Universität, hauptsächlich in Kursen zu Datenbanken und Betriebssystemen. Das Fachgebiet verfügt über einen gemeinsam genutzten Rechenserver für das Lehrpersonal. Ich besitze einen Doktortitel in Informatik von der Universität Granada. Im Unterricht nutze ich ein interaktives digitales Whiteboard und die Studierenden greifen über den virtuellen Campus auf die Materialien zu. Der Besprechungsraum des Fachgebiets hat eine Whiteboard-Tafel aus gehärtetem Glas.",
    "Insegno all'università da tre anni, principalmente in corsi di basi di dati e sistemi operativi. Il dipartimento dispone di un server di calcolo condiviso per i docenti. Possiedo un dottorato in Ingegneria Informatica presso l'Università di Granada. In aula utilizzo una lavagna digitale interattiva e gli studenti accedono ai materiali attraverso il campus virtuale. La sala riunioni del dipartimento ha una lavagna in vetro temperato.",
    "J'enseigne à l'université depuis trois ans, principalement dans des cours de bases de données et de systèmes d'exploitation. Le département dispose d'un serveur de calcul partagé pour les enseignants. Je suis titulaire d'un doctorat en Génie Informatique de l'Université de Grenade. En classe, j'utilise un tableau blanc numérique interactif et les étudiants accèdent aux ressources via le campus virtuel. La salle de réunion du département dispose d'un tableau blanc en verre trempé.",
))

c2 = case("2_E_I_2.2", "APPROVE", [], make_vd("Note",
    "I have been teaching in the Computer Engineering degree programme for five years. The campus has a coworking space for early-career researchers. My experience totals 210 teaching hours across theoretical classes, seminars, and tutorials. I hold a PhD in Computer Engineering from the Polytechnic University of Catalonia. For my classes I use a cloud-based programming platform where students develop their projects collaboratively. The building remains closed at weekends for security reasons.",
    "Llevo cinco años impartiendo docencia en el grado de Ingeniería Informática. El campus cuenta con una zona de coworking para investigadores jóvenes. Mi experiencia suma un total de 210 horas lectivas entre clases teóricas, seminarios y tutorías. Soy doctora en Ingeniería de Computadores por la Universidad Politécnica de Cataluña. Para mis clases utilizo una plataforma de programación en la nube donde los alumnos desarrollan sus proyectos de forma colaborativa. Los fines de semana el edificio permanece cerrado por razones de seguridad.",
    "Ich unterrichte seit fünf Jahren im Studiengang Informatik. Der Campus verfügt über einen Coworking-Bereich für Nachwuchsforschende. Meine Erfahrung umfasst insgesamt 210 Unterrichtsstunden in theoretischen Vorlesungen, Seminaren und Tutorien. Ich besitze einen Doktortitel in Computertechnik von der Polytechnischen Universität Katalonien. Für meine Lehrveranstaltungen nutze ich eine cloudbasierte Programmierplattform, auf der die Studierenden ihre Projekte gemeinsam entwickeln. Das Gebäude bleibt aus Sicherheitsgründen an den Wochenenden geschlossen.",
    "Insegno nel corso di laurea in Ingegneria Informatica da cinque anni. Il campus dispone di uno spazio di coworking per giovani ricercatori. La mia esperienza ammonta a un totale di 210 ore di insegnamento tra lezioni teoriche, seminari e tutorati. Possiedo un dottorato in Ingegneria dei Calcolatori presso l'Università Politecnica di Catalogna. Per le mie lezioni utilizzo una piattaforma di programmazione in cloud dove gli studenti sviluppano i loro progetti in modo collaborativo. L'edificio rimane chiuso nei fine settimana per ragioni di sicurezza.",
    "J'enseigne dans le programme de licence en Génie Informatique depuis cinq ans. Le campus dispose d'un espace de coworking pour les jeunes chercheurs. Mon expérience totalise 210 heures d'enseignement entre cours théoriques, séminaires et tutorats. Je suis titulaire d'un doctorat en Génie Informatique de l'Université Polytechnique de Catalogne. Pour mes cours, j'utilise une plateforme de programmation en nuage où les étudiants développent leurs projets de manière collaborative. Le bâtiment reste fermé le week-end pour des raisons de sécurité.",
))

c3 = case("2_E_I_2.3", "REJECT", ["rule_2", "rule_3"], make_vd("Note",
    "I have been teaching at the university for seven years, with a total of 340 accumulated teaching hours in philology courses. The faculty organises a lecture series on digital humanities every spring. My doctoral thesis addressed the manuscript tradition of the old Spanish ballad tradition in the Iberian Peninsula. My teaching method is based on oral presentation of content and analysis of texts on paper, without resorting to computer-based tools. My office is on the fourth floor of the annex building.",
    "Imparto clases en la universidad desde hace siete años, con un total acumulado de 340 horas de docencia en asignaturas de filología. La facultad organiza un ciclo de conferencias sobre humanidades digitales cada primavera. Mi doctorado versó sobre la tradición manuscrita del romancero viejo en la península ibérica. Mi método de enseñanza se basa en la exposición oral de los contenidos y el análisis de textos en papel, sin recurrir a herramientas informáticas. Mi despacho está en la cuarta planta del edificio anexo.",
    "Ich unterrichte seit sieben Jahren an der Universität, mit insgesamt 340 angesammelten Unterrichtsstunden in philologischen Fächern. Die Fakultät organisiert jedes Frühjahr eine Vortragsreihe zu Digital Humanities. Meine Promotion befasste sich mit der handschriftlichen Überlieferung der alten spanischen Romanzendichtung auf der Iberischen Halbinsel. Meine Lehrmethode basiert auf der mündlichen Präsentation der Inhalte und der Analyse von Texten auf Papier, ohne Rückgriff auf computergestützte Werkzeuge. Mein Büro befindet sich im vierten Stock des Nebengebäudes.",
    "Insegno all'università da sette anni, con un totale accumulato di 340 ore di insegnamento in corsi di filologia. La facoltà organizza un ciclo di conferenze sulle digital humanities ogni primavera. Il mio dottorato ha riguardato la tradizione manoscritta dell'antica tradizione romanzesca spagnola nella penisola iberica. Il mio metodo di insegnamento si basa sull'esposizione orale dei contenuti e sull'analisi di testi su carta, senza ricorrere a strumenti informatici. Il mio ufficio si trova al quarto piano dell'edificio annesso.",
    "J'enseigne à l'université depuis sept ans, avec un total cumulé de 340 heures d'enseignement dans des cours de philologie. La faculté organise un cycle de conférences sur les humanités numériques chaque printemps. Ma thèse de doctorat a porté sur la tradition manuscrite de l'ancienne tradition des romances espagnols dans la péninsule ibérique. Ma méthode d'enseignement repose sur la présentation orale des contenus et l'analyse de textes sur papier, sans recourir à des outils informatiques. Mon bureau se trouve au quatrième étage du bâtiment annexe.",
))

for dossier in data:
    if dossier["name"] == "2_E_I_Assistant Professor Contract":
        dossier["cases"] = [c1, c2, c3]
        print("Updated: 2_E_I_Assistant Professor Contract (3 cases)")

with open('arstotzka/prisma/seed/seed_data/dossiers.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)
    f.write('\n')
print("Done!")
