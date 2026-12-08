export type PastPaperYear = '2022/2023' | '2023/2024' | '2024/2025';
export type PastPaperSelection = 'ALL' | PastPaperYear;

export interface PastPaperCriterion {
  keywords: string[];
  label: string;
}

export interface PastPaperQuestion {
  id: string;
  paper: PastPaperYear;
  section: string;
  marks: number;
  question: string;
  criteria: PastPaperCriterion[];
}

export const PAST_PAPER_DURATION_SECONDS = 90 * 60; // 1 Hour 30 Minutes

export const PAST_PAPER_METADATA: Record<
  PastPaperSelection,
  { topicId: string; code: string; title: string; optionLabel: string }
> = {
  ALL: {
    topicId: 'past_mixed',
    code: 'Past Papers (Mixed)',
    title: 'Mixed Past-Paper Revision (10 Randomized Questions)',
    optionLabel: 'Mixed Past-Paper Revision (Randomized 10 Questions)',
  },
  '2022/2023': {
    topicId: 'past_2022_2023',
    code: 'Past Paper 2022/2023',
    title: '2022/2023 Examination Paper',
    optionLabel: 'Past Paper 2022/2023 (10 Questions · 56 Marks)',
  },
  '2023/2024': {
    topicId: 'past_2023_2024',
    code: 'Past Paper 2023/2024',
    title: '2023/2024 Examination Paper',
    optionLabel: 'Past Paper 2023/2024 (10 Questions · 50 Marks)',
  },
  '2024/2025': {
    topicId: 'past_2024_2025',
    code: 'Past Paper 2024/2025',
    title: '2024/2025 Examination Paper',
    optionLabel: 'Past Paper 2024/2025 (8 Questions · 51 Marks)',
  },
};

export const PAST_PAPER_IDS = Object.values(PAST_PAPER_METADATA).map((m) => m.topicId);

