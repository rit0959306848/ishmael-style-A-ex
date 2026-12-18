# realistic-stills: writing prompts for realistic, cinematic stills (part of ishmael-style-A-ex)

Our own condensed craft notes (written 2026-11-24 from the techniques of the public repo hoodini/ai-agents-skills "image-master", chapters 01, 02, 08 read in full and the core SKILL.md; chapters 04, 07, 11 only as summarised there - NOT read in full; its political war-themed examples were deliberately left out). Examples below are ours.

Use this when the owner asks for image prompts, to improve stills, or when a generated still looks plastic / fake. In the clip pipeline the owner makes the 15 stills himself in ChatGPT (step 2 of his workflow); we write or polish the prompts.

## Prime rule
Models draw the average of their training images (retouched stock photos). Prompt toward specific, messy, physical, photographic detail; never ask for "beautiful / perfect / 8k / hyperrealistic / masterpiece / cinematic masterpiece / octane / unreal engine / HDR / stunning / flawless / glowing". Describe what you WANT; do not forbid ("no extra fingers" still plants fingers). Tools that ignore negatives: ChatGPT image, Nano Banana, Reve. Tools that use them: Stable Diffusion based generators (see the end).

## The 8-block prompt order (every prompt, in this order)
1. CAPTURE - medium + a real camera, lens, aperture, film: "Candid documentary photograph, Canon EOS R5, 50mm f/1.8, Kodak Portra 400, subtle film grain".
2. SUBJECT - 1-2 heroes, simple explicit pose, gaze, closed-mouth expression.
3. MOMENT - the decisive instant (what just happened / is about to).
4. STAGE - place + three planes (foreground / midground / background) + a hint of haze far away.
5. LIGHT - ONE source with direction and the shadow it casts: "low sun through a window on the left, long soft shadows to the right".
6. COLOR + TEXTURE - one colour logic (warm subject vs cool field, or one vivid accent in a muted frame) + surface callouts (pores, creases, dust, wear).
7. POV + COMPOSITION - angle, where the eye travels, negative space.
8. MOOD - one narrative device in a short phrase.
Every prompt is written out in full and copy-paste ready: never "same as the previous one but...". Repeat the shared text in each prompt.

## Skin, faces, hands
- Anti-plastic words: visible skin pores, fine lines, vellus peach fuzz, subtle natural skin oil, uneven skin tone, slight redness, slight natural facial asymmetry, subsurface scattering, natural catchlight in each eye. Pair with light that reveals texture (window light raking across the face, one key at 45 degrees); flat light hides pores.
- Faces large in frame (head and shoulders). Small or crowd faces melt. Prefer 1-2 people, closed-mouth expression (teeth often fail). Be explicit about the gaze.
- Hands: hide or simplify - relaxed at the sides, in pockets, clasped, resting flat on a surface, or holding ONE simple solid object; crop above the wrists when hands are not the subject. If a hand still breaks, regenerate or repair only that hand.
- Body pose simple; crop out feet/legs when not needed.
- Resolution matters: real pores need large output; ask for the largest size the tool gives.

## Light, optics, depth, materials (physics a forensic eye checks)
- ONE light source; name it and the shadow direction. Several impossible shadow directions is the first forgery tell.
- Reflections must contain the real scene ("the window glass reflects the street outside"); one sharp catchlight per eye matching the key.
- Real lens language: 24mm wide, 35mm documentary, 50mm natural, 85mm portrait; always give an f-stop (f/1.8 soft background, f/8 deep focus).
- Depth: three named planes + haze or dust in the air.
- Materials: surface + how light behaves + wear ("linen shirt, coarse weave, natural creases"; "brushed steel with fingerprints").
- Motion with a real shutter: 1/2000s frozen, 1/30s blur.

## Impact (so the frame is not dead)
Colour: warm-vs-cool split, or one vivid accent in a muted frame. Composition: leading lines ending on the subject, negative space, subject separated from background (rim light). Name the emotional moment and one small human detail (breath, a held glance, fingers on a cup). A technically clean but emotionless frame is a dead frame.

## Our house rules (owner-specific)
- 9:16 vertical for the clips (1080x1920). Ishmael-style keys the speaker at the bottom and crops/cuts out subjects, so keep the hero in the upper two thirds, one clear subject on a simple readable background (also makes `remove-background` cut-outs clean), and leave calm space where the red keywords appear.
- Never show the face of the Prophet (peace be upon him) or companions; show hands, backs, silhouettes, objects, places instead. Be careful with anything religious: no invented depictions.
- No brand logos or real-company marks in the image (de-brand rule); no real public figures.
- Avoid text in the image. If a sign is needed, quote 1-3 short ALL-CAPS English words, or leave the area blank and add Thai text in post (image models mangle Thai).
- Medical-education context: no gore; keep dignified, calm lighting. Check the model's licence before commercial use (see the local generator notes at the end).
- Avoid politically charged scenes and examples.
- Image content rules (owner order 2026-11-27, MANDATORY for every illustration still of every clip): (1) NO women in any image: no female figure, face, hands, silhouette, distant person or crowd member. (2) Every man shown is fully and modestly clothed: long sleeves, long trousers, closed collar; no short sleeves, shorts, tank tops, rolled-up sleeves showing forearms. (3) No nudity at all, not even a bare upper body: no shirtless, bare chest, bare shoulders or bare arms. How to write prompts: say "a man in a long-sleeved shirt and long trousers"; for groups say "men" or leave the place empty; never write woman, girl, lady, female, colleagues, staff, people or crowd without making them men; prefer objects, places, backs of men, hands in long sleeves. Safeguards: gen_stills.py appends these rules to the positive prompt and sends them as the negative prompt, but Z-Image Turbo runs at cfg 1.0 where negatives are ignored; the real protection is the positive wording plus LOOKING AT EVERY still and re-rolling any that shows a woman, bare skin or short sleeves. This governs generated illustrations only; the real speaker footage is not changed.
- For a SET of 15 stills keep one "Style Lock" paragraph and paste it verbatim into every prompt: same film stock, same grain, one lighting principle, one colour grade, one aspect ratio. Range comes from varying lens, distance, time of day and emotion, not from changing the look.
- A recurring character: generate one hero reference first, then give every prompt the same Character ID block (2-3 unique marks such as a notched ear / a scar / a specific watch) and attach the reference image where the tool allows.

