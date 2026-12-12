# Novation Launch: UX redesign brief

## Status

Draft for review. Research, a visual direction and key screen concepts must be reviewed and
approved before implementation begins.

## Product and audience

Novation Launch is an independent learning companion for the Novation Circuit Tracks. Its primary
audience is a broad range of Circuit Tracks beginners, including people starting from unboxing.
The central promise is: **go from unboxing to making music, one guided step at a time**.

The experience should put the physical device at the centre while making it clear that the app is
an independent companion, not an official Novation product.

## Goals

- Create a product-led landing page that explains the app and makes visitors excited to start.
- Redesign the entire learning experience to help beginners make progress and build confidence.
- Ground learning-flow and content decisions in research, and implement the agreed improvements
  as part of the overhaul.
- Keep the learning interface calm and usable alongside the physical device.

## Landing page

- Take inspiration from cinematic product storytelling, including Apple product pages and
  [Novation's Circuit Tracks page](https://novationmusic.com/products/circuit-tracks), without
  copying their designs.
- Lead with prominent Novation Launch branding and a cinematic hero video featuring Circuit Tracks.
  Explain what the app does and its independent relationship to Novation.
- Use a clear primary action to start the beginner learning path. Returning learners should still
  see the landing page, with a prominent **Continue learning** action.
- Use restrained motion: video, subtle transitions and selective scroll effects. Hero video
  should be muted by default, with an explicit sound control if audio is available. Provide a
  useful static fallback and respect reduced-motion preferences.
- Make the landing page polished and responsive on mobile as well as desktop.

## Learning experience

- Prioritise desktop and laptop use for lessons. Use the same visual identity as the landing
  page, but keep lesson screens quieter and focused on the task at hand.
- Show contextual device-panel guidance that highlights the controls relevant to each step.
- Encourage learners to connect the physical Circuit Tracks, but allow manual completion when it
  is not connected. Keep the emulator available as an alternative, without giving it equal
  prominence with the device.
- Review the lesson flow, feedback, progression and existing content against learning research.
  Propose changes to the content and progression as well as the interface, and implement the
  changes agreed after review.
- Inventory the existing app's features and capabilities before proposing changes. Retain ideas
  that fit the research and new experience; explicitly identify anything to be dropped or changed
  and obtain approval. This is a fresh start: backwards compatibility and migration of existing
  progress are not required.

## Visual direction

Aim for a premium, cinematic dark aesthetic: near-black surfaces, dramatic product lighting,
restrained colour and large, confident branding. Draw on the visual language of the Circuit Tracks
and Novation without presenting the app as official. Lessons should favour clear hierarchy,
readability and orientation over decorative effects.

## Product video production

Prefer a polished, AI-generated product video for the landing-page hero over a purely CSS-animated
mockup. Aim for professional, cinematic shots that faithfully show the Circuit Tracks, its
controls and lighting. Use approved reference images or footage where the tools support them, and
check generated output for invented controls, inaccurate branding and inconsistent device details.

Claude may use its available native capabilities to produce a storyboard, animatic or rough
preview for review. Do not imply that a preview is a finished production video, or assume a
particular video-generation capability is available. If the desired quality exceeds the available
tools, explain the gap and recommend a practical external production workflow, including costs,
asset and hardware requirements, and the steps requiring human involvement. The user cannot
manually model or animate in Blender or similar tools, so prioritise workflows an AI agent can
execute or straightforward hosted tools that require only simple user actions. Do not make manual
3D production a prerequisite.

Suggested options to evaluate:

- **Preferred AI video tool:** evaluate [Higgsfield](https://higgsfield.ai/) first for
  reference-driven cinematic video generation, including its
  [Claude integration](https://higgsfield.ai/mcp?tab=claude) where available. Confirm access,
  costs, usage rights and whether it preserves the device accurately before committing to it.
- **Alternative:** compare [Runway](https://runwayml.com/product/) and other currently available
  tools for reference-image fidelity, cinematic motion, access, cost and usage rights if
  Higgsfield cannot meet the brief.
- **Accuracy-first fallback:** if generated footage distorts the hardware, animate an approved
  product image with agent-created camera movement and compositing, or use licensed footage.
  Be clear about any remaining limitations rather than presenting a mockup as finished video.

Choose the workflow based on the approved concept, available assets and budget rather than
assuming any one tool guarantees the result. Before sending assets to an external service,
explain what would be uploaded and obtain approval; check the service's terms and the rights to
all input and output assets. Deliver a web-optimised video and poster image, retaining the
muted-by-default, sound-control and reduced-motion requirements above.

## Research and validation

- Investigate evidence relevant to beginner learning, including clear goals, manageable cognitive
  load, hands-on practice and feedback. Cite primary or authoritative sources and explain how
  each recommendation applies to this app; distinguish established evidence from design
  hypotheses.
- Review the existing lessons and device capabilities before promising automatic feedback. MIDI
  can only confirm actions the device actually reports; manual completion remains available.
- Propose a usability-testing plan with beginners, including first entry, connecting the device,
  completing a lesson, recovering from mistakes and resuming later. Identify success criteria
  and unresolved questions; do not present untested hypotheses as proven outcomes.
- Check keyboard access, focus states, contrast, responsive behaviour, reduced motion and media
  controls. Keep the core journey usable when video or other media fails to load.

## Imagery and rights

Novation's product page and video are visual references. Proprietary product media may be
considered for a private prototype, but private use alone does not establish permission: use
third-party images or video only with appropriate permission or a valid licence. Otherwise use
original or appropriately licensed placeholders. Record asset sources, permissions and
attribution requirements, and resolve outstanding rights before any public release. The same
applies to logos and other brand assets.

## Review and delivery

1. Research the learning experience, audit the current app and produce a cited findings summary
   with an inventory of proposed feature changes or removals.
2. Present a visual direction and key screen concepts, including the landing page and lesson
   experience, for approval before implementation.
3. Implement the approved full experience, including agreed learning and content changes.
4. Validate the experience against the agreed criteria and report remaining gaps, untested
   assumptions and any changes to existing capabilities.

## Recommended skills

- [Anthropic frontend-design](https://skills.sh/anthropics/skills/frontend-design): lead the
  distinctive visual direction and frontend implementation.
- [Formative Assessment Loop Designer](https://skills.sh/garethmanning/education-agent-skills/formative-assessment-loop-designer):
  inform the design of practice and feedback loops. It focuses on AI-enabled education, so adapt
  its recommendations to this device-led experience and independently verify its research claims.
- [Vercel Web Design Guidelines](https://skills.sh/vercel-labs/agent-skills/web-design-guidelines):
  review the implementation for interface and accessibility issues.

Skills are aids to the work, not substitutes for cited research or testing with learners.
