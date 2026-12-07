// Fictional Demo Seed Script for SoulConnect (SE2204).
// Seeds: 1 admin, 2 counsellors, 1 moderator, 8 students, 30 days of mood entries,
// sample assessments & escalation, availability slots, appointments, peer posts, and 15 resources.
// SAFETY RULE: All users, notes, posts, and scores are 100% fictional demo data.

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { encryptText } = require('../src/utils/crypto');
const { scoreAssessment } = require('../src/services/assessmentScoring');

const prisma = new PrismaClient();

function daysAgo(n, hour = 18) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d;
}

function daysFromNow(n, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  console.log('Resetting existing demo tables for a clean seed...');

  // Delete in dependency-safe order
  await prisma.auditLog.deleteMany();
  await prisma.savedResource.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.postReport.deleteMany();
  await prisma.reaction.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.availabilitySlot.deleteMany();
  await prisma.escalation.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.moodEntry.deleteMany();
  await prisma.consent.deleteMany();
  await prisma.counsellorProfile.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash('AdminPass123!', 10);
  const counsellorHash = await bcrypt.hash('CounsellorPass123!', 10);
  const modHash = await bcrypt.hash('ModeratorPass123!', 10);
  const studentHash = await bcrypt.hash('StudentPass123!', 10);

  // 1. 1 Admin
  const admin = await prisma.user.create({
    data: {
      name: 'Ashan Mendis',
      email: 'admin@soulconnect.lk',
      passwordHash: adminHash,
      role: 'admin',
      anonymousAlias: 'Quiet Lantern 11',
    },
  });

  // 2. 2 Counsellors + Profiles
  const counsellor1 = await prisma.user.create({
    data: {
      name: 'Dr. Nimali Perera',
      email: 'nimali.counsellor@soulconnect.lk',
      passwordHash: counsellorHash,
      role: 'counsellor',
      counsellorProfile: {
        create: {
          title: 'Senior Student Counsellor',
          bio: '8 years supporting Sri Lankan undergraduates with exam anxiety, sleep routines, and life transitions.',
          specialties: ['Exam stress', 'Anxiety', 'Sleep'],
          languages: ['Sinhala', 'English'],
          officeLocation: 'Wellbeing Centre Room 204 / Online',
        },
      },
    },
  });

  const counsellor2 = await prisma.user.create({
    data: {
      name: 'Rohan Silva',
      email: 'rohan.counsellor@soulconnect.lk',
      passwordHash: counsellorHash,
      role: 'counsellor',
      counsellorProfile: {
        create: {
          title: 'Campus Wellbeing Counsellor',
          bio: 'Warm, practical support for homesickness, peer relationships, and balancing university workload.',
          specialties: ['Homesickness', 'Relationships', 'Motivation'],
          languages: ['English', 'Tamil'],
          officeLocation: 'Student Union Annex B2 / Online',
        },
      },
    },
  });

  // 3. 1 Moderator
  const moderator = await prisma.user.create({
    data: {
      name: 'Kasun Bandara',
      email: 'kasun.mod@soulconnect.lk',
      passwordHash: modHash,
      role: 'moderator',
      anonymousAlias: 'Steady River 07',
    },
  });

  // 4. 8 Fictional Students
  const studentSpecs = [
    { name: 'Kavindi Jayasinghe', email: 'kavindi.stu@soulconnect.lk', alias: 'Calm Otter 24', share: true },
    { name: 'Dineth Wickramasinghe', email: 'dineth.stu@soulconnect.lk', alias: 'Quiet Moon 19', share: true },
    { name: 'Tharushi Fernando', email: 'tharushi.stu@soulconnect.lk', alias: 'Gentle Finch 42', share: false },
    { name: 'Sahan Jayawardena', email: 'sahan.stu@soulconnect.lk', alias: 'Warm Cedar 31', share: true },
    { name: 'Nethmi Senanayake', email: 'nethmi.stu@soulconnect.lk', alias: 'Soft Willow 56', share: false },
    { name: 'Isuru Karunaratne', email: 'isuru.stu@soulconnect.lk', alias: 'Kind Heron 63', share: true },
    { name: 'Amaya De Silva', email: 'amaya.stu@soulconnect.lk', alias: 'Hopeful Fern 75', share: false },
    { name: 'Pasindu Gunasekara', email: 'pasindu.stu@soulconnect.lk', alias: 'Peaceful Breeze 88', share: true },
  ];

  const students = [];
  for (const s of studentSpecs) {
    const created = await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        passwordHash: studentHash,
        role: 'student',
        anonymousAlias: s.alias,
        consents: {
          create: {
            shareAssessmentsWithCounsellor: s.share,
            acceptedTermsAt: daysAgo(30, 9),
          },
        },
      },
    });
    students.push(created);
  }

  const [kavindi, dineth, tharushi, sahan, nethmi] = students;

  // 5. 30 Days of Mood Entries (Kavindi has a full 30-day curve + sample entries for peers)
  const moodNotes = [
    'Focused after morning walk around campus.',
    'Mid-semester lab deadline felt tiring.',
    'Slept better after trying 4-4-6 breathing.',
    'Group project meeting went smoothly today.',
    'Feeling slightly overwhelmed with revision notes.',
    null,
  ];

  const moodRecords = [];
  for (let day = 29; day >= 0; day--) {
    // Gentle realistic wave between 2 and 5
    const score = ((29 - day) % 4) + 2;
    const sampleNote = moodNotes[day % moodNotes.length];
    moodRecords.push({
      userId: kavindi.id,
      moodScore: score > 5 ? 5 : score,
      encryptedNote: sampleNote ? encryptText(sampleNote) : null,
      createdAt: daysAgo(day, 19),
    });
  }

  // Extra mood entries for other students
  for (let i = 1; i < students.length; i++) {
    moodRecords.push({
      userId: students[i].id,
      moodScore: (i % 4) + 2,
      encryptedNote: encryptText('Fictional student reflection for demo testing.'),
      createdAt: daysAgo(i, 17),
    });
  }
  await prisma.moodEntry.createMany({ data: moodRecords });

  // 6. Assessments + 1 Open Escalation
  const kavindiScore = scoreAssessment('GAD7', [1, 1, 2, 1, 0, 1, 1]);
  await prisma.assessment.create({
    data: {
      userId: kavindi.id,
      type: 'GAD7',
      answers: [1, 1, 2, 1, 0, 1, 1],
      totalScore: kavindiScore.totalScore,
      indicativeBand: kavindiScore.indicativeBand,
      createdAt: daysAgo(2, 20),
    },
  });

  const dinethScore = scoreAssessment('PHQ9', [2, 2, 2, 2, 1, 2, 2, 1, 1]);
  const dinethAssessment = await prisma.assessment.create({
    data: {
      userId: dineth.id,
      type: 'PHQ9',
      answers: [2, 2, 2, 2, 1, 2, 2, 1, 1],
      totalScore: dinethScore.totalScore,
      indicativeBand: dinethScore.indicativeBand,
      item9Score: dinethScore.item9Score,
      createdAt: daysAgo(1, 21),
    },
  });

  await prisma.escalation.create({
    data: {
      studentId: dineth.id,
      sourceType: 'ASSESSMENT',
      sourceId: dinethAssessment.id,
      reason: dinethScore.escalationReason,
      status: 'OPEN',
    },
  });

  // Non-shared student assessment (should NOT appear in Counsellor Triage!)
  const tharushiScore = scoreAssessment('PHQ9', [1, 1, 1, 0, 1, 0, 1, 0, 0]);
  await prisma.assessment.create({
    data: {
      userId: tharushi.id,
      type: 'PHQ9',
      answers: [1, 1, 1, 0, 1, 0, 1, 0, 0],
      totalScore: tharushiScore.totalScore,
      indicativeBand: tharushiScore.indicativeBand,
      item9Score: 0,
      createdAt: daysAgo(3, 15),
    },
  });

  // 7. Availability Slots (8 slots across Dr. Nimali and Rohan) & 3 Sample Appointments
  const slotData = [
    { counsellorId: counsellor1.id, startTime: daysFromNow(1, 9, 30), endTime: daysFromNow(1, 10, 15), isBooked: true },
    { counsellorId: counsellor1.id, startTime: daysFromNow(1, 11, 0), endTime: daysFromNow(1, 11, 45), isBooked: false },
    { counsellorId: counsellor1.id, startTime: daysFromNow(2, 14, 0), endTime: daysFromNow(2, 14, 45), isBooked: true },
    { counsellorId: counsellor1.id, startTime: daysFromNow(3, 10, 0), endTime: daysFromNow(3, 10, 45), isBooked: false },
    { counsellorId: counsellor2.id, startTime: daysFromNow(1, 15, 0), endTime: daysFromNow(1, 15, 45), isBooked: true },
    { counsellorId: counsellor2.id, startTime: daysFromNow(2, 9, 30), endTime: daysFromNow(2, 10, 15), isBooked: false },
    { counsellorId: counsellor2.id, startTime: daysFromNow(3, 13, 30), endTime: daysFromNow(3, 14, 15), isBooked: false },
    { counsellorId: counsellor2.id, startTime: daysFromNow(4, 16, 0), endTime: daysFromNow(4, 16, 45), isBooked: false },
  ];

  const createdSlots = [];
  for (const s of slotData) {
    createdSlots.push(await prisma.availabilitySlot.create({ data: s }));
  }

  await prisma.appointment.create({
    data: {
      studentId: kavindi.id,
      counsellorId: counsellor1.id,
      slotId: createdSlots[0].id,
      status: 'CONFIRMED',
      encryptedReason: encryptText('Feeling overwhelmed ahead of semester exams and struggling to sleep.'),
    },
  });

  await prisma.appointment.create({
    data: {
      studentId: dineth.id,
      counsellorId: counsellor1.id,
      slotId: createdSlots[2].id,
      status: 'REQUESTED',
      encryptedReason: encryptText('Would like a confidential chat about catching up after missing lectures.'),
    },
  });

  await prisma.appointment.create({
    data: {
      studentId: sahan.id,
      counsellorId: counsellor2.id,
      slotId: createdSlots[4].id,
      status: 'REQUESTED',
      encryptedReason: encryptText('Balancing part-time work and second-year coursework.'),
    },
  });

  // 8. Moderated Peer Support Posts, Comments, Reactions, and 1 Report
  const approvedPost1 = await prisma.post.create({
    data: {
      authorId: kavindi.id,
      isAnonymous: true,
      displayAlias: 'Calm Otter 24',
      title: 'Exam stress',
      body: 'Took a 20-minute walk around the campus lake instead of staring at past papers at midnight. Best decision this week.',
      status: 'APPROVED',
      moderatedById: moderator.id,
      createdAt: daysAgo(1, 14),
    },
  });

  const approvedPost2 = await prisma.post.create({
    data: {
      authorId: tharushi.id,
      isAnonymous: true,
      displayAlias: 'Gentle Finch 42',
      title: 'Motivation',
      body: 'Reminder for anyone in first year feeling homesick: it took me two months to find my rhythm, and that is completely okay.',
      status: 'APPROVED',
      moderatedById: moderator.id,
      createdAt: daysAgo(2, 16),
    },
  });

  await prisma.post.create({
    data: {
      authorId: nethmi.id,
      isAnonymous: true,
      displayAlias: 'Soft Willow 56',
      title: 'Sleep',
      body: 'Has anyone else had trouble switching off their brain after late-night lab reports? Trying 4-4-6 breathing tonight.',
      status: 'PENDING',
    },
  });

  await prisma.post.create({
    data: {
      authorId: sahan.id,
      isAnonymous: true,
      displayAlias: 'Warm Cedar 31',
      title: 'Loneliness',
      body: 'First semester in Colombo far from home—anyone else missing family meals this week?',
      status: 'PENDING',
    },
  });

  await prisma.comment.create({
    data: {
      postId: approvedPost1.id,
      authorId: tharushi.id,
      isAnonymous: true,
      displayAlias: 'Gentle Finch 42',
      body: 'Fresh air helps so much! Wishing you calm focus for your finals.',
    },
  });

  await prisma.reaction.createMany({
    data: [
      { postId: approvedPost1.id, userId: tharushi.id, type: 'SUPPORT' },
      { postId: approvedPost1.id, userId: sahan.id, type: 'SUPPORT' },
      { postId: approvedPost2.id, userId: kavindi.id, type: 'SUPPORT' },
    ],
  });

  await prisma.postReport.create({
    data: {
      postId: approvedPost2.id,
      reporterId: sahan.id,
      reason: 'Demo report entry for moderation queue testing.',
      status: 'OPEN',
    },
  });

  // 9. 15 Curated Self-Help Resources (Articles, Exercises, Sri Lankan Helplines)
  const resourcesData = [
    {
      title: '4-4-6 Calming Breath',
      category: 'EXERCISE',
      tags: ['breathing', 'exam stress', 'anxiety'],
      summary: 'A 3-minute breathing rhythm to quiet racing thoughts before exams or sleep.',
      content: 'Sit comfortably and drop your shoulders.\n1. Breathe in gently through your nose for 4 seconds.\n2. Hold softly for 4 seconds.\n3. Breathe out slowly through your mouth for 6 seconds.\nRepeat for 4 rounds.',
      helpfulCount: 18,
    },
    {
      title: '5-4-3-2-1 Sensory Grounding',
      category: 'EXERCISE',
      tags: ['grounding', 'panic', 'calm'],
      summary: 'Bring your attention back to the present room when feeling overwhelmed.',
      content: 'Notice:\n- 5 things you can see\n- 4 things you can touch\n- 3 things you can hear\n- 2 things you can smell\n- 1 slow deep breath.',
      helpfulCount: 14,
    },
    {
      title: 'Hostel Sleep Reset Routine',
      category: 'ARTICLE',
      tags: ['sleep', 'hostel', 'routine'],
      summary: 'Simple wind-down habits for shared hostel rooms and late-night study schedules.',
      content: 'Dim bright screens 30 minutes before bed, use gentle white noise or earplugs if roommates study late, and keep a short notepad beside your bed to park tomorrow’s tasks.',
      helpfulCount: 12,
    },
    {
      title: 'Breaking Exam Paralysis in 15 Minutes',
      category: 'ARTICLE',
      tags: ['study', 'exams', 'procrastination'],
      summary: 'How to start a tiny 15-minute study block when everything feels too big to begin.',
      content: 'Pick one small sub-topic, set a 15-minute timer, and promise yourself permission to pause when it rings. Starting small lowers perfectionism pressure.',
      helpfulCount: 21,
    },
    {
      title: 'Handling Homesickness in Your First Semester',
      category: 'ARTICLE',
      tags: ['homesickness', 'transition', 'loneliness'],
      summary: 'Practical ways to stay rooted while adjusting to university life away from home.',
      content: 'Schedule regular voice calls home, create one familiar routine in your room, and join one small low-pressure campus club or library study group.',
      helpfulCount: 10,
    },
    {
      title: 'Progressive Muscle Relaxation Guide',
      category: 'EXERCISE',
      tags: ['tension', 'sleep', 'body'],
      summary: 'Release neck, shoulder, and jaw tension after long hours at a laptop.',
      content: 'Gently tense one muscle group (shoulders, hands, or calves) for 5 seconds, then release completely for 10 seconds while exhaling slowly.',
      helpfulCount: 9,
    },
    {
      title: 'Navigating Viva & Presentation Nerves',
      category: 'ARTICLE',
      tags: ['viva', 'presentation', 'confidence'],
      summary: 'Calm preparation tips for oral exams, vivas, and group presentations.',
      content: 'Practice your opening 30 seconds aloud twice, pause to breathe before answering questions, and remember examiners want to see your understanding—not perfection.',
      helpfulCount: 15,
    },
    {
      title: 'Balanced Study Breaks Without Doomscrolling',
      category: 'ARTICLE',
      tags: ['focus', 'breaks', 'energy'],
      summary: 'Why stepping away from social feeds during study breaks restores real mental energy.',
      content: 'Try a 5-minute walk, stretching, drinking water, or looking out a window instead of rapid short-form video feeds between study pomodoros.',
      helpfulCount: 8,
    },
    {
      title: 'Box Breathing for Quick Reset',
      category: 'EXERCISE',
      tags: ['breathing', 'focus'],
      summary: 'A 4-count square breathing pattern used to steady focus before lectures or labs.',
      content: 'Inhale 4 seconds -> Hold 4 seconds -> Exhale 4 seconds -> Hold 4 seconds. Repeat 4 cycles.',
      helpfulCount: 11,
    },
    {
      title: 'Supporting a Friend Who Is Struggling',
      category: 'ARTICLE',
      tags: ['peers', 'listening', 'kindness'],
      summary: 'How to listen with empathy and gently signpost a friend to professional support.',
      content: 'Listen without jumping to fix everything, validate their feelings, and encourage connecting with a campus counsellor or helpline together.',
      helpfulCount: 13,
    },
    {
      title: 'Managing Financial & Part-Time Work Stress',
      category: 'ARTICLE',
      tags: ['workload', 'balance', 'stress'],
      summary: 'Realistic weekly time-blocking when juggling lectures, assignments, and part-time work.',
      content: 'Map fixed commitments first, protect at least one rest block per week, and reach out early to lecturers or student welfare when deadlines clash.',
      helpfulCount: 7,
    },
    {
      title: 'Evening Worry-Dump Journal Prompt',
      category: 'EXERCISE',
      tags: ['journaling', 'sleep', 'worry'],
      summary: 'Clear looping thoughts onto paper before sleep in 5 calm minutes.',
      content: 'Write 3 things weighing on you right now, circle 1 small step you can take tomorrow, and close the notebook for the night.',
      helpfulCount: 9,
    },
    {
      title: 'National Mental Health Helpline (NIMH)',
      category: 'HELPLINE',
      tags: ['24/7', 'crisis', 'sri lanka'],
      summary: '24-hour toll-free mental health support line across Sri Lanka (demo reference).',
      content: 'Call 1926 anytime (24/7) for confidential mental health support in Sinhala, Tamil, and English.',
      phoneNumber: '1926',
      helpfulCount: 25,
    },
    {
      title: 'Sri Lanka Sumithrayo',
      category: 'HELPLINE',
      tags: ['emotional support', 'confidential', 'sri lanka'],
      summary: 'Confidential, non-judgemental emotional listening support.',
      content: 'Reach out to Sri Lanka Sumithrayo on 011 269 2909 for compassionate, confidential emotional support.',
      phoneNumber: '011 269 2909',
      helpfulCount: 22,
    },
    {
      title: 'CCCline Helpline',
      category: 'HELPLINE',
      tags: ['toll-free', '24/7', 'sri lanka'],
      summary: 'Free, confidential telephone counselling in Sinhala, Tamil, and English.',
      content: 'Call 1333 toll-free to speak with a trained volunteer listener anytime.',
      phoneNumber: '1333',
      helpfulCount: 20,
    },
  ];

  await prisma.resource.createMany({ data: resourcesData });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      actorRole: 'admin',
      action: 'DEMO_DATABASE_SEEDED',
      targetType: 'System',
      details: 'Seeded 1 admin, 2 counsellors, 1 moderator, 8 students, 30d moods, slots, appointments, posts, and 15 resources.',
    },
  });

  console.log('SoulConnect demo seed completed successfully!');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
