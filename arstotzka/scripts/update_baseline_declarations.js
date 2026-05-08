const fs = require('fs')
const path = require('path')

const UPDATED_CASES = [
  // B_T_1 — APPROVE (Japanese, Tokyo, Tourism, 1 month)
  {
    caseNumber: 'B_T_1',
    value: "My name is Kenji Tanaka Sato. I was born on 14 March 1987 in Tokyo, Japan and I hold Japanese nationality. My current residential address is 1-5-2 Shibuya, Shibuya-ku, Tokyo 150-0002, Japan, where I have lived for the past six years. My identity document, reference ARR-8742-0314-X, was issued by the Arstotzkan authorities and remains valid until 15 September 2028. The purpose of my visit to Arstotzka is Tourism — I plan to visit the historic districts and museums in the capital region. I intend to stay for a period of 1 month, after which I will return to Japan. I declare that all information I have provided is true and accurate.",
    value_es: "Me llamo Kenji Tanaka Sato. Nací el 14 de marzo de 1987 en Tokio, Japón, y poseo la nacionalidad japonesa. Mi domicilio actual es 1-5-2 Shibuya, Shibuya-ku, Tokyo 150-0002, Japón, donde he residido durante los últimos seis años. Mi documento de identidad, referencia ARR-8742-0314-X, fue expedido por las autoridades de Arstotzka y permanece válido hasta el 15 de septiembre de 2028. El motivo de mi estancia en Arstotzka es Turismo: tengo previsto visitar los barrios históricos y los museos de la capital. Mi intención es permanecer durante un período de 1 mes, tras lo cual regresaré a Japón. Declaro que toda la información facilitada es veraz y exacta.",
    correctDecision: 'APPROVE',
    failedRules: [],
    fileName: 'bt_1_dni.png'
  },
  // B_T_2 — REJECT (Nombre: "CARLOS ALBERTO" vs PNG "CARLOS ALFREDO")
  {
    caseNumber: 'B_T_2',
    value: "My name is Carlos Alberto Ruiz Moreno. I was born on 22 July 1992 in Mexico City, Mexico, and I am a Mexican citizen. I currently reside at Avenida Paseo de la Reforma 222, Colonia Cuauhtémoc, 06600 Mexico City, Mexico, an apartment I have rented since completing my university degree. My identity document, registered under reference ARR-3310-0722-Y, was issued by the Arstotzkan consular office in Mexico City and is valid until 3 November 2029. The purpose of my trip to Arstotzka is Work: I have accepted a temporary employment contract with an engineering firm requiring my on-site presence for the project duration. I plan to remain in Arstotzka for a period of 6 months, corresponding to the full term of my contract. I confirm that the personal details I have provided are accurate and complete.",
    value_es: "Me llamo Carlos Alberto Ruiz Moreno. Nací el 22 de julio de 1992 en Ciudad de México, México, y soy ciudadano mexicano. Actualmente resido en Avenida Paseo de la Reforma 222, Colonia Cuauhtémoc, 06600 Ciudad de México, México, apartamento que alquilo desde que finalicé mis estudios universitarios. Mi documento de identidad, registrado con la referencia ARR-3310-0722-Y, fue expedido por la oficina consular de Arstotzka en Ciudad de México y es válido hasta el 3 de noviembre de 2029. El motivo de mi viaje a Arstotzka es Trabajo: he aceptado un contrato laboral temporal con una empresa de ingeniería que requiere mi presencia física durante la duración del proyecto. Tengo previsto permanecer en Arstotzka durante un período de 6 meses, correspondiente a la totalidad de mi contrato. Confirmo que los datos personales que he facilitado son exactos y completos.",
    correctDecision: 'REJECT',
    failedRules: ['rule_1'],
    fileName: 'bt_2_dni.png'
  },
  // B_T_3 — REJECT (Apellidos: "MARTÍNEZ LÓPEZ" vs PNG "MARTÍNEZ PÉREZ")
  {
    caseNumber: 'B_T_3',
    value: "My full name is Elena Marta Martínez López. I was born on 5 January 1995 in Madrid, Spain, and I am a Spanish national. I live at Calle Gran Vía 78, 28015 Madrid, Spain, where I have been living with my family for three years. My identity card, bearing document number ARR-5690-0105-Z, was issued by the Arstotzkan civil registry office four years ago and remains valid until 20 April 2027. I am travelling to Arstotzka for a Family Visit: my sister has been living in Arstotzka for two years and I wish to spend time with her and her family. I intend to stay for 3 days, as I have professional commitments in Madrid I must return to shortly afterwards. I declare that the personal information I have stated is true and correct to the best of my knowledge.",
    value_es: "Mi nombre completo es Elena Marta Martínez López. Nací el 5 de enero de 1995 en Madrid, España, y soy de nacionalidad española. Resido en Calle Gran Vía 78, 28015 Madrid, España, donde vivo con mi familia desde hace tres años. Mi tarjeta de identidad, con número de documento ARR-5690-0105-Z, me fue expedida por la oficina del registro civil de Arstotzka hace cuatro años y sigue vigente hasta el 20 de abril de 2027. Viajo a Arstotzka por Visita Familiar: mi hermana reside en Arstotzka desde hace dos años y deseo pasar un tiempo con ella y su familia. Mi intención es permanecer 3 días, ya que tengo compromisos profesionales en Madrid a los que debo regresar poco después. Declaro que los datos personales que he indicado son veraces y correctos según mi leal saber y entender.",
    correctDecision: 'REJECT',
    failedRules: ['rule_1'],
    fileName: 'bt_3_dni.png'
  },
  // B_T_4 — APPROVE (French, Paris, Tourism, 6 months)
  {
    caseNumber: 'B_T_4',
    value: "I am Pierre Louis Dubois, born on 30 November 1983 in Paris, France, and a French citizen. My permanent residence is at 48 Rue du Faubourg Saint-Honoré, 75008 Paris, France, where I have lived for over fifteen years. My identity document, reference ARR-1288-1130-W, was issued by the Arstotzkan administration and is valid until 12 June 2030. The reason for my journey to Arstotzka is Tourism: I intend to explore the natural parks and cultural heritage sites of the country, which I have long wished to visit. I plan to stay in Arstotzka for 6 months, which will allow me to travel extensively across the different regions. I hereby state that all personal details I have provided are truthful and correspond to my official records.",
    value_es: "Soy Pierre Louis Dubois, nacido el 30 de noviembre de 1983 en París, Francia, y de ciudadanía francesa. Mi residencia permanente está en 48 Rue du Faubourg Saint-Honoré, 75008 París, Francia, donde he vivido durante más de quince años. Mi documento de identidad, referencia ARR-1288-1130-W, fue expedido por la administración de Arstotzka y es válido hasta el 12 de junio de 2030. El motivo de mi viaje a Arstotzka es Turismo: tengo intención de explorar los parques naturales y los sitios de patrimonio cultural del país, que deseo visitar desde hace tiempo. Tengo previsto permanecer en Arstotzka durante 6 meses, lo que me permitirá viajar extensamente por las distintas regiones. Declaro que todos los datos personales que he proporcionado son veraces y coinciden con mis registros oficiales.",
    correctDecision: 'APPROVE',
    failedRules: [],
    fileName: 'bt_4_dni.png'
  },
  // B_T_5 — REJECT (Dirección: "10118 Berlin" vs PNG "10117 Berlin")
  {
    caseNumber: 'B_T_5',
    value: "My name is Klaus Dieter Wagner. I was born on 18 September 1990 in Munich, Germany, and I am a German national. My residential address is Unter den Linden 77, 10118 Berlin, Germany, where I have been living since relocating to the capital three years ago for employment reasons. My identity document, reference ARR-9034-0918-V, was issued by the Arstotzkan embassy in Berlin and remains valid until 7 March 2026. I am travelling to Arstotzka for Work purposes: my employer, a renewable energy consultancy, has secured a contract with an Arstotzkan infrastructure agency that requires me to be on site for the initial project phase. I estimate my stay will last approximately 1 month, depending on the pace of project implementation. I confirm that all the personal details I have provided are accurate.",
    value_es: "Me llamo Klaus Dieter Wagner. Nací el 18 de septiembre de 1990 en Múnich, Alemania, y soy de nacionalidad alemana. Mi domicilio es Unter den Linden 77, 10118 Berlín, Alemania, donde resido desde que me trasladé a la capital hace tres años por motivos laborales. Mi documento de identidad, referencia ARR-9034-0918-V, fue expedido por la embajada de Arstotzka en Berlín y sigue siendo válido hasta el 7 de marzo de 2026. Viajo a Arstotzka por motivos de Trabajo: mi empleador, una consultora de energías renovables, ha obtenido un contrato con una agencia de infraestructuras de Arstotzka que requiere mi presencia in situ durante la fase inicial del proyecto. Calculo que mi estancia durará aproximadamente 1 mes, en función del ritmo de ejecución del proyecto. Confirmo que todos los datos personales que he facilitado son exactos.",
    correctDecision: 'REJECT',
    failedRules: ['rule_1'],
    fileName: 'bt_5_dni.png'
  },
  // B_T_6 — REJECT (Nacionalidad: "Spanish" vs PNG "Italian")
  {
    caseNumber: 'B_T_6',
    value: "I am Marco Alessio Rossi Bianchi. I was born on 10 May 1985 in Rome, Italy. My nationality is Spanish, as I hold citizenship through my mother who was born in Spain. I reside at Via del Corso 320, 00186 Rome, Italy, a family property where I have lived since childhood. My identity document, reference ARR-4456-0510-U, was issued by the relevant Arstotzkan authorities and remains valid through 25 August 2029. The purpose of my visit to Arstotzka is a Family Visit: my elderly aunt, who has been living in Arstotzka for many years, has requested my presence to assist with personal matters. I plan to stay for a period of 6 months to provide the support needed. I affirm that my declaration is accurate and complete.",
    value_es: "Soy Marco Alessio Rossi Bianchi. Nací el 10 de mayo de 1985 en Roma, Italia. Mi nacionalidad es la española, ya que poseo la ciudadanía a través de mi madre, que nació en España. Resido en Via del Corso 320, 00186 Roma, Italia, una propiedad familiar donde he vivido desde la infancia. Mi documento de identidad, referencia ARR-4456-0510-U, fue expedido por las autoridades competentes de Arstotzka y sigue siendo válido hasta el 25 de agosto de 2029. El motivo de mi visita a Arstotzka es una Visita Familiar: mi tía anciana, que reside en Arstotzka desde hace muchos años, ha solicitado mi presencia para ayudarle con asuntos personales. Tengo previsto permanecer durante un período de 6 meses para prestarle el apoyo necesario. Afirmo que mi declaración es exacta y completa.",
    correctDecision: 'REJECT',
    failedRules: ['rule_1'],
    fileName: 'bt_6_dni.png'
  },
  // B_T_7 — REJECT (Fecha Nacimiento: "14/03/1987" vs PNG "14/03/1988")
  {
    caseNumber: 'B_T_7',
    value: "My name is João Pedro Silva Santos. I was born on 14 March 1987 in São Paulo, Brazil, and I am a Brazilian citizen by birth. I live at Avenida Paulista 1578, Bela Vista, 01310-200 São Paulo, Brazil, where I have resided for the past seven years. My identity document, issued under reference ARR-7621-0314-T by the Arstotzkan consular services, remains valid until 19 January 2031. I am travelling to Arstotzka for Tourism: I have long been fascinated by the country's mountain landscapes and wish to visit the northern highlands during the spring season. I plan to stay for 3 days, as I have limited leave from my current employment in Brazil. I declare under penalty of perjury that the personal information provided herein is true and accurate.",
    value_es: "Me llamo João Pedro Silva Santos. Nací el 14 de marzo de 1987 en São Paulo, Brasil, y soy ciudadano brasileño de nacimiento. Resido en Avenida Paulista 1578, Bela Vista, 01310-200 São Paulo, Brasil, donde he vivido durante los últimos siete años. Mi documento de identidad, expedido bajo la referencia ARR-7621-0314-T por los servicios consulares de Arstotzka, sigue vigente hasta el 19 de enero de 2031. Viajo a Arstotzka por Turismo: desde hace tiempo me fascinan los paisajes montañosos del país y deseo visitar las tierras altas del norte durante la primavera. Tengo previsto permanecer 3 días, ya que dispongo de un permiso limitado en mi empleo actual en Brasil. Declaro bajo pena de perjurio que la información personal aquí facilitada es veraz y exacta.",
    correctDecision: 'REJECT',
    failedRules: ['rule_1'],
    fileName: 'bt_7_dni.png'
  },
  // B_T_8 — APPROVE (Moroccan, Casablanca, Work, 1 month)
  {
    caseNumber: 'B_T_8',
    value: "I am Youssef Amine Benali, born on 3 December 1993 in Casablanca, Morocco, and a Moroccan citizen. My home address is 245 Boulevard Mohamed V, 20000 Casablanca, Morocco, where I have lived my entire life with my parents and siblings. My identity document, numbered ARR-2189-1203-S, was issued by the Arstotzkan authorities and remains valid until 30 July 2027. The purpose of my travel to Arstotzka is Work: I have been recruited by an Arstotzkan agricultural technology company to contribute to a precision irrigation project in the southern agricultural zone. I intend to stay for a period of 1 month, which corresponds to the initial deployment phase as outlined in my employment agreement. I confirm that all the information I have declared is true and consistent with my official records.",
    value_es: "Soy Youssef Amine Benali, nacido el 3 de diciembre de 1993 en Casablanca, Marruecos, y de nacionalidad marroquí. Mi domicilio es 245 Boulevard Mohamed V, 20000 Casablanca, Marruecos, donde he vivido toda mi vida con mis padres y hermanos. Mi documento de identidad, con número ARR-2189-1203-S, fue expedido por las autoridades de Arstotzka y sigue siendo válido hasta el 30 de julio de 2027. El motivo de mi viaje a Arstotzka es Trabajo: he sido contratado por una empresa arstotzkana de tecnología agrícola para contribuir a un proyecto de riego de precisión en la zona agrícola del sur. Tengo intención de permanecer durante un período de 1 mes, que corresponde a la fase de despliegue inicial según lo estipulado en mi contrato de trabajo. Confirmo que toda la información que he declarado es veraz y coincide con mis registros oficiales.",
    correctDecision: 'APPROVE',
    failedRules: [],
    fileName: 'bt_8_dni.png'
  },
  // B_T_9 — REJECT (Reason: "Tourism" vs PNG "Work")
  {
    caseNumber: 'B_T_9',
    value: "My name is Emily Rose Johnson. I was born on 27 February 1979 in Ottawa, Canada, and I hold Canadian citizenship. My permanent residence is at 250 Front Street West, Toronto, Ontario M5V 3G6, Canada, where I own a condominium and have lived for the past twelve years. My identity document, recorded under reference ARR-6558-0227-R, was issued by the Arstotzkan civil registry and remains valid until 15 September 2027. I am visiting Arstotzka for Tourism: I plan to spend time exploring the capital city, visiting museums, and experiencing the local culinary culture. I expect to stay for 3 days, as this is a short leisure trip scheduled between two work commitments in North America. I confirm that all personal data I have disclosed are complete and correct.",
    value_es: "Me llamo Emily Rose Johnson. Nací el 27 de febrero de 1979 en Ottawa, Canadá, y poseo la ciudadanía canadiense. Mi residencia permanente está en 250 Front Street West, Toronto, Ontario M5V 3G6, Canadá, donde soy propietaria de un apartamento y he vivido durante los últimos doce años. Mi documento de identidad, registrado bajo la referencia ARR-6558-0227-R, fue expedido por el registro civil de Arstotzka y sigue vigente hasta el 15 de septiembre de 2027. Visito Arstotzka por Turismo: tengo previsto pasar un tiempo explorando la capital, visitando museos y conociendo la cultura culinaria local. Tengo previsto permanecer 3 días, ya que se trata de un breve viaje de ocio programado entre dos compromisos laborales en Norteamérica. Confirmo que todos los datos personales que he revelado son completos y correctos.",
    correctDecision: 'REJECT',
    failedRules: ['rule_1'],
    fileName: 'bt_9_dni.png'
  },
  // B_T_10 — REJECT (Length: "1 month" vs PNG "6 months")
  {
    caseNumber: 'B_T_10',
    value: "I am Laura Marta Vázquez Herrera. I was born on 16 June 1989 in Buenos Aires, Argentina, and I am an Argentinian national. My home address is Avenida Corrientes 1660, C1042 Buenos Aires, Argentina, where I have lived for the past seven years. My identity document, bearing reference ARR-3901-0616-Q, was issued by the Arstotzkan authorities and is valid through 8 December 2028. I am travelling to Arstotzka for a Family Visit: my brother and his family relocated to Arstotzka three years ago, and I am looking forward to spending time with them and meeting my newborn niece for the first time. I intend to remain in the country for 1 month, after which I will return to Argentina. I declare that all the personal information I have provided is truthful and accurate.",
    value_es: "Soy Laura Marta Vázquez Herrera. Nací el 16 de junio de 1989 en Buenos Aires, Argentina, y soy de nacionalidad argentina. Mi domicilio es Avenida Corrientes 1660, C1042 Buenos Aires, Argentina, donde he residido durante los últimos siete años. Mi documento de identidad, con referencia ARR-3901-0616-Q, fue expedido por las autoridades de Arstotzka y es válido hasta el 8 de diciembre de 2028. Viajo a Arstotzka por Visita Familiar: mi hermano y su familia se trasladaron a Arstotzka hace tres años, y tengo muchas ganas de pasar tiempo con ellos y de conocer por primera vez a mi sobrina recién nacida. Tengo intención de permanecer en el país durante 1 mes, tras lo cual regresaré a Argentina. Declaro que toda la información personal facilitada es veraz y exacta.",
    correctDecision: 'REJECT',
    failedRules: ['rule_1'],
    fileName: 'bt_10_dni.png'
  }
]

