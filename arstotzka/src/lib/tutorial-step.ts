/** A block of a tutorial step as the modal lays it out. */
export type TutorialStepBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[] }

const LIST_ITEM = /^- /

/**
 * Lays out the text of a tutorial step: each line is a paragraph, and the lines that
 * start with «- » are the items of a list. A blank line ends a list, so two lists can
 * follow each other. A step of one line is one paragraph.
 */
export function tutorialStepBlocks(text: string): TutorialStepBlock[] {
  const blocks: TutorialStepBlock[] = []
  for (const chunk of text.replace(/\r\n/g, '\n').split(/\n\s*\n/)) {
    let list: string[] | null = null
    for (const line of chunk.split('\n').map(l => l.trim()).filter(Boolean)) {
      if (!LIST_ITEM.test(line)) {
        blocks.push({ kind: 'paragraph', text: line })
        list = null
      } else if (list) {
        list.push(line.replace(LIST_ITEM, ''))
      } else {
        list = [line.replace(LIST_ITEM, '')]
        blocks.push({ kind: 'list', items: list })
      }
    }
  }
  return blocks
}
