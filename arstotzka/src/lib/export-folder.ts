/**
 * The folder a participant's export is written to, under media/FullExperiment.
 *
 * Each participant has one current folder, rewritten from scratch on every export:
 *   - finished:   "<participant>_<UTC finish time>", fixed once the experiment ends;
 *   - unfinished: "<participant>_partial", so a partial export never lands in, nor
 *     overwrites, the folder of a finished one.
 * When a finished export is written, the participant's partial folder goes away: only
 * the current version stays, and either can be regenerated from the database.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { buildFullExperimentExportPaths } from '../app/end-questionnaire/export'
import { createZip } from './zip'

export const PARTIAL_SUFFIX = '_partial'

export type ExportFile = { name: string; content: string | Buffer }

export function exportFolderName(username: string, finishedAt: Date | null): string {
  return finishedAt ? buildFullExperimentExportPaths(username, finishedAt).folderName : `${username}${PARTIAL_SUFFIX}`
}

/** File names inside a folder, each carrying the folder name so they can be told apart once moved. */
export function exportFileNames(folderName: string) {
  return {
    csv: `${folderName}_full_experiment.csv`,
    xlsx: `${folderName}_full_experiment.xlsx`,
    pdf: `${folderName}_full_experiment.pdf`,
    zip: `${folderName}_full_experiment.zip`,
    codebook: `${folderName}_codebook.csv`
  }
}

/**
 * The participant's folder: `files` and, after them, the ZIP named `zipName` that holds
 * all of them. Whatever is in `files` goes into the ZIP, the PDF included, so the ZIP is
 * the whole folder in one file. If the ZIP cannot be built, the folder goes out without it
 * and `zip` is null.
 */
export async function withArchive(
  files: ExportFile[],
  zipName: string
): Promise<{ zip: ExportFile | null; files: ExportFile[] }> {
  try {
    const zip: ExportFile = { name: zipName, content: await createZip(files) }
    return { zip, files: [...files, zip] }
  } catch (err) {
    console.error('❌ Could not create the ZIP', zipName, err)
    return { zip: null, files }
  }
}

/**
 * The absolute path of `name` inside `baseDir`. The participant chooses their own
 * username, and it ends up in folder and file names, so a name that would leave
 * `baseDir` (a path separator, "." or "..") is refused before anything is written or
 * deleted.
 */
function inside(baseDir: string, name: string): string {
  const base = path.resolve(baseDir)
  const target = path.resolve(base, name)
  if (!name || name === '.' || name === '..' || /[/\\\0]/.test(name) || path.dirname(target) !== base) {
    throw new Error(`Unsafe export name: ${JSON.stringify(name)}`)
  }
  return target
}

/**
 * Writes `files` as the participant's current export folder: the folder is emptied
 * first, so nothing from an earlier export survives in it. A finished export also
 * removes the participant's partial folder. Returns the folder's path.
 */
export async function writeExportFolder(
  baseDir: string,
  username: string,
  finishedAt: Date | null,
  files: ExportFile[]
): Promise<string> {
  const folder = inside(baseDir, exportFolderName(username, finishedAt))
  const partialFolder = inside(baseDir, `${username}${PARTIAL_SUFFIX}`)
  for (const file of files) inside(folder, file.name)

  await rm(folder, { recursive: true, force: true })
  await mkdir(folder, { recursive: true })
  for (const file of files) {
    await writeFile(path.join(folder, file.name), file.content)
  }
  if (finishedAt) await rm(partialFolder, { recursive: true, force: true })
  return folder
}
