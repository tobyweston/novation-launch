# Novation Launch: UX research findings and feature inventory

Stage 1 of the [UX redesign brief](ux-redesign-brief.md). For review: nothing here is built yet.
Stage 2 screen concepts (landing page, connect, lesson step) are on a private design canvas:
https://claude.ai/artifact/UCyvVUqQBHHuiBspCQ2R9N
Each recommendation is marked **Evidence** (backed by the cited research), **Hypothesis** (a
design bet to test with learners) or **Constraint** (a fact about the device or the codebase).

## 1. What the app does today

An audit of `src/ui` and the content in `packs/`, as of commit `e1b183c`.

### Screens

| Screen                      | What it does                                                                                                                                                                                                                                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home (`#/`)                 | Lists every Path in order. Each Path shows a "Next up" card and its full lesson list with status.                                                                                                                                                                                                                            |
| Lesson (`#/lesson/:id`)     | Step list on the left, current Step card on the right: instructions, panel schematic with highlighted Controls, links, optional YouTube clip, then Done / Mark as done / Do it for me / Skip. "Hear the finished part" plays the Lesson's target in the Emulator. Ends with "Lesson complete" and a link to the next Lesson. |
| Genre card (`#/genre/:id`)  | Tempo, swing, gear, history, signature patterns, reference tracks, related Lessons.                                                                                                                                                                                                                                          |
| Panel reference (`#/panel`) | Clickable schematic of every Control and its Shift function.                                                                                                                                                                                                                                                                 |
| Emulator (`#/emulator`)     | Transport, tempo, Master Filter and a 4-track drum step grid.                                                                                                                                                                                                                                                                |
| MIDI capture (`#/capture`)  | Developer tool that records what the Device sends.                                                                                                                                                                                                                                                                           |
| Footer                      | Export, import and clear Progress.                                                                                                                                                                                                                                                                                           |
| Header                      | Device status, "Connect your Circuit Tracks", "Use the emulator" switch, and nav to all of the above.                                                                                                                                                                                                                        |

### Content

- 19 Lessons (14 Open, 5 Private), 5 Paths, 4 Genre Cards. All Lessons are marked `draft`.
- **166 Steps: 160 Self-Tick, 3 Detected, 3 Applied.** Only 4 % of Steps give the learner any
  feedback from the Device. Most "practice" is the learner clicking Done after reading.
- Lessons run 5 to 50 minutes and 4 to 15 Steps. Track Builds are the longest (35 to 50 minutes).
- 134 Steps highlight Controls on the panel. No Step uses the `video` field yet.
- 9 Lessons have a target that the Emulator can play ("Hear the finished part").
- Getting started is 10 Lessons. The first demo plays in Lesson 2 ("Hear the first demo" in
  Connect and power), about 15 minutes in.

### Observed problems

1. **Most Steps don't say what success looks or sounds like.** "Program the kick on steps 1, 5, 9
   and 13" has no check beyond the learner's own Done click.
2. **Making your own sound comes late.** A demo plays early (Lesson 2), but the learner doesn't
   program anything of their own until Save and load, the last core Lesson. (Corrected after
   review: an earlier draft said the first demo came about 45 minutes in.)
3. **The home page is a wall of every Path.** Returning learners have to find their place.
4. **Device connection is a status line in the header**, competing with navigation, and the
   Emulator switch has equal weight with "Connect".
5. **Developer tools sit in the main navigation** (MIDI capture).
6. **No light-touch review.** Nothing brings back a skill after its Lesson is done.
7. **Visual design is a neutral default** (system font, light/dark tokens, orange accent) with no
   landing page and no product identity.

## 2. Research findings and how they apply

### F1. Guide beginners explicitly; don't leave them to discover

**Evidence.** Novices learn more from explicit guidance and worked examples than from
minimally guided discovery, because problem solving without schemas overloads working memory
(Kirschner, Sweller and Clark, 2006; Sweller, 1988). The advantage reverses as learners gain
expertise (Kalyuga et al., 2003).