export const PAST_PAPER_BANK: PastPaperQuestion[] = [
  // --- 2022/2023 PAPER ---
  {
    id: '22_1a',
    paper: '2022/2023',
    section: 'Section A · Q1(a)',
    marks: 2,
    question: 'Define the term Educational Technology.',
    criteria: [
      {
        keywords: ['systematic', 'application', 'process', 'design', 'principles'],
        label: 'Systematic application of scientific/technological knowledge, processes, and principles',
      },
      {
        keywords: ['improve', 'facilitate', 'teaching', 'learning', 'instruction', 'solve', 'evaluate'],
        label: 'To design, implement, evaluate, and improve teaching and learning',
      },
    ],
  },
  {
    id: '22_1b',
    paper: '2022/2023',
    section: 'Section A · Q1(b)',
    marks: 3,
    question: 'State THREE factors that affect the degree of realism in instructional media.',
    criteria: [
      {
        keywords: ['color', 'colour', 'black', 'white'],
        label: 'Use of colour (colour vs. black-and-white/monochrome)',
      },
      {
        keywords: ['motion', 'movement', 'still', 'static', 'animation', 'video'],
        label: 'Presence or absence of motion (still vs. moving images)',
      },
      {
        keywords: ['dimension', '3d', '2d', 'depth', 'flat', 'model', 'realia'],
        label: 'Dimensionality (two-dimensional flat visuals vs. three-dimensional objects/models)',
      },
      {
        keywords: ['sound', 'audio', 'silent', 'sensory', 'senses', 'touch', 'detail', 'resolution'],
        label: 'Addition of sound/multisensory cues and level of visual detail',
      },
    ],
  },
  {
    id: '22_1c',
    paper: '2022/2023',
    section: 'Section A · Q1(c)',
    marks: 3,
    question: 'Identify THREE reasons why Transaction is the most effective form of classroom communication.',
    criteria: [
      {
        keywords: ['simultaneous', 'two-way', 'mutual', 'both', 'exchange'],
        label: 'Simultaneous two-way exchange where teacher and learners send and receive messages concurrently',
      },
      {
        keywords: ['feedback', 'immediate', 'clarify', 'misunderstanding', 'adjust'],
        label: 'Provides immediate verbal and non-verbal feedback to clarify misunderstandings on the spot',
      },
      {
        keywords: ['active', 'participat', 'negotiate', 'meaning', 'learner-centred', 'context'],
        label: 'Promotes active learner participation and shared negotiation of meaning within classroom context',
      },
    ],
  },
  {
    id: '22_1d',
    paper: '2022/2023',
    section: 'Section A · Q1(d)',
    marks: 3,
    question: 'Enumerate THREE limitations of using a resource person in teaching and learning.',
    criteria: [
      {
        keywords: ['time', 'schedule', 'timetable', 'disrupt', 'cancel', 'unreliable', 'fail'],
        label: 'Scheduling conflicts, timetable disruption, or risk of the guest failing to turn up',
      },
      {
        keywords: ['cost', 'expensive', 'transport', 'honorarium', 'allowance', 'budget'],
        label: 'Financial cost of transport, hospitality, or allowances',
      },
      {
        keywords: ['pedagog', 'level', 'digress', 'language', 'jargon', 'curriculum', 'objectives'],
        label: 'Lack of pedagogical skills (using complex jargon, digressing, or not matching learners’ level)',
      },
    ],
  },
  {
    id: '22_1e',
    paper: '2022/2023',
    section: 'Section A · Q1(e)',
    marks: 3,
    question: 'State THREE factors why print media are indispensable for instructional purposes.',
    criteria: [
      {
        keywords: ['electricity', 'power', 'internet', 'offline', 'network'],
        label: 'Do not require electricity, batteries, or internet connectivity to use',
      },
      {
        keywords: ['pace', 'self-paced', 'refer', 'permanent', 'review', 'annotate', 'notes'],
        label: 'Provide a permanent reference that learners can study and annotate at their own pace',
      },
      {
        keywords: ['portable', 'cheap', 'inexpensive', 'accessible', 'easy', 'carry'],
        label: 'Highly portable, relatively inexpensive, and familiar to both teachers and learners',
      },
    ],
  },
  {
    id: '22_1g',
    paper: '2022/2023',
    section: 'Section A · Q1(g)',
    marks: 3,
    question: 'Identify any THREE limitations of distance education.',
    criteria: [
      {
        keywords: ['isolation', 'face-to-face', 'social', 'interaction', 'lonely'],
        label: 'Limited face-to-face social interaction leading to learner isolation',
      },
      {
        keywords: ['connectivity', 'internet', 'power', 'electricity', 'device', 'cost', 'digital divide'],
        label: 'High device/data costs, unreliable internet/electricity, and the digital divide',
      },
      {
        keywords: ['practical', 'laboratory', 'hands-on', 'discipline', 'feedback', 'delay'],
        label: 'Difficulty teaching hands-on practical/lab skills and delayed feedback or self-discipline challenges',
      },
    ],
  },
  {
    id: '22_1h',
    paper: '2022/2023',
    section: 'Section A · Q1(h)',
    marks: 4,
    question: 'List FOUR advantages of radio broadcast communication in education.',
    criteria: [
      {
        keywords: ['wide', 'coverage', 'remote', 'rural', 'mass', 'reach', 'dispersed'],
        label: 'Wide geographical reach covering remote and rural schools simultaneously',
      },
      {
        keywords: ['cheap', 'inexpensive', 'affordable', 'cost'],
        label: 'Relatively inexpensive to produce, transmit, and receive',
      },
      {
        keywords: ['portable', 'battery', 'batteries', 'electricity', 'power'],
        label: 'High portability; receivers can operate on dry cells/batteries without mains electricity',
      },
      {
        keywords: ['expert', 'specialist', 'imagination', 'standard', 'quality'],
        label: 'Brings specialist teachers/experts to understaffed schools and stimulates imagination',
      },
    ],
  },
  {
    id: '22_1i',
    paper: '2022/2023',
    section: 'Section A · Q1(i)',
    marks: 5,
    question: 'Name FIVE broad barriers to effective classroom communication.',
    criteria: [
      {
        keywords: ['physical', 'noise', 'acoustics', 'seating', 'lighting', 'ventilation'],
        label: 'Physical/environmental barriers (external noise, poor acoustics, lighting, seating)',
      },
      {
        keywords: ['semantic', 'language', 'jargon', 'vocabulary', 'pronunciation'],
        label: 'Language and semantic barriers (unfamiliar vocabulary, jargon, ambiguous terms)',
      },
      {
        keywords: ['psychological', 'anxiety', 'attitude', 'interest', 'emotion', 'stress', 'bias'],
        label: 'Psychological barriers (fear, anxiety, negative attitude, low motivation, prejudice)',
      },
      {
        keywords: ['physiological', 'hearing', 'sight', 'vision', 'fatigue', 'illness', 'hunger'],
        label: 'Physiological barriers (hearing/visual impairments, fatigue, illness)',
      },
      {
        keywords: ['cultural', 'technological', 'overload', 'information overload', 'feedback'],
        label: 'Cultural differences, technological failure, or information overload',
      },
    ],
  },
  {
    id: '22_2',
    paper: '2022/2023',
    section: 'Section B · Q2',
    marks: 15,
    question:
      'Discuss FIVE impediments to integrating Information Communication Technology (ICT) in Education (3 marks per well-explained point).',
    criteria: [
      {
        keywords: ['infrastructure', 'electricity', 'power', 'internet', 'connectivity', 'bandwidth', 'hardware'],
        label: 'Inadequate ICT infrastructure, unreliable electricity, and poor internet connectivity (3 marks)',
      },
      {
        keywords: ['cost', 'funding', 'budget', 'expensive', 'maintenance', 'software'],
        label: 'High initial cost of hardware/software and ongoing maintenance/licensing expenses (3 marks)',
      },
      {
        keywords: ['teacher', 'training', 'skill', 'competence', 'literacy', 'attitude', 'resistance'],
        label: 'Inadequate teacher ICT training, low digital competence, and technophobia/resistance to change (3 marks)',
      },
      {
        keywords: ['digital divide', 'equity', 'rural', 'urban', 'access', 'home'],
        label: 'Digital divide and unequal access between urban and rural institutions/learners (3 marks)',
      },
      {
        keywords: ['policy', 'curriculum', 'security', 'cyber', 'content', 'local', 'support'],
        label: 'Lack of technical support staff, insufficient localized digital content, and weak policy implementation (3 marks)',
      },
    ],
  },
  {
    id: '22_4',
    paper: '2022/2023',
    section: 'Section B · Q4',
    marks: 15,
    question:
      'Examine FIVE steps of utilization of media and other resources in systematic instructional planning (3 marks each).',
    criteria: [
      {
        keywords: ['preview', 'check', 'review', 'suitability', 'accuracy'],
        label: '1. Preview the media/materials beforehand to verify accuracy, relevance, and suitability (3 marks)',
      },
      {
        keywords: ['prepare the media', 'prepare materials', 'equipment', 'test', 'assemble', 'cue'],
        label: '2. Prepare the media/materials and test all required equipment/software before class (3 marks)',
      },
      {
        keywords: ['environment', 'classroom', 'seating', 'lighting', 'power', 'screen', 'acoustics'],
        label: '3. Prepare the learning environment (seating arrangement, lighting, ventilation, power, screen visibility) (3 marks)',
      },
      {
        keywords: ['prepare the learners', 'prepare learners', 'orient', 'objectives', 'introduce', 'motivate'],
        label: '4. Prepare the learners by stating objectives, arousing interest, and highlighting what to observe (3 marks)',
      },
      {
        keywords: ['present', 'provide', 'experience', 'deliver', 'control', 'engage', 'follow-up'],
        label: '5. Provide the learning experience (present smoothly, maintain control/pace, and engage learners) (3 marks)',
      },
    ],
  },

  // --- 2023/2024 PAPER ---
  {
    id: '23_1a',
    paper: '2023/2024',
    section: 'Section A · Q1(a)',
    marks: 2,
    question: 'Define the term communication as used in teaching and learning.',
    criteria: [
      {
        keywords: ['process', 'transmitting', 'sharing', 'exchanging', 'creating'],
        label: 'A continuous two-way process of creating, transmitting, and exchanging ideas, skills, or meanings',
      },
      {
        keywords: ['teacher', 'learner', 'understanding', 'feedback', 'meaning'],
        label: 'Between teacher and learners to achieve shared understanding and learning outcomes',
      },
    ],
  },
  {
    id: '23_1b',
    paper: '2023/2024',
    section: 'Section A · Q1(b)',
    marks: 4,
    question: 'Enumerate FOUR relationships between verbal and non-verbal communication in instruction.',
    criteria: [
      {
        keywords: ['reinforce', 'complement', 'support', 'emphasize', 'strengthen'],
        label: 'Complementing/reinforcing: Non-verbal cues (gestures, tone) strengthen spoken words',
      },
      {
        keywords: ['substitute', 'replace', 'instead', 'nod', 'silence'],
        label: 'Substituting: Non-verbal actions (nodding, pointing, raised hand) replace spoken words',
      },
      {
        keywords: ['regulate', 'control', 'turn', 'pace', 'flow', 'pause'],
        label: 'Regulating: Eye contact, pauses, and gestures control classroom turn-taking and pacing',
      },
      {
        keywords: ['contradict', 'accent', 'highlight', 'conflict', 'emphasis'],
        label: 'Accenting or contradicting: Stressing key ideas or revealing true attitudes when words conflict with body language',
      },
    ],
  },
  {
    id: '23_1c',
    paper: '2023/2024',
    section: 'Section A · Q1(c)',
    marks: 2,
    question: 'Identify TWO skills of visual literacy in learning.',
    criteria: [
      {
        keywords: ['interpret', 'read', 'decode', 'analyse', 'analyze', 'understand', 'evaluate'],
        label: 'Decoding/interpreting and critically evaluating visual messages (charts, diagrams, maps)',
      },
      {
        keywords: ['create', 'encode', 'design', 'produce', 'draw', 'communicate'],
        label: 'Encoding/creating effective visual representations to communicate ideas',
      },
    ],
  },
  {
    id: '23_1d',
    paper: '2023/2024',
    section: 'Section A · Q1(d)',
    marks: 5,
    question: 'State FIVE differences between print and non-print media.',
    criteria: [
      {
        keywords: ['form', 'format', 'paper', 'text', 'audio', 'video', 'digital', '3d'],
        label: 'Form: Print uses ink on paper/text, whereas non-print uses audio, video, digital, or 3D formats',
      },
      {
        keywords: ['electricity', 'power', 'hardware', 'device', 'equipment'],
        label: 'Power/Equipment: Print requires no electricity or playback hardware, whereas non-print often does',
      },
      {
        keywords: ['motion', 'dynamic', 'static', 'still', 'sound'],
        label: 'Dynamism: Print is static/silent, whereas non-print supports motion, animation, and sound',
      },
      {
        keywords: ['update', 'edit', 'reprint', 'storage', 'space'],
        label: 'Updating & Storage: Print requires reprinting and physical shelf space; digital non-print updates easily',
      },
      {
        keywords: ['literacy', 'interaction', 'interactive', 'feedback'],
        label: 'Literacy & Interactivity: Print demands reading literacy and is passive; non-print offers high interactivity',
      },
    ],
  },
  {
    id: '23_1e',
    paper: '2023/2024',
    section: 'Section A · Q1(e)',
    marks: 4,
    question: 'List FOUR advantages for the teacher in making their own materials for teaching.',
    criteria: [
      {
        keywords: ['tailor', 'custom', 'level', 'needs', 'learner', 'objective', 'syllabus'],
        label: 'Tailored directly to specific lesson objectives, local curriculum, and learners’ entry level',
      },
      {
        keywords: ['cheap', 'cost', 'inexpensive', 'local', 'improvise', 'save'],
        label: 'Cost-effective through improvisation with locally available, low-cost materials',
      },
      {
        keywords: ['relevant', 'cultural', 'familiar', 'context', 'local'],
        label: 'Culturally and contextually relevant using examples familiar to students',
      },
      {
        keywords: ['creativity', 'skill', 'professional', 'update', 'modify', 'flexible'],
        label: 'Enhances teacher creativity/professional growth and allows easy modification or updating',
      },
    ],
  },
  {
    id: '23_1f',
    paper: '2023/2024',
    section: 'Section A · Q1(f)',
    marks: 3,
    question: 'Identify THREE reasons for using instructional resources for teaching and learning.',
    criteria: [
      {
        keywords: ['concrete', 'abstract', 'clarify', 'understand', 'concept'],
        label: 'Makes abstract concepts concrete and easier to understand',
      },
      {
        keywords: ['motivat', 'interest', 'attention', 'engage', 'active'],
        label: 'Captures learner attention, sustains motivation, and promotes active participation',
      },
      {
        keywords: ['memory', 'retention', 'recall', 'senses', 'multisensory', 'individual'],
        label: 'Improves memory retention through multisensory learning and caters to individual differences',
      },
    ],
  },
  {
    id: '23_1g',
    paper: '2023/2024',
    section: 'Section A · Q1(g)',
    marks: 5,
    question: 'Enumerate FIVE ways through which computers can enhance education.',
    criteria: [
      {
        keywords: ['research', 'internet', 'information', 'database', 'e-book', 'oer'],
        label: 'Facilitating rapid access to global research, e-books, databases, and OERs',
      },
      {
        keywords: ['individual', 'self-paced', 'adaptive', 'tutor', 'ils'],
        label: 'Supporting individualized, self-paced learning through tutorials and Integrated Learning Systems',
      },
      {
        keywords: ['simulation', 'vr', 'virtual', 'multimedia', 'animation', 'visual'],
        label: 'Simulating dangerous, expensive, or complex experiments via multimedia and VR',
      },
      {
        keywords: ['assessment', 'test', 'quiz', 'mark', 'grade', 'feedback', 'record'],
        label: 'Automating testing, marking, immediate feedback, and student record management',
      },
      {
        keywords: ['distance', 'collaborat', 'communication', 'lms', 'online'],
        label: 'Enabling distance learning, LMS course delivery, and teacher-learner collaboration',
      },
    ],
  },
  {
    id: '23_1h',
    paper: '2023/2024',
    section: 'Section A · Q1(h)',
    marks: 5,
    question: 'Identify FIVE characteristics of distance education.',
    criteria: [
      {
        keywords: ['separation', 'physical', 'distance', 'apart', 'time'],
        label: 'Physical (and often temporal) separation between teacher and learner',
      },
      {
        keywords: ['institution', 'organis', 'organiz', 'accredited', 'structured'],
        label: 'Influence of an accredited educational organisation in planning and accreditation',
      },
      {
        keywords: ['media', 'print', 'online', 'radio', 'technology', 'module'],
        label: 'Use of technical/instructional media (print, online, broadcast) to carry course content',
      },
      {
        keywords: ['two-way', 'communication', 'feedback', 'tutor', 'support'],
        label: 'Provision of two-way communication and learner support systems',
      },
      {
        keywords: ['autonomy', 'independent', 'flexib', 'self-paced', 'individual'],
        label: 'High degree of learner autonomy, flexibility, and self-paced individual study',
      },
    ],
  },
  {
    id: '23_2a',
    paper: '2023/2024',
    section: 'Section B · Q2(a)',
    marks: 10,
    question: 'Describe FIVE characteristics of good instructional graphics (2 marks each).',
    criteria: [
      {
        keywords: ['clarity', 'clear', 'legible', 'readable', 'visible', 'size'],
        label: 'Clarity and legibility: Large enough text and sharp elements visible from the back of the class (2 marks)',
      },
      {
        keywords: ['simplicity', 'simple', 'clutter', 'concise', 'minimal'],
        label: 'Simplicity: Free from unnecessary clutter, focusing only on essential instructional information (2 marks)',
      },
      {
        keywords: ['accuracy', 'accurate', 'correct', 'scale', 'proportion', 'truthful'],
        label: 'Accuracy: Factual correctness, proper proportions, and distortion-free representation (2 marks)',
      },
      {
        keywords: ['contrast', 'colour', 'color', 'harmony', 'attract', 'emphasis'],
        label: 'Effective colour and contrast: High figure-ground contrast and purposeful use of colour for emphasis (2 marks)',
      },
      {
        keywords: ['balance', 'layout', 'alignment', 'relevant', 'cultural', 'appropriate'],
        label: 'Visual balance, relevance to lesson objectives, and cultural appropriateness (2 marks)',
      },
    ],
  },
  {
    id: '23_4b',
    paper: '2023/2024',
    section: 'Section B · Q4(b)',
    marks: 10,
    question:
      "Describe the procedures involved in the FOURTH step ('U' - Utilize Media and Materials) of the ASSURE model (2 marks each).",
    criteria: [
      {
        keywords: ['preview', 'review', 'check', 'examine'],
        label: '1. Preview the materials: Watch, listen to, or read the resource fully before class to ensure accuracy and appropriateness (2 marks)',
      },
      {
        keywords: ['prepare the materials', 'prepare materials', 'gather', 'equipment', 'test', 'cue'],
        label: '2. Prepare the materials: Assemble all items, cue audio/video, and test hardware/software beforehand (2 marks)',
      },
      {
        keywords: ['environment', 'room', 'seating', 'lighting', 'power', 'visibility'],
        label: '3. Prepare the environment: Arrange seating, lighting, ventilation, acoustics, and power outlets (2 marks)',
      },
      {
        keywords: ['prepare the learners', 'prepare learners', 'introduce', 'objectives', 'warm', 'motivate'],
        label: '4. Prepare the learners: Give an overview, link to prior knowledge, state objectives, and direct attention (2 marks)',
      },
      {
        keywords: ['provide', 'present', 'experience', 'deliver', 'manage'],
        label: '5. Provide the learning experience: Present the media smoothly with effective pacing and active learner engagement (2 marks)',
      },
    ],
  },

  // --- 2024/2025 PAPER ---
  {
    id: '24_1a',
    paper: '2024/2025',
    section: 'Section A · Q1(a)',
    marks: 6,
    question:
      'Define the following terms: (i) Educational technology (2 marks), (ii) Communication (2 marks), (iii) Visual literacy (2 marks).',
    criteria: [
      {
        keywords: ['educational technology', 'systematic', 'application', 'teaching', 'learning', 'resources'],
        label: '(i) Educational Technology: Systematic application of technological processes and resources to design, implement, and improve learning (2 marks)',
      },
      {
        keywords: ['communication', 'process', 'transmitting', 'exchanging', 'meaning', 'feedback'],
        label: '(ii) Communication: Two-way process of transmitting and interpreting information/meanings between sender and receiver with feedback (2 marks)',
      },
      {
        keywords: ['visual literacy', 'interpret', 'create', 'evaluate', 'visual', 'images'],
        label: '(iii) Visual Literacy: Ability to accurately interpret, evaluate, use, and create visual messages (2 marks)',
      },
    ],
  },
  {
    id: '24_1b',
    paper: '2024/2025',
    section: 'Section A · Q1(b)',
    marks: 3,
    question: 'Outline THREE characteristics of a well-stated instructional objective (ABCD criteria).',
    criteria: [
      {
        keywords: ['observable', 'measurable', 'behaviour', 'behavior', 'action', 'verb'],
        label: 'States an observable and measurable learner behaviour using specific action verbs',
      },
      {
        keywords: ['condition', 'given', 'using', 'circumstance', 'resource'],
        label: 'Specifies the conditions or tools under which the behaviour will be performed',
      },
      {
        keywords: ['degree', 'criterion', 'standard', 'accuracy', 'audience', 'learner'],
        label: 'Identifies the target audience and minimum acceptable degree/standard of performance',
      },
    ],
  },
  {
    id: '24_1c',
    paper: '2024/2025',
    section: 'Section A · Q1(c)',
    marks: 3,
    question: 'Briefly explain THREE merits of print instructional media.',
    criteria: [
      {
        keywords: ['electricity', 'power', 'internet', 'offline'],
        label: 'Operates independently of electricity or internet connectivity',
      },
      {
        keywords: ['self-paced', 'pace', 'permanent', 'reference', 'review'],
        label: 'Allows self-paced study and serves as a permanent reference for revision',
      },
      {
        keywords: ['portable', 'cost', 'affordable', 'annotate', 'highlight'],
        label: 'Portable, affordable, and easy for learners to annotate or underline',
      },
    ],
  },
  {
    id: '24_1d',
    paper: '2024/2025',
    section: 'Section A · Q1(d)',
    marks: 3,
    question: 'Explain THREE purposes of educational broadcasts.',
    criteria: [
      {
        keywords: ['access', 'remote', 'rural', 'reach', 'distance', 'extend'],
        label: 'Extending educational access to remote, rural, or underserved learners',
      },
      {
        keywords: ['supplement', 'enrich', 'curriculum', 'expert', 'specialist'],
        label: 'Supplementing and enriching classroom instruction with specialist expertise',
      },
      {
        keywords: ['teacher', 'development', 'lifelong', 'awareness', 'literacy', 'health'],
        label: 'Supporting teacher professional development, lifelong learning, and public awareness',
      },
    ],
  },
  {
    id: '24_1e',
    paper: '2024/2025',
    section: 'Section A · Q1(e)',
    marks: 6,
    question: 'Describe THREE advantages of using audio-visual media in teaching and learning (2 marks each).',
    criteria: [
      {
        keywords: ['multisensory', 'sight', 'hearing', 'eyes', 'ears', 'retention', 'memory'],
        label: 'Engages both sight and hearing (multisensory learning), significantly improving comprehension and retention (2 marks)',
      },
      {
        keywords: ['motion', 'process', 'demonstrat', 'action', 'dynamic', 'experiment'],
        label: 'Demonstrates dynamic processes, experiments, and real-world events in motion (2 marks)',
      },
      {
        keywords: ['motivat', 'interest', 'attention', 'distant', 'historical', 'bring'],
        label: 'Increases learner motivation/attention and brings distant places or historical events into the classroom (2 marks)',
      },
    ],
  },
  {
    id: '24_2a',
    paper: '2024/2025',
    section: 'Section B · Q2(a)',
    marks: 10,
    question: 'Explain FIVE ways of overcoming radio broadcasting limitations in schools (2 marks each).',
    criteria: [
      {
        keywords: ['record', 'replay', 'podcast', 'audio', 'pause', 'schedule', 'time'],
        label: 'Recording broadcasts (or using podcasts/audio files) for flexible replay, pausing, and timetable alignment (2 marks)',
      },
      {
        keywords: ['visual', 'chart', 'diagram', 'picture', 'board', 'handout', 'print'],
        label: 'Supplementing audio with visual aids such as charts, diagrams, chalkboard notes, and print handouts (2 marks)',
      },
      {
        keywords: ['prepare', 'pre-broadcast', 'introduce', 'vocabulary', 'objectives'],
        label: 'Conducting pre-broadcast preparation to introduce key terms, objectives, and listening questions (2 marks)',
      },
      {
        keywords: ['follow-up', 'post-broadcast', 'discuss', 'question', 'interactive', 'activity'],
        label: 'Organizing active post-broadcast discussions, Q&A, and exercises to overcome one-way delivery (2 marks)',
      },
      {
        keywords: ['battery', 'batteries', 'solar', 'maintenance', 'signal', 'check'],
        label: 'Using battery/solar-powered receivers and testing signal reception prior to the lesson (2 marks)',
      },
    ],
  },
  {
    id: '24_2b',
    paper: '2024/2025',
    section: 'Section B · Q2(b)',
    marks: 10,
    question: 'Discuss FIVE benefits of using community resources in teaching and learning (2 marks each).',
    criteria: [
      {
        keywords: ['real', 'first-hand', 'authentic', 'concrete', 'theory', 'practice'],
        label: 'Bridges classroom theory and real-life practice through authentic, first-hand experiences (2 marks)',
      },
      {
        keywords: ['motivat', 'interest', 'curiosity', 'memorable', 'engage'],
        label: 'Boosts learner motivation, curiosity, and long-term memory retention (2 marks)',
      },
      {
        keywords: ['career', 'vocation', 'role model', 'profession', 'skill'],
        label: 'Exposes learners to real careers, workplaces, and community role models (2 marks)',
      },
      {
        keywords: ['culture', 'indigenous', 'local', 'heritage', 'environment', 'preserve'],
        label: 'Promotes appreciation and preservation of local culture, indigenous knowledge, and environment (2 marks)',
      },
      {
        keywords: ['school-community', 'partnership', 'relationship', 'cost', 'social'],
        label: 'Strengthens school-community partnerships and provides cost-effective learning opportunities (2 marks)',
      },
    ],
  },
  {
    id: '24_4b',
    paper: '2024/2025',
    section: 'Section B · Q4(b)',
    marks: 10,
    question:
      'Describe FIVE instances that may call for the use of models instead of realia (real objects) for teaching and learning (2 marks each).',
    criteria: [
      {
        keywords: ['large', 'huge', 'big', 'solar system', 'mountain', 'earth', 'building'],
        label: '1. When the real object is too large to bring into the classroom (e.g., solar system, mountain, dam) (2 marks)',
      },
      {
        keywords: ['small', 'tiny', 'microscopic', 'atom', 'cell', 'molecule', 'virus'],
        label: '2. When the real object is too small/microscopic to observe clearly with the naked eye (e.g., atom, cell) (2 marks)',
      },
      {
        keywords: ['dangerous', 'harmful', 'poison', 'wild', 'explosive', 'toxic', 'unsafe'],
        label: '3. When the real object is dangerous or hazardous to learners (e.g., venomous snakes, explosives, live high-voltage circuits) (2 marks)',
      },
      {
        keywords: ['expensive', 'cost', 'rare', 'fragile', 'scarce', 'unavailable'],
        label: '4. When the real object is too expensive, rare, or fragile to acquire or handle (e.g., historical artifacts, aircraft engine) (2 marks)',
      },
      {
        keywords: ['internal', 'inside', 'complex', 'hidden', 'heart', 'eye', 'anatomy', 'slow', 'fast'],
        label: '5. When internal/hidden structures need to be exposed or processes are too fast/slow to observe in realia (e.g., human heart, volcano) (2 marks)',
      },
    ],
  },
];
