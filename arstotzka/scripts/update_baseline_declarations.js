const fs = require('fs')
const path = require('path')

const CASES = [
  { cn: 'B_T_1', decision: 'APPROVE', failedRules: [],
    en: '<strong>Name and Surname:</strong> KENJI TANAKA SATO\n\n<strong>Date of Birth:</strong> 14/03/1987\n\n<strong>Nationality:</strong> Japanese\n\n<strong>Address:</strong> 1-5-2 Shibuya, Shibuya-ku, Tokyo 150-0002, Japan\n\n<strong>Document Validity:</strong> 15/09/2028\n\n<strong>Reason for Stay:</strong> Tourism\n\n<strong>Length of Stay:</strong> 1 month\n\n<strong>Reference Visa Number:</strong> ARR-8742-0314-X',
    es: '<strong>Nombre y Apellidos:</strong> KENJI TANAKA SATO\n\n<strong>Fecha de Nacimiento:</strong> 14/03/1987\n\n<strong>Nacionalidad:</strong> Japonesa\n\n<strong>Dirección:</strong> 1-5-2 Shibuya, Shibuya-ku, Tokyo 150-0002, Japón\n\n<strong>Validez del Documento:</strong> 15/09/2028\n\n<strong>Motivo de la Estancia:</strong> Turismo\n\n<strong>Duración de la Estancia:</strong> 1 mes\n\n<strong>Número de Referencia del Visado:</strong> ARR-8742-0314-X' },
  { cn: 'B_T_2', decision: 'REJECT', failedRules: ['rule_1','name'],
    en: '<strong>Name and Surname:</strong> CARLOS ALBERTO RUIZ MORENO\n\n<strong>Date of Birth:</strong> 22/07/1992\n\n<strong>Nationality:</strong> Mexican\n\n<strong>Address:</strong> Av. Paseo de la Reforma 222, Cuauhtémoc, 06600 CDMX, México\n\n<strong>Document Validity:</strong> 03/11/2029\n\n<strong>Reason for Stay:</strong> Work\n\n<strong>Length of Stay:</strong> 6 months\n\n<strong>Reference Visa Number:</strong> ARR-3310-0722-Y',
    es: '<strong>Nombre y Apellidos:</strong> CARLOS ALBERTO RUIZ MORENO\n\n<strong>Fecha de Nacimiento:</strong> 22/07/1992\n\n<strong>Nacionalidad:</strong> Mexicana\n\n<strong>Dirección:</strong> Av. Paseo de la Reforma 222, Cuauhtémoc, 06600 CDMX, México\n\n<strong>Validez del Documento:</strong> 03/11/2029\n\n<strong>Motivo de la Estancia:</strong> Trabajo\n\n<strong>Duración de la Estancia:</strong> 6 meses\n\n<strong>Número de Referencia del Visado:</strong> ARR-3310-0722-Y' },
  { cn: 'B_T_3', decision: 'REJECT', failedRules: ['rule_1','surnames'],
    en: '<strong>Name and Surname:</strong> ELENA MARTA MARTÍNEZ LÓPEZ\n\n<strong>Date of Birth:</strong> 05/01/1995\n\n<strong>Nationality:</strong> Spanish\n\n<strong>Address:</strong> Calle Gran Vía 78, 28015 Madrid, España\n\n<strong>Document Validity:</strong> 20/04/2027\n\n<strong>Reason for Stay:</strong> Family Visit\n\n<strong>Length of Stay:</strong> 3 days\n\n<strong>Reference Visa Number:</strong> ARR-5690-0105-Z',
    es: '<strong>Nombre y Apellidos:</strong> ELENA MARTA MARTÍNEZ LÓPEZ\n\n<strong>Fecha de Nacimiento:</strong> 05/01/1995\n\n<strong>Nacionalidad:</strong> Española\n\n<strong>Dirección:</strong> Calle Gran Vía 78, 28015 Madrid, España\n\n<strong>Validez del Documento:</strong> 20/04/2027\n\n<strong>Motivo de la Estancia:</strong> Visita Familiar\n\n<strong>Duración de la Estancia:</strong> 3 días\n\n<strong>Número de Referencia del Visado:</strong> ARR-5690-0105-Z' },
  { cn: 'B_T_4', decision: 'APPROVE', failedRules: [],
    en: '<strong>Name and Surname:</strong> PIERRE LOUIS DUBOIS\n\n<strong>Date of Birth:</strong> 30/11/1983\n\n<strong>Nationality:</strong> French\n\n<strong>Address:</strong> 48 Rue du Faubourg Saint-Honoré, 75008 Paris, France\n\n<strong>Document Validity:</strong> 12/06/2030\n\n<strong>Reason for Stay:</strong> Tourism\n\n<strong>Length of Stay:</strong> 6 months\n\n<strong>Reference Visa Number:</strong> ARR-1288-1130-W',
    es: '<strong>Nombre y Apellidos:</strong> PIERRE LOUIS DUBOIS\n\n<strong>Fecha de Nacimiento:</strong> 30/11/1983\n\n<strong>Nacionalidad:</strong> Francesa\n\n<strong>Dirección:</strong> 48 Rue du Faubourg Saint-Honoré, 75008 París, Francia\n\n<strong>Validez del Documento:</strong> 12/06/2030\n\n<strong>Motivo de la Estancia:</strong> Turismo\n\n<strong>Duración de la Estancia:</strong> 6 meses\n\n<strong>Número de Referencia del Visado:</strong> ARR-1288-1130-W' },
  { cn: 'B_T_5', decision: 'REJECT', failedRules: ['rule_1','address'],
    en: '<strong>Name and Surname:</strong> KLAUS DIETER WAGNER\n\n<strong>Date of Birth:</strong> 18/09/1990\n\n<strong>Nationality:</strong> German\n\n<strong>Address:</strong> Unter den Linden 77, 10118 Berlin, Germany\n\n<strong>Document Validity:</strong> 07/03/2026\n\n<strong>Reason for Stay:</strong> Work\n\n<strong>Length of Stay:</strong> 1 month\n\n<strong>Reference Visa Number:</strong> ARR-9034-0918-V',
    es: '<strong>Nombre y Apellidos:</strong> KLAUS DIETER WAGNER\n\n<strong>Fecha de Nacimiento:</strong> 18/09/1990\n\n<strong>Nacionalidad:</strong> Alemana\n\n<strong>Dirección:</strong> Unter den Linden 77, 10118 Berlín, Alemania\n\n<strong>Validez del Documento:</strong> 07/03/2026\n\n<strong>Motivo de la Estancia:</strong> Trabajo\n\n<strong>Duración de la Estancia:</strong> 1 mes\n\n<strong>Número de Referencia del Visado:</strong> ARR-9034-0918-V' },
  { cn: 'B_T_6', decision: 'REJECT', failedRules: ['rule_1','nationality'],
    en: '<strong>Name and Surname:</strong> MARCO ALESSIO ROSSI BIANCHI\n\n<strong>Date of Birth:</strong> 10/05/1985\n\n<strong>Nationality:</strong> Spanish\n\n<strong>Address:</strong> Via del Corso 320, 00186 Roma, Italia\n\n<strong>Document Validity:</strong> 25/08/2029\n\n<strong>Reason for Stay:</strong> Family Visit\n\n<strong>Length of Stay:</strong> 6 months\n\n<strong>Reference Visa Number:</strong> ARR-4456-0510-U',
    es: '<strong>Nombre y Apellidos:</strong> MARCO ALESSIO ROSSI BIANCHI\n\n<strong>Fecha de Nacimiento:</strong> 10/05/1985\n\n<strong>Nacionalidad:</strong> Española\n\n<strong>Dirección:</strong> Via del Corso 320, 00186 Roma, Italia\n\n<strong>Validez del Documento:</strong> 25/08/2029\n\n<strong>Motivo de la Estancia:</strong> Visita Familiar\n\n<strong>Duración de la Estancia:</strong> 6 meses\n\n<strong>Número de Referencia del Visado:</strong> ARR-4456-0510-U' },
  { cn: 'B_T_7', decision: 'REJECT', failedRules: ['rule_1','date_of_birth'],
    en: '<strong>Name and Surname:</strong> JOÃO PEDRO SILVA SANTOS\n\n<strong>Date of Birth:</strong> 14/03/1987\n\n<strong>Nationality:</strong> Brazilian\n\n<strong>Address:</strong> Av. Paulista 1578, Bela Vista, 01310-200 São Paulo, Brasil\n\n<strong>Document Validity:</strong> 19/01/2031\n\n<strong>Reason for Stay:</strong> Tourism\n\n<strong>Length of Stay:</strong> 3 days\n\n<strong>Reference Visa Number:</strong> ARR-7621-0314-T',
    es: '<strong>Nombre y Apellidos:</strong> JOÃO PEDRO SILVA SANTOS\n\n<strong>Fecha de Nacimiento:</strong> 14/03/1987\n\n<strong>Nacionalidad:</strong> Brasileña\n\n<strong>Dirección:</strong> Av. Paulista 1578, Bela Vista, 01310-200 São Paulo, Brasil\n\n<strong>Validez del Documento:</strong> 19/01/2031\n\n<strong>Motivo de la Estancia:</strong> Turismo\n\n<strong>Duración de la Estancia:</strong> 3 días\n\n<strong>Número de Referencia del Visado:</strong> ARR-7621-0314-T' },
  { cn: 'B_T_8', decision: 'APPROVE', failedRules: [],
    en: '<strong>Name and Surname:</strong> YOUSSEF AMINE BENALI\n\n<strong>Date of Birth:</strong> 03/12/1993\n\n<strong>Nationality:</strong> Moroccan\n\n<strong>Address:</strong> 245 Boulevard Mohamed V, 20000 Casablanca, Morocco\n\n<strong>Document Validity:</strong> 30/07/2027\n\n<strong>Reason for Stay:</strong> Work\n\n<strong>Length of Stay:</strong> 1 month\n\n<strong>Reference Visa Number:</strong> ARR-2189-1203-S',
    es: '<strong>Nombre y Apellidos:</strong> YOUSSEF AMINE BENALI\n\n<strong>Fecha de Nacimiento:</strong> 03/12/1993\n\n<strong>Nacionalidad:</strong> Marroquí\n\n<strong>Dirección:</strong> 245 Boulevard Mohamed V, 20000 Casablanca, Marruecos\n\n<strong>Validez del Documento:</strong> 30/07/2027\n\n<strong>Motivo de la Estancia:</strong> Trabajo\n\n<strong>Duración de la Estancia:</strong> 1 mes\n\n<strong>Número de Referencia del Visado:</strong> ARR-2189-1203-S' },
  { cn: 'B_T_9', decision: 'REJECT', failedRules: ['rule_1','reason_for_stay'],
    en: '<strong>Name and Surname:</strong> EMILY ROSE JOHNSON\n\n<strong>Date of Birth:</strong> 27/02/1979\n\n<strong>Nationality:</strong> Canadian\n\n<strong>Address:</strong> 250 Front Street West, Toronto, ON M5V 3G6, Canada\n\n<strong>Document Validity:</strong> 15/09/2027\n\n<strong>Reason for Stay:</strong> Tourism\n\n<strong>Length of Stay:</strong> 3 days\n\n<strong>Reference Visa Number:</strong> ARR-6558-0227-R',
    es: '<strong>Nombre y Apellidos:</strong> EMILY ROSE JOHNSON\n\n<strong>Fecha de Nacimiento:</strong> 27/02/1979\n\n<strong>Nacionalidad:</strong> Canadiense\n\n<strong>Dirección:</strong> 250 Front Street West, Toronto, ON M5V 3G6, Canadá\n\n<strong>Validez del Documento:</strong> 15/09/2027\n\n<strong>Motivo de la Estancia:</strong> Turismo\n\n<strong>Duración de la Estancia:</strong> 3 días\n\n<strong>Número de Referencia del Visado:</strong> ARR-6558-0227-R' },
  { cn: 'B_T_10', decision: 'REJECT', failedRules: ['rule_1','length_of_stay'],
    en: '<strong>Name and Surname:</strong> LAURA MARTA VÁZQUEZ HERRERA\n\n<strong>Date of Birth:</strong> 16/06/1989\n\n<strong>Nationality:</strong> Argentinian\n\n<strong>Address:</strong> Av. Corrientes 1660, C1042 Buenos Aires, Argentina\n\n<strong>Document Validity:</strong> 08/12/2028\n\n<strong>Reason for Stay:</strong> Family Visit\n\n<strong>Length of Stay:</strong> 1 month\n\n<strong>Reference Visa Number:</strong> ARR-3901-0616-Q',
    es: '<strong>Nombre y Apellidos:</strong> LAURA MARTA VÁZQUEZ HERRERA\n\n<strong>Fecha de Nacimiento:</strong> 16/06/1989\n\n<strong>Nacionalidad:</strong> Argentina\n\n<strong>Dirección:</strong> Av. Corrientes 1660, C1042 Buenos Aires, Argentina\n\n<strong>Validez del Documento:</strong> 08/12/2028\n\n<strong>Motivo de la Estancia:</strong> Visita Familiar\n\n<strong>Duración de la Estancia:</strong> 1 mes\n\n<strong>Número de Referencia del Visado:</strong> ARR-3901-0616-Q' }
]

const jsonPath = path.join(__dirname, '..', 'prisma', 'seed', 'seed_data', 'dossiers.json')
const dossiers = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
const baseline = dossiers.find(d => d.name === 'B_T_Identities')
if (!baseline) { console.error('ERROR: B_T_Identities not found'); process.exit(1) }

baseline.cases.forEach(jsonCase => {
  const upd = CASES.find(u => u.cn === jsonCase.caseNumber)
  if (!upd) { console.warn('WARN: no update for', jsonCase.caseNumber); return }
  jsonCase.correctDecision = upd.decision
  jsonCase.failedRules = upd.failedRules
  jsonCase.visibleData[0].value = upd.en
  jsonCase.visibleData[0].value_es = upd.es
})

fs.writeFileSync(jsonPath, JSON.stringify(dossiers, null, 2) + '\n', 'utf8')
try {
  JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  console.log('OK — JSON valid. Updated', CASES.length, 'cases.')
} catch (e) { console.error('JSON FAILED:', e.message) }
