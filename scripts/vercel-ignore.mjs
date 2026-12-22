// Vercel "Ignored Build Step" for branch concept-06 (vercel.json → ignoreCommand).
// Concept 6 shares a repository with the other WDE websites but deploys ONLY to its own Vercel project:
// every other project connected to the repository skips this branch. Exit 0 = skip the build, exit 1 = build.
const CONCEPT_6_PROJECT = 'prj_EMznhx3pYSEDbAqcsUVdtbB3R2T9' // wde-uk-concept-06
if (process.env.VERCEL_PROJECT_ID !== CONCEPT_6_PROJECT) {
  console.log('This branch is built only in the wde-uk-concept-06 project. Skipping.')
  process.exit(0)
}
console.log('Building Concept 6.')
process.exit(1)
