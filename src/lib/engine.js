// Live Tutor engine — offline lesson builder + real Groq client + local store.
// No API key lives in this file. The Groq key is entered by the user in
// Settings and kept in localStorage only; without a key the offline engine
// below produces the full lesson for the built-in demos.

export const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODEL = 'openai/gpt-oss-120b';

export const PERSONAS = [
  { id: 'caveman', name: 'Caveman', tagline: 'Me explain like caveman. Short words. Big picture.' },
  { id: 'eli5', name: 'Explain Like I\'m 5', tagline: 'A five-year-old could follow this.' },
  { id: 'simple', name: 'Simple English', tagline: 'Plain words, full meaning, no jargon.' },
  { id: 'exam', name: 'Exam Cram', tagline: 'Short, to the point, only what the paper asks.' },
];

export const DEMO_TOPICS = [
  {
    id: 'alcohol',
    title: 'How the liver handles alcohol',
    subject: 'Biology',
    original:
      'Ethanol is primarily metabolized in the liver by alcohol dehydrogenase (ADH), which oxidizes ethanol to acetaldehyde — a highly reactive and toxic intermediate. Acetaldehyde is subsequently converted to acetate by aldehyde dehydrogenase (ALDH), which is then metabolized to carbon dioxide and water via the citric acid cycle.',
    sourceNote: 'From the Studley Live Tutor reel (@simstudyhacks, 8 Dec 2026).',
  },
  {
    id: 'physics',
    title: 'Energy stored in a solenoid',
    subject: 'Physics',
    original:
      'The energy density u stored in the magnetic field of a solenoid is given by u = B²/2μ₀, where B is the magnetic flux density and μ₀ is the permeability of free space (4π×10⁻⁷ H/m). For a solenoid with n turns per unit length carrying current I, B = μ₀nI, so u = ½μ₀n²I².',
    sourceNote: 'Solenoid energy density — 2nd-year Physics, Chapter 15/16.',
  },
];

// ---------------------------------------------------------------------------
// Drawing-step DSL. Each step is drawn on the whiteboard canvas in order.
//   label  {t:'label', x, y, text, size}
//   circle {t:'circle', x, y, r}
//   rect   {t:'rect', x, y, w, h}
//   arrow  {t:'arrow', x1, y1, x2, y2}
//   stick  {t:'stick', x, y, s}            stick figure, s = scale
//   coil   {t:'coil', x, y, w, h}          solenoid coil (zig-zag)
//   line   {t:'line', x1, y1, x2, y2}
//   drop   {t:'drop', x, y, s}             water droplet
// Canvas is 760 x 460 logical units.
// ---------------------------------------------------------------------------

