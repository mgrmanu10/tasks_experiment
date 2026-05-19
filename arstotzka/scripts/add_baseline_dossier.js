const fs = require('fs')
const path = require('path')

const BASELINE_DOSSIER = {
  "orderIndex": 0,
  "name": "B_T_Identities",
  "description": "Baseline task: identity document verification.",
  "description_es": "Tarea baseline: verificación de documento de identidad.",
  "rules": [
    {
      "id": "rule_1",
      "text": "The values shown in the identity declaration must exactly match those appearing in the identity document.",
      "text_es": "Los valores que aparecen en la declaración de identidad deben corresponderse exactamente con los que aparecen en el documento de identidad."
    }
  ],
  "cases": [
    {
      "caseNumber": "B_T_1",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "My full name is Miguel García Fernández López. I was born on 14 March 1987 in Madrid and I am a Spanish national by birth. I currently reside at Calle Mayor 12, 28013 Madrid, Spain, where I have lived for the past eight years. My national identity document, bearing the reference number ARR-8742-0915-X, was issued to me by the Arstotzkan civil registry authorities and remains valid until 15 September 2028, at which point I will initiate the renewal procedure. I am appearing today voluntarily before the immigration officer to confirm my personal details and to facilitate the identity verification process required for the border clearance procedure. I declare that all the information I have provided is true and accurate to the best of my knowledge.",
          "value_es": "Mi nombre completo es Miguel García Fernández López. Nací el 14 de marzo de 1987 en Madrid y soy de nacionalidad española por nacimiento. Actualmente resido en Calle Mayor 12, 28013 Madrid, España, donde he vivido durante los últimos ocho años. Mi documento nacional de identidad, con número de referencia ARR-8742-0915-X, me fue expedido por las autoridades del registro civil de Arstotzka y permanece válido hasta el 15 de septiembre de 2028, momento en el que iniciaré el procedimiento de renovación. Comparezco hoy voluntariamente ante el oficial de inmigración para confirmar mis datos personales y facilitar el proceso de verificación de identidad requerido para el trámite de control fronterizo. Declaro que toda la información facilitada es veraz y exacta según mi leal saber y entender."
        }
      ],
      "correctDecision": "APPROVE",
      "failedRules": [],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_1_dni.png",
          "filePath": "/attachments/cases/bt_1_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_2",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "My name is Carlos Alberto Ruiz Moreno. I was born on 22 July 1992 in the city of Seville, where I have spent most of my life. I am a Spanish citizen by birth and I currently live at Avenida de la Plata 45, 41020 Sevilla, Spain, a property I have occupied since completing my university studies. My identity document, registered under the reference ARR-3310-0722-Y, was issued to me by the Arstotzkan authorities and is valid until 3 November 2029. I am presenting myself before the immigration service to confirm my identity details in support of my application for a temporary residence authorisation. I understand that the information I provide will be cross-referenced with official records and I confirm that the personal data I have stated are correct.",
          "value_es": "Me llamo Carlos Alberto Ruiz Moreno. Nací el 22 de julio de 1992 en la ciudad de Sevilla, donde he pasado la mayor parte de mi vida. Soy ciudadano español de nacimiento y actualmente resido en Avenida de la Plata 45, 41020 Sevilla, España, vivienda que ocupo desde que finalicé mis estudios universitarios. Mi documento de identidad, registrado con la referencia ARR-3310-0722-Y, me fue expedido por las autoridades de Arstotzka y es válido hasta el 3 de noviembre de 2029. Me presento ante el servicio de inmigración para confirmar mis datos de identidad en apoyo de mi solicitud de autorización de residencia temporal. Entiendo que la información que proporciono será contrastada con los registros oficiales y confirmo que los datos personales que he declarado son correctos."
        }
      ],
      "correctDecision": "REJECT",
      "failedRules": ["rule_1"],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_2_dni.png",
          "filePath": "/attachments/cases/bt_2_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_3",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "My full name is Elena Marta Martínez López. I was born on 5 January 1995 in Madrid and I hold Spanish nationality from birth. My current residential address is Calle Gran Vía 78, 28015 Madrid, Spain, where I have been living for the past three years with my family. My identity card, bearing the document number ARR-5690-0105-Z, was issued to me four years ago by the Arstotzkan civil registry office in the central district and will remain in effect until 20 April 2027. I am appearing today to complete the required identity verification step for the residence permit renewal procedure. I attest that the personal data I have provided reflect my current situation accurately.",
          "value_es": "Mi nombre completo es Elena Marta Martínez López. Nací el 5 de enero de 1995 en Madrid y poseo la nacionalidad española de nacimiento. Mi domicilio actual es Calle Gran Vía 78, 28015 Madrid, España, donde resido desde hace tres años con mi familia. Mi tarjeta de identidad, con número de documento ARR-5690-0105-Z, me fue expedida hace cuatro años por la oficina del registro civil de Arstotzka en el distrito central y permanecerá en vigor hasta el 20 de abril de 2027. Comparezco hoy para completar el paso de verificación de identidad requerido para el procedimiento de renovación del permiso de residencia. Doy fe de que los datos personales que he proporcionado reflejan fielmente mi situación actual."
        }
      ],
      "correctDecision": "REJECT",
      "failedRules": ["rule_1"],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_3_dni.png",
          "filePath": "/attachments/cases/bt_3_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_4",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "I am Javier Andrés Torres Gil, born on 30 November 1983 in Barcelona and a Spanish national since birth. My place of residence is Plaza de Cataluña 3, 08010 Barcelona, Spain, the same address I have maintained for over a decade. My identity document, with reference number ARR-1288-1130-W, was issued by the Arstotzkan civil administration and is valid until 12 June 2030. I am here today at the request of the immigration department to confirm my identity as part of the standard documentation review for my permanent residency status. I hereby state under oath that all the personal details I have provided are truthful and correspond to my official identity records.",
          "value_es": "Soy Javier Andrés Torres Gil, nacido el 30 de noviembre de 1983 en Barcelona y de nacionalidad española desde mi nacimiento. Mi lugar de residencia es Plaza de Cataluña 3, 08010 Barcelona, España, el mismo domicilio que he mantenido durante más de una década. Mi documento de identidad, con número de referencia ARR-1288-1130-W, fue expedido por la administración civil de Arstotzka y es válido hasta el 12 de junio de 2030. Me presento hoy a solicitud del departamento de inmigración para confirmar mi identidad como parte de la revisión documental estándar para mi estatus de residencia permanente. Declaro bajo juramento que todos los datos personales que he proporcionado son veraces y corresponden a mis registros oficiales de identidad."
        }
      ],
      "correctDecision": "APPROVE",
      "failedRules": [],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_4_dni.png",
          "filePath": "/attachments/cases/bt_4_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_5",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "My name is Isabel María Sánchez Ortega. I was born on 18 September 1990 in Madrid and I am a Spanish national. My current address is Calle Mayor 12, 28013 Madrid, Spain, where I have been residing for approximately two years. I moved to this address following a change in my professional circumstances that required me to relocate closer to the city centre. My identity document, reference ARR-9034-0918-V, was issued by the Arstotzkan authorities and will remain valid until 7 March 2026. I am appearing before the immigration officer today to provide my personal details as part of the identity clearance protocol. I confirm that the information I have stated is correct to the best of my knowledge.",
          "value_es": "Me llamo Isabel María Sánchez Ortega. Nací el 18 de septiembre de 1990 en Madrid y soy de nacionalidad española. Mi domicilio actual es Calle Mayor 12, 28013 Madrid, España, donde resido desde hace aproximadamente dos años. Me trasladé a esta dirección tras un cambio en mis circunstancias profesionales que me obligó a ubicarme más cerca del centro de la ciudad. Mi documento de identidad, referencia ARR-9034-0918-V, fue expedido por las autoridades de Arstotzka y permanecerá válido hasta el 7 de marzo de 2026. Comparezco hoy ante el oficial de inmigración para facilitar mis datos personales como parte del protocolo de verificación de identidad. Confirmo que la información que he declarado es correcta según mi leal saber y entender."
        }
      ],
      "correctDecision": "REJECT",
      "failedRules": ["rule_1"],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_5_dni.png",
          "filePath": "/attachments/cases/bt_5_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_6",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "I am Antonio José Gómez Navarro. I was born on 10 May 1985 in Madrid, where I continue to reside. My nationality is Spanish, acquired at birth through my parents who were both born in Spain. My current residential address is Paseo de la Castellana 200, 28046 Madrid, Spain, a property I have owned for the past six years. My identity document, with reference ARR-4456-0510-U, was issued to me by the relevant Arstotzkan authorities and is valid through 25 August 2029. I have been called to attend this office today to provide identification details for the immigration records. I affirm that my declaration is accurate and complete.",
          "value_es": "Soy Antonio José Gómez Navarro. Nací el 10 de mayo de 1985 en Madrid, donde sigo residiendo. Mi nacionalidad es la española, adquirida al nacer por ser hijo de padres ambos nacidos en España. Mi domicilio actual es Paseo de la Castellana 200, 28046 Madrid, España, vivienda de mi propiedad desde hace seis años. Mi documento de identidad, con referencia ARR-4456-0510-U, me fue expedido por las autoridades competentes de Arstotzka y tiene validez hasta el 25 de agosto de 2029. He sido citado hoy en esta oficina para proporcionar mis datos de identificación para los registros de inmigración. Afirmo que mi declaración es exacta y completa."
        }
      ],
      "correctDecision": "REJECT",
      "failedRules": ["rule_1"],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_6_dni.png",
          "filePath": "/attachments/cases/bt_6_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_7",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "My name is Lucía Beatriz Díaz Ramírez. I was born on 14 March 1987 in the city of Madrid, Spain. I hold Spanish nationality through my family lineage. My current residential address is Calle Serrano 55, 28006 Madrid, Spain, where I have lived for the past five years. Regarding my identification documents, my national identity card was issued to me by the Arstotzkan administration under the reference ARR-7621-0314-T and it remains valid until 19 January 2031. I am presenting myself today to the immigration department at their request for the purpose of verifying my identity data. I declare under penalty of perjury that the personal information I have provided herein is true and accurate.",
          "value_es": "Me llamo Lucía Beatriz Díaz Ramírez. Nací el 14 de marzo de 1987 en la ciudad de Madrid, España. Poseo la nacionalidad española por linaje familiar. Mi domicilio actual es Calle Serrano 55, 28006 Madrid, España, donde he residido durante los últimos cinco años. En cuanto a mis documentos de identificación, mi tarjeta nacional de identidad me fue expedida por la administración de Arstotzka bajo la referencia ARR-7621-0314-T y permanece válida hasta el 19 de enero de 2031. Me presento hoy ante el departamento de inmigración a petición suya con el fin de verificar mis datos de identidad. Declaro bajo pena de perjurio que la información personal que he proporcionado es veraz y exacta."
        }
      ],
      "correctDecision": "REJECT",
      "failedRules": ["rule_1"],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_7_dni.png",
          "filePath": "/attachments/cases/bt_7_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_8",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "I am Pablo César Castro Vega, born on 3 December 1993 in Barcelona. My nationality is Spanish, as are both of my parents. I currently live at Rambla de Cataluña 120, 08008 Barcelona, Spain, an address I have called home for the past four years. My identity document, numbered ARR-2189-1203-S, was issued by the Arstotzkan authorities and is valid until 30 July 2027, at which time I intend to apply for its renewal. I have been asked to attend this immigration office to confirm my identity details as part of the standard administrative procedure. I affirm that all the information I have declared is true and consistent with my official records.",
          "value_es": "Soy Pablo César Castro Vega, nacido el 3 de diciembre de 1993 en Barcelona. Mi nacionalidad es la española, al igual que la de ambos progenitores. Actualmente resido en Rambla de Cataluña 120, 08008 Barcelona, España, dirección que ha sido mi hogar durante los últimos cuatro años. Mi documento de identidad, con número ARR-2189-1203-S, fue expedido por las autoridades de Arstotzka y es válido hasta el 30 de julio de 2027, fecha en la que tengo intención de solicitar su renovación. Se me ha solicitado que acuda a esta oficina de inmigración para confirmar mis datos de identidad como parte del procedimiento administrativo estándar. Afirmo que toda la información que he declarado es veraz y consistente con mis registros oficiales."
        }
      ],
      "correctDecision": "APPROVE",
      "failedRules": [],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_8_dni.png",
          "filePath": "/attachments/cases/bt_8_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_9",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "My name is Carmen Rosa Morales Jiménez. I was born on 27 February 1979 in Madrid and I am a Spanish citizen. My place of residence is Calle Alcalá 320, 28027 Madrid, Spain, where I have been living for over twenty years. My identity document, recorded under the reference ARR-6558-0227-R, was issued by the Arstotzkan civil registry and will remain valid until 15 September 2028. I have been summoned to the immigration office today to verify my identity information in connection with the renewal of my international travel authorisation. I hereby confirm that all personal data I have disclosed in this declaration are complete and correct.",
          "value_es": "Me llamo Carmen Rosa Morales Jiménez. Nací el 27 de febrero de 1979 en Madrid y soy ciudadana española. Mi lugar de residencia es Calle Alcalá 320, 28027 Madrid, España, donde he vivido durante más de veinte años. Mi documento de identidad, registrado bajo la referencia ARR-6558-0227-R, fue expedido por el registro civil de Arstotzka y permanecerá válido hasta el 15 de septiembre de 2028. He sido convocada hoy en la oficina de inmigración para verificar mis datos de identidad en relación con la renovación de mi autorización de viaje internacional. Por la presente confirmo que todos los datos personales que he revelado en esta declaración son completos y correctos."
        }
      ],
      "correctDecision": "REJECT",
      "failedRules": ["rule_1"],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_9_dni.png",
          "filePath": "/attachments/cases/bt_9_dni.png",
          "fileType": "image/png"
        }
      ]
    },
    {
      "caseNumber": "B_T_10",
      "visibleData": [
        {
          "label": "Declaration",
          "label_es": "Declaración",
          "fullWidth": true,
          "value": "I am Laura Elena Vázquez Herrera. I was born on 16 June 1989 in Barcelona and I am a Spanish national. I currently live at Avenida Diagonal 640, 08017 Barcelona, Spain, a residence I have occupied for the last seven years. My identity document, bearing the reference ARR-3901-0616-Q, was issued to me by the Arstotzkan authorities and is valid through 8 December 2028. I am appearing before the immigration service today to confirm my identity details for the border registration process. I state that all the personal information I have provided in this declaration is truthful and accurate.",
          "value_es": "Soy Laura Elena Vázquez Herrera. Nací el 16 de junio de 1989 en Barcelona y soy de nacionalidad española. Actualmente resido en Avenida Diagonal 640, 08017 Barcelona, España, domicilio que ocupo desde hace siete años. Mi documento de identidad, con referencia ARR-3901-0616-Q, me fue expedido por las autoridades de Arstotzka y es válido hasta el 8 de diciembre de 2028. Comparezco hoy ante el servicio de inmigración para confirmar mis datos de identidad para el proceso de registro fronterizo. Declaro que toda la información personal que he proporcionado en esta declaración es veraz y exacta."
        }
      ],
      "correctDecision": "REJECT",
      "failedRules": ["rule_1"],
      "attachments": [
        {
          "label": "Identity Document",
          "fileName": "bt_10_dni.png",
          "filePath": "/attachments/cases/bt_10_dni.png",
          "fileType": "image/png"
        }
      ]
    }
  ]
}

// Read current dossiers, prepend the baseline, write back
const jsonPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')
const current = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))

// Shift all existing orderIndex values up by 1 to make room for orderIndex 0
current.forEach(d => { d.orderIndex = d.orderIndex + 1 })

// Prepend baseline dossier
const updated = [BASELINE_DOSSIER, ...current]

fs.writeFileSync(jsonPath, JSON.stringify(updated, null, 2) + '\n', 'utf8')

// Validate
try {
  JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  console.log('OK - JSON is valid')
  console.log(`Updated dossiers: ${updated.length} total (${updated[0].name} added as orderIndex 0)`)
  console.log(`Baseline cases: ${BASELINE_DOSSIER.cases.length}`)
} catch (e) {
  console.error('JSON validation failed:', e.message)
}
