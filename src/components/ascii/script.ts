/* Arabic-script text (Persian, Arabic) joins its letters, so per-letter
   scramble/typing effects break the shapes. Those effects show the final text
   instantly instead (same path as reduced motion). */
const JOINED_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

export function hasJoinedScript(text: string): boolean {
  return JOINED_SCRIPT.test(text);
}