const ALCOHOL_LESSONS = {
  caveman: {
    simplified:
      'Liver say: ah, poison. Liver smash alcohol. Make safe. Then, pee time.\n\nYou drink. Drink goes to liver. Liver is the body guard. First, liver smash alcohol into a nasty thing called acetaldehyde — that one is worse poison, it makes head hurt. Then liver smash THAT into acetate — safe stuff. Then body burns acetate into air (carbon dioxide) and water. Water leaves as pee. Done. Liver worked hard. Give liver rest.',
    steps: [
      { t: 'stick', x: 90, y: 150, s: 1, note: 'You drink' },
      { t: 'label', x: 60, y: 300, text: 'You drink', size: 20 },
      { t: 'arrow', x1: 150, y1: 180, x2: 250, y2: 180 },
      { t: 'circle', x: 330, y: 180, r: 62 },
      { t: 'label', x: 300, y: 175, text: 'LIVER', size: 22 },
      { t: 'label', x: 280, y: 205, text: 'the body guard', size: 14 },
      { t: 'label', x: 420, y: 120, text: 'Step 1: smash alcohol', size: 18 },
      { t: 'label', x: 420, y: 150, text: '→ acetaldehyde', size: 18 },
      { t: 'label', x: 420, y: 180, text: '(nasty poison! head hurts)', size: 15 },
      { t: 'arrow', x1: 420, y1: 210, x2: 420, y2: 250 },
      { t: 'label', x: 420, y: 275, text: 'Step 2: smash THAT', size: 18 },
      { t: 'label', x: 420, y: 305, text: '→ acetate (safe)', size: 18 },
      { t: 'arrow', x1: 420, y1: 330, x2: 420, y2: 365 },
      { t: 'label', x: 420, y: 390, text: 'Step 3: burn → air + water', size: 18 },
      { t: 'drop', x: 640, y: 400, s: 1 },
      { t: 'label', x: 560, y: 440, text: 'pee time!', size: 20 },
    ],
    flashcards: [
      { front: 'Where is alcohol broken down?', back: 'In the liver.' },
      { front: 'What does alcohol become first?', back: 'Acetaldehyde — a toxic chemical that causes hangovers.' },
      { front: 'What does acetaldehyde become next?', back: 'Acetate — a safe substance the body can burn.' },
      { front: 'What is acetate finally turned into?', back: 'Carbon dioxide and water.' },
      { front: 'Which two enzymes do the smashing?', back: 'ADH (alcohol dehydrogenase) and ALDH (aldehyde dehydrogenase).' },
    ],
    quiz: [
      { q: 'Where is ethanol mainly metabolized?', options: ['Kidney', 'Liver', 'Stomach', 'Lungs'], answer: 1 },
      { q: 'What is the toxic intermediate formed from ethanol?', options: ['Acetate', 'Acetaldehyde', 'Glucose', 'Lactic acid'], answer: 1 },
      { q: 'Which enzyme converts acetaldehyde to acetate?', options: ['ADH', 'ALDH', 'Amylase', 'Lipase'], answer: 1 },
      { q: 'What are the final products of ethanol metabolism?', options: ['Carbon dioxide and water', 'Urea and salt', 'Fat and protein', 'Oxygen and glucose'], answer: 0 },
    ],
  },
  eli5: {
    simplified:
      'Imagine your liver is a little cleaning factory inside your tummy.\n\nWhen you drink alcohol, it goes to the factory. First the factory changes the alcohol into something called acetaldehyde. That thing is actually MORE yucky than the alcohol — it is the reason your head hurts the next morning!\n\nThen the factory quickly changes that yucky thing into acetate, which is safe. Finally your body burns the acetate and turns it into air you breathe out and water you pee out. The factory worked very hard, so it needs a rest.',
    steps: [
      { t: 'stick', x: 90, y: 150, s: 1 },
      { t: 'label', x: 55, y: 300, text: 'You drink a juice', size: 18 },
      { t: 'arrow', x1: 150, y1: 180, x2: 250, y2: 180 },
      { t: 'rect', x: 260, y: 120, w: 150, h: 120 },
      { t: 'label', x: 306, y: 175, text: 'LIVER', size: 22 },
      { t: 'label', x: 275, y: 205, text: 'cleaning factory', size: 15 },
      { t: 'label', x: 440, y: 120, text: '1. Alcohol in', size: 18 },
      { t: 'label', x: 440, y: 150, text: '2. Yucky acetaldehyde', size: 18 },
      { t: 'label', x: 440, y: 180, text: '(this makes heads hurt!)', size: 15 },
      { t: 'label', x: 440, y: 220, text: '3. Safe acetate', size: 18 },
      { t: 'label', x: 440, y: 260, text: '4. Air + water', size: 18 },
      { t: 'arrow', x1: 500, y1: 300, x2: 600, y2: 360 },
      { t: 'drop', x: 620, y: 380, s: 1 },
      { t: 'label', x: 560, y: 430, text: 'out as pee!', size: 18 },
    ],
    flashcards: [
      { front: 'What is the liver like?', back: 'A cleaning factory inside your body.' },
      { front: 'What is acetaldehyde?', back: 'The yucky, toxic thing alcohol turns into first — it causes hangovers.' },
      { front: 'What does the liver turn acetaldehyde into?', back: 'Acetate, which is safe.' },
      { front: 'How does acetate leave the body?', back: 'As carbon dioxide (breathed out) and water (peed out).' },
    ],
    quiz: [
      { q: 'What is the liver in this story?', options: ['A cleaning factory', 'A water tank', 'A muscle', 'A bone'], answer: 0 },
      { q: 'Which chemical makes your head hurt after drinking?', options: ['Acetate', 'Water', 'Acetaldehyde', 'Oxygen'], answer: 2 },
      { q: 'What is the safe chemical the liver makes second?', options: ['Acetate', 'Acetaldehyde', 'Ethanol', 'Glucose'], answer: 0 },
      { q: 'How does the body get rid of acetate?', options: ['As air and water', 'As sweat only', 'It stays forever', 'Through hair'], answer: 0 },
    ],
  },
  simple: {
    simplified:
      'Your liver breaks down alcohol in three steps.\n\nStep 1: An enzyme called ADH turns ethanol (alcohol) into acetaldehyde. Acetaldehyde is toxic — it is the main cause of hangover symptoms like headache and nausea.\n\nStep 2: A second enzyme, ALDH, quickly converts acetaldehyde into acetate, which is harmless.\n\nStep 3: The body burns acetate for energy, producing carbon dioxide (breathed out) and water (removed in urine).\n\nSo the liver takes a poison, makes it briefly worse, then makes it safe and clears it.',
    steps: [
      { t: 'label', x: 40, y: 60, text: 'Alcohol → Liver → Safe → Out', size: 22 },
      { t: 'circle', x: 130, y: 180, r: 55 },
      { t: 'label', x: 95, y: 175, text: 'Ethanol', size: 18 },
      { t: 'arrow', x1: 195, y1: 180, x2: 275, y2: 180 },
      { t: 'label', x: 235, y: 150, text: 'ADH enzyme', size: 15, a: 'c' },
      { t: 'circle', x: 360, y: 180, r: 55 },
      { t: 'label', x: 313, y: 175, text: 'Acetaldehyde', size: 15 },
      { t: 'label', x: 340, y: 205, text: 'TOXIC', size: 15 },
      { t: 'arrow', x1: 425, y1: 180, x2: 505, y2: 180 },
      { t: 'label', x: 465, y: 150, text: 'ALDH enzyme', size: 15, a: 'c' },
      { t: 'circle', x: 590, y: 180, r: 55 },
      { t: 'label', x: 560, y: 175, text: 'Acetate', size: 18 },
      { t: 'label', x: 574, y: 205, text: 'SAFE', size: 15 },
      { t: 'arrow', x1: 590, y1: 245, x2: 590, y2: 300 },
      { t: 'label', x: 380, y: 340, text: 'Burned → CO₂ (breathed out) + H₂O (urine)', size: 17, a: 'c' },
    ],
    flashcards: [
      { front: 'Which organ metabolizes ethanol?', back: 'The liver.' },
      { front: 'What does ADH do?', back: 'Oxidizes ethanol into acetaldehyde.' },
      { front: 'Why is acetaldehyde dangerous?', back: 'It is highly reactive and toxic; it causes hangover symptoms.' },
      { front: 'What does ALDH do?', back: 'Converts acetaldehyde into harmless acetate.' },
      { front: 'Final products of ethanol metabolism?', back: 'Carbon dioxide and water, via the citric acid cycle.' },
    ],
    quiz: [
      { q: 'Which enzyme oxidizes ethanol to acetaldehyde?', options: ['ALDH', 'ADH', 'Amylase', 'Catalase'], answer: 1 },
      { q: 'Why do people get hangovers?', options: ['Acetate build-up', 'Acetaldehyde is toxic', 'Too much water', 'Low oxygen'], answer: 1 },
      { q: 'What does ALDH produce from acetaldehyde?', options: ['Ethanol', 'Acetate', 'Glucose', 'Urea'], answer: 1 },
      { q: 'Acetate is finally metabolized through which cycle?', options: ['Krebs (citric acid) cycle', 'Calvin cycle', 'Urea cycle', 'Glycolysis only'], answer: 0 },
    ],
  },
  exam: {
    simplified:
      'Ethanol metabolism (liver) — 3 steps to remember:\n\n1. Ethanol → Acetaldehyde (enzyme: alcohol dehydrogenase, ADH). Acetaldehyde is toxic and reactive.\n2. Acetaldehyde → Acetate (enzyme: aldehyde dehydrogenase, ALDH).\n3. Acetate → CO₂ + H₂O via the citric acid cycle.\n\nKey point for the paper: acetaldehyde is the toxic intermediate; ALDH deficiency causes flushing and worse hangovers. Write the two enzymes and the three compounds — that is the full mark.',
    steps: [
      { t: 'label', x: 40, y: 60, text: 'EXAM: Ethanol metabolism — 2 enzymes, 3 compounds', size: 20 },
      { t: 'label', x: 40, y: 120, text: 'Ethanol', size: 20 },
      { t: 'arrow', x1: 150, y1: 115, x2: 250, y2: 115 },
      { t: 'label', x: 165, y: 95, text: 'ADH', size: 18 },
      { t: 'label', x: 270, y: 120, text: 'Acetaldehyde (TOXIC)', size: 20 },
      { t: 'arrow', x1: 490, y1: 115, x2: 590, y2: 115 },
      { t: 'label', x: 505, y: 95, text: 'ALDH', size: 18 },
      { t: 'label', x: 610, y: 120, text: 'Acetate', size: 20 },
      { t: 'arrow', x1: 380, y1: 160, x2: 380, y2: 220 },
      { t: 'label', x: 230, y: 250, text: 'Citric acid cycle', size: 18 },
      { t: 'arrow', x1: 380, y1: 280, x2: 380, y2: 330 },
      { t: 'label', x: 250, y: 370, text: 'CO₂ + H₂O', size: 22 },
      { t: 'label', x: 40, y: 420, text: 'Remember: ADH → ALDH, toxic middle step.', size: 17 },
    ],
    flashcards: [
      { front: 'Ethanol → Acetaldehyde: enzyme?', back: 'Alcohol dehydrogenase (ADH).' },
      { front: 'Acetaldehyde → Acetate: enzyme?', back: 'Aldehyde dehydrogenase (ALDH).' },
      { front: 'Why is acetaldehyde the key word?', back: 'It is the toxic intermediate — causes hangover, flushing if ALDH is weak.' },
      { front: 'Final products?', back: 'CO₂ + H₂O via the citric acid cycle.' },
    ],
    quiz: [
      { q: 'ADH converts ethanol into what?', options: ['Acetate', 'Acetaldehyde', 'CO₂', 'Methanol'], answer: 1 },
      { q: 'ALDH converts acetaldehyde into what?', options: ['Ethanol', 'Acetate', 'Formaldehyde', 'Glucose'], answer: 1 },
      { q: 'Which compound is the toxic intermediate?', options: ['Acetate', 'Acetaldehyde', 'Ethanol', 'Water'], answer: 1 },
      { q: 'Where does acetate finally go?', options: ['Citric acid cycle → CO₂ + H₂O', 'Stored as fat only', 'Kidneys unchanged', 'Lungs as vapour'], answer: 0 },
    ],
  },
};