## Pre-flight on the prompt, then QA on the output
Before sending: blacklist words removed? ONE light named with shadow direction? hands hidden or simple? face large, closed mouth, gaze stated? three depth planes? colour logic stated? text avoided? no brand? Then look at the output for the known tells: extra/fused fingers, melted teeth or ears, plastic skin, two shadow directions, reflections that do not match the scene, dead eyes without catchlights, garbled text, near-duplicate frames in the set. Fix the ONE weak element (reroll or local repair) rather than rewriting everything.

## Our worked examples (full prompts, positive only, 9:16)
Style Lock used in all three: "Shot on Kodak Portra 400, subtle film grain, one motivated warm light source against a cool muted background, natural unretouched skin and surfaces, muted editorial colour grade, vertical 9:16 composition."

1. Consultation (portrait, clinic):
"Candid documentary photograph, Canon EOS R5, 85mm f/1.8, Kodak Portra 400, subtle film grain. A Thai doctor in his fifties in a plain blue clinic shirt sits at a wooden desk, hands resting flat on a closed folder, listening with a calm closed-mouth expression, eyes directed at the camera with a natural catchlight in each eye. The moment right after a patient has said something difficult. Foreground: out-of-focus stethoscope edge; midground: the doctor; background: a softly blurred shelf of books and a pale wall. One light: late-morning window light from camera-left raking across his face, soft shadows falling to the right. Visible skin pores, fine lines, slight natural facial asymmetry, uneven skin tone, faint peach fuzz. Warm skin against a cool pale-blue wall. Eye-level angle, head and shoulders large in the frame, calm negative space above his head. Mood: quiet, attentive, trustworthy. Vertical 9:16."

2. Alone at night (mood, no face):
"Documentary photograph, Sony A7 IV, 35mm f/2, CineStill 800T look with faint halation around the lamp, subtle film grain. A man seen from behind, in a plain grey T-shirt, sits alone at a long wooden dining table, hands clasped on the table, shoulders slightly lowered, an untouched glass of water in front of him. The moment after everyone has left the room. Foreground: the table grain and a folded cloth; midground: the man; background: a dark doorway with a thin line of corridor light. One light: a single bare pendant lamp above the table, warm, casting a pool of light and short shadows straight down. Wood grain with scratches and a faint ring from a cup; linen shirt creases at the shoulders. Warm lamp-lit table against a cool dark room. Slightly high rear angle, the man in the lower third, generous dark negative space above. Mood: loneliness and quiet resolve. Vertical 9:16."

3. Hope (landscape, no people):
"Landscape photograph, Nikon Z8, 24mm f/8, Fujifilm Pro 400H feel, subtle film grain. A narrow dirt path winding up a grassy hill toward a low ridge at first light, dew on the grass, a single small tree on the crest. The moment the sun clears the ridge. Foreground: wet grass blades and a few stones sharp in focus; midground: the path leading up; background: layered hills fading to cool blue haze. One light: low sun rising behind the ridge, rim-lighting the grass tips, long shadows falling toward the camera. Water droplets catching the light, soft mist in the valley. Warm gold on the grass against cool blue shadows and haze. Low angle, the path as a leading line ending at the tree, large calm sky above. Mood: a fresh start. Vertical 9:16."

## Local image generator of the ex build (Z-Image Turbo, NVIDIA GPU)
`scripts/gen_stills.py` runs Z-Image Turbo (bf16, Qwen3 4B text encoder, ae VAE) in a local ComfyUI: 704x1280, 8 steps, sampler res_multistep, scheduler simple, cfg 1.0. It follows long plain-English instructions well (better than the old Realistic Vision for "two men, one in a white coat"), so write full sentences about who, what and where. A known weakness seen in a CPU test: it may roll up sleeves or open the collar unless told, so say "long sleeves buttoned at the cuffs, collar closed" in the prompt. The distilled model ignores the negative prompt at cfg 1.0; `gen_stills.py` still sends the owner's image rules as the negative prompt and appends them to the positive prompt whenever a person may appear. Raise `--cfg` (1.5-2.5, untested) to make the negative prompt count. The old CPU generator (Realistic Vision V5.1 + LCM LoRA, 320x576) was removed from this build; the plain style-A plugin still has it.