**Applies as:** keep step-by-step Lessons for beginners. Add a "try it yourself" challenge at the
end of each Skill Lesson that removes the step-by-step help, and let returning learners skip
Getting started steps they already know (expertise reversal).

### F2. Put the words next to the thing they describe

**Evidence.** Integrating related words and pictures in space and time gives substantial learning
gains, most of all for complex material (Ginns, 2006, meta-analysis of 50 studies). Cueing what
to look at (the signalling principle) helps novices find the relevant part of a busy display
(Mayer, 2021).

**Applies as:** the panel schematic should sit beside the instruction, at a size you can read at
arm's length, with the relevant Controls lit and labelled and everything else dimmed. Today the
panel sits below the instructions and the highlight is subtle.

**Hypothesis:** learners look between screen and device less if the on-screen highlight uses the
same colour language as the Device's own pads.

### F3. One step at a time, at the learner's pace

**Evidence.** Breaking a lesson into learner-paced segments helps when material is complex for
the learner (Mayer, 2021, segmenting principle). Cognitive load theory recommends removing
anything that doesn't serve the current step (Sweller, 1988).

**Applies as:** the lesson screen should show one Step large, with the rest of the Lesson
reduced to a slim progress strip. Sources, genre background and the full step list move out of
the way until asked for.

### F4. Start with something real, and plan for mistakes

**Evidence.** Minimalist instruction for learning devices and software starts learners on
meaningful tasks quickly, cuts passive reading, and builds in error recognition and recovery
(van der Meij and Carroll, 1995). Training that treats errors as part of learning gives better
transfer than error-avoidant training (Keith and Frese, 2008, d = 0.44 overall, larger for
transfer).

**Applies as:**

- Keep the early demo, and look for a way to let learners make a sound of their own sooner
  (see §4).
- Give each tricky Step a short "Not working?" panel with the two or three most common slips
  (for example: "Pads not lighting? You may be in Mixer view; press the Drum 1 button.").
- Cut instruction text. Many Steps are 80+ words; aim for one action per Step and under 50 words.

### F5. Feedback must be timely, specific and about the task

**Evidence.** Feedback is among the strongest influences on learning, but its effect depends on
type: task- and process-level feedback helps; praise and vague feedback do little and can harm
(Hattie and Timperley, 2007; Kluger and DeNisi, 1996). Formative feedback works best when it is
specific and tied to clear goals (Shute, 2008; Black and Wiliam, 1998). Step-level ("inner loop")
feedback is where tutoring systems gain most (VanLehn, 2011).