const PHYSICS_LESSONS = {
  caveman: {
    simplified:
      'Coil is like a stretched spring. You push current through coil, coil stores energy in invisible field. More turns, more current, more energy stored.\n\nEnergy in a small box of space = B² ÷ (2 × μ₀). B is how strong the field is. μ₀ is just a number of nature, 4π × 10⁻⁷. Bigger B, much bigger energy — because B is squared. Double the field, four times the energy. Coil holds energy like a spring holds a push.',
    steps: [
      { t: 'coil', x: 90, y: 130, w: 220, h: 90 },
      { t: 'label', x: 110, y: 260, text: 'Coil (solenoid)', size: 18 },
      { t: 'arrow', x1: 90, y1: 110, x2: 310, y2: 110 },
      { t: 'label', x: 150, y: 90, text: 'current I flows', size: 17 },
      { t: 'label', x: 400, y: 120, text: 'Coil = stretched spring', size: 20 },
      { t: 'label', x: 400, y: 155, text: 'It HOLDS energy', size: 20 },
      { t: 'rect', x: 380, y: 200, w: 300, h: 80 },
      { t: 'label', x: 400, y: 240, text: 'u = B² / 2μ₀', size: 26 },
      { t: 'label', x: 400, y: 330, text: 'B bigger → energy MUCH bigger', size: 18 },
      { t: 'label', x: 400, y: 365, text: '(B is squared: double B = 4× energy)', size: 16 },
      { t: 'label', x: 90, y: 340, text: 'B = μ₀ × n × I', size: 18 },
      { t: 'label', x: 90, y: 375, text: 'n = turns, I = current', size: 16 },
    ],
    flashcards: [
      { front: 'What stores the energy in a solenoid?', back: 'The magnetic field inside the coil.' },
      { front: 'What is the formula for energy density?', back: 'u = B² / 2μ₀.' },
      { front: 'If B doubles, what happens to u?', back: 'It becomes 4 times bigger (B is squared).' },
      { front: 'What is B for a solenoid?', back: 'B = μ₀nI — turns per length times current.' },
      { front: 'What is μ₀?', back: 'Permeability of free space, 4π × 10⁻⁷ H/m.' },
    ],
    quiz: [
      { q: 'Energy density in a solenoid is u = ?', options: ['B²/2μ₀', 'B/2μ₀', 'μ₀B²', 'B²μ₀/2'], answer: 0 },
      { q: 'If the magnetic field B doubles, u becomes…', options: ['2×', '4×', '8×', 'Same'], answer: 1 },
      { q: 'B inside a solenoid equals…', options: ['μ₀nI', 'μ₀I/n', 'nI/μ₀', 'μ₀n/I'], answer: 0 },
      { q: 'A coil storing magnetic energy is most like…', options: ['A stretched spring', 'A leaking tap', 'A mirror', 'A battery charger'], answer: 0 },
    ],
  },
  eli5: {
    simplified:
      'Imagine a springy toy coil. When you push electricity through the coil, the coil becomes a magnet and it stores energy — just like stretching a spring stores a push.\n\nScientists measure how much energy is hiding in a tiny box of space. They call it "u". The rule is: u = B² ÷ (2 × μ₀). B tells you how strong the magnet is. μ₀ is a special number of nature.\n\nThe fun part: because B is squared, a magnet twice as strong stores FOUR times the energy. So strong magnets are like super-stretched springs!',
    steps: [
      { t: 'coil', x: 90, y: 130, w: 220, h: 90 },
      { t: 'label', x: 110, y: 260, text: 'A coil of wire', size: 18 },
      { t: 'label', x: 400, y: 120, text: 'Push electricity in…', size: 20 },
      { t: 'arrow', x1: 400, y1: 150, x2: 560, y2: 150 },
      { t: 'label', x: 400, y: 200, text: '…it becomes a magnet', size: 20 },
      { t: 'label', x: 400, y: 240, text: 'and stores energy!', size: 20 },
      { t: 'rect', x: 380, y: 290, w: 300, h: 70 },
      { t: 'label', x: 400, y: 330, text: 'u = B² / 2μ₀', size: 26 },
      { t: 'label', x: 90, y: 340, text: 'Double the magnet = 4× the energy', size: 18 },
      { t: 'label', x: 90, y: 375, text: 'Like a super-stretched spring', size: 17 },
    ],
    flashcards: [
      { front: 'What does a coil become when current flows?', back: 'A magnet (a solenoid).' },
      { front: 'Where is the energy stored?', back: 'In the magnetic field.' },
      { front: 'What is u?', back: 'Energy per unit volume — how much energy hides in a small space.' },
      { front: 'Double B → energy?', back: 'Four times more.' },
    ],
    quiz: [
      { q: 'A solenoid with current is like…', options: ['A stretched spring', 'A puddle', 'A mirror', 'A candle'], answer: 0 },
      { q: 'What does u measure?', options: ['Energy in a small space', 'Wire length', 'Temperature', 'Weight'], answer: 0 },
      { q: 'If B doubles, stored energy becomes…', options: ['Double', 'Four times', 'Half', 'Same'], answer: 1 },
      { q: 'What makes B bigger?', options: ['More turns or more current', 'Less wire', 'Cold water', 'Shorter battery'], answer: 0 },
    ],
  },
  simple: {
    simplified:
      'A solenoid (a coil of wire with current flowing through it) stores energy in its magnetic field — like a stretched spring stores mechanical energy.\n\nThe energy stored in each cubic metre of space is called the energy density, u. The formula is u = B² / 2μ₀, where B is the magnetic field strength and μ₀ is the permeability of free space (4π × 10⁻⁷ H/m).\n\nFor a solenoid, B = μ₀nI (n = turns per metre, I = current), so u = ½μ₀n²I². Because B is squared, doubling the field quadruples the stored energy. More turns and more current both raise the stored energy.',
    steps: [
      { t: 'coil', x: 90, y: 130, w: 220, h: 90 },
      { t: 'label', x: 110, y: 260, text: 'Solenoid: coil + current', size: 18 },
      { t: 'arrow', x1: 330, y1: 175, x2: 420, y2: 175 },
      { t: 'label', x: 430, y: 120, text: 'Magnetic field B', size: 20 },
      { t: 'label', x: 430, y: 155, text: 'stores energy', size: 20 },
      { t: 'label', x: 430, y: 185, text: 'like a stretched spring', size: 17 },
      { t: 'rect', x: 380, y: 220, w: 320, h: 90 },
      { t: 'label', x: 400, y: 260, text: 'u = B² / 2μ₀', size: 26 },
      { t: 'label', x: 400, y: 295, text: 'B = μ₀nI  →  u = ½μ₀n²I²', size: 18 },
      { t: 'label', x: 90, y: 350, text: 'Double B → 4× energy (B is squared)', size: 18 },
      { t: 'label', x: 90, y: 385, text: 'μ₀ = 4π × 10⁻⁷ H/m', size: 17 },
    ],
    flashcards: [
      { front: 'What is a solenoid?', back: 'A coil of wire carrying current, producing a magnetic field.' },
      { front: 'Formula for magnetic energy density?', back: 'u = B² / 2μ₀.' },
      { front: 'What is μ₀ and its value?', back: 'Permeability of free space, 4π × 10⁻⁷ H/m.' },
      { front: 'B inside a solenoid?', back: 'B = μ₀nI, where n is turns per unit length.' },
      { front: 'Why does doubling B quadruple u?', back: 'Because u depends on B².' },
    ],
    quiz: [
      { q: 'u = B²/2μ₀ gives the…', options: ['Energy density', 'Force on a charge', 'Resistance', 'Capacitance'], answer: 0 },
      { q: 'μ₀ equals…', options: ['4π × 10⁻⁷ H/m', '8.85 × 10⁻¹² F/m', '9.81 m/s²', '1.6 × 10⁻¹⁹ C'], answer: 0 },
      { q: 'For a solenoid, B = ?', options: ['μ₀nI', 'μ₀I/n', 'nI', 'μ₀n/I'], answer: 0 },
      { q: 'If n (turns per metre) doubles, u becomes…', options: ['2×', '4×', '8×', 'Unchanged'], answer: 1 },
    ],
  },
  exam: {
    simplified:
      'Solenoid energy density — write this exactly:\n\nu = B² / 2μ₀\n\nB = μ₀nI  →  u = ½μ₀n²I²\n\nμ₀ = 4π × 10⁻⁷ H/m (permeability of free space).\n\nRemember: energy is stored in the magnetic field, and u grows with B² — double B, four times the energy; double n or I, four times the energy. Units: J/m³. That is the whole derivation in three lines — do not add extra steps on the paper.',
    steps: [
      { t: 'label', x: 40, y: 60, text: 'EXAM: Solenoid energy density — 3 lines', size: 20 },
      { t: 'rect', x: 60, y: 100, w: 300, h: 80 },
      { t: 'label', x: 90, y: 145, text: 'u = B² / 2μ₀', size: 28 },
      { t: 'label', x: 60, y: 220, text: 'B = μ₀nI', size: 22 },
      { t: 'arrow', x1: 250, y1: 215, x2: 330, y2: 215 },
      { t: 'label', x: 350, y: 220, text: 'u = ½μ₀n²I²', size: 22 },
      { t: 'label', x: 60, y: 290, text: 'μ₀ = 4π × 10⁻⁷ H/m', size: 20 },
      { t: 'label', x: 60, y: 340, text: 'Double B → 4× energy. Double n or I → 4× energy.', size: 18 },
      { t: 'label', x: 60, y: 380, text: 'Units: J/m³. Energy lives in the field.', size: 18 },
    ],
    flashcards: [
      { front: 'u = ?', back: 'B² / 2μ₀.' },
      { front: 'B for a solenoid?', back: 'B = μ₀nI.' },
      { front: 'u in terms of n and I?', back: 'u = ½μ₀n²I².' },
      { front: 'μ₀ value?', back: '4π × 10⁻⁷ H/m.' },
      { front: 'Units of u?', back: 'Joules per cubic metre (J/m³).' },
    ],
    quiz: [
      { q: 'Energy density u =', options: ['B²/2μ₀', 'B/μ₀', 'μ₀B', 'B²μ₀'], answer: 0 },
      { q: 'Substituting B = μ₀nI gives u =', options: ['½μ₀n²I²', 'μ₀nI', 'n²I²/μ₀', 'μ₀n²I'], answer: 0 },
      { q: 'Doubling the current I changes u by…', options: ['×2', '×4', '×8', 'No change'], answer: 1 },
      { q: 'Units of energy density?', options: ['J/m³', 'Tesla', 'Ampere', 'Watt'], answer: 0 },
    ],
  },
};

