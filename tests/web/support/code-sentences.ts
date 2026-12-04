// Sentences a pretend Rovara Code sends in these tests. They are TEST DATA, not a list Cloud knows: Cloud shows whatever sentence Code sends (packages/cloud-server/src/engine-text.ts), so changing one of these
// here changes only what the pretend Code says. Never import this from product code.
export const CODE_CORRECTION_SENTENCES = Object.freeze({
  needsWorkingRole: "Only people with a working role on this project can do that.",
  needsMaintainer: "Only a project maintainer, or an owner or admin of the company, can do that.",
  noteNotYours: "Only the person who wrote a note, or a project maintainer, can do that.",
  noteNotFound: "That note is not there.",
  notARule: "That note is too long to be a lesson. Shorten it to a rule of a few lines first.",
  lessonRefused: "That note cannot be suggested as a lesson. Reword it as advice about the code.",
  lessonsOff: "Lessons are off for this project, so a note cannot be suggested as one.",
  tooMany: "This page has as many notes or marks as it can hold.",
  noSuchClaim: "That claim is not on the page.",
});
