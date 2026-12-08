export const TEACHER_EMAIL = 'omulandovictor1@gmail.com';

export const TOPIC_DURATION_SECONDS = 90 * 60; // 1 Hour 30 Minutes per topic
export const MAX_VIOLATIONS = 3;

export interface McqQuestion {
  type: 'mcq';
  marks: number;
  question: string;
  options: string[];
  answerIndex: number;
  modelAnswer: string;
}

export interface WrittenQuestion {
  type: 'written';
  marks: number;
  question: string;
  keywords: string[];
  modelAnswer: string;
}

export type AssessmentQuestion = McqQuestion | WrittenQuestion;

export interface TopicPaper {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  questions: AssessmentQuestion[];
}

export const TOPIC_PAPERS: TopicPaper[] = [
  {
    id: 'topic1',
    code: 'Topic 1',
    title: 'Educational Technology & Communication',
    subtitle: 'Communication Models, Barriers & Instructional Technology',
    questions: [
      {
        type: 'mcq',
        marks: 2,
        question: 'How is Instructional Technology best defined?',
        options: [
          'The use of computers and smartphones to replace classroom teachers.',
          'The systematic application of technological resources, processes and principles to facilitate, improve and evaluate teaching and learning.',
          'The transmission of radio and television programmes to rural schools.',
          'The ability to read, interpret, and create visual images.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Instructional technology is the systematic application of technological resources, processes and principles to facilitate, improve and evaluate teaching and learning.',
      },
      {
        type: 'mcq',
        marks: 2,
        question:
          'In the Shannon-Weaver model of communication applied to education, what does poor internet connectivity interrupting an online mathematics lesson represent?',
        options: ['Encoding', 'Feedback', 'Noise', 'Context'],
        answerIndex: 2,
        modelAnswer:
          'Noise. In the Shannon-Weaver model (Teacher -> Encoding -> Message -> Medium -> Learner -> Decoding), technical interruptions such as poor internet connectivity represent noise interfering with the signal.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which stage in classroom communication refers to the teacher translating lesson ideas into spoken words, diagrams, or gestures?',
        options: ['Decoding', 'Encoding', 'Channeling', 'Feedback'],
        answerIndex: 1,
        modelAnswer:
          'Encoding is the process by which the sender (teacher) translates ideas, concepts, or objectives into symbols, words, or visuals that can be transmitted.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What is the primary role of feedback in the instructional communication process?',
        options: [
          'To increase the volume of teacher talk during lectures.',
          'To enable the teacher to verify whether learners have understood the message and adjust instruction accordingly.',
          'To eliminate the need for instructional media in the classroom.',
          'To replace summative examinations at the end of a term.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Feedback allows the teacher to check whether learning has occurred, identify misconceptions, and adjust pacing or explanations.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which communication barrier arises when a teacher uses unfamiliar technical jargon without defining it for novice learners?',
        options: ['Physical barrier', 'Semantic / Language barrier', 'Physiological barrier', 'Mechanical barrier'],
        answerIndex: 1,
        modelAnswer:
          'Semantic or language barriers occur when vocabulary, terminology, or linguistic complexity prevents learners from accurately decoding the intended message.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'In Berlo’s SMCR model of communication, what does the letter "C" represent?',
        options: ['Context', 'Channel', 'Concept', 'Curriculum'],
        answerIndex: 1,
        modelAnswer:
          'In Berlo’s SMCR model (Source, Message, Channel, Receiver), C stands for Channel—the sensory pathways (hearing, seeing, touching) through which the message travels.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What distinguishes "Technology in Education" (hardware focus) from "Technology of Education" (software/process focus)?',
        options: [
          'Technology in Education focuses on physical equipment and devices, whereas Technology of Education applies systematic instructional design and learning theory.',
          'Technology of Education only applies to university laboratories.',
          'Technology in Education excludes projectors and audio systems.',
          'There is no distinction; both terms mean purchasing computers.',
        ],
        answerIndex: 0,
        modelAnswer:
          'Technology in Education refers to hardware/equipment used in classrooms, whereas Technology of Education refers to the systematic application of pedagogical principles, methods, and evaluation processes.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which of the following is an example of non-verbal instructional communication by a teacher?',
        options: [
          'Reading definitions aloud from a textbook.',
          'Maintaining eye contact, using purposeful hand gestures, and pausing to scan learner faces.',
          'Printing a syllabus outline on A4 paper.',
          'Uploading a PDF lecture note to a portal.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Eye contact, posture, facial expressions, gestures, and strategic pauses are non-verbal cues that reinforce attention and communicate warmth or emphasis.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'A learner who misses key points because of severe classroom glare and street traffic outside is experiencing which type of barrier?',
        options: ['Physical barrier', 'Semantic barrier', 'Cultural barrier', 'Attitudinal barrier'],
        answerIndex: 0,
        modelAnswer:
          'Physical barriers include environmental factors such as external noise, poor lighting, glare, seating distance, and uncomfortable temperature.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which statement best reflects the systems approach to Educational Technology?',
        options: [
          'Selecting media randomly based on what is available in the staffroom.',
          'Viewing objectives, content, methods, media, learners, and evaluation as interrelated parts working together toward learning outcomes.',
          'Using technology only for administrative record-keeping.',
          'Replacing teacher-student interaction with automated slides.',
        ],
        answerIndex: 1,
        modelAnswer:
          'A systems approach treats teaching and learning as an integrated cycle where objectives, learner characteristics, methods, media, and evaluation continuously inform one another.',
      },
      {
        type: 'written',
        marks: 4,
        question: 'Identify and explain four barriers to effective classroom communication.',
        keywords: ['physical', 'language', 'psychological', 'technological', 'semantic', 'cultural', 'physiological'],
        modelAnswer:
          '1. Physical barriers (e.g., noise, poor lighting, large class size). 2. Language barriers (e.g., difficult vocabulary or technical terms). 3. Psychological barriers (e.g., anxiety, low confidence, fear of asking questions). 4. Technological barriers (e.g., poor internet connectivity or power interruptions).',
      },
      {
        type: 'written',
        marks: 3,
        question: 'Explain three characteristics of effective instructional communication.',
        keywords: ['purposeful', 'interactive', 'feedback'],
        modelAnswer:
          '1. Purposeful: Directed towards specific learning objectives. 2. Interactive: Learners have opportunities to ask questions and respond. 3. Feedback-oriented: The teacher checks whether learning has occurred.',
      },
      {
        type: 'written',
        marks: 4,
        question: 'Describe four practical strategies a teacher can use to overcome communication barriers in a large class.',
        keywords: ['visual', 'vocabulary', 'feedback', 'seating', 'microphone', 'question', 'clarify'],
        modelAnswer:
          '1. Use clear, simple vocabulary and define new technical terms. 2. Support verbal explanations with large, high-contrast visual aids or projections. 3. Check understanding frequently using targeted questions and quick feedback checks. 4. Minimize physical noise, arrange seating clearly, and project voice or use amplification.',
      },
      {
        type: 'written',
        marks: 4,
        question: 'Explain the role of the four core elements in classroom communication: Sender, Message, Medium, and Receiver.',
        keywords: ['sender', 'message', 'medium', 'receiver', 'teacher', 'learner'],
        modelAnswer:
          '1. Sender (Teacher): Initiates and encodes instructional ideas. 2. Message: The curriculum content, skill, or attitude being taught. 3. Medium/Channel: The vehicle carrying the message (voice, chalkboard, chart, video). 4. Receiver (Learner): Decodes, interprets, and responds with feedback.',
      },
      {
        type: 'written',
        marks: 4,
        question: 'Give four reasons why Educational Technology is essential in modern teacher preparation.',
        keywords: ['engagement', 'access', 'individual', 'efficiency', 'retention', 'concrete'],
        modelAnswer:
          '1. Improves learner engagement and motivation through multi-sensory experiences. 2. Makes abstract concepts concrete using diagrams, simulations, and models. 3. Supports individualized pacing and diverse learning needs. 4. Expands access to quality learning materials beyond classroom walls.',
      },
    ],
  },
  {
    id: 'topic2',
    code: 'Topics 2 & 3',
    title: 'Visual Literacy, Print & Non-Print Media',
    subtitle: 'Graphics, Models, Realia & Print vs. Non-Print Media',
    questions: [
      {
        type: 'mcq',
        marks: 2,
        question: 'Which definition accurately describes Visual Literacy?',
        options: [
          'The ability to read, interpret, understand, use, and create images and visual messages effectively.',
          'The ability to memorize printed textbooks without diagrams.',
          'The use of radio broadcasts to reach remote learners.',
          'The physical separation of teacher and learner during instruction.',
        ],
        answerIndex: 0,
        modelAnswer:
          'Visual literacy is the ability to read, interpret, understand, use, and create images and visual messages effectively.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which of the following is NOT a merit of print instructional media?',
        options: [
          'Portable and reusable',
          'Low cost and widely available',
          'Works without electricity',
          'Provides immediate automated audio-visual feedback',
        ],
        answerIndex: 3,
        modelAnswer:
          'Print instructional media is non-interactive and does not provide automated audio-visual feedback. Its main merits are that it is portable and reusable, low cost and widely available, and works without electricity.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Why should decorative clutter and unnecessary text be avoided when designing an instructional chart?',
        options: [
          'It reduces visual clarity and distracts learners from the core learning objective.',
          'Charts must contain at least 300 words per page.',
          'Plain text without headings is easier to read from 10 meters away.',
          'Clutter increases printing ink durability.',
        ],
        answerIndex: 0,
        modelAnswer:
          'Simplicity and clarity ensure learners focus immediately on the essential instructional message without cognitive overload.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which lettering and colour choice maximizes legibility on a wall chart viewed from the back of a classroom?',
        options: [
          'Light yellow text on a white background in cursive script.',
          'Bold, simple sans-serif lettering with strong dark-on-light or light-on-dark contrast.',
          'All-uppercase paragraphs in 10pt italic font.',
          'Six different neon colours on every line.',
        ],
        answerIndex: 1,
        modelAnswer:
          'High contrast (e.g., dark ink on pale background) paired with bold, clean sans-serif lettering ensures visibility across the classroom.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'In instructional media classification, what is "realia"?',
        options: [
          'An animated 3D computer simulation.',
          'Actual, real-world objects or specimens brought into the learning environment.',
          'A textbook summary printed at the end of a chapter.',
          'A wall poster drawn by hand.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Realia are authentic, real-life objects (such as leaves, coins, tools, or rock samples) used directly in teaching.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What is the main educational advantage of a cutaway model over an intact external photograph?',
        options: [
          'It is cheaper to print on paper.',
          'It reveals hidden internal structures and spatial relationships in three dimensions.',
          'It requires an internet connection to view.',
          'It eliminates the need for teacher explanation.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Cutaway models expose internal parts (such as chambers of the heart or engine pistons) in 3D, helping learners understand structure and function.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which of the following is a recognized limitation of print instructional media?',
        options: [
          'It requires uninterrupted mains electricity.',
          'It cannot be carried home by students.',
          'It is static, quickly outdated in fast-changing fields, and offers limited support for non-readers or auditory learners.',
          'It can never include diagrams or tables.',
        ],
        answerIndex: 2,
        modelAnswer:
          'Print media is static (no motion or sound), can become outdated, and poses barriers for learners with reading difficulties or visual impairments.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'When using a chalkboard or whiteboard effectively during a lesson, a teacher should:',
        options: [
          'Talk continuously while facing the board with their back to learners.',
          'Divide the board into logical sections, write legibly from left to right, and face the class when speaking.',
          'Erase each formula immediately before learners finish reading.',
          'Crowd every corner of the board with unorganized notes.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Effective board work uses organized sections, large legible handwriting, minimal back-turning while talking, and purposeful colour for emphasis.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which visual aid is best suited for showing step-by-step chronological sequence or process flow?',
        options: ['Flow chart / process diagram', 'Pie chart', 'Scatter plot', 'Flashcard'],
        answerIndex: 0,
        modelAnswer:
          'A flow chart or process diagram visually maps sequential stages, decisions, and directional relationships.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What is a diorama in teaching and learning?',
        options: [
          'A recorded audio cassette lesson.',
          'A three-dimensional miniature scene combining foreground models and a painted background to represent a realistic setting.',
          'A digital spreadsheet of student attendance.',
          'A multiple-choice test booklet.',
        ],
        answerIndex: 1,
        modelAnswer:
          'A diorama is a 3D miniature display (e.g., an ecological habitat or historical scene) that depicts depth and context realistically.',
      },
      {
        type: 'written',
        marks: 10,
        question: 'State five factors to consider in the production and use of graphic materials.',
        keywords: ['relevance', 'clarity', 'simplicity', 'accuracy', 'visibility', 'contrast', 'colour', 'consistency'],
        modelAnswer:
          '1. Relevance to the objective (must support the learning outcome, not just decoration). 2. Clarity and simplicity (include only necessary information). 3. Accuracy and currency (information must be correct and up to date). 4. Visibility, size and contrast (large enough to be seen from the back with strong contrast). 5. Consistency and appropriate colour (consistent fonts/layout, purposeful colour, and culturally appropriate).',
      },
      {
        type: 'written',
        marks: 10,
        question: 'Identify five instances where models are used instead of realia in teaching and learning.',
        keywords: ['large', 'small', 'complex', 'dangerous', 'expensive', 'unavailable'],
        modelAnswer:
          '1. Too large (e.g., solar system or a building shown as a scaled model). 2. Too small (e.g., an atom or cell enlarged in a model). 3. Too complex (e.g., an engine or internal structure of the human heart simplified). 4. Too dangerous (e.g., a volcano, nuclear reactor, or live electrical wiring). 5. Too expensive or unavailable (e.g., costly machinery or rare specimens).',
      },
      {
        type: 'written',
        marks: 6,
        question: 'Distinguish between Print Media and Non-Print Media, giving two classroom examples of each.',
        keywords: ['print', 'non-print', 'textbook', 'handout', 'audio', 'video', 'electronic', 'projected'],
        modelAnswer:
          'Print media conveys information through printed text and graphics on paper (e.g., textbooks, study guides, newspapers, handouts). Non-print media relies on electronic, projected, audio, or 3D formats (e.g., educational videos, radio broadcasts, interactive simulations, slides).',
      },
      {
        type: 'written',
        marks: 6,
        question: 'Explain three ways visual literacy improves learner comprehension in science or humanities lessons.',
        keywords: ['interpret', 'retention', 'abstract', 'compare', 'create'],
        modelAnswer:
          '1. Helps learners accurately interpret charts, maps, and diagrams rather than misreading data. 2. Strengthens memory retention by linking visual symbols with verbal explanations. 3. Enables learners to organize and communicate complex ideas visually through sketches, concept maps, and infographics.',
      },
      {
        type: 'written',
        marks: 6,
        question: 'Outline three guidelines for preserving and storing teacher-made graphic charts for reuse.',
        keywords: ['laminate', 'flat', 'roll', 'dry', 'label', 'catalog'],
        modelAnswer:
          '1. Laminate or mount charts on stiff backing cardboard to prevent tearing. 2. Store flat in folders or rolled in protective tubes away from moisture and direct sunlight. 3. Label and index each chart by subject and topic for quick retrieval.',
      },
    ],
  },
  {
    id: 'topic4_5',
    code: 'Topics 4, 5 & 9',
    title: 'Community Resources, Broadcasting & LRCs',
    subtitle: 'Radio Broadcasting, Community Resources & Learning Resource Centres',
    questions: [
      {
        type: 'mcq',
        marks: 2,
        question: 'Which of the following is a core principle for designing an effective instructional radio broadcast?',
        options: [
          'Use complex academic vocabulary and long paragraphs.',
          'Use simple language and short sentences, repeat important concepts, and include pauses and questions.',
          'Rely entirely on visual diagrams shown in the studio.',
          'Avoid pauses so maximum content is read without interruption.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Because learners hear radio information only once and lack visuals, an effective radio broadcast must use simple language and short sentences, repeat important concepts, and include pauses and questions.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What is the primary limitation of live educational radio broadcasts regarding school timetables?',
        options: [
          'Broadcast schedules are fixed and may clash with school lesson periods.',
          'Radio receivers cannot play human speech.',
          'Radio broadcasts only work inside computer labs.',
          'Radio signals cannot reach rural areas.',
        ],
        answerIndex: 0,
        modelAnswer:
          'Live broadcasts follow a fixed transmission schedule that may not align with a school’s timetable unless the programme is recorded for replay.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Why should a teacher prepare printed worksheets or study guides to accompany an instructional radio lesson?',
        options: [
          'To provide visual cues, diagrams, key terms, and follow-up activities that audio alone cannot supply.',
          'To prevent students from listening to the broadcast.',
          'To increase the cost of the radio transmission.',
          'To replace the radio presenter.',
        ],
        answerIndex: 0,
        modelAnswer:
          'Print support materials supply the visual references, vocabulary, and structured tasks needed before, during, and after the broadcast.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which activity belongs to the "Pre-visit / Preparation" phase of an educational field trip?',
        options: [
          'Conducting follow-up group presentations back at school.',
          'Surveying the site, securing parental/administrative permission, setting learning objectives, and briefing learners on conduct.',
          'Grading final exam scripts at the end of the year.',
          'Writing a thank-you letter after returning.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Before a field trip, the teacher visits or contacts the site, obtains approvals, sets clear objectives, and prepares safety and observation checklists for learners.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Who is considered a "community resource person" in classroom instruction?',
        options: [
          'Any textbook publisher.',
          'A knowledgeable local practitioner or specialist (e.g., nurse, farmer, engineer, elder) invited to share authentic expertise with learners.',
          'Only full-time university professors.',
          'A school bus driver who never interacts with instruction.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Resource persons are skilled or experienced community members invited to share practical knowledge, demonstrations, and career insights.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What distinguishes a Learning Resource Centre (LRC) from a traditional book-only library?',
        options: [
          'An LRC integrates print, audio-visual, digital media, equipment, and production support for active learning.',
          'An LRC strictly forbids computers and projectors.',
          'An LRC is open only to school administrators.',
          'An LRC stores only examination answer sheets.',
        ],
        answerIndex: 0,
        modelAnswer:
          'An LRC houses and manages diverse print, non-print, and digital instructional resources alongside viewing/listening stations and media production facilities.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which advantage does educational television hold over educational radio?',
        options: [
          'Television requires zero electricity.',
          'Television combines sound with moving visuals, demonstrations, and facial expressions.',
          'Television sets are cheaper than small battery radios.',
          'Television broadcasts never require scripting.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Educational television pairs audio narration with dynamic visuals, demonstrations, animations, and real-world footage.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'In LRC management, what does "cataloguing and classification" accomplish?',
        options: [
          'It prevents teachers from borrowing media.',
          'It organizes materials systematically by subject and format so users can locate and retrieve resources quickly.',
          'It deletes outdated digital files automatically.',
          'It replaces the need for budget planning.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Systematic cataloguing and classification ensure every print, audio, video, and kit resource can be easily discovered, borrowed, and tracked.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What is the purpose of an LRC "user-centredness" management principle?',
        options: [
          'Locking equipment away so it never wears out.',
          'Designing acquisition, opening hours, and support services around the actual curriculum needs of teachers and learners.',
          'Purchasing equipment purely for display during inspections.',
          'Restricting access to a single department.',
        ],
        answerIndex: 1,
        modelAnswer:
          'User-centredness ensures LRC collections, scheduling, and assistance directly serve the instructional and study needs of learners and staff.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which follow-up activity should occur immediately after an educational broadcast or field trip?',
        options: [
          'Moving immediately to an unrelated subject without discussion.',
          'Debriefing, clarifying misconceptions, and connecting observations to lesson objectives.',
          'Discarding learner observation notes.',
          'Canceling the next week’s classes.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Post-activity debriefing consolidates learning, corrects misunderstandings, and ties real-world observations back to curriculum objectives.',
      },
      {
        type: 'written',
        marks: 10,
        question: 'Explain five ways of overcoming radio broadcasting limitations in classroom teaching.',
        keywords: ['recording', 'print', 'support', 'listening', 'feedback', 'reception'],
        modelAnswer:
          '1. Recording the broadcasts (replay at times suited to the class timetable). 2. Providing printed support materials (study guides/worksheets). 3. Organising listening groups (facilitator leads discussion before and after). 4. Creating feedback channels (learners send questions by letter, phone, or text). 5. Improving reception (community radio, repeater stations, or good-quality receivers).',
      },
      {
        type: 'written',
        marks: 10,
        question: 'Discuss five benefits of using community resources in teaching and learning.',
        keywords: ['real-life', 'cost', 'community', 'career', 'motivation'],
        modelAnswer:
          '1. Real-life learning (learners see and experience what they study, e.g., visiting a farm or clinic). 2. Cost-effective (often free or low-cost). 3. Links school and community (builds support and strengthens ties). 4. Career exposure (learners meet professionals and see career paths). 5. Motivation and engagement (hands-on experiences encourage participation).',
      },
      {
        type: 'written',
        marks: 10,
        question: 'Discuss five principles of effective management of a Learning Resource Centre.',
        keywords: ['user', 'relevance', 'efficiency', 'equity', 'sustainability', 'accountability', 'improvement'],
        modelAnswer:
          '1. User-centredness (services respond to needs of learners and teachers). 2. Relevance (resources support the curriculum and institutional objectives). 3. Efficiency and equity (resources are used well and all users have fair access). 4. Sustainability and accountability (finances and systems are sustainable and properly accounted for). 5. Continuous improvement (services are evaluated regularly and improved).',
      },
      {
        type: 'written',
        marks: 6,
        question: 'Explain three challenges teachers face when organizing educational field trips and how each can be mitigated.',
        keywords: ['cost', 'time', 'safety', 'transport', 'permission', 'discipline'],
        modelAnswer:
          '1. Transport and cost: Pool resources, choose nearby community sites, or budget early. 2. Safety and liability risks: Conduct risk assessment, obtain written consent, and assign supervisors. 3. Curriculum time constraints: Align trips strictly with syllabus objectives and combine multi-topic observations.',
      },
      {
        type: 'written',
        marks: 6,
        question: 'Identify three core functions of a school Learning Resource Centre beyond lending textbooks.',
        keywords: ['production', 'training', 'storage', 'maintenance', 'access', 'research'],
        modelAnswer:
          '1. Local media production (helping teachers create charts, slides, and audio/video aids). 2. Equipment maintenance and lending (projectors, speakers, laptops). 3. Information literacy and digital research support for learners.',
      },
    ],
  },
  {
    id: 'topic6_7_8',
    code: 'Topics 6, 7 & 8',
    title: 'ICTs, ASSURE Model & Distance Education',
    subtitle: 'ABCD Objectives, Open Educational Resources (OER), ASSURE Model & Distance Learning',
    questions: [
      {
        type: 'mcq',
        marks: 2,
        question: "What are the '5Rs' associated with Open Educational Resources (OER)?",
        options: [
          'Read, Record, Replay, Review, Report',
          'Retain, Reuse, Revise, Remix, Redistribute',
          'Research, Retrieve, Reference, Restrict, Release',
          'Receive, Respond, Reflect, Revise, Rate',
        ],
        answerIndex: 1,
        modelAnswer:
          'The 5Rs of Open Educational Resources (OER) are: Retain (keep a copy), Reuse (use in different contexts), Revise (modify), Remix (combine with other resources), and Redistribute (share original or adapted resource).',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'In the ABCD method for stating instructional objectives, what do the four letters stand for?',
        options: [
          'Analysis, Behaviour, Content, Design',
          'Audience, Behaviour, Condition, Degree',
          'Assessment, Broadcast, Communication, Delivery',
          'Aim, Background, Curriculum, Development',
        ],
        answerIndex: 1,
        modelAnswer:
          'ABCD stands for: Audience (who will perform), Behaviour (an observable action), Condition (the circumstances), and Degree (how well the learner should perform).',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which stage of the ASSURE model requires a teacher to preview media, check equipment, and prepare the classroom environment?',
        options: [
          'Analyse learners',
          'State objectives',
          'Utilise media and materials',
          'Require learner participation',
        ],
        answerIndex: 2,
        modelAnswer:
          'Stage 4 — Utilise media and materials — follows the 5Ps: Preview materials, Prepare materials, Prepare environment, Prepare learners, and Provide the learning experience.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'In an ABCD objective, "Given a world map, Form Two learners will identify at least eight climatic regions correctly," what is the Condition?',
        options: [
          'Form Two learners',
          'will identify',
          'Given a world map',
          'at least eight climatic regions correctly',
        ],
        answerIndex: 2,
        modelAnswer:
          '"Given a world map" is the Condition—the tools, references, or circumstances under which the learner performs the behaviour.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which "R" of OER allows an educator to translate a textbook chapter into Kiswahili or adapt examples for Kenyan learners?',
        options: ['Retain', 'Revise', 'Redistribute only', 'Restrict'],
        answerIndex: 1,
        modelAnswer:
          'Revise grants permission to adapt, adjust, modify, translate, or alter the content itself.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What defines "Synchronous" distance learning?',
        options: [
          'Learners study printed modules offline at their own pace without scheduled meetings.',
          'Instructor and learners interact simultaneously in real time (e.g., via live video conference or live chat).',
          'Assignments are mailed via postal service once per semester.',
          'Only pre-recorded audio files are uploaded.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Synchronous distance learning happens in real time, allowing immediate live dialogue and questioning between teacher and learners.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'What is "Blended Learning" in contemporary distance and higher education?',
        options: [
          'Using only printed textbooks without any digital interaction.',
          'Thoughtfully integrating online/digital instruction with scheduled face-to-face or practical sessions.',
          'Replacing all teachers with automated chatbots.',
          'Teaching two unrelated subjects in the same room.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Blended learning combines online learning activities (LMS, digital media, forums) with face-to-face tutorials, labs, or printed modules.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'According to Edgar Dale’s Cone of Experience, which learning experiences generally provide the most concrete, multi-sensory retention?',
        options: [
          'Verbal symbols alone (reading unillustrated text).',
          'Direct, purposeful hands-on experiences and simulations.',
          'Listening to abstract lectures without visuals.',
          'Memorizing isolated definitions.',
        ],
        answerIndex: 1,
        modelAnswer:
          'Dale’s Cone moves from concrete direct purposeful experiences at the base to abstract verbal symbols at the top; active participation reinforces deeper retention.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Why is the final "E" (Evaluate and Revise) essential in the ASSURE model?',
        options: [
          'It measures both learner achievement and the effectiveness of the chosen media/methods so future lessons improve.',
          'It solely assigns punishment for late homework.',
          'It eliminates the need to state objectives.',
          'It ensures the same broken media is reused without changes.',
        ],
        answerIndex: 0,
        modelAnswer:
          'Evaluate and Revise assesses whether objectives were met and whether media/materials worked smoothly, closing the instructional improvement loop.',
      },
      {
        type: 'mcq',
        marks: 2,
        question: 'Which challenge commonly affects ICT integration and online distance education in developing contexts?',
        options: [
          'Digital divide, unreliable electricity/internet connectivity, and insufficient teacher digital training.',
          'Excessive supply of free high-speed fibre in every rural home.',
          'Overabundance of localized OER content.',
          'Lack of interest in mobile phones.',
        ],
        answerIndex: 0,
        modelAnswer:
          'Infrastructure gaps (power, bandwidth, devices), cost, and gaps in digital pedagogy training create major barriers to equitable ICT integration.',
      },
      {
        type: 'written',
        marks: 12,
        question: 'Explain the six stages of the ASSURE model for systematic planning of instructional media.',
        keywords: ['analyse', 'state', 'select', 'utilise', 'require', 'evaluate'],
        modelAnswer:
          '1. Analyse learners (general characteristics, entry competencies/prior knowledge, learning preferences). 2. State objectives (using the ABCD method). 3. Select methods, media and materials (matching objectives, learners, and resources). 4. Utilise media and materials (preview, prepare materials, prepare environment, prepare learners, present). 5. Require learner participation (active questions, tasks, discussion). 6. Evaluate and revise (check achievement and media effectiveness, then improve).',
      },
      {
        type: 'written',
        marks: 10,
        question: 'Describe five contemporary forms of distance learning.',
        keywords: ['online', 'mobile', 'blended', 'synchronous', 'asynchronous'],
        modelAnswer:
          '1. Online distance education (delivered via internet using LMS, online lectures, forums, digital libraries). 2. Mobile distance education (via smartphones and tablets using apps and messaging platforms). 3. Blended distance education (mix of online learning, printed modules, and occasional face-to-face sessions). 4. Synchronous distance learning (real-time interaction via live lectures or video conferences). 5. Asynchronous distance learning (studying at different times via recorded lectures and discussion boards).',
      },
      {
        type: 'written',
        marks: 8,
        question: 'Write a complete instructional objective using the ABCD method and label each of the four components.',
        keywords: ['audience', 'behaviour', 'condition', 'degree'],
        modelAnswer:
          'Example: "Given a labeled diagram of the ASSURE model (Condition), student teachers (Audience) will explain all six stages in correct sequence (Behaviour) with at least five accurate classroom examples (Degree)."',
      },
      {
        type: 'written',
        marks: 6,
        question: 'Explain three benefits of Open Educational Resources (OER) for universities and student teachers.',
        keywords: ['cost', 'adapt', 'share', 'access', 'quality'],
        modelAnswer:
          '1. Reduces textbook and study material costs for learners. 2. Allows instructors to adapt and localize content to fit specific syllabi. 3. Expands equitable access and collaborative sharing across institutions.',
      },
      {
        type: 'written',
        marks: 6,
        question: 'Discuss three learner support mechanisms necessary to prevent dropout in distance education programmes.',
        keywords: ['tutor', 'feedback', 'counsel', 'orientation', 'peer', 'library', 'technical'],
        modelAnswer:
          '1. Timely academic feedback and accessible tutor/lecturer office hours. 2. Technical orientation, digital library access, and study skills guidance. 3. Peer discussion groups and counselling services to reduce learner isolation.',
      },
    ],
  },
];