// ---------------------------------------------------------------------------
// Offline lesson builder
// ---------------------------------------------------------------------------

function genericSteps(text) {
  const first = text.split(/[.!?]/).map((s) => s.trim()).filter(Boolean)[0] || 'Your topic';
  return [
    { t: 'label', x: 40, y: 70, text: 'Your topic, step by step', size: 22 },
    { t: 'rect', x: 60, y: 110, w: 280, h: 90 },
    { t: 'label', x: 80, y: 150, text: first.slice(0, 26), size: 18 },
    { t: 'label', x: 80, y: 180, text: 'the starting idea', size: 15 },
    { t: 'arrow', x1: 360, y1: 155, x2: 450, y2: 155 },
    { t: 'circle', x: 520, y: 155, r: 55 },
    { t: 'label', x: 496, y: 150, text: 'Think', size: 18 },
    { t: 'label', x: 481, y: 180, text: 'it through', size: 15 },
    { t: 'arrow', x1: 520, y1: 220, x2: 520, y2: 280 },
    { t: 'label', x: 380, y: 320, text: 'Break it into small pieces', size: 18 },
    { t: 'label', x: 380, y: 355, text: 'Then test yourself below', size: 18 },
    { t: 'stick', x: 120, y: 300, s: 1 },
    { t: 'label', x: 80, y: 420, text: 'You, after the lesson', size: 16 },
  ];
}

