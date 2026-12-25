# Firebase Architecture Plan

## Goal

Use Firebase as the shared backend while keeping the product behavior:

- the app is a dedicated learning resource for
  `초등학교 3~6학년 영어 YBM(최) 교과서`
- admins sign in with Google, register an admin name, then wait for
  project-admin approval
- each admin owns their own vocabulary sets and sentence sets
- everyone, students included, signs in with a verified `@dc.es.kr` Google
  account; Firestore rules reject every other request
- after signing in, students enter directly through `grade -> unit` (no school or teacher
  selection) and load only published `와이비엠 최희경` vocabulary sets and
  published sentence sets
- schools and school strings remain in legacy/admin documents only; they are
  no longer selected on the landing page

## Firebase services

- Firebase Authentication
  - Google sign-in for teachers
- Cloud Firestore
  - schools
  - teachers
  - vocabulary sets

## Why Firestore document shape is simplified

The app loads an entire unit at once for listening and speaking activities.
That makes it reasonable to store the word list directly inside the set document.

This avoids:

- extra subcollection reads for every activity
- more complex rules around parent-child documents
- more index requirements for a small classroom-scale dataset

## Collections

### `schools`

Document fields:

- `name`
- `normalizedName`
- `createdAt`

Purpose:

- legacy school directory from the previous multi-school version
- no longer used by student landing or admin onboarding

### `teachers`

Document id:

- teacher Firebase Auth `uid`

Document fields:

- `teacherName`
- `schoolId`
- `schoolName`
- `isActive`
- `createdAt`
- `updatedAt`

Purpose:

- curriculum admin profile (display name and approval state)
- owner profile for the learning-material admin dashboard
- approval source of truth: new profiles use `isActive: false`, and only a
  trusted Firebase Console/Admin SDK operation may activate them

Teacher self-service updates cannot change `isActive`, `schoolId`, or
`schoolName`.

### `gameSettings`

Document id:

- grade (`3`, `4`, `5`, `6`)

Document fields:

- `grade`
- `spaceVoyage` (boolean: show the `우주 여행` entry button to students)
- `marble` (boolean: show the `영단어 마블` entry button to students)
- `updatedBy` (active teacher Firebase Auth `uid`)
- `updatedAt`

Purpose:

- let an approved curriculum admin choose, per grade, whether the student
  home shows the `영단어 우주 여행` and `영단어 마블` entry buttons
- missing documents fall back to both buttons visible, so existing behavior is
  preserved without a data migration
- reads require a signed-in school account; only an active teacher (`teachers/{uid}.isActive == true`)
  can create or update a grade document, `updatedBy` must match the caller, and
  deletes are disabled

### `vocabularySets`

Document id:

- deterministic key from `ownerUid + grade + unit`

Document fields:

- `ownerUid`
- `schoolId`
- `schoolName`
- `teacherName`
- `grade`
- `unit`
- `published`
- `sourceType`
- `items`
- `createdAt`
- `updatedAt`

Writes require an active owner teacher whose bound `schoolId` and
`schoolName` match the set. Existing documents cannot move to another owner
or school.

### `sentenceSets`

Document id:

- deterministic key from `ownerUid + grade + unit` (same encoding as
  `vocabularySets`)

Document fields:

- `ownerUid`
- `schoolId`
- `schoolName`
- `teacherName`
- `grade`
- `unit`
- `published`
- `sourceType` (`manual` or `bulk`)
- `items`
- `updatedAt`

Each item inside `sentenceSets.items`:

- `id`
- `order`
- `text` (canonical sentence including final `.`, `?`, or `!`)
- `tokens` (word tokens plus punctuation tokens, including the final sentence
  punctuation)
- `createdAt`

Purpose:

- store core sentences for the `문장 순서 맞추기` activity separately from
  vocabulary sets
- allow single-unit editing and multi-unit/grade-wide batch saves
- expose only published sentence sets to students; unpublished sets are
  readable only by their signed-in owner teacher

Rules enforce active ownership, bound school identity, immutable owner/school
fields, item counts of 1-30, and `sourceType` values of `manual` or `bulk`.

### `studentProfiles`

Document id:

- `schoolId + grade + normalized student name + device-private capability token`

Document fields include the student scope, immutable `profileToken`, per-activity best
records, earned badges, and timestamps.

Purpose:

- save a student's personal growth history only on the browser that created the
  device-private capability token
- prevent name-only predictable profile reads and writes

