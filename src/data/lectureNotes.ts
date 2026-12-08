export interface LectureNoteParagraph {
  lead?: string;
  body: string;
}

export interface LectureNoteBullet {
  label?: string;
  text: string;
}

export interface LectureNoteTable {
  headers: string[];
  rows: string[][];
}

export interface LectureNoteSection {
  id: string;
  heading: string;
  paragraphs?: LectureNoteParagraph[];
  bullets?: LectureNoteBullet[];
  table?: LectureNoteTable;
  closingNote?: LectureNoteParagraph;
}

export interface LectureNoteTopic {
  id: string;
  topicNumber: number;
  label: string;
  title: string;
  sections: LectureNoteSection[];
}

export const LECTURE_NOTES: LectureNoteTopic[] = [
  {
    id: 'notes-topic-1',
    topicNumber: 1,
    label: 'TDC 300 Lecture Notes · Topic 1',
    title: 'Educational Technology and Communication',
    sections: [
      {
        id: 'communication',
        heading: '1. Communication, Elements & Importance in Education',
        paragraphs: [
          {
            body: 'Teaching and learning are fundamentally communication processes: Teacher → Message → Medium/Technology → Learner → Feedback. Communication is the process of creating, transmitting, receiving, interpreting, and responding to information, ideas, feelings, or meanings.',
          },
        ],
        bullets: [
          {
            label: 'Key Elements',
            text: 'Sender/source, encoding, message, channel/medium, receiver, decoding, feedback, noise (physical, psychological, semantic, technical), and context.',
          },
          {
            label: 'Importance',
            text: 'Facilitates knowledge transmission, promotes understanding, enables participation, supports instructions, facilitates assessment/feedback, boosts motivation, supports classroom management, develops social/critical thinking skills, and helps diagnose learner difficulties.',
          },
        ],
      },
      {
        id: 'models-theories',
        heading: '2. Models & Theories of Communication',
        bullets: [
          {
            label: "Aristotle's Model",
            text: 'Speaker → Speech → Audience (Occasion & Effect); simple one-way model with minimal feedback focus.',
          },
          {
            label: "Lasswell's Model",
            text: 'Who → Says What → In Which Channel → To Whom → With What Effect?',
          },
          {
            label: 'Shannon & Weaver Model',
            text: 'Information Source → Transmitter → Signal (with Noise) → Receiver → Destination.',
          },
          {
            label: "Berlo's SMCR Model",
            text: 'Source, Message (content, elements, treatment, structure, code), Channel (hearing, seeing, touching, smelling, tasting), and Receiver.',
          },
          {
            label: "Schramm's Interactive Model",
            text: 'Two-way feedback loop (Sender ↔ Message ↔ Receiver).',
          },
          {
            label: 'Transactional Model',
            text: 'Simultaneous sending and receiving of verbal and non-verbal messages influenced by context, culture, and relationships.',
          },
          {
            label: 'Theories',
            text: 'Transmission theory, interactional theory, transactional theory, and constructivist perspective (learners actively construct and negotiate meaning).',
          },
        ],
      },
      {
        id: 'instructional-comm',
        heading: '3. Instructional Communication, Types & Barriers',
        paragraphs: [
          {
            lead: 'Characteristics:',
            body: 'Purposeful, clear, accurate, appropriate, interactive, feedback-oriented, learner-centred, flexible, motivating, and multimodal.',
          },
          {
            lead: 'Types:',
            body: 'Verbal, written, non-verbal, visual, audio, audiovisual, digital/computer-mediated, synchronous (real-time), and asynchronous.',
          },
          {
            lead: 'Classroom Barriers:',
            body: 'Physical, language, semantic, psychological, cultural, physiological, technological, information overload, lack of feedback, and poor listening.',
          },
        ],
      },
      {
        id: 'tech-media',
        heading: '4. Instructional Technology, Educational Media & Selection',
        paragraphs: [
          {
            body: 'Instructional technology is the systematic application of technological resources, processes, and principles to facilitate, improve, and evaluate learning—technology must serve pedagogy rather than be used for its own sake.',
          },
        ],
        bullets: [
          {
            label: 'Classification of Media',
            text: 'Audio, visual, audiovisual, projected, non-projected, and digital/interactive media.',
          },
          {
            label: 'Selection Principles',
            text: 'Learning objectives, learner characteristics, content, availability, cost, technical requirements, ease of use, time, accessibility, cultural appropriateness, accuracy, and interactivity.',
          },
        ],
      },
    ],
  },
  {
    id: 'notes-topic-2',
    topicNumber: 2,
    label: 'TDC 300 Lecture Notes · Topic 2',
    title: 'Visual Literacy',
    sections: [
      {
        id: 'concept-formats',
        heading: '1. Concept & Formats of Visual Literacy',
        paragraphs: [
          {
            body: 'Visual literacy is the ability to interpret, understand, evaluate, use, and create visual messages effectively, including distinguishing accurate from misleading visual information.',
          },
        ],
        bullets: [
          {
            label: 'Formats',
            text: 'Pictures and photographs, diagrams (flow charts, circuit/anatomical diagrams, concept maps), charts and graphs (bar, line, pie, histograms), maps (political, physical, topographical, weather), symbols and signs, infographics, and multimedia/video (animations, digital presentations, emojis, memes).',
          },
        ],
      },
      {
        id: 'roles-characteristics',
        heading: '2. Roles in Communication & Characteristics of Good Visuals',
        paragraphs: [
          {
            lead: 'Roles:',
            body: 'Attract attention, clarify information, simplify complex ideas, improve memory/recall, make abstract concepts concrete, show relationships, support verbal communication, facilitate comparison, increase engagement, and support diverse learners.',
          },
          {
            lead: 'Characteristics:',
            body: 'Clarity, simplicity, accuracy, relevance, visibility, appropriate colour, good contrast, balance, appropriate size, consistency (font, symbols, colour, layout, shapes), and cultural appropriateness.',
          },
        ],
      },
      {
        id: 'visual-design',
        heading: '3. Process of Visual Design',
        paragraphs: [
          {
            lead: 'Workflow:',
            body: 'Identify → Analyse → Plan → Design → Produce → Evaluate → Revise (applying balance, alignment, contrast, proximity, repetition, emphasis, simplicity, and consistency).',
          },
        ],
        table: {
          headers: ['Purpose', 'Appropriate Visual'],
          rows: [
            ['Show geographical location', 'Map'],
            ['Show numerical comparison', 'Bar graph'],
            ['Show change over time', 'Line graph'],
            ['Show a process', 'Flow chart'],
            ['Show physical structure', 'Diagram'],
            ['Show a real object', 'Photograph'],
            ['Summarize information', 'Infographic'],
          ],
        },
      },
    ],
  },
  {
    id: 'notes-topic-3',
    topicNumber: 3,
    label: 'TDC 300 Lecture Notes · Topic 3',
    title: 'Print and Non-Print Media',
    sections: [
      {
        id: 'print-media',
        heading: '1. Print Media: Types, Strengths & Weaknesses',
        paragraphs: [
          {
            lead: 'Types:',
            body: 'Textbooks, workbooks, handouts, reference books, journals, newspapers, magazines, posters, charts, maps, flashcards, printed worksheets, examination papers, and instruction manuals.',
          },
          {
            lead: 'Strengths:',
            body: 'Easy to use, portable, flexible/self-paced, relatively inexpensive, permanent reference, supports independent learning, detailed explanations, easy to annotate, and works without electricity or internet.',
          },
          {
            lead: 'Weaknesses:',
            body: 'Requires literacy, limited interaction, may become outdated, limited presentation of dynamic processes, storage/reproduction costs, environmental concerns, and accessibility limits.',
          },
        ],
      },
      {
        id: 'non-print-media',
        heading: '2. Non-Print Media: Types, Strengths & Weaknesses',
        paragraphs: [
          {
            lead: 'Types:',
            body: 'Audio media, radio, television, video, 3D models (for objects too large, small, complex, dangerous, or expensive), real objects and specimens, projected digital media, computers, mobile devices, interactive whiteboards, simulations, and virtual reality (VR).',
          },
          {
            lead: 'Strengths & Weaknesses:',
            body: 'Multisensory, dynamic, interactive, supports diverse modes and assistive accessibility, but involves equipment/maintenance costs, dependence on electricity, technical failures, distraction risks, rapid obsolescence, and cognitive overload.',
          },
        ],
      },
      {
        id: 'comparison-selection',
        heading: '3. Print vs. Non-Print Comparison & Selection/Use Principles',
        table: {
          headers: ['Aspect', 'Print Media', 'Non-Print Media'],
          rows: [
            ['Main form', 'Printed information', 'Audio, visual, audiovisual, digital, or physical resources'],
            ['Technology & electricity', 'Usually low; electricity unnecessary', 'Often moderate to high; electricity often required'],
            ['Interaction & feedback', 'Usually limited and delayed', 'Can be highly interactive with immediate feedback'],
            ['Updating & storage', 'May require reprinting; physical space', 'Digital content updated easily; reduces physical space'],
          ],
        },
        bullets: [
          {
            text: 'Select and combine media using the ASSURE framework, aligning with learning objectives, content nature, learner characteristics, class size, availability, cost, reliability, and cultural relevance.',
          },
        ],
      },
    ],
  },
  {
    id: 'notes-topic-4',
    topicNumber: 4,
    label: 'TDC 300 Lecture Notes · Topic 4',
    title: 'Community Resources for Learning',
    sections: [
      {
        id: 'roles',
        heading: '1. Introduction & Roles of Teacher and Community',
        paragraphs: [
          {
            body: 'Community resources are people, places, institutions, materials, organisations, activities, and experiences accessible to a community that connect classroom theory with real life.',
          },
          {
            lead: "Teacher's Role:",
            body: 'Identify learning needs and resources, plan activities, prepare and guide learners, facilitate communication, ensure active participation, evaluate learning, and uphold safety and ethics.',
          },
          {
            lead: "Community's Role:",
            body: 'Provide resource persons, learning sites, indigenous/local knowledge, materials/equipment, support for school programmes, and feedback.',
          },
        ],
      },
      {
        id: 'types-benefits-limits',
        heading: '2. Types, Benefits, Limitations & Integration Methods',
        bullets: [
          {
            label: 'Types',
            text: 'Human, institutional, natural, cultural, economic/industrial, government, religious, recreational, and technological resources.',
          },
          {
            label: 'Benefits',
            text: 'Real-life learning, concreteness, higher motivation, practical/social skills, theory-practice connection, career awareness, local knowledge preservation, school-community partnerships, inclusive learning, and memorability.',
          },
          {
            label: 'Limitations',
            text: 'Cost, time, safety risks, accessibility, large class sizes, unreliable resource persons, limited community cooperation, weather, schedule disruption, poor teacher preparation, and cultural/ethical concerns.',
          },
          {
            label: 'Methods',
            text: 'Resource persons, field trips, community-based projects, interviews, observation, demonstrations, and community service learning.',
          },
        ],
      },
      {
        id: 'field-trips',
        heading: '3. Field Trip Stages & Principles for Effective Use',
        table: {
          headers: ['Stage', 'Key Teacher Responsibilities'],
          rows: [
            [
              'Before the Trip',
              'Identify purpose/objectives, select site, conduct preliminary visit, obtain permissions, arrange transport/budget, organise learner groups, prepare materials, orient learners, conduct risk assessment',
            ],
            [
              'During the Trip',
              'Maintain supervision, orient learners on site, encourage active participation, relate observations to classroom learning, manage time, ensure safety',
            ],
            [
              'After the Trip',
              'Lead post-trip discussion, reporting, reflection, assess learning outcomes, and evaluate the field trip',
            ],
          ],
        },
        closingNote: {
          lead: 'Core Principles:',
          body: 'Relevance, preparation, active participation, safety, accessibility, cost-effectiveness, integration, and evaluation.',
        },
      },
    ],
  },
  {
    id: 'notes-topic-5',
    topicNumber: 5,
    label: 'TDC 300 Lecture Notes · Topic 5',
    title: 'Educational Broadcasting',
    sections: [
      {
        id: 'definitions-history',
        heading: '1. Definitions, Characteristics & Historical Evolution',
        paragraphs: [
          {
            body: 'Educational broadcasting is the planned use of radio, television, or digital broadcasting platforms (podcasts, live streams, video-on-demand) to transmit educational programmes to achieve specified learning outcomes—whether formal/informal, curriculum/non-curriculum, live/recorded, or synchronous/asynchronous.',
          },
        ],
        bullets: [
          {
            label: 'Characteristics',
            text: 'Wide coverage, planned communication, one-to-many transmission, time-bound live scheduling, specialized presenters, mass communication technology, and multimedia potential.',
          },
          {
            label: 'History & Kenyan Context',
            text: 'Evolved from early 20th-century radio and educational television to broadcasting in Africa and Kenya (supporting rural access, literacy, agriculture, health, teacher training, and remote instruction during COVID-19).',
          },
        ],
      },
      {
        id: 'purposes-comparison',
        heading: '2. Purposes & Instructional Radio vs. Television',
        paragraphs: [
          {
            lead: 'Purposes:',
            body: 'Supplementing classroom instruction, extending access, providing expert knowledge, demonstrating processes, supporting distance education, teacher professional development, lifelong learning, creating awareness, enriching curriculum, and promoting national/cultural awareness.',
          },
        ],
        table: {
          headers: ['Aspect', 'Instructional Radio', 'Instructional Television'],
          rows: [
            ['Sensory channel & visuals', 'Hearing only; no direct visuals', 'Hearing and sight; strong visual demonstration'],
            [
              'Programme formats',
              'Lessons, talks, interviews, discussions, dramas, storytelling, Q&A, documentaries',
              'TV lessons, demonstrations, documentaries, interviews, dramas, educational news, teleconferencing',
            ],
            ['Costs & portability', 'Lower cost; high portability; battery-capable', 'Higher production/equipment cost; requires power'],
            ['Limitations', 'No visuals, one-way, time constraints, listening dependence', 'High costs, fixed schedule, distraction risk, passive viewing'],
          ],
        },
      },
      {
        id: 'design-evaluation',
        heading: '3. Designing, Structuring & Conducting Broadcasts',
        paragraphs: [
          {
            lead: 'Design Steps:',
            body: '(1) Identify target audience, (2) Identify learning needs, (3) State learning objectives, (4) Select content, (5) Select medium.',
          },
          {
            lead: 'Structure:',
            body: 'Introduction → Presentation → Learner Participation → Summary → Assessment → Follow-up Activity.',
          },
          {
            lead: 'Principles & Conduct:',
            body: 'Radio requires simple language, short sentences, repetition, vivid description, sound effects, pauses, and questions; TV requires coordinated audio/visuals, varied camera shots (wide, medium, close-up), and clear graphics. Conduct involves preparing presenter and script, rehearsing, testing equipment, engaging learners, providing feedback, and evaluating outcomes.',
          },
        ],
      },
    ],
  },
  {
    id: 'notes-topic-6',
    topicNumber: 6,
    label: 'TDC 300 Lecture Notes · Topic 6',
    title: 'ICTs in Education',
    sections: [
      {
        id: 'meaning-roles',
        heading: '1. Meaning & Roles of ICTs in Education',
        paragraphs: [
          {
            body: 'ICTs are digital and electronic technologies used to collect, create, process, store, retrieve, communicate, and share information (an essential component of broader instructional technology). They support access to information, teaching/learning, learner-centred and individualised instruction, communication, collaboration, assessment, distance/lifelong learning, and administration.',
          },
        ],
      },
      {
        id: 'cml-oer-literacy',
        heading: '2. Computer-Mediated Learning, Open Access & Digital Literacy',
        bullets: [
          {
            label: 'CML & Applications',
            text: 'E-learning (synchronous, asynchronous, blended, fully online), Integrated Learning Systems (ILS), educational games, simulations, virtual reality (VR), video conferencing, mobile learning (m-learning), electronic databases, e-books, and e-journals.',
          },
          {
            label: 'Copyright & Openness',
            text: 'Copyright protection; Open Access publishing (Gold, Green, Hybrid); Open Educational Resources (OER) governed by the 5Rs (Retain, Reuse, Revise, Remix, Redistribute).',
          },
          {
            label: 'Digital Literacy',
            text: 'Basic technical skills, information literacy, communication, content creation, digital safety, digital ethics, and critical digital literacy.',
          },
        ],
      },
      {
        id: 'summary-guidelines',
        heading: '3. ICT Summary Table & Integration Guidelines',
        table: {
          headers: ['ICT Application', 'Main Educational Function'],
          rows: [
            ['E-learning & LMS', 'Online teaching, learning delivery, and course management'],
            ['Integrated Learning Systems (ILS)', 'Instruction, practice, automated assessment, and progress tracking'],
            ['Games, Simulations & VR', 'Motivation, skill development, safe experiential and immersive learning'],
            ['Video Conferencing & Mobile Learning', 'Real-time remote communication and portable anytime/anywhere learning'],
            ['OER, E-books, E-journals & Databases', 'Open reuse/adaptation and scholarly research retrieval'],
          ],
        },
        closingNote: {
          lead: 'Africa & Kenya Integration Guidelines:',
          body: 'Overcome infrastructure, cost, digital divide, teacher preparedness, language, and sustainability barriers by starting with learning objectives, selecting appropriate/accessible technology, preparing teachers, promoting active learning, evaluating digital resources, protecting learners, providing backups, and evaluating outcomes.',
        },
      },
    ],
  },
  {
    id: 'notes-topic-7',
    topicNumber: 7,
    label: 'TDC 300 Lecture Notes · Topic 7',
    title: 'Systematic Planning for the Use of Instructional Media',
    sections: [
      {
        id: 'assure',
        heading: '1. Systematic Planning & The ASSURE Model',
        paragraphs: [
          {
            body: 'Systematic planning ensures media are chosen because they support specific learning objectives rather than mere availability or novelty.',
          },
        ],
        table: {
          headers: ['Stage', 'Meaning', 'Key Focus'],
          rows: [
            ['A', 'Analyse learners', 'General characteristics, entry competencies, and varied learning preferences'],
            ['S', 'State objectives', 'Observable outcomes using ABCD (Audience, Behaviour, Condition, Degree)'],
            ['S', 'Select methods, media and materials', 'Align teaching methods, instructional media, and support materials'],
            ['U', 'Utilise media and materials', '5 Ps: Preview materials, Prepare materials, Prepare environment, Prepare learners, Present'],
            ['R', 'Require learner participation', 'Active engagement via questions, discussion, practice, quizzes, and projects'],
            ['E', 'Evaluate and revise', 'Assess learner achievement, media effectiveness, technical performance, and revise'],
          ],
        },
      },
      {
        id: 'factors-mistakes',
        heading: '2. Media Selection Factors & Common Mistakes',
        bullets: [
          {
            label: 'Selection Factors',
            text: 'Objectives, nature of content (abstract, practical, historical), learner characteristics, class size, availability, cost, accessibility, technical requirements, teacher competence, time, reliability, accuracy/currency, cultural relevance, motivation, participation, and safety.',
          },
          {
            label: 'Common Mistakes',
            text: 'Using technology for its own sake, picking media before objectives, overloading learners, failing to preview materials, passive viewing, ignoring technical prep, ignoring accessibility, and failing to evaluate.',
          },
        ],
      },
    ],
  },
  {
    id: 'notes-topic-8',
    topicNumber: 8,
    label: 'TDC 300 Lecture Notes · Topic 8',
    title: 'Distance Education',
    sections: [
      {
        id: 'meaning-modes',
        heading: '1. Meaning, Characteristics & Delivery Modes',
        paragraphs: [
          {
            body: 'Distance education is an organised educational system in which teacher and learner are separated by physical distance (and often time), bridged by instructional media, two-way communication, and learner support systems. It encompasses correspondence, radio, television, online, mobile, and blended formats—and operates via synchronous (real-time) and asynchronous (self-paced) modes.',
          },
        ],
      },
      {
        id: 'pros-cons',
        heading: '2. Advantages vs. Disadvantages & Problems',
        table: {
          headers: ['Advantages', 'Disadvantages & Operational Problems'],
          rows: [
            ['Flexibility (time, place, pace) and geographical accessibility', 'Limited face-to-face interaction, isolation, and high self-discipline demand'],
            ['Supports lifelong learning, learner autonomy, and crisis continuity', 'Digital divide, connectivity/power disruptions, device/data costs, screen fatigue'],
            ['Access to global/digital resources and large-scale reach', 'Difficulty teaching practical skills, delayed feedback, assessment integrity'],
          ],
        },
      },
      {
        id: 'roles-principles',
        heading: '3. Roles of Teacher & Learner, Conditions & Key Principles',
        bullets: [
          {
            label: 'Roles',
            text: 'The teacher acts as facilitator, course designer, content developer, online tutor, moderator, assessor, motivator, and mentor; the learner exercises autonomy, time management, and self-regulation.',
          },
          {
            label: 'Key Principles',
            text: 'Accessible, flexible, interactive, learner-centred, well-supported, well-structured, inclusive, and quality-assured (especially vital in African and Kenyan higher education and CPD).',
          },
        ],
      },
    ],
  },
  {
    id: 'notes-topic-9',
    topicNumber: 9,
    label: 'TDC 300 Lecture Notes · Topic 9 (Labelled Topic 8 in Notes)',
    title: 'Management of a Learning Resource Centre',
    sections: [
      {
        id: 'overview-functions',
        heading: '1. Definition, Characteristics & Management Functions',
        paragraphs: [
          {
            body: 'A Learning Resource Centre (LRC) is an organised facility combining library, media centre, ICT lab, and study spaces to provide print, non-print, digital, technological, and human resources for teaching, learning, and research.',
          },
        ],
        bullets: [
          {
            label: 'Management Functions',
            text: 'Planning, organising (physical and digital), staffing/training, directing, coordinating with departments, controlling, and evaluating.',
          },
          {
            label: 'Core Operations',
            text: 'Needs identification, acquisition, cataloguing/processing, safe storage/backups, circulation, digital licence management, budgeting, physical environment (lighting, ventilation, noise control), ICT maintenance, user orientation, information literacy training, security/safety, and copyright compliance.',
          },
        ],
      },
      {
        id: 'advantages-challenges',
        heading: '2. Advantages, Challenges & Management Principles',
        table: {
          headers: ['Advantages', 'Challenges'],
          rows: [
            ['Improves teaching/learning, independent study, and research', 'High establishment and ongoing maintenance costs'],
            ['Promotes information literacy, reading culture, and ICT integration', 'Limited budgets, shortage of qualified staff, rapid tech obsolescence'],
            ['Provides collaborative spaces and supports lifelong learning', 'Possible low utilisation, limited space, digital divide, security threats'],
          ],
        },
        closingNote: {
          lead: 'Principles of Effective Management:',
          body: 'User-centredness, accessibility, relevance, efficiency, equity, sustainability, accountability, and continuous improvement—measured by how effectively resources are organised, accessed, and used to support learning.',
        },
      },
    ],
  },
];