function genericLesson(text, personaId) {
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const short = sentences.slice(0, 3).join(' ');
  const persona = PERSONAS.find((p) => p.id === personaId) || PERSONAS[2];
  const lead =
    personaId === 'caveman'
      ? 'Me make it simple. Small words. Big idea first.\n\n'
      : personaId === 'eli5'
        ? 'Imagine this like a little story.\n\n'
        : personaId === 'exam'
          ? 'Short version — only what matters:\n\n'
          : 'Here is the same idea in plain words:\n\n';
  const simplified =
    lead + short +
    '\n\nThat is the core idea. Add your Groq API key in Settings and the tutor will explain any topic fully — with a drawn whiteboard, flashcards and a quiz made just for it.';
  const words = text.split(/\s+/).filter((w) => w.length > 5);
  const key = words.slice(0, 3);
  return {
    simplified,
    steps: genericSteps(text),
    flashcards: [
      { front: 'What is the main idea here?', back: sentences[0] ? sentences[0].slice(0, 140) : 'Read the original text once, then re-read the simple version.' },
      { front: 'Which word matters most?', back: key[0] ? `“${key[0]}” — look it up in your own words.` : 'Pick the hardest word and explain it to a friend.' },
      { front: 'How would you explain this to a friend?', back: 'In one sentence: ' + (sentences[0] || 'the main idea above') .slice(0, 120) },
    ],
    quiz: [
      { q: 'What is the first thing the text talks about?', options: [sentences[0] ? sentences[0].slice(0, 40) + '…' : 'The main topic', 'Something unrelated', 'Nothing at all', 'A joke'], answer: 0 },
      { q: 'Why is a simple explanation useful?', options: ['It hides the truth', 'It helps you remember the real idea', 'It makes exams harder', 'It is only for kids'], answer: 1 },
      { q: 'What should you do after reading the simple version?', options: ['Forget the original', 'Re-read the original and compare', 'Never study again', 'Copy it word for word'], answer: 1 },
    ],
  };
}

