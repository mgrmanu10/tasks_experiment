// Names of a participant's export folder and of its full_experiment files. The
// contents of full_experiment.csv are built by buildFullExperimentCsv
// (export-normalized.ts), next to the other CSVs of the export.

const formatTimestamp = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, '0')
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate())
  ].join('') + `_${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
}

export function buildFullExperimentExportPaths(participantId: string, createdAt: Date) {
  const timestamp = formatTimestamp(createdAt)
  const folderName = `${participantId}_${timestamp}`

  return {
    folderName,
    csvFileName: `${folderName}_full_experiment.csv`,
    pdfFileName: `${folderName}_full_experiment.pdf`
  }
}