The capability token is a random 32-character hexadecimal value stored only in
that browser's local storage. It is never rendered or logged. A browser without
the token does not fetch an existing personal profile; saving there creates a
new device-private profile instead. Consequently, existing personal growth
history starts fresh once on the updated device-private model. Public leaderboard
history remains shared and is not reset by this migration.

Firestore rules allow a `get` of a missing capability document so the first
save transaction can read before it creates the profile. Existing documents
still require the full field and capability-token validation, and listing the
collection remains disabled.

### Leaderboard score bounds

Student leaderboard writes are checked both in the client and Firestore rules:

- Matching: 1-100 solved pairs, 0-7200 whole elapsed seconds, and score no
  greater than `solvedPairs * 100`.
- Fishing: non-negative whole result counts totaling 1-10, and score no greater
  than `correctCount * 140`.
- Typing: 1-500 questions, internally consistent whole-number counts and rounded
  accuracy, 0-86400 whole elapsed seconds, and score no greater than
  `correctCount * 140`.

### `items` array shape

Each item inside `vocabularySets.items`:

- `id`
- `order`
- `word`
- `meaning`
- `imageHint`
- `exampleSentence`
- `createdAt`

## Query strategy

### Teacher

- Auth state from Firebase Auth
- Teacher profile from `teachers/{uid}`
- Teacher set catalog from Firestore query `where("ownerUid", "==", uid)`
- Teacher sentence catalog from `sentenceSets` query `where("ownerUid", "==", uid)`
- Teacher set detail from deterministic document id
- Teacher sentence saves use one deterministic document write per unit, or one
  Firestore batch for multi-unit/grade-wide saves

### Student

- No school or teacher lookup is performed on the landing page.
- Unit list: `vocabularySets` where `published == true`,
  `grade == selectedGrade`, and `publisher == CURRICULUM.publisher`
  (`와이비엠 최희경`), reduced to unique units sorted numerically
- Vocabulary set: `vocabularySets` where `published == true`, `grade`,
  `unit`, and `publisher == CURRICULUM.publisher`; if legacy duplicates exist,
  the most recently updated published set wins
- At the same time as the vocabulary load, the matching published sentence set
  for the same grade and unit and the published sentence unit list for the
  grade are fetched from `sentenceSets`
- The sentence unit belonging to the loaded vocabulary set is preselected in
  the sentence-order unit checkbox panel. Other published units in the same
  grade can be checked and are fetched when the student starts the activity
- Only `published === true` sentence sets are used; missing or unpublished
  sentence sets leave the vocabulary set loaded and show guidance or hide that
  unit from the sentence checklist
- Leaderboard, personal progress, weak-word reports, and bingo contexts use
  the single curriculum scope `ybm-choi-curriculum`
- Independent request generations prevent older unit or set responses from
  overwriting a newer student selection.

## Spreadsheet import

- Browser import supports `.xlsx` only.
- Maximum file size: 5 MiB.
- Maximum data rows: 5,000.
- The complete workbook is parsed and validated before any remote write.
- Publisher metadata and all imported units are committed through one
  Firestore batch, capped at 500 operations.
- Teacher saves and destructive mutations share one serialized coordinator, so
  an older autosave cannot overwrite a later import or revive a deleted set.

## Tradeoffs

### Pros

- no paid Supabase requirement
- natural Google sign-in support
- simpler deployment story for a browser-only app
- simpler set loading because one unit is one document

### Constraints

- the app now targets one textbook (`와이비엠 최희경`), so student queries
  filter on that publisher rather than asking students to choose a school,
  teacher, or publisher
- sentence sets do not duplicate the publisher field; because only the YBM(최)
  curriculum is registered, public sentence sets are resolved by grade and
  unit, preferring the most recently updated published set
- Firestore document size is limited to 1 MiB, so unit word lists should stay modest

## Acceptance checks

1. An admin can sign in with Google and create a pending admin profile with a
   display name.
2. Only an approved active admin can save and publish sets bound to their
   account identity.
3. A student can choose a grade and unit directly on the landing page and load
   the published YBM(최) curriculum set without choosing a school or teacher.
4. A student can load only published sets.
5. A student can load published `sentenceSets` for sentence-order practice,
   while unpublished sentence sets are rejected.
6. A teacher can batch-save sentence sets for multiple units in their bound
   grade, and pending teachers cannot write them.
7. The app still works when Firebase config is missing by showing guidance instead of crashing.