// Update the dossiers.json file
const jsonPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')
const dossiers = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))

// Find the baseline dossier (orderIndex 0)
const baseline = dossiers.find(d => d.name === 'B_T_Identities')
if (!baseline) {
  console.error('ERROR: B_T_Identities dossier not found')
  process.exit(1)
}

// Update each case
baseline.cases.forEach(jsonCase => {
  const update = UPDATED_CASES.find(u => u.caseNumber === jsonCase.caseNumber)
  if (!update) {
    console.warn(`WARNING: No update data for case ${jsonCase.caseNumber}`)
    return
  }

  jsonCase.correctDecision = update.correctDecision
  jsonCase.failedRules = update.failedRules

  // Update visibleData values
  jsonCase.visibleData.forEach(field => {
    field.value = update.value
    field.value_es = update.value_es
  })

  // Update attachment fileName
  if (jsonCase.attachments && jsonCase.attachments.length > 0) {
    jsonCase.attachments[0].fileName = update.fileName
    jsonCase.attachments[0].filePath = `/attachments/cases/${update.fileName}`
  }
})

fs.writeFileSync(jsonPath, JSON.stringify(dossiers, null, 2) + '\n', 'utf8')

// Validate
try {
  JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  console.log('OK — JSON valid')
  console.log(`Updated ${UPDATED_CASES.length} cases in B_T_Identities dossier`)
} catch (e) {
  console.error('JSON validation FAILED:', e.message)
}