/** Build a full lesson offline. Returns {simplified, steps, flashcards, quiz}. */
export function buildOfflineLesson(topicId, personaId, pastedText) {
  const persona = personaId || 'simple';
  if (topicId === 'alcohol') return ALCOHOL_LESSONS[persona] || ALCOHOL_LESSONS.simple;
  if (topicId === 'physics') return PHYSICS_LESSONS[persona] || PHYSICS_LESSONS.simple;
  return genericLesson(pastedText || '', persona);
}

// ---------------------------------------------------------------------------
// Groq client — REAL call. Key comes from Settings (localStorage), never code.
// ---------------------------------------------------------------------------

export function buildGroqRequest(apiKey, text, personaId) {
  const persona = PERSONAS.find((p) => p.id === personaId) || PERSONAS[2];
  const system =
    'You are a friendly tutor who explains hard textbook text simply and draws it on a whiteboard. ' +
    `Persona: ${persona.name} — ${persona.tagline}. ` +
    'Reply with JSON ONLY, no markdown fences, in exactly this shape: ' +
    '{"simplified": "plain-text explanation, paragraphs separated by blank lines", ' +
    '"steps": [{"t":"label","x":40,"y":70,"text":"...","size":20}, ...] ' +
    'drawing steps on a 760x460 canvas using only these step types: label {t,x,y,text,size}, circle {t,x,y,r}, rect {t,x,y,w,h}, arrow {t,x1,y1,x2,y2}, line {t,x1,y1,x2,y2}, stick {t,x,y,s}, coil {t,x,y,w,h}, drop {t,x,y,s}. ' +
    'Keep EVERY step fully inside the 760x460 canvas (labels: x + text width <= 756, y between 12 and 452; never let text cross a circle or rect edge). ' +
    'A label may add "a":"c" to center its text on x (use it for labels above arrows). 6 to 16 steps, in draw order. ' +
    '"flashcards": [{"front":"...","back":"..."}] (4-5 cards), ' +
    '"quiz": [{"q":"...","options":["a","b","c","d"],"answer":0}] (4 questions, answer = index of the correct option 0-3).}';
  return {
    url: GROQ_URL,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: {
      model: GROQ_MODEL,
      temperature: 0.3,
      max_tokens: 4000,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: `Explain this text and draw it:\n\n${text}` },
      ],
    },
  };
}