**Applies as:** every Step should state its success criterion ("You'll know it's right when the
kick plays on every beat"). Where the Device reports the action, the app confirms it and names
what it heard. Where it can't, the learner checks themselves against the criterion, often by
listening to the target.

**Constraint:** the app can only confirm what the Device sends over MIDI: notes played on pads,
CC/NRPN from knobs, Program Change, clock and transport (ADR 0002). It cannot read pattern
contents or screen state. Changing views sends nothing.

**Hypothesis to verify with a MIDI Capture:** with MIDI Note Tx on (the default), the Device
sends the sequencer's notes as a Pattern plays. If so, the app could check a programmed beat by
listening to one bar of playback and comparing it with the target, which would turn dozens of
Self-Tick Steps in the beat-building Lessons into Detected ones. This needs capturing before any
Lesson promises it.

### F6. Clear goals and visible progress build confidence

**Evidence.** Specific, achievable goals improve performance more than "do your best" (Locke and
Latham, 2002). Mastery experiences are the strongest source of self-efficacy (Bandura, 1977).

**Applies as:** each Lesson opens with "By the end you'll have…" and a playable target, and ends
by playing back what the learner made. The home screen leads with one next action, not every Path.

### F7. Spaced, retrieval-based review

**Evidence.** Retrieving something from memory strengthens it more than re-reading (Roediger and
Karpicke, 2006), and spacing practice beats massing it (Cepeda et al., 2006). Both are rated
high-utility (Dunlosky et al., 2013).

**Applies as (Hypothesis on format):** a short "Warm-up" at the start of a session: two or three
quick tasks from earlier Lessons ("Set the tempo to 124"), detected where possible. Optional and
skippable.

### Adapted from the Formative Assessment Loop Designer skill

The skill assumes an AI tutor that can ask questions and read free-text answers. This app's
evidence comes from the Device, not from answers, so the loop is adapted:

| Loop                | Evidence the app has                                                  | What changes as a result                                                                                                                            |
| ------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inner (each Step)   | Detected MIDI; "Not working?" opened; time on Step; manual completion | Detected → confirm and say what was heard. "Not working?" opened → show recovery tips for that Step. Long time on Step → offer the tips unprompted. |
| Outer (each Lesson) | Challenge passed or skipped; steps completed manually vs detected     | Challenge passed → suggest the next Lesson. Skipped → offer to revisit in a Warm-up.                                                                |
| Across sessions     | Lessons done and when                                                 | Pick Warm-up tasks from Skills not practised recently.                                                                                              |

Its claimed effect sizes for formative assessment (Black and Wiliam, 1998) apply to classroom
practice broadly, not to this app. Treat the loop as evidence-informed, not proven.

## 3. Feature inventory: keep, change, drop

Approval needed on every **Change** and **Drop**.

| Feature                                              | Decision      | Notes                                                                                                                     |
| ---------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Paths, Lessons, Steps, three Step kinds              | Keep          | Sound model.                                                                                                              |
| Detected Steps                                       | Keep, expand  | Use more where MIDI allows (F5).                                                                                          |
| Applied Steps ("Do it for me")                       | Keep          | Rename "Set it up for me" so it reads as setup, not cheating.                                                             |
| Panel schematic with highlights                      | Change        | Larger, beside the instruction, dim everything else, show what was heard.                                                 |
| Step list                                            | Change        | Slim progress strip; full list on demand.                                                                                 |
| Hear the finished part                               | Keep, promote | Shown at the start ("Here's where you're heading") and at the end ("Compare with yours").                                 |
| Genre Cards                                          | Change        | Out of the main flow; linked from the Lesson intro and Path page.                                                         |
| Panel reference                                      | Keep          | Move into a "Reference" area with the Genre Cards.                                                                        |
| Emulator                                             | Change        | Remove from main nav. Offer it on the connect screen as "No Circuit Tracks to hand? Try the emulator", plainly secondary. |
| MIDI capture                                         | Change        | Hide from learners; reachable by URL only (`#/capture`) for development.                                                  |
| Home page listing every Path                         | Drop          | Replaced by landing page plus a "Your learning" page with one next action.                                                |
| Export/import/clear Progress                         | Keep          | Move to a small Settings panel.                                                                                           |
| YouTube `video` field                                | Keep          | Unused today; keep for Steps where motion helps (knob technique).                                                         |
| Existing saved Progress and legacy device-choice key | Drop          | Brief says no migration. Progress format moves to version 2.                                                              |
| New: landing page                                    | Add           | Cinematic hero, explanation, independence statement, Start / Continue.                                                    |
| New: connect flow                                    | Add           | A guided first-run screen instead of the header status.                                                                   |
| New: success criteria and "Not working?"             | Add           | Two new optional Step fields: `success` and `troubleshoot`.                                                               |
| New: end-of-Lesson challenge                         | Add           | One per Skill Lesson, with help hidden.                                                                                   |
| New: Warm-up                                         | Add (later)   | After the core redesign; Hypothesis.                                                                                      |

## 4. Proposed content and progression changes

1. **Keep the Getting started order for now.** An earlier draft proposed moving registration and
   firmware to the end. On a closer read, later Lessons refer back to Easy Start and Components
   (Connect to app, Save and load), the firmware update matters for the Lessons to match the
   device, and the first demo already plays in Lesson 2. Reordering needs those Lessons rewritten
   too, so it is deferred. **Open question:** add a short "make your first beat" moment before
   Save and load?
2. **Split long Lessons** over 25 minutes into parts of about 10 to 15 minutes, each ending in
   something you can hear (all Track Builds, synth-pop groove, D&B two-step).
3. **Add a `success` line to every Step**, and `troubleshoot` tips to the 20 to 30 Steps most
   likely to go wrong (first use of Shift, view changes, saving).
4. **Rewrite Steps to one action each**, under about 50 words.
5. **Convert Self-Tick to Detected** wherever the Device reports the action. Candidates today:
   pressing Play (transport), tempo changes (clock rate), pad hits in drum Lessons, knob turns.
   Beat checking depends on the capture in F5.
6. **Add a challenge** to each Skill Lesson ("Make a new beat with the kick on every beat and a
   clap on 2 and 4, without the guide").

## 5. Usability testing plan

Five to eight Circuit Tracks beginners, moderated, think-aloud, 60 minutes each, own device or a
provided one. Five users find most usability problems in a round (Nielsen, 2000), so plan two
rounds with fixes between.

| Task                                    | Success criteria                                                                                      |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| First entry: land on the page and start | Says what the app is and that it isn't made by Novation; reaches Lesson 1 in under 2 minutes unaided. |
| Connect the device                      | Connects in Chrome without help, or understands why not (browser, permission) and recovers.           |
| Complete a Lesson                       | Finishes "Panel tour" or a beat Lesson; can say what each Step asked.                                 |
| Recover from a mistake                  | Given a planted slip (wrong view), uses "Not working?" or the panel to recover.                       |
| Resume later                            | Returns next day, finds Continue, picks up at the right Step.                                         |
| Without the device                      | Finds the emulator, understands it's a stand-in.                                                      |

Also measure: confidence (1–7) before and after, and a one-week follow-up: "Have you made
anything on the Circuit Tracks since?"

**Unresolved questions:** Do learners prefer one Step at a time or a scrollable list? Does
"Set it up for me" help or undercut confidence? Will learners use Warm-ups? How long does a
typical sitting last?

## 6. Accessibility and quality checks for the build

Keyboard access to every action, visible focus, WCAG 2.2 AA contrast (4.5:1 text, 3:1 UI), the
panel schematic described in text, `prefers-reduced-motion` honoured (static poster instead of
video, no scroll effects), video muted by default with a visible sound and pause control, and the
whole journey usable when video fails to load or MIDI is unavailable.

## 7. Risks for your decision

- **Name and branding.** "Novation Launch" uses Novation's trademark, and a cinematic dark
  look modelled on their product page increases the chance of being read as official. Before
  public release, consider a name that doesn't start with "Novation" (for example "Launch for
  Circuit Tracks") and get trademark advice. The concepts carry a clear independence line either
  way.
- **Hero video.** The Higgsfield connector in this environment is read-only: it can browse models
  and check credits but cannot generate. Generation needs the full Higgsfield connector or the
  web app. The concepts use an original animated placeholder, clearly labelled, with a storyboard.
  Uploading reference photos of the Circuit Tracks to any service needs your approval and
  rights to those images.
- **Private Pack.** The 80s-classics Lessons must stay out of any public build (ADR 0005).

## 8. Implementation status

Built after the concepts were approved (December 2026):

- Landing page with Start from the box / Continue learning, an animated pad grid in place of the
  hero video (with pause, and still under reduced motion), and the independence statement.
- Connect screen (`#/start`) with recovery help for blocked MIDI and unsupported browsers, and the
  emulator as a secondary option.
- Your lessons (`#/learn`) leading with one next action, then every Path.
- Lesson player: one Step at a time with the panel beside it (other controls dimmed), "You'll know
  it's right when", "Not working?", "Heard it: …" after a Detected Step, a step progress strip,
  focus moved to each new Step, and "Set it up for me" for Applied Steps.
- New optional Step fields `success` and `troubleshoot`, with content on all 54 required Steps of
  Getting started (including Panel tour), and troubleshooting on the 13 most error-prone.
- MIDI capture is reachable only by URL. The emulator controls are linked from the device badge
  while the emulator is in use. The legacy device-choice key is no longer read.

Not done yet:

- `success` and `troubleshoot` for the genre Lessons and the Private Pack.
- End-of-Lesson challenges, splitting long Lessons, Warm-ups.
- Converting more Self-Tick Steps to Detected (needs MIDI Captures, see F5).
- The hero video itself, and a decision on the product name (§7).
- Usability testing (§5).

## References

- Bandura, A. (1977). Self-efficacy: Toward a unifying theory of behavioral change. _Psychological Review_, 84(2), 191–215. https://doi.org/10.1037/0033-295X.84.2.191
- Black, P., & Wiliam, D. (1998). Assessment and classroom learning. _Assessment in Education_, 5(1), 7–74. https://doi.org/10.1080/0969595980050102
- Cepeda, N. J., et al. (2006). Distributed practice in verbal recall tasks. _Psychological Bulletin_, 132(3), 354–380. https://doi.org/10.1037/0033-2909.132.3.354
- Dunlosky, J., et al. (2013). Improving students' learning with effective learning techniques. _Psychological Science in the Public Interest_, 14(1), 4–58. https://doi.org/10.1177/1529100612453266
- Ginns, P. (2006). Integrating information: A meta-analysis of the spatial contiguity and temporal contiguity effects. _Learning and Instruction_, 16(6), 511–525. https://doi.org/10.1016/j.learninstruc.2006.10.001
- Hattie, J., & Timperley, H. (2007). The power of feedback. _Review of Educational Research_, 77(1), 81–112. https://doi.org/10.3102/003465430298487
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. _Educational Psychologist_, 38(1), 23–31. https://doi.org/10.1207/S15326985EP3801_4
- Keith, N., & Frese, M. (2008). Effectiveness of error management training: A meta-analysis. _Journal of Applied Psychology_, 93(1), 59–69. https://doi.org/10.1037/0021-9010.93.1.59
- Kirschner, P. A., Sweller, J., & Clark, R. E. (2006). Why minimal guidance during instruction does not work. _Educational Psychologist_, 41(2), 75–86. https://doi.org/10.1207/s15326985ep4102_1
- Kluger, A. N., & DeNisi, A. (1996). The effects of feedback interventions on performance. _Psychological Bulletin_, 119(2), 254–284. https://doi.org/10.1037/0033-2909.119.2.254
- Locke, E. A., & Latham, G. P. (2002). Building a practically useful theory of goal setting and task motivation. _American Psychologist_, 57(9), 705–717. https://doi.org/10.1037/0003-066X.57.9.705
- Mayer, R. E. (2021). _Multimedia Learning_ (3rd ed.). Cambridge University Press.
- Nielsen, J. (2000). Why you only need to test with 5 users. Nielsen Norman Group. https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. _Psychological Science_, 17(3), 249–255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Shute, V. J. (2008). Focus on formative feedback. _Review of Educational Research_, 78(1), 153–189. https://doi.org/10.3102/0034654307313795
- Sweller, J. (1988). Cognitive load during problem solving. _Cognitive Science_, 12(2), 257–285. https://doi.org/10.1207/s15516709cog1202_4
- van der Meij, H., & Carroll, J. M. (1995). Principles and heuristics for designing minimalist instruction. _Technical Communication_, 42(2), 243–261.
- VanLehn, K. (2011). The relative effectiveness of human tutoring, intelligent tutoring systems, and other tutoring systems. _Educational Psychologist_, 46(4), 197–221. https://doi.org/10.1080/00461520.2011.611369

DOIs for Ginns (2006) and Keith and Frese (2008) were checked against publisher-indexed records;
the others are from standard bibliographies and should be spot-checked before publication.