function validLesson(l) {
  return (
    l && typeof l.simplified === 'string' && l.simplified.length > 20 &&
    Array.isArray(l.steps) && l.steps.length >= 4 &&
    Array.isArray(l.flashcards) && l.flashcards.length >= 3 &&
    Array.isArray(l.quiz) && l.quiz.length >= 3 &&
    l.quiz.every((q) => Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3)
  );
}

/**
 * Generate a lesson. If a Groq key is present, calls Groq for real and returns
 * the parsed lesson ({source:'groq'}). On any failure — or no key — falls back
 * to the offline engine ({source:'offline', error?}).
 */
export async function generateLesson({ apiKey, text, personaId, topicId }) {
  const offline = buildOfflineLesson(topicId, personaId, text);
  if (!apiKey) return { lesson: offline, source: 'offline', error: 'No Groq API key — offline demo engine used. Add a key in Settings for live AI lessons.' };
  try {
    const req = buildGroqRequest(apiKey, text, personaId);
    const res = await fetch(req.url, { method: req.method, headers: req.headers, body: JSON.stringify(req.body) });
    if (!res.ok) throw new Error(`Groq returned HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
    const parsed = JSON.parse(jsonText);
    if (!validLesson(parsed)) throw new Error('Groq reply did not match the lesson shape');
    return { lesson: parsed, source: 'groq', error: null };
  } catch (e) {
    return { lesson: offline, source: 'offline', error: `Groq call failed (${e.message}) — offline demo engine used instead.` };
  }
}

/** Test the Groq connection with a tiny request. Returns {ok, message}. */
export async function testGroqConnection(apiKey) {
  if (!apiKey) return { ok: false, message: 'Add your Groq API key first.' };
  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: GROQ_MODEL, max_tokens: 5, messages: [{ role: 'user', content: 'Say hi.' }] }),
    });
    if (res.ok) return { ok: true, message: 'Groq is live — key works.' };
    return { ok: false, message: `Groq returned HTTP ${res.status} — check the key.` };
  } catch (e) {
    return { ok: false, message: `Could not reach Groq (${e.message}).` };
  }
}

// ---------------------------------------------------------------------------
// Local store (localStorage in the browser; injectable storage for node tests)
// ---------------------------------------------------------------------------

const memFallback = new Map();
const storage = {
  get(k) {
    try { return globalThis.localStorage ? globalThis.localStorage.getItem(k) : memFallback.get(k) ?? null; } catch { return memFallback.get(k) ?? null; }
  },
  set(k, v) {
    try { if (globalThis.localStorage) globalThis.localStorage.setItem(k, v); else memFallback.set(k, v); } catch { memFallback.set(k, v); }
  },
  del(k) {
    try { if (globalThis.localStorage) globalThis.localStorage.removeItem(k); else memFallback.delete(k); } catch { memFallback.delete(k); }
  },
};

export const KEYS = {
  sessions: 'live-tutor:sessions:v1',
  history: 'live-tutor:history:v1',
  settings: 'live-tutor:settings:v1',
  quiz: 'live-tutor:quiz:v1',
};

function readJson(key, fallback) {
  try { const raw = storage.get(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function writeJson(key, value) { storage.set(key, JSON.stringify(value)); }

export function loadSettings() {
  return { groqKey: '', voiceRate: 1, defaultPersona: 'simple', ...readJson(KEYS.settings, {}) };
}
export function saveSettings(s) { writeJson(KEYS.settings, s); }

export function loadSessions() { return readJson(KEYS.sessions, []); }
export function saveSession(session) {
  const all = loadSessions();
  const i = all.findIndex((s) => s.id === session.id);
  if (i >= 0) all[i] = session; else all.unshift(session);
  writeJson(KEYS.sessions, all);
  return all;
}
export function deleteSession(id) {
  writeJson(KEYS.sessions, loadSessions().filter((s) => s.id !== id));
}
export function renameSession(id, title) {
  const all = loadSessions();
  const s = all.find((x) => x.id === id);
  if (s) { s.title = title; writeJson(KEYS.sessions, all); }
  return all;
}

export function loadHistory() { return readJson(KEYS.history, []); }
export function addHistory(text, topicId) {
  const all = loadHistory();
  all.unshift({ id: `h-${Date.now()}`, text: text.slice(0, 2000), topicId: topicId || null, at: new Date().toISOString() });
  writeJson(KEYS.history, all.slice(0, 30));
  return all;
}
export function deleteHistory(id) {
  writeJson(KEYS.history, loadHistory().filter((h) => h.id !== id));
}

export function loadQuizAttempts() { return readJson(KEYS.quiz, []); }
export function recordQuizAttempt(sessionId, score, total) {
  const all = loadQuizAttempts();
  all.unshift({ sessionId, score, total, at: new Date().toISOString() });
  writeJson(KEYS.quiz, all.slice(0, 100));
  return all;
}

export function computeStats() {
  const sessions = loadSessions();
  const attempts = loadQuizAttempts();
  const topics = new Set(sessions.map((s) => s.topicId || s.title)).size;
  const avg = attempts.length ? attempts.reduce((a, x) => a + x.score / x.total, 0) / attempts.length : 0;
  return {
    sessions: sessions.length,
    topics,
    quizzesTaken: attempts.length,
    avgScorePct: Math.round(avg * 100),
    lastSessionAt: sessions[0]?.createdAt || null,
  };
}

/** Seed the two built-in demo sessions on first run (clearly demo data). */
export function seedDemoSessions() {
  if (loadSessions().length > 0) return false;
  const now = new Date().toISOString();
  const mk = (topicId, personaId, title) => {
    const topic = DEMO_TOPICS.find((t) => t.id === topicId);
    const lesson = buildOfflineLesson(topicId, personaId, topic.original);
    return {
      id: `seed-${topicId}`,
      title,
      topicId,
      subject: topic.subject,
      persona: personaId,
      original: topic.original,
      ...lesson,
      source: 'offline',
      demo: true,
      createdAt: now,
    };
  };
  writeJson(KEYS.sessions, [
    mk('alcohol', 'caveman', 'How the liver handles alcohol — Caveman'),
    mk('physics', 'simple', 'Energy stored in a solenoid — Simple English'),
  ]);
  return true;
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
