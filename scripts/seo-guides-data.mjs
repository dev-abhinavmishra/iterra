/* Guide articles for /guides. Keep each slug stable for bookmarks and related reading. */
export const GUIDES = [
  {
    slug: "plan-a-semester",
    title: "How to <em>plan a semester</em> from your syllabi",
    seoTitle: "How to plan a semester from your syllabi",
    description: "Two papers due the same Friday are easier to handle if you spot them in August. Gather your syllabi and put the big dates on one calendar before you plan your first week.",
    kicker: "The Long View",
    datePublished: "2026-08-14",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to plan a semester","semester planner","college schedule planner","study schedule"],
    tools: ["syllabus","boxed","rhythm"],
    related: ["building-a-weekly-study-routine","time-blocking-for-students","how-to-study-for-finals-week"],
    lede: "Two papers due the same Friday are easier to handle if you spot them in August. Gather your syllabi and put the big dates on one calendar before you plan your first week.",
    takeaways: ["Check for drafts and presentations that come before the final due date."],
    faq: [{"q":"Should I enter every reading now?","a":"I’d do the first week and save the link to the reading list. Moving fourteen weeks of readings around after a snow day gets old fast."},{"q":"How far ahead should I schedule?","a":"Put fixed dates in for the whole term. Try planning the actual work one week at a time until you know how long a lab report takes."}],
    sections: [
      {
        h2: "The deadline hiding on page six",
        blocks: [
          {"k":"p","t":"A paper due Friday sounds fine until you notice “bring two printed copies for peer review Wednesday.” Now the draft is due Tuesday night. Put both dates on your calendar while you’ve got the PDF open."},
          {"k":"p","t":"Check the submission page too. If it says noon and the syllabus says midnight, ask which one counts. Until you hear back, plan for noon."},
        ],
      },
      {
        h2: "Reading a biology syllabus together",
        blocks: [
          {"k":"p","t":"Take an intro biology syllabus. The grading table might be on page two and the schedule tucked away at the back. Keep both in front of you. A Friday quiz is easy to miss if the only dates you copy are the ones in bold."},
          {"k":"deflist","items":[{"t":"Assignments","d":"Problem set 1 due Sept 8, lab reports monthly on the 20th, a five-page evolution essay due Oct 30."},{"t":"Exams","d":"Two midterms (Oct 14, Nov 11) at 20% each, a cumulative final worth 30%, participation and labs making up the rest."},{"t":"Recurring work the syllabus implies","d":"Weekly reading quizzes every Friday, lab prep the night before each Tuesday session."}]},
        ],
      },
      {
        h2: "Count back from the hand-in date",
        blocks: [
          {"k":"p","t":"For a paper due October 30, I’d want a readable draft by the 24th. That gives me a few days to discover the argument on page four is better than the one in the introduction. Put an outline on the 17th and look for a library slot before then."},
        ],
      },
      {
        h2: "A first week you can borrow",
        blocks: [
          {"k":"p","t":"Here’s one way to spread the setup across the week. If you already have a calendar from your school, compare it with the syllabus before typing everything in again."},
        ],
      },
      {
        h2: "Compare calendars with a classmate",
        blocks: [
          {"k":"p","t":"Ask a classmate which dates they wrote down. If your first quizzes are a week apart, check whether your labs meet on different days before either of you changes anything."},
        ],
      },
      {
        h2: "When midterms overlap",
        blocks: [
          {"k":"p","t":"Lay the next two weeks side by side. Move anything that needs another person, like feedback on a draft, earlier. Leave an evening free in case the first practice paper takes twice as long as you expected. When a deadline moves, change the reminder too."},
        ],
      },
    ],
  },
  {
    slug: "spaced-repetition-explained",
    title: "Spaced repetition and <em>when to review</em>",
    seoTitle: "Spaced repetition and when to review",
    description: "You got a card right today. Should you try it again tomorrow or wait until next week? Spaced repetition uses your last answer to help decide when to ask again.",
    kicker: "Study Skills",
    datePublished: "2026-08-15",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["spaced repetition","what is spaced repetition","spaced repetition app","how does spaced repetition work"],
    tools: ["flashcards"],
    related: ["flashcard-best-practices","active-recall-vs-rereading","building-a-weekly-study-routine"],
    lede: "You got a card right today. Should you try it again tomorrow or wait until next week? Spaced repetition uses your last answer to help decide when to ask again.",
    takeaways: ["Change the cue if you’re memorizing the look of a card."],
    faq: [{"q":"I missed a week. Do I reset my deck?","a":"Keep the history. Pause new cards and work through a handful of old ones between classes. Give the ones you’ve forgotten another go later."},{"q":"How long should I wait between reviews?","a":"Try tomorrow, then a few days later, then next week. Shorten the gap if you’re blanking every time. Stretch it if the answer comes immediately."}],
    sections: [
      {
        h2: "The card you know by its typo",
        blocks: [
          {"k":"p","t":"You see “mitochonrdia” and already know which answer goes on the back. Then the quiz asks about the same thing with a diagram and you’re stuck."},
          {"k":"p","t":"Fix the spelling, of course. Also try a second prompt that comes at the idea sideways. Cover the labels on a diagram and explain what happens in the part you’ve just named. Leave it alone until tomorrow and try again."},
        ],
      },
      {
        h2: "How to rate a review",
        blocks: [
          {"k":"p","t":"Try answering out loud before you turn the card over. If you had the general idea but needed a hint for the name, rate the answer according to what the question asked for. It helps to decide in advance how precise you need to be."},
        ],
      },
      {
        h2: "Questions worth keeping",
        blocks: [
          {"k":"p","t":"Choose something you’ll still want to remember in a month. A card about which room tomorrow’s review session is in has a very short shelf life. For a longer example, see [how to write flashcards](/guides/flashcard-best-practices)."},
        ],
      },
      {
        h2: "A paper version with index cards",
        blocks: [
          {"k":"p","t":"Label three envelopes “tomorrow,” “later this week” and “next week.” Move a card farther back when you can answer it. If you blank, put it back in tomorrow’s envelope. Write a day on the envelopes so “later” doesn’t quietly become “never.”"},
        ],
      },
      {
        h2: "Try a small deck for a week",
        blocks: [
          {"k":"p","t":"Pick one lecture for this experiment. You want to find out how many reviews fit into a normal morning before you make a deck for the entire course."},
          {"k":"steps","items":["On Monday, make five cards from one set of notes. Try each before turning it over.","On Tuesday, check what you remember without rereading the lecture. Rewrite any vague questions.","At the end of the week, see which cards still take several tries. Find another example for those ideas."]},
        ],
      },
      {
        h2: "When to put the cards away",
        blocks: [
          {"k":"p","t":"If you’re turning over the same card five times in a row, look up the explanation. Work through an example and come back to the question after a break. For an essay or a proof, leave yourself time to practice the whole thing on paper too."},
        ],
      },
    ],
  },
  {
    slug: "pomodoro-technique-for-deep-study",
    title: "How to use a <em>Pomodoro timer</em> for studying",
    seoTitle: "How to use a Pomodoro timer for studying",
    description: "The usual Pomodoro is 25 minutes of work followed by a five-minute break. Here’s how to adjust that timing for a problem set, a long reading or a first draft.",
    kicker: "Focus",
    datePublished: "2026-08-17",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["pomodoro technique","pomodoro for studying","focus timer","study breaks"],
    tools: ["timer"],
    related: ["time-blocking-for-students","building-a-weekly-study-routine","active-recall-vs-rereading"],
    lede: "The usual Pomodoro is 25 minutes of work followed by a five-minute break. Here’s how to adjust that timing for a problem set, a long reading or a first draft.",
    takeaways: ["Leave yourself a note about the next step before a break."],
    faq: [{"q":"Do I restart if someone interrupts me?","a":"For a quick question, keep going. If your roommate needs ten minutes, pause. Use the time left when you’re back."},{"q":"What can I do during the break?","a":"Walk to the water fountain or stretch your legs. Opening a video that lasts longer than the break makes getting back to work a lot harder."}],
    sections: [
      {
        h2: "When the bell goes off halfway through the math",
        blocks: [
          {"k":"p","t":"You’ve finally figured out which term cancels. Please finish that line. If you stop now, you’ll spend most of the next interval trying to remember what you were doing."},
          {"k":"p","t":"Before getting up, jot “plug this into equation 2” beside your answer. It’s a tiny favor to the version of you who comes back with a snack and absolutely no memory of equation 2."},
        ],
      },
      {
        h2: "A first round with a timer",
        blocks: [
          {"k":"p","t":"A common starting point is 25 minutes of work followed by five minutes off. Set out what you need before starting. For a reading, pencil a mark beside the paragraph where you’ll begin."},
          {"k":"flow","cycle":true,"items":[{"t":"25 minutes","d":"Finish the worked example and try the next one."},{"t":"5 minutes","d":"Stand up and refill your water bottle."}]},
        ],
      },
      {
        h2: "Adjusting the length to the task",
        blocks: [
          {"k":"p","t":"A short timer is handy for a chore you’ve been dodging. A longer stretch might suit an essay once you’re into the argument. Try both on similar tasks so you have a fair comparison."},
          {"k":"steps","items":["For a job like sorting files, try ten minutes. Stop when you’ve found what you need.","For reading, try one interval per section and jot a question at the break.","For writing, experiment with a longer stretch. Check whether you’re still getting words on the page near the end."]},
        ],
      },
      {
        h2: "Getting back from a five-minute break",
        blocks: [
          {"k":"p","t":"Pick a break you can finish. Refilling a glass takes a couple of minutes. Replying to “what are we doing this weekend?” in the group chat could take the rest of the afternoon. If you do need a proper lunch break, take one."},
        ],
      },
      {
        h2: "Other ways to time a session",
        blocks: [
          {"k":"p","t":"Some days a countdown adds pressure. Try a stopwatch and work to a natural stopping point, like the end of a proof. Note how long it took and use that estimate when you plan the next assignment."},
        ],
      },
      {
        h2: "Check the work you finished",
        blocks: [
          {"k":"p","t":"At the end of a session, write down what’s on the page. “Two messy paragraphs and a source to check” tells you more about the next round than “four timers completed.” If you spent most of the time setting up, leave the document open to the right spot."},
        ],
      },
    ],
  },
  {
    slug: "time-blocking-for-students",
    title: "How to <em>block out time</em> between classes",
    seoTitle: "How to block out time between classes",
    description: "A gap between classes can disappear by the time you get lunch and find a seat. Count the minutes you have left before choosing what to work on.",
    kicker: "Planning",
    datePublished: "2026-08-18",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["time blocking","time blocking for students","weekly schedule template","daily planner"],
    tools: ["boxed","syllabus"],
    related: ["plan-a-semester","pomodoro-technique-for-deep-study","building-a-weekly-study-routine"],
    lede: "A gap between classes can disappear by the time you get lunch and find a seat. Count the minutes you have left before choosing what to work on.",
    takeaways: ["Count the walk to class when you decide what fits."],
    faq: [{"q":"Where do small errands go?","a":"I’d group the ones that happen in the same building. Returning a book and printing a worksheet can share the same trip."},{"q":"How do I block out a group project?","a":"Put the meeting on everyone’s calendar first. Then give yourself a separate slot to finish your part before the meeting."}],
    sections: [
      {
        h2: "The missing twenty minutes between classes",
        blocks: [
          {"k":"p","t":"On paper you’re free from eleven to noon. The first class runs over, the printer’s jammed and your next lecture is across campus. A whole reading was always going to be a squeeze."},
          {"k":"p","t":"Try putting “library, 11:15 to 11:45, read pages 8–13” on the calendar. If you finish early, enjoy the walk. If you get through three pages, use that estimate next time."},
        ],
      },
      {
        h2: "What to write on the calendar",
        blocks: [
          {"k":"p","t":"Put enough detail in the calendar entry that you can start from it. I’d include a room, the name of the file and a stopping point. A link to the assignment saves a trip through the course website."},
        ],
      },
      {
        h2: "Start with a single day",
        blocks: [
          {"k":"p","t":"Choose a fairly ordinary day. If you start with the one Sunday you have completely free, it’s easy to come up with a schedule that only works once a month."},
          {"k":"steps","items":["Map your fixed commitments for the week: every class, shift, and standing obligation.","Choose a task with a deadline and one you keep putting off. Decide which needs your quieter hour.","Put each task in a specific gap. Allow a few minutes to pack up before your next class."]},
        ],
      },
      {
        h2: "Tuesday, from breakfast to dinner",
        blocks: [
          {"k":"p","t":"Read this as an example. Your best writing time might be after dinner, and a long commute might rule out the early session altogether."},
          {"k":"timeline","items":[{"when":"8:00–9:30","what":"Draft the opening section of the English essay."},{"when":"9:45–10:30","what":"Biology lecture."},{"when":"10:45–11:30","what":"Review five cards and check the reading for Thursday’s quiz."},{"when":"Noon","what":"Lunch with a friend."},{"when":"1:30–3:00","what":"Attempt questions 1 to 5 on the math sheet."},{"when":"3:30–4:00","what":"Email the tutor about question 4 and book a library room."},{"when":"After four","what":"Leave the afternoon open in case the worksheet takes longer."}]},
        ],
      },
      {
        h2: "Moving things around a shift",
        blocks: [
          {"k":"p","t":"Make two versions of your busiest day. On an early shift, do the reading on the bus home and leave the calculator work for your desk. On a late shift, try the problem set first. Keep the tasks the same so switching plans is easy."},
        ],
      },
      {
        h2: "Check the coming week",
        blocks: [
          {"k":"p","t":"Open your calendar beside what you handed in. If a worksheet took two slots, give the next one two slots from the start. Delete the recurring reminders you’ve been dismissing without reading."},
          {"k":"steps","items":["Compare the time you allowed with what each task took.","Move any session that clashes with class or work.","Keep an empty slot for something that takes longer than expected."]},
        ],
      },
    ],
  },
  {
    slug: "lecture-notes-that-actually-stick",
    title: "Taking notes when the <em>lecture moves fast</em>",
    seoTitle: "Taking notes when the lecture moves fast",
    description: "By the time you finish copying a slide, the professor has explained the example and moved on. What’s worth writing down while you listen?",
    kicker: "Notes",
    datePublished: "2026-08-20",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to take lecture notes","note taking methods","cornell notes","lecture notes app"],
    tools: ["ink","margin"],
    related: ["active-recall-vs-rereading","flashcard-best-practices","building-a-weekly-study-routine"],
    lede: "By the time you finish copying a slide, the professor has explained the example and moved on. What’s worth writing down while you listen?",
    takeaways: ["Mark a confusing step while you still know what confused you."],
    faq: [{"q":"Should I copy a diagram off the slide?","a":"If you have the slides, write the slide number and add the explanation you heard. Sketch it later from memory and compare."},{"q":"How do I catch up after missing class?","a":"Borrow a classmate’s notes with permission. Read the examples first and ask about the parts where the slide alone doesn’t explain the answer."}],
    sections: [
      {
        h2: "What to scribble when you’ve lost the plot",
        blocks: [
          {"k":"p","t":"Three lines into the derivation, the lecturer says “obviously” and skips straight to the answer. Leave a gap. Put “why does the minus sign disappear?” beside it and get back to listening."},
          {"k":"p","t":"After class, compare that exact line with a friend’s notes. If you both have the same gap, you’ve already written your question for office hours."},
        ],
      },
      {
        h2: "Before the lecturer starts",
        blocks: [
          {"k":"p","t":"If the lecturer shares an outline, copy just the headings. Leave a wide space under the section you had trouble with in the reading. That’s where a second explanation might help."},
        ],
      },
      {
        h2: "Use the walk to your next class",
        blocks: [
          {"k":"p","t":"Compare notes before everyone heads in different directions. Even a minute outside the lecture hall can settle whether the professor said “include the appendix” or “exclude the appendix.”"},
          {"k":"steps","items":["Expand abbreviations you might forget.","Write a question in the margin beside the example you found hardest.","Link today’s page to an earlier lecture about the same idea."]},
        ],
      },
      {
        h2: "A page you can copy",
        blocks: [
          {"k":"p","t":"The left margin is useful for questions. Cover the larger column with a scrap of paper and you’ve got a quick quiz for the bus ride home."},
          {"k":"deflist","items":[{"t":"Top of page","d":"Course, date, lecture topic: one line."},{"t":"Main column (right two-thirds)","d":"Your compressed notes: ideas, diagrams, formulas. Write for your future self, not for completeness."},{"t":"Left margin","d":"Cue questions: written during the after-class reset, not during lecture. “Why does X happen before Y?” “What’s the difference between mitosis and meiosis again?”"},{"t":"Bottom","d":"A 2–3 sentence summary: the lecture’s argument in your own words, written within 24 hours."}]},
          {"k":"table","head":["Question in the margin","Notes from class"],"rows":[["Where does glycolysis happen?","In the cytosol. Check slide 8 for the diagram."],["Why is the net gain only two ATP?","Four made, two used earlier. Draw the two stages again before lab."]]},
        ],
      },
      {
        h2: "Watching a recorded class",
        blocks: [
          {"k":"p","t":"Watch one example all the way through before rewinding. When the next example starts, pause and predict the first step. Save the timestamp if you want to come back. Copying the entire transcript can make a forty-minute recording take all evening."},
        ],
      },
      {
        h2: "Matching notes to slides",
        blocks: [
          {"k":"p","t":"Use a short reference you can search later, like “week 3, slide 18, graph with the dotted line.” Add what the instructor said about it. The diagram is already in the file."},
        ],
      },
    ],
  },
  {
    slug: "active-recall-vs-rereading",
    title: "<em>Active recall</em> or rereading?",
    seoTitle: "Active recall or rereading?",
    description: "Close your book and explain the last paragraph. The parts you stumble over tell you where a second reading could help.",
    kicker: "Study Skills",
    datePublished: "2026-08-21",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["active recall","rereading vs active recall","retrieval practice","how to study effectively"],
    tools: ["flashcards","proof"],
    related: ["spaced-repetition-explained","flashcard-best-practices","how-to-study-for-finals-week"],
    lede: "Close your book and explain the last paragraph. The parts you stumble over tell you where a second reading could help.",
    takeaways: ["Use a gap in your explanation to pick the passage to reread."],
    faq: [{"q":"Can I look at a heading for a hint?","a":"Sure. Mark where you needed it, then try the same question without the heading tomorrow."},{"q":"What if I draw a complete blank?","a":"Read a smaller piece. Close the book after one worked example and see whether you can explain the first step."}],
    sections: [
      {
        h2: "A quick check before you switch chapters",
        blocks: [
          {"k":"p","t":"Try telling a friend why the author disagrees with the previous reading. “They had different views on power” sounds fine until your friend asks which views."},
          {"k":"p","t":"Go back for the one passage that would settle it. Close the book again and finish this sentence in your own words. “They both agree that … but only one thinks …”"},
        ],
      },
      {
        h2: "What counts as recall?",
        blocks: [
          {"k":"p","t":"Active recall means trying to produce an answer while the source is closed. You can do it with an index card or just by asking “what did that last page say?” on your walk to class. Check afterward, especially when you felt certain."},
        ],
      },
      {
        h2: "Make questions from a reading",
        blocks: [
          {"k":"p","t":"The first read gives you something to work with. Start with a short section that makes sense to you, then try one of these."},
          {"k":"ul","items":["After reading a section, close the book and write down everything you remember: key points, definitions, relationships.","Turn your notes into questions. \"What are the three stages of mitosis?\" is a recall prompt; \"The three stages are…\" is a recognition cue.","Use flashcards for factual material: they’re retrieval practice with scheduling built in.","For problem-based courses, do the problems *before* looking at the solution. The attempt is the learning.","Practice explaining the concept to someone else: or to an empty room. Teaching requires recall; recognition doesn’t cut it."]},
        ],
      },
      {
        h2: "A twenty-minute session",
        blocks: [
          {"k":"p","t":"Spend five minutes sketching what you remember. Take another five to compare it with your notes in a second color. Use the remaining ten to try a question about the part where the page changed color. Keep that question for later in the week."},
        ],
      },
      {
        h2: "A few ways to test yourself",
        blocks: [
          {"k":"p","t":"Pick a format that looks a little like the work you’ll be asked to do. If the test involves drawing and labeling, practice getting the picture onto an empty page."},
        ],
      },
      {
        h2: "Come back to the same questions",
        blocks: [
          {"k":"p","t":"The next time you come back, shuffle the order. If you always remember the third answer because it follows the second one, you’ll want to find that out before the quiz."},
          {"k":"steps","items":["Monday: blank-page recall for last week’s hardest lecture: twenty minutes, no notes.","Wednesday: flashcard review for all courses: whatever’s due, no cramming.","Friday: teach-back session. Pick one concept per course and explain it out loud to yourself or a friend.","Sunday: the weekly review. What did you recall? What didn’t stick? Adjust next week’s blocks accordingly."]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-finals-week",
    title: "How to plan for <em>finals week</em>",
    seoTitle: "How to plan for finals week",
    description: "Start with the date of your first exam and a list of the topics you still need to practice. Then work out where your other classes fit.",
    kicker: "Exam Season",
    datePublished: "2026-08-24",
    dateModified: "2026-12-12",
    readMinutes: 3,
    keywords: ["how to study for finals","finals week study plan","final exam prep","study for finals week"],
    tools: ["flashcards","timer","boxed"],
    related: ["active-recall-vs-rereading","spaced-repetition-explained","plan-a-semester"],
    lede: "Start with the date of your first exam and a list of the topics you still need to practice. Then work out where your other classes fit.",
    takeaways: ["Give each course a trial run before dividing up the weekend."],
    faq: [{"q":"What if my friends are studying different chapters?","a":"Compare the official review sheet first. Someone may be in a different section or working from last year’s list."},{"q":"How much time should I leave between practice papers?","a":"Leave enough to mark the first paper and work on the missed questions. Doing another straight away mostly tells you how tired you are."}],
    sections: [
      {
        h2: "Two finals on Monday, one on Thursday",
        blocks: [
          {"k":"p","t":"Suppose Monday morning is calculus and Monday afternoon is history. It’s tempting to keep doing calculus until you feel ready. That could take you right up to the history exam."},
          {"k":"p","t":"Try a mixed problem set on Friday and outline a history essay before checking either. You might be surprised which pile needs Saturday morning. Leave a short slot for Thursday’s class so you won’t be opening that book cold on Tuesday."},
        ],
      },
      {
        h2: "Deciding where to start",
        blocks: [
          {"k":"p","t":"List the dates and times from the exam schedule, including the room. Add one detail about your preparation that you can check, like the score on a recent practice set or the essay question you couldn’t finish."},
          {"k":"steps","items":["List every exam: date, time, format (essay, multiple choice, problem-based, oral).","For each course, note the exam’s weight in the final grade and your current standing.","Estimate coverage needed: how much material, how well do you know it already, what are the highest-yield topics?","Rank courses by urgency × importance: an exam tomorrow in a class you’re failing outranks an exam next week in a class you’re acing."]},
          {"k":"ascii","t":"┌──────────┬─────────┬─────────┬────────┬─────────────┐\n│ COURSE   │ EXAM IN │ GRADE   │ GAP    │ TRIAGE      │\n├──────────┼─────────┼─────────┼────────┼─────────────┤\n│ Biology  │ 2 days  │ 30%     │ large  │ daily block │\n│ Math     │ 5 days  │ 20%     │ medium │ alt days    │\n│ History  │ 9 days  │ 25%     │ small  │ maintenance │\n│ Chem     │ 12 days │ 25%     │ medium │ light       │\n└──────────┴─────────┴─────────┴────────┴─────────────┘"},
        ],
      },
      {
        h2: "The two weeks before finals",
        blocks: [
          {"k":"p","t":"Keep the first few days flexible until you’ve tried some questions. It’s hard to estimate a course from the size of its slide folder."},
          {"k":"timeline","items":[{"when":"Days 1–3","what":"Gather the papers and check the topics each exam covers. Try a sample question for each course."},{"when":"Days 4–10","what":"Alternate subjects. Start a session by trying yesterday’s hardest question from memory."},{"when":"Days 11–14","what":"Rehearse with the materials you’ll have in the room. Check the steps you missed while there’s time to ask for help."}]},
        ],
      },
      {
        h2: "A sample exam week",
        blocks: [
          {"k":"p","t":"Move this example around your own exams. If you’ve got a shift the night before a test, bring the last substantial practice session forward a day."},
          {"k":"timeline","items":[{"when":"Sunday","what":"Find a sample question for each class and check the exam rooms."},{"when":"Monday","what":"Do one timed set for the first exam. Check the answers after lunch."},{"when":"Tuesday","what":"Outline two essays for the next exam. Meet a classmate to compare examples."},{"when":"Wednesday","what":"Revisit Monday’s mistakes with different questions."},{"when":"Thursday and Friday","what":"Work around exam times. Leave a gap to eat and get to the next room."}]},
        ],
      },
      {
        h2: "Different practice for different classes",
        blocks: [
          {"k":"p","t":"Use an example from class to decide how to spend the next hour. A timed outline helps with an essay exam. A blank diagram might make more sense for anatomy."},
        ],
      },
      {
        h2: "Before you head out",
        blocks: [
          {"k":"p","t":"Put the room number somewhere you can reach without Wi-Fi. Check the permitted calculator and identification requirements. Leave enough time to find the building even if the usual entrance is locked."},
        ],
      },
    ],
  },
  {
    slug: "building-a-weekly-study-routine",
    title: "A weekly <em>study routine</em> you can adjust",
    seoTitle: "A weekly study routine you can adjust",
    description: "Look back at last week. When did you have enough time to sit down and study? Try reserving one of those times again this week.",
    kicker: "Routines",
    datePublished: "2026-08-23",
    dateModified: "2026-12-12",
    readMinutes: 3,
    keywords: ["study routine","weekly study schedule","study schedule template","how to study consistently"],
    tools: ["rhythm","syllabus","boxed"],
    related: ["time-blocking-for-students","plan-a-semester","pomodoro-technique-for-deep-study"],
    lede: "Look back at last week. When did you have enough time to sit down and study? Try reserving one of those times again this week.",
    takeaways: ["Move a session that keeps getting squeezed out."],
    faq: [{"q":"My shifts change every week. Can I still have a routine?","a":"Keep the order familiar. When the rota comes out, choose a reading slot and a practice slot around that week’s shifts."},{"q":"How can I tell whether the routine helps?","a":"Look at what you handed in and how rushed you felt. A full calendar can hide a lot of unfinished work."}],
    sections: [
      {
        h2: "The Thursday session that never happens",
        blocks: [
          {"k":"p","t":"If you’ve skipped the library three Thursdays running, take a look at the hour before it. Are you coming straight out of a three-hour lab with nowhere to get dinner?"},
          {"k":"p","t":"Move the reading to a morning you already get to campus early. Give that a couple of tries before you buy another planner. Thursday can just be lab and dinner."},
        ],
      },
      {
        h2: "Fit the week around existing commitments",
        blocks: [
          {"k":"p","t":"Start with the things that will happen whether you plan them or not. If you’re already on campus for a tutorial, try using the hour before it for that class’s reading."},
          {"k":"steps","items":["Map your fixed commitments first: classes, work, sleep, recurring obligations.","Identify your energy patterns: when are you sharpest? Block your hardest subjects there.","Assign each course 2–3 recurring weekly sessions: same days, same times, same place if possible.","Leave at least one full day lightly scheduled: recovery is part of the routine, not a violation of it."]},
        ],
      },
      {
        h2: "What stays during a busy week",
        blocks: [
          {"k":"p","t":"Give yourself a smaller version of the routine. On a normal Tuesday you might do the whole worksheet. On a week with extra shifts, read the questions and attempt the first one so you can ask about it in class. Decide when you’ll come back to the rest."},
        ],
      },
      {
        h2: "A sample timetable",
        blocks: [
          {"k":"p","t":"Try borrowing just one day from this schedule. Copying a whole week makes it hard to tell which change helped."},
          {"k":"timeline","items":[{"when":"Monday","what":"Read the article for Wednesday’s discussion on the train."},{"when":"Tuesday","what":"Try the first three problems before the tutorial."},{"when":"Wednesday","what":"Compare your notes with the discussion while it’s fresh."},{"when":"Thursday","what":"Lab and dinner."},{"when":"Friday","what":"Finish the problem set and check next week’s reading."},{"when":"Weekend","what":"Check your work shifts before you set aside time for the next sheet."}]},
        ],
      },
      {
        h2: "Keeping up with online classes",
        blocks: [
          {"k":"p","t":"When the only fixed date is Sunday’s submission, it’s very easy to treat Sunday as the day the course starts. Make a small appointment earlier in the week to open the assignment and check what it needs."},
          {"k":"deflist","items":[{"t":"Create a physical boundary","d":"A specific desk, a specific chair, a specific “study mode”: even if it’s just a different browser profile or a hat you put on. The cue has to be external because the environment isn’t."},{"t":"Between classes","d":"Try a quick walk between the end of a video lecture and the start of your reading."},{"t":"Use synchronous sessions as anchors","d":"If you have live online classes, treat their end time like a real class end: the routine cue still works, it just needs a substitute trigger."},{"t":"Guard the days that feel “free”","d":"Online semesters have no visual structure, so the calendar has to do the work. If Tuesday has no classes, that’s a deep-work day: block it before the week starts."}]},
        ],
      },
      {
        h2: "When a routine gets annoying",
        blocks: [
          {"k":"p","t":"After a couple of weeks, look for the task you keep moving. Try a different time or place before assuming it needs another reminder."},
        ],
      },
    ],
  },
  {
    slug: "flashcard-best-practices",
    title: "How to write <em>flashcards</em> you can answer",
    seoTitle: "How to write flashcards you can answer",
    description: "“Explain photosynthesis” is hard to grade when you’re testing yourself. A narrower question, like “Where does the oxygen come from?”, gives you a clear answer to check.",
    kicker: "Flashcards",
    datePublished: "2026-08-26",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to make flashcards","flashcard study tips","flashcards best practices","spaced repetition flashcards"],
    tools: ["flashcards"],
    related: ["spaced-repetition-explained","active-recall-vs-rereading","lecture-notes-that-actually-stick"],
    lede: "“Explain photosynthesis” is hard to grade when you’re testing yourself. A narrower question, like “Where does the oxygen come from?”, gives you a clear answer to check.",
    takeaways: ["Split a card when you can’t tell whether you got it right."],
    faq: [{"q":"Should I delete an easy card?","a":"If you can answer it in different contexts, let it come up less often. Save deletion for duplicates or material you no longer need."},{"q":"Can I use a deck somebody else made?","a":"Try a small sample against your syllabus. Rewrite the cards that rely on a lecture joke or abbreviation you don’t recognize."}],
    sections: [
      {
        h2: "A card with six answers is miserable to grade",
        blocks: [
          {"k":"p","t":"Say the front reads “List the causes of the revolution.” You get five out of six. Now you’re staring at the rating buttons wondering whether five counts."},
          {"k":"p","t":"Give the slippery sixth cause its own card. Ask how it made the existing conflict worse. Keep the big question for a blank sheet of paper where you can draw arrows between causes."},
        ],
      },
      {
        h2: "Write a question you can check",
        blocks: [
          {"k":"p","t":"Try writing the answer first. If it takes a paragraph, underline the part you want to remember and ask a question that gets you straight to that part."},
        ],
      },
      {
        h2: "Formats for different subjects",
        blocks: [
          {"k":"p","t":"A gap in a sentence works well for a missing word. It’s less useful if the grammar gives away the answer. Read your card once with the important term covered to see how much you can guess."},
          {"k":"steps","items":["Cover a label on a map and name the region.","Leave a blank in a sentence, then try to supply the missing word.","Compare two ideas you mix up. Ask which one fits a specific example."]},
        ],
      },
      {
        h2: "Cleaning up an old deck",
        blocks: [
          {"k":"p","t":"Look at the last few cards you got wrong. Rewrite the confusing ones before adding any new material. You may already have three versions of the same question."},
          {"k":"ul","items":["Merge duplicates. If two cards test the same fact, keep the better-written one.","If a card comes easily every time, leave a longer gap before you review it.","Split overloaded cards. A card with a paragraph answer is really five cards.","Archive finished courses. Don’t delete, but don’t let old decks clutter your daily due count."]},
        ],
      },
      {
        h2: "When a practice problem works better",
        blocks: [
          {"k":"p","t":"For a proof, a card can remind you which theorem might help. You still need to sit down with a pencil and practice getting from one line to the next."},
          {"k":"deflist","items":[{"t":"Understanding complex systems","d":"You can memorize that the Krebs cycle produces NADH, but cards won’t teach you *why* it matters. Pair cards with explanations and problem-solving."},{"t":"Writing and argumentation","d":"Essays require synthesis, structure, and voice. Cards build vocabulary; they don’t build essays."},{"t":"Skills that require practice","d":"Coding, math problem-solving, lab techniques. These need *doing*, not recalling."}]},
        ],
      },
      {
        h2: "Keeping up with reviews",
        blocks: [
          {"k":"p","t":"Check what’s due before adding a big batch. If yesterday’s cards already fill the ride to campus, today might be a good day to review the ones you have."},
        ],
      },
    ],
  },
  {
    slug: "local-first-software",
    title: "What it means to save notes <em>on your device</em>",
    seoTitle: "What it means to save notes on your device",
    description: "If your notes are saved in your browser, what happens when you change laptops? Here’s when you need a backup and how to check where your files go.",
    kicker: "Privacy & Ownership",
    datePublished: "2026-08-28",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["local first software","local first notes","private note taking app","offline notes app","data ownership"],
    tools: ["ink","margin"],
    related: ["lecture-notes-that-actually-stick","flashcard-best-practices","plan-a-semester"],
    lede: "If your notes are saved in your browser, what happens when you change laptops? Here’s when you need a backup and how to check where your files go.",
    takeaways: ["Check that attachments make it into your backup."],
    faq: [{"q":"Does a second tab count as a backup?","a":"No. Both tabs can be reading the same browser storage. Keep a separate copy somewhere you can reach if this device stops working."},{"q":"What should I do before clearing site data?","a":"Save a separate backup and check that you can open or restore it. Clearing site data can remove local work."}],
    sections: [
      {
        h2: "Try moving one note before moving a semester",
        blocks: [
          {"k":"p","t":"Make a throwaway note with a heading, a link and a photo. Export it. Now open the copy somewhere else and see what’s there. A filename in place of the photo is a pretty important discovery."},
          {"k":"p","t":"If the app uses its own backup format, check its restore instructions first. Use a separate test profile where possible so you don’t overwrite your current work."},
        ],
      },
      {
        h2: "Where your work goes",
        blocks: [
          {"k":"p","t":"An app can keep a working copy on your device. You may be able to read it offline even if you usually sign in. The word “local” alone won’t tell you whether the app also sends copies elsewhere. Check the app’s settings and documentation."},
        ],
      },
      {
        h2: "What changes on another device",
        blocks: [
          {"k":"p","t":"Open a harmless sample note on your laptop. If you expect it to appear on your phone, check that now. Notice whether you had to sign in, turn on sync or move a file yourself."},
        ],
      },
      {
        h2: "A check you can do today",
        blocks: [
          {"k":"p","t":"Pick one assignment you couldn’t afford to lose. Find its saved copy, its most recent backup and the program you’d use to open that backup. If you’re unsure about any of those, start there."},
        ],
      },
      {
        h2: "When sharing matters",
        blocks: [
          {"k":"p","t":"For a group report, everyone may need to edit the same document. Agree on one shared version and decide who will save a copy of the submitted file. Keep private study notes separate from material you’ve agreed to share."},
        ],
      },
      {
        h2: "A backup habit for the end of the week",
        blocks: [
          {"k":"p","t":"Choose a regular moment, like handing in Friday’s worksheet, to save a dated copy. Check the file size and open a sample. Before moving to a new device, verify the new copy while you still have access to the old one."},
        ],
      },
      {
        h2: "The group project handoff",
        blocks: [
          {"k":"p","t":"Ask a teammate to open a copy of the report on their device. Can they see the comments? Are the images embedded or do they point back to a folder on your laptop? Try following a citation link from their copy."},
          {"k":"p","t":"If the project lives in a school account, check when access ends. Set a reminder before graduation to copy work you’re allowed to keep. Agree on what happens to shared material before you leave the group."},
        ],
      },
    ],
  },
  {
    slug: "how-to-use-practice-tests",
    title: "What to do after a <em>practice test</em>",
    seoTitle: "What to do after a practice test",
    description: "You got 18 out of 20. Great. Now cover the key and try questions 6 and 14 again, the two you nearly changed at the last second.",
    kicker: "Exam Season",
    datePublished: "2026-08-29",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["practice tests","practice test strategy","exam preparation","retrieval practice"],
    tools: ["gradestack","proof","flashcards"],
    related: ["how-to-study-for-finals-week","active-recall-vs-rereading","spaced-repetition-explained"],
    lede: "You got 18 out of 20. Great. Now cover the key and try questions 6 and 14 again, the two you nearly changed at the last second.",
    takeaways: ["Review lucky guesses alongside wrong answers."],
    faq: [{"q":"Should I retake the same paper?","a":"It’s useful for checking a correction. For an estimate of how you’ll do on test day, use questions you haven’t seen."},{"q":"What if the instructor doesn’t release past exams?","a":"Use assigned problems, tutorial questions and learning objectives. Ask the instructor whether your sample question is close to the expected format."}],
    sections: [
      {
        h2: "The points you got by guessing",
        blocks: [
          {"k":"p","t":"During a practice test, put a tiny question mark beside any answer you could barely defend. After grading, go straight to the question marks that got full credit."},
          {"k":"p","t":"Try explaining why the other choices are wrong. If the best explanation is “B sounded familiar,” put it on tomorrow’s practice list. Otherwise you’ll have a very flattering score and a nasty surprise next week."},
        ],
      },
      {
        h2: "Choosing a practice paper",
        blocks: [
          {"k":"p","t":"Start with a paper your instructor has released for practice. If you’re borrowing questions from another course, compare the topics and permitted materials before you use the score to judge your progress."},
          {"k":"table","head":["Property","What it looks like"],"rows":[["Format","Does the paper ask you to write, choose answers or show calculations?"],["Coverage","Check the chapters against this term’s outline."],["Conditions","Use the time limit, notes and equipment allowed for your sitting."]]},
        ],
      },
      {
        h2: "Set up a timed attempt",
        blocks: [
          {"k":"p","t":"Set up the desk the way you’ll use it on exam day. If the formula sheet is provided, print the same one. Start with the instructions so you know whether there are optional questions."},
          {"k":"steps","items":["Check the permitted notes, timing and breaks for your exam.","Put away anything you won’t be able to use.","Write complete answers. Mark guesses and note the last item you finished in time."]},
        ],
      },
      {
        h2: "What kind of mistake was it?",
        blocks: [
          {"k":"p","t":"Next to each wrong answer, finish the sentence “I would have got this if …” Be specific enough to choose something to do about it."},
          {"k":"deflist","items":[{"t":"Knowledge gaps","d":"You didn’t know the fact or concept. Fix: cards, rereading the specific section, office hours."},{"t":"Application errors","d":"You knew it but applied it wrong. Fix: more practice problems of that exact type."},{"t":"Careless errors","d":"You knew it and still missed it. Fix: slower pacing, more time on review, check-your-work habits."}]},
        ],
      },
      {
        h2: "Match the practice to the exam",
        blocks: [
          {"k":"p","t":"Try the task in the format you’ll have on the day. Talking through a possible essay is different from getting it onto paper in thirty minutes."},
          {"k":"deflist","items":[{"t":"Multiple choice","d":"Practice discrimination: questions that ask you to *choose* between similar concepts, not just recall definitions."},{"t":"Essays","d":"Practice outlines and thesis statements under time pressure. Writing full essays in practice is too slow to be efficient."},{"t":"Problem-based","d":"Do problems before looking at solutions. The setup struggle is the learning."},{"t":"Oral exams","d":"Practice explaining aloud: if you can’t say it clearly, you don’t know it."}]},
        ],
      },
      {
        h2: "Before you start the next paper",
        blocks: [
          {"k":"p","t":"Before putting the paper away, choose one question to do again from scratch. Leave a note on the front with the date and the step you want to check."},
        ],
      },
    ],
  },
  {
    slug: "how-to-avoid-study-burnout",
    title: "When studying starts to feel like <em>too much</em>",
    seoTitle: "When studying starts to feel like too much",
    description: "You’ve been at the library for hours, the same paragraph is still open and even choosing what to do next feels like homework. It’s okay to pack up for today.",
    kicker: "Routines",
    datePublished: "2026-08-31",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["study burnout","how to avoid burnout","student burnout","study rest","academic burnout"],
    tools: ["rhythm","boxed","syllabus"],
    related: ["building-a-weekly-study-routine","time-blocking-for-students","plan-a-semester"],
    lede: "You’ve been at the library for hours, the same paragraph is still open and even choosing what to do next feels like homework. It’s okay to pack up for today.",
    takeaways: ["Ask for help while there’s still time to change a deadline."],
    faq: [{"q":"What if cutting back doesn’t help?","a":"Talk to someone you trust. A campus counselor or health professional can help you work out what support you need. You don’t have to figure it out alone."},{"q":"What should I say to my study group?","a":"Try “I can’t make the full session this week. Could someone send me the questions you use?” A small, specific request is enough."}],
    sections: [
      {
        h2: "A smaller week you can tell someone about",
        blocks: [
          {"k":"p","t":"“I’m behind on everything” is hard to answer, even for someone who wants to help. Try writing down the two deadlines you’re worried about most and what you’ve managed so far."},
          {"k":"p","t":"A message can be short. “I have the sources and half a draft. Could we talk about an extension or which part to finish first?” You can send that before you’ve worked out the rest of the semester."},
        ],
      },
      {
        h2: "Changes worth noticing",
        blocks: [
          {"k":"p","t":"Pay attention to changes in your usual week. Maybe you’re avoiding a class you used to enjoy or you’re too tired to start the work you set aside time for. Those are good reasons to talk to someone, even if you’re unsure what to call it."},
        ],
      },
      {
        h2: "Making space for a day off",
        blocks: [
          {"k":"p","t":"Start with a commitment you can move without creating another problem. Ask someone else to take this week’s club minutes, for example. Leave the time free instead of quietly filling it with extra reading."},
        ],
      },
      {
        h2: "When you’re already running on empty",
        blocks: [
          {"k":"p","t":"If opening the course site feels overwhelming, ask a friend to sit with you while you check the dates. Pick one message to send. A tutor or advisor can help you work out what’s urgent and what options are available."},
        ],
      },
      {
        h2: "A few things you can take off the list",
        blocks: [
          {"k":"p","t":"Look for work you gave yourself. Recopying a page of perfectly readable notes can wait. So can rebuilding a deck from scratch. Tell someone what you’re setting aside so they know what kind of help would be useful."},
        ],
      },
      {
        h2: "When the backlog looks bigger than the week",
        blocks: [
          {"k":"p","t":"Try putting a date beside each task. Mark the ones with an actual deadline and the ones you hoped to finish by then. Reading ahead for next month might be on the same list as tonight’s submission. They don’t have to carry the same weight."},
          {"k":"p","t":"If a deadline has already passed, check the course policy before spending the rest of the night on the work. A short conversation with an instructor may change which assignment makes sense to tackle first."},
        ],
      },
    ],
  },
  {
    slug: "open-book-exam-strategy",
    title: "Getting ready for an <em>open-book exam</em>",
    seoTitle: "Getting ready for an open-book exam",
    description: "Finding the formula is easy at home with four tabs open. Try it with a printed book, a ticking clock and someone flipping pages next to you.",
    kicker: "Exam Season",
    datePublished: "2026-09-01",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["open book exam","open book exam strategy","open book exam tips","open book exam preparation"],
    tools: ["margin","ink","flashcards"],
    related: ["how-to-study-for-finals-week","how-to-use-practice-tests","lecture-notes-that-actually-stick"],
    lede: "Finding the formula is easy at home with four tabs open. Try it with a printed book, a ticking clock and someone flipping pages next to you.",
    takeaways: ["Index examples and exceptions along with definitions."],
    faq: [{"q":"Can I bring my own index?","a":"Check the instructions. If extra pages aren’t allowed, practice navigating the book’s own contents and index."},{"q":"How do I avoid copying too much?","a":"Read the relevant passage, turn back to the question and explain how it applies. Follow your instructor’s citation rules for anything you quote."}],
    sections: [
      {
        h2: "Can you find the exception in under a minute?",
        blocks: [
          {"k":"p","t":"Open your notes to the rule you’d use for a sample question. Good. Now find the example where the rule doesn’t apply. That second search is the one that can eat up an exam."},
          {"k":"p","t":"In the margin of your index, add “exception, p. 46, second graph.” Try the question again with only the materials the instructor allows. A link to a website won’t help during a paper-only exam."},
        ],
      },
      {
        h2: "Organize the material you can bring",
        blocks: [
          {"k":"p","t":"Open the book to a topic you know well. Try finding the worked example from last week without searching for the chapter title. Use the words you’d naturally think of under pressure as index entries."},
          {"k":"deflist","items":[{"t":"Tabs & bookmarks","d":"Every section the syllabus says is testable."},{"t":"Chapter index","d":"One line per chapter: the concepts, not the topics."},{"t":"Margin code","d":"Formulas, definitions, and case names flagged consistently."},{"t":"Digital books","d":"Build a real index: Ctrl+F is not a study system."}]},
        ],
      },
      {
        h2: "Test your index on a real question",
        blocks: [
          {"k":"p","t":"Choose a question that needs two different parts of the book. Write down your first move before looking anything up. Time how long it takes to come back to the question after each search."},
          {"k":"steps","items":["Take past exams or write your own questions, then answer with the book open and a timer running.","Practice finding, not just answering: if a question takes more than three minutes to locate, your indexing failed."]},
        ],
      },
      {
        h2: "Decide when to look something up",
        blocks: [
          {"k":"p","t":"If the answer depends on the exact wording of a rule, check it. If you’re flipping pages because you haven’t decided what the question means, stop and paraphrase it first."},
          {"k":"steps","items":["Answer the questions you can handle from memory where navigation allows.","Set a limit for a tricky search and come back to it if you can.","Use the source to check a detail, then explain how it affects your answer."]},
        ],
      },
      {
        h2: "A rehearsal at your desk",
        blocks: [
          {"k":"p","t":"Take a past question and set out only the materials you’ll be allowed to use. When you finish, check which pages you opened and which you spent ages trying to find."},
        ],
      },
    ],
  },
  {
    slug: "write-faster-on-exams",
    title: "Writing a <em>timed essay</em> without rushing the ending",
    seoTitle: "Writing a timed essay without rushing the ending",
    description: "The worst time to notice that question three is worth half the paper is halfway through your second page on question one.",
    kicker: "Exam Season",
    datePublished: "2026-09-03",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["write faster on exams","essay exam tips","timed essay writing","exam essay strategy"],
    tools: ["timer","proof","ink"],
    related: ["how-to-use-practice-tests","how-to-study-for-finals-week","active-recall-vs-rereading"],
    lede: "The worst time to notice that question three is worth half the paper is halfway through your second page on question one.",
    takeaways: ["Budget time according to the marks beside each question."],
    faq: [{"q":"What if I’m running out of time mid-answer?","a":"Finish the point you’re making. If the format allows it, outline the remaining evidence so the reader can see where you were going."},{"q":"How can I practice handwriting?","a":"Use the pen and paper you expect to use on the day. Read the last paragraph an hour later to check whether you can still make it out."}],
    sections: [
      {
        h2: "Borrow a minute from the introduction",
        blocks: [
          {"k":"p","t":"For a question about two poems, jot down the point of comparison and a phrase from each poem. You can write a perfectly serviceable opening once you know what those phrases have in common."},
          {"k":"p","t":"If you keep polishing the first sentence, start with the evidence paragraph instead. On paper, leave a few lines at the top. Come back once you’ve got something to introduce."},
        ],
      },
      {
        h2: "Find the instruction in the prompt",
        blocks: [
          {"k":"p","t":"Underline the verb. “Compare” needs a point of comparison, and “evaluate” needs a judgment. For a two-part prompt, put a little box beside each part and tick it when you’ve answered it."},
        ],
      },
      {
        h2: "A paragraph you can finish under pressure",
        blocks: [
          {"k":"p","t":"Choose the evidence before you decide how many paragraphs you need. A short answer might only need one carefully explained example."},
          {"k":"steps","items":["Answer the question in the opening line.","Introduce a brief example and explain how it supports the answer.","If the prompt calls for a comparison, bring in the second example and make the difference explicit.","End with what that comparison tells you."]},
        ],
      },
      {
        h2: "Useful notes before you draft",
        blocks: [
          {"k":"p","t":"Keep your plan small enough to glance at while you write. If the plan is turning into a first draft, start the answer."},
          {"k":"ul","items":["Outline before you write. Two minutes of bullets saves ten minutes of drift.","Write the thesis last if it helps: argue the points first, then state the claim they support.","Use your own shorthand in the outline; expand in the essay.","If you get stuck, jot the point you meant to make and come back after the next paragraph."]},
        ],
      },
      {
        h2: "Practice with a countdown",
        blocks: [
          {"k":"p","t":"Pick a past question and use the actual time allowance. When you finish, mark where you were halfway through. If you were still setting the scene, try starting with the claim next time."},
          {"k":"steps","items":["Take a past prompt or write your own from the syllabus.","Set the real time limit. No extensions, no notes beyond what the exam allows.","Write the full essay, then compare it to the rubric or a sample answer.","Repeat three or four times per course before exam day."]},
        ],
      },
      {
        h2: "Where time disappears",
        blocks: [
          {"k":"p","t":"Give the last few minutes a job. Check that you answered every part of the prompt and that the final sentence says what you decided."},
          {"k":"mistakes","items":[{"bad":"Repeated the question for half a page","good":"Answer it in one sentence, then give the example."},{"bad":"Ran out of time on part two","good":"Write a finish time beside each part before you begin."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-run-a-study-group",
    title: "How to run a <em>study group</em>",
    seoTitle: "How to run a study group",
    description: "You booked a room for an hour. Forty minutes in, you’ve compared grades, picked a playlist and watched the person who already understood chapter five solve chapter five.",
    kicker: "Study Skills",
    datePublished: "2026-09-04",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["study group","how to run a study group","study group tips","group study"],
    tools: ["flashcards","margin","timer"],
    related: ["active-recall-vs-rereading","building-a-weekly-study-routine","how-to-use-practice-tests"],
    lede: "You booked a room for an hour. Forty minutes in, you’ve compared grades, picked a playlist and watched the person who already understood chapter five solve chapter five.",
    takeaways: ["Give everyone a quiet first attempt before discussing answers."],
    faq: [{"q":"What if nobody can solve it?","a":"Save the attempts and take one precise question to the TA. Share the explanation afterward so nobody has to chase it down."},{"q":"Can we split the chapters?","a":"Divide up the job of writing practice questions. Have everyone attempt all the questions so each person sees more than one chapter."}],
    sections: [
      {
        h2: "Send the awkward text before everyone shows up",
        blocks: [
          {"k":"p","t":"“Library at four? Bring one problem you couldn’t finish. We’ll try each other’s for ten minutes first.” That’s enough of an agenda for a Tuesday afternoon."},
          {"k":"p","t":"If one person knows the answer immediately, ask them to hold off. Everyone else needs a chance to get stuck somewhere specific. Then compare the first line where the solutions differ."},
        ],
      },
      {
        h2: "Who to invite",
        blocks: [
          {"k":"p","t":"Two people are plenty for trading questions. If you’re inviting more, check that everyone is preparing for the same assessment and can get to the room or call."},
        ],
      },
      {
        h2: "A session with room for everyone",
        blocks: [
          {"k":"p","t":"Agree on how long you have before opening the books. Save the last few minutes to check any explanations you weren’t sure about."},
        ],
      },
      {
        h2: "One hour in the library",
        blocks: [
          {"k":"p","t":"Suppose there are three of you with an hour before class. Give everyone a few minutes to work alone, then rotate who explains the questions. Use the final stretch on the one everyone found difficult."},
          {"k":"steps","items":["Spend ten minutes attempting each other’s questions quietly.","Give each person ten minutes to show their reasoning and hear another approach.","Use fifteen minutes on the hardest example.","Take the last five minutes to agree on what to bring next time."]},
        ],
      },
      {
        h2: "When one person does all the talking",
        blocks: [
          {"k":"p","t":"Ask the quickest person to write their solution down and wait until somebody else has talked through a first attempt. They can compare approaches afterward. Rotate who keeps an eye on time."},
        ],
      },
      {
        h2: "Work to do on your own",
        blocks: [
          {"k":"p","t":"A group can give you feedback on an essay plan. It’s less helpful if nobody has read the article yet. Agree on a small amount to prepare and check the course rules about working together."},
        ],
      },
    ],
  },
  {
    slug: "how-to-learn-a-language",
    title: "Learning a language <em>between classes</em>",
    seoTitle: "Learning a language between classes",
    description: "A vocabulary streak feels pretty good. Then a familiar word turns up in a voice message and you need three replays to catch it. Give your ears a turn this week.",
    kicker: "Language Learning",
    datePublished: "2026-09-06",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to learn a language","language learning","learn a language fast","language study tips"],
    tools: ["flashcards","rhythm","ink"],
    related: ["spaced-repetition-explained","flashcard-best-practices","building-a-weekly-study-routine"],
    lede: "A vocabulary streak feels pretty good. Then a familiar word turns up in a voice message and you need three replays to catch it. Give your ears a turn this week.",
    takeaways: ["Learn a likely reply along with each new phrase."],
    faq: [{"q":"What if I don’t have a speaking partner?","a":"Pause a short dialogue after each question. Record your reply, play the rest and borrow one expression for the next round."},{"q":"Should I turn subtitles off?","a":"Try one short scene without them, check the line you missed with captions, then play it again without looking."}],
    sections: [
      {
        h2: "The follow-up question nobody rehearses",
        blocks: [
          {"k":"p","t":"You practice ordering coffee, get the sentence out and then the person behind the counter asks what size. That’s usually where the carefully memorized conversation ends."},
          {"k":"p","t":"Ask a partner to change one detail each time you run through it. Practice asking them to repeat the question too. It’s an incredibly useful sentence to have ready when you’re flustered."},
        ],
      },
      {
        h2: "Finding something you want to listen to",
        blocks: [
          {"k":"p","t":"Choose a clip you’d watch in your own language. A cooking video is handy because you can see what’s happening even if you miss a verb. Replay a short part and listen for the same phrase again."},
          {"k":"ul","items":["Graded readers and learner podcasts for early stages.","Shows and videos *without* subtitles first: your ear needs the reps, not the crutch.","Anything you’d enjoy in your native language, in the target language."]},
        ],
      },
      {
        h2: "Collecting useful phrases",
        blocks: [
          {"k":"p","t":"Copy a phrase with enough of the conversation around it to remember when you’d use it. Change one detail to make it true for you."},
          {"k":"cards","items":[{"f":"después","r":"after, afterwards — “Nos vemos después del trabajo.”"},{"f":"entonces","r":"then, so — “Entonces, ¿qué hacemos?”"},{"f":"mientras","r":"while — “Escucho música mientras cocino.”"},{"f":"casi","r":"almost — “Casi llego a casa.”"},{"f":"todavía","r":"still, yet — “Todavía no entiendo.”"},{"f":"quizás","r":"maybe, perhaps — “Quizás llueva mañana.”"}]},
        ],
      },
      {
        h2: "Speaking when you’re still a beginner",
        blocks: [
          {"k":"p","t":"If a live conversation feels like a lot, start with a voice note. Try telling someone what you did after class using a phrase from yesterday’s clip."},
          {"k":"ul","items":["Shadowing: repeat audio immediately after hearing it: trains rhythm and pronunciation.","Self-talk: describe your day in the target language while walking.","Journal: five sentences a day about anything: the constraint forces production."]},
        ],
      },
      {
        h2: "Balancing listening and speaking",
        blocks: [
          {"k":"p","t":"After listening, give a one-sentence reply. If you can follow the whole exchange but can’t get a sentence out, keep the recording short and spend more time answering."},
        ],
      },
      {
        h2: "When the same phrases keep coming up",
        blocks: [
          {"k":"p","t":"Take a conversation you know by heart and change the setting. Asking for directions in a train station gives you different words to reach for than asking where the library is."},
          {"k":"ul","items":["Waiting until you “feel ready” to speak: readiness is built by speaking badly.","Collecting resources instead of using one: the best app is the one you open daily.","Grammar-first learning. Rules without input produce paralyzed perfectionists.","Quitting at the plateau. The dip between “beginner wins” and “actual fluency” is where most give up."]},
        ],
      },
    ],
  },
  {
    slug: "memory-techniques",
    title: "<em>Memory techniques</em> for lists, talks and exams",
    seoTitle: "Memory techniques for lists, talks and exams",
    description: "You can remember exactly where your roommate leaves their shoes and still blank on the second point of a presentation. Put those shoes to work.",
    kicker: "Study Skills",
    datePublished: "2026-09-07",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["memory techniques","memory palace","mnemonics","how to improve memory","chunking"],
    tools: ["flashcards","ink"],
    related: ["spaced-repetition-explained","active-recall-vs-rereading","flashcard-best-practices"],
    lede: "You can remember exactly where your roommate leaves their shoes and still blank on the second point of a presentation. Put those shoes to work.",
    takeaways: ["Use a familiar route for material that has to come out in order."],
    faq: [{"q":"Why do two lists keep getting mixed up?","a":"Try separate routes for lists you need at the same time. Give each a distinct starting point."},{"q":"Can I use this for equations?","a":"A cue might help you remember the symbols. Practice choosing the equation and explaining each term on a separate problem."}],
    sections: [
      {
        h2: "Take a walk through your apartment",
        blocks: [
          {"k":"p","t":"Suppose you need to remember the order of a speech. Picture the opening photograph taped to your front door, a graph spread across the kitchen table and your closing question written on the mirror."},
          {"k":"p","t":"Walk the route in your head and give the talk out loud. If you remember the table but forget what the graph shows, spend a minute explaining the graph without the picture."},
        ],
      },
      {
        h2: "Grouping a long string of information",
        blocks: [
          {"k":"p","t":"Try remembering 20241231 as eight separate digits, then read it as a date. The second version gives you familiar groups to work with. You can do something similar with the stages of a process once the groups mean something to you."},
        ],
      },
      {
        h2: "Planning a memory route",
        blocks: [
          {"k":"p","t":"Use a place you know well enough to picture with your eyes closed. Walk through it in the same order each time until the stops are familiar."},
          {"k":"steps","items":["Choose a location you know cold: every room, every turn.","Make the images absurd. The weirder, the stickier.","One item per location, in a fixed order.","Walk the path mentally to retrieve: the spatial sequence is the retrieval cue."]},
        ],
      },
      {
        h2: "Making a useful mnemonic",
        blocks: [
          {"k":"p","t":"If you make up a sentence from the first letters of a list, practice going backward from each letter to the full term. Two terms with the same initial might need different pictures."},
          {"k":"ul","items":["ROYGBIV for the rainbow colors.","PEMDAS for the order of operations.","“Every Good Boy Does Fine” for the treble clef lines.","Make up your own. The stranger the sentence, the better it sticks."]},
        ],
      },
      {
        h2: "Connecting a new idea to a familiar one",
        blocks: [
          {"k":"p","t":"Take a new term and connect it to a mistake you made on a worksheet. Recalling why you lost a mark can be easier than recalling the third bullet on a slide. Check the definition afterward so the mistake doesn’t become the thing you remember."},
        ],
      },
      {
        h2: "When you recall the rhyme but forget the answer",
        blocks: [
          {"k":"p","t":"Try explaining an item out of order. If you have to start at the front door every time, add a separate question for the items you need to recall on their own."},
        ],
      },
    ],
  },
  {
    slug: "how-to-ace-multiple-choice-tests",
    title: "Choosing between <em>multiple-choice answers</em>",
    seoTitle: "Choosing between multiple-choice answers",
    description: "You narrow it down to two choices, read them both five more times and somehow like them less each time. Go back to the question.",
    kicker: "Study Skills",
    datePublished: "2026-09-09",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["multiple choice test strategy","how to ace multiple choice","MC test tips","exam strategy"],
    tools: ["timer","flashcards"],
    related: ["how-to-use-practice-tests","active-recall-vs-rereading","how-to-study-for-finals-week"],
    lede: "You narrow it down to two choices, read them both five more times and somehow like them less each time. Go back to the question.",
    takeaways: ["Check what the question asks before weighing two close choices."],
    faq: [{"q":"Should I change my first answer?","a":"If you’ve spotted a missed word or worked out a better reason, change it. Feeling nervous about three Cs in a row is a poor reason."},{"q":"What if I can’t return to earlier questions?","a":"Check the navigation rules first. On a one-way test, make the best choice you can and check it before you advance."}],
    sections: [
      {
        h2: "When two answers sound equally good",
        blocks: [
          {"k":"p","t":"Cover the options and finish the question in your own words. Is it asking what caused the change or what happened afterward? A perfectly true statement can answer the other question."},
          {"k":"p","t":"Circle the word that settled it on your practice sheet. Later, rewrite the prompt so the tempting answer would be right. It’s a good way to see how little the wording needs to change."},
        ],
      },
      {
        h2: "Cover the answer choices",
        blocks: [
          {"k":"p","t":"On a practice sheet, use a spare piece of paper to hide the choices. Predict roughly what a good answer would say. Then uncover the options and check how close your prediction came."},
        ],
      },
      {
        h2: "Tempting answers to look out for",
        blocks: [
          {"k":"p","t":"As you review, copy the option that tempted you next to the correct one. Underline the smallest difference you can find. The table gives you a few things to look for."},
          {"k":"table","head":["Distractor type","What it looks like","How to catch it"],"rows":[["True but irrelevant","Factually correct, but doesn’t answer the question","Read the choice as a reply to the exact question."],["Swapped cause/effect","Right facts, wrong relationship","Check the direction of the relationship"],["Too extreme","\"Always\", \"never\", \"only\"","Look for a counterexample before accepting or rejecting the claim."],["Exception as rule","A true exception stated as general","Look for qualifying words"]]},
        ],
      },
      {
        h2: "A second pass when you can go back",
        blocks: [
          {"k":"p","t":"Check whether the test lets you revisit items. If it does, keep a short list of the numbers you want to revisit. Leave enough time to check that every choice was recorded."},
          {"k":"flow","items":[{"t":"First pass","d":"answer only the questions you know cold; flag the rest"},{"t":"Second pass","d":"work through flagged questions with fresh eyes"},{"t":"Review","d":"use later questions to jog memory on earlier ones"}]},
        ],
      },
      {
        h2: "Checking the answer sheet",
        blocks: [
          {"k":"p","t":"On paper, compare the question number with the answer sheet every time you skip a question. On screen, check the review page for anything you left blank if one is available."},
          {"k":"mistakes","items":[{"bad":"Missed the word “except”","good":"Restate the task as “find the one that doesn’t belong.”"},{"bad":"Kept switching between B and D","good":"Write down the single detail that rules one out."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-a-test-in-one-night",
    title: "How to study for a test <em>in one night</em>",
    seoTitle: "How to study for a test in one night",
    description: "It’s the night before the test. You have a stack of slides, a group chat full of conflicting advice and a few hours before bed. Let’s pick the first half hour.",
    kicker: "Study Skills",
    datePublished: "2026-09-11",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for a test in one night","cramming for a test","last minute study","all nighter study"],
    tools: ["flashcards","timer"],
    related: ["how-to-study-for-finals-week","how-to-use-practice-tests","how-to-avoid-study-burnout"],
    lede: "It’s the night before the test. You have a stack of slides, a group chat full of conflicting advice and a few hours before bed. Let’s pick the first half hour.",
    takeaways: ["Pick a stopping time before opening the textbook."],
    faq: [{"q":"What if I haven’t started at all?","a":"Start with the instructor’s examples. Learn how to do one common problem from beginning to end, then try a similar one on your own."},{"q":"Should I make a new flashcard deck tonight?","a":"A few questions on scrap paper may be quicker. Save the deck-building session for when you’ll have time to review the cards again."}],
    sections: [
      {
        h2: "Decide what you’re willing to leave out",
        blocks: [
          {"k":"p","t":"Check the review sheet against a sample paper. If a whole unit comes down to one optional essay and you’re already comfortable with the other option, you may have just found an hour."},
          {"k":"p","t":"Use it to attempt a question you expect to see. Check the answer while there’s still time to try another. Set a stopping time now so one stubborn problem doesn’t take the whole night."},
        ],
      },
      {
        h2: "Picking a first task",
        blocks: [
          {"k":"p","t":"Give yourself a few minutes to gather the review sheet and the answers to a practice set. Close the group chat once you have what you need."},
        ],
      },
      {
        h2: "Try a problem without the solution",
        blocks: [
          {"k":"p","t":"Choose a representative question. Try it once before looking anything up. If you’re stuck, read just enough of the solution to make another attempt. Work a second example with different numbers before moving on."},
        ],
      },
      {
        h2: "An evening you can adapt",
        blocks: [
          {"k":"p","t":"Here’s a sample evening. Shift the times to fit when you need to leave in the morning and cut a study session if you need an earlier finish."},
          {"k":"timeline","items":[{"when":"6 pm","what":"Check the scope of the test. Pick two topics to practice."},{"when":"6:20 pm","what":"Try a question on the first topic, then check the solution."},{"when":"7 pm","what":"Take a dinner break."},{"when":"7:45 pm","what":"Do the second topic and revisit one earlier mistake."},{"when":"8:30 pm","what":"Try a few mixed questions and note anything to check in the morning."},{"when":"9 pm","what":"Pack your bag and put the books away."}]},
        ],
      },
      {
        h2: "A short morning review",
        blocks: [
          {"k":"p","t":"Look at the short list of things you corrected last night. Try one familiar question to get moving. Check the room and the materials you need before you leave. You can ignore the frantic last-minute list someone just posted."},
        ],
      },
      {
        h2: "The page to leave on your desk",
        blocks: [
          {"k":"p","t":"Fold a sheet in half. On the left write a few prompts for the things you missed. Put the corrected steps on the right. Try to keep it short enough to read while you’re having breakfast."},
          {"k":"p","t":"In the morning, cover the right side and try one prompt at a time. If one still gives you trouble, look at the specific correction. Leave the sheet at home unless your exam rules allow it."},
        ],
      },
    ],
  },
  {
    slug: "how-to-focus-when-studying",
    title: "How to <em>focus when studying</em>",
    seoTitle: "How to focus when studying",
    description: "Some days you really do need a quieter room. Other days you can sit in the quietest corner of the library and spend an hour reorganizing your folders.",
    kicker: "Study Skills",
    datePublished: "2026-09-12",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to focus when studying","study focus","how to concentrate studying","pomodoro technique"],
    tools: ["timer","boxed"],
    related: ["how-to-avoid-study-burnout","pomodoro-technique-for-deep-study","building-a-weekly-study-routine"],
    lede: "Some days you really do need a quieter room. Other days you can sit in the quietest corner of the library and spend an hour reorganizing your folders.",
    takeaways: ["Keep a place to park side jobs without switching tasks."],
    faq: [{"q":"What if I need my phone for class?","a":"Download the reading or open the specific app first. Mute the chats that can wait and keep essential contacts available."},{"q":"How can I study in a noisy house?","a":"If quiet time is scarce, save it for reading or drafting. Sorting course files and checking answers may be easier with background noise."}],
    sections: [
      {
        h2: "The distraction that looks like studying",
        blocks: [
          {"k":"p","t":"You sit down to draft a paragraph and spend twenty minutes choosing a citation manager. It’s related enough to the paper that you can almost convince yourself you’ve started."},
          {"k":"p","t":"Put “sort references” at the bottom of the document. Above it, write the roughest possible version of your point and paste in the source details you’ll need. Now there’s a paragraph to edit."},
        ],
      },
      {
        h2: "Find a place that suits the task",
        blocks: [
          {"k":"p","t":"If you need to talk through a problem, the silent floor of the library is a terrible choice. For a reading you keep abandoning halfway through, it might be perfect. Try the same task in two places before deciding which works better."},
        ],
      },
      {
        h2: "Pick a finish line",
        blocks: [
          {"k":"p","t":"Choose something you can point to when you finish. “Read until the first graph and explain it” gives you a reason to keep going when you’re tempted to open another tab."},
        ],
      },
      {
        h2: "Getting back after an interruption",
        blocks: [
          {"k":"p","t":"Put a pencil mark beside the sentence you’re on when someone interrupts you. When you sit back down, read the previous sentence too. If you’ve forgotten the point of the section, check the heading before starting the chapter over."},
        ],
      },
      {
        h2: "A familiar way to start",
        blocks: [
          {"k":"p","t":"Leave the first problem open and put the things you’ll need beside it. A familiar start can be as simple as sitting down in the same chair after lunch and doing yesterday’s unfinished question."},
        ],
      },
      {
        h2: "Try a ten-minute swap",
        blocks: [
          {"k":"p","t":"If you’ve read the same paragraph four times, ask yourself where the thread went missing. A term you don’t recognize needs a quick lookup. A page full of unfamiliar symbols might need a worked example from last week."},
          {"k":"p","t":"Try a different task from the same assignment for ten minutes, then come back. For a paper, that might mean sorting two quotations under your headings. For math, sketch the problem and label the parts you know. Notice whether you can pick up the original task afterward."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-math",
    title: "How to <em>study math</em>",
    seoTitle: "How to study math",
    description: "Watching someone solve a problem on the board feels reassuring right up until you’re home, looking at a blank page and wondering how they knew to start there.",
    kicker: "Subject Guides",
    datePublished: "2026-09-14",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study math","math study tips","math exam prep","how to learn math"],
    tools: ["proof","flashcards"],
    related: ["how-to-use-practice-tests","active-recall-vs-rereading","how-to-study-for-finals-week"],
    lede: "Watching someone solve a problem on the board feels reassuring right up until you’re home, looking at a blank page and wondering how they knew to start there.",
    takeaways: ["Save an incorrect attempt so you can find the first wrong line."],
    faq: [{"q":"How much of the answer key should I look at?","a":"Uncover just the next step. Shut the book and try to explain why that step is allowed before finishing the problem."},{"q":"What can I bring to office hours?","a":"Bring your attempt with the last line you trust circled. Ask whether the move you made after it was valid."}],
    sections: [
      {
        h2: "Go back to the last line that made sense",
        blocks: [
          {"k":"p","t":"Copy your solution up to that line on a clean page. Leave the rest covered. Say what you want the next step to do, even if all you’ve got is “I need x on its own.”"},
          {"k":"p","t":"Try it on 2(x − 3) = 10. You can distribute or divide both sides by two first. Work it both ways. If the answers disagree, line up the two versions and check where the minus sign went."},
        ],
      },
      {
        h2: "A problem set in two passes",
        blocks: [
          {"k":"p","t":"Take a solved example and cover the last few lines. Finish it, check your work, then try a nearby question with the whole solution hidden. The first step you had to peek at is a good place to start tomorrow."},
          {"k":"steps","items":["Review the concept. Read the explanation, watch a worked example.","Try a problem yourself. Struggle productively for 5-10 minutes.","Check the solution. Understand every step, not just the answer.","Do a similar problem. Confirm you can do it independently.","Space it. Come back to the concept in a few days."]},
        ],
      },
      {
        h2: "Explain the step you usually skip",
        blocks: [
          {"k":"p","t":"Ask why the same move works on both sides of an equation. Try it on simple numbers you can check in your head. If you’re dividing by an expression containing x, check when that expression could be zero before you cancel it."},
        ],
      },
      {
        h2: "A trigonometry question on paper",
        blocks: [
          {"k":"p","t":"A five-meter ladder leans against a wall at an angle of 60° to the ground. How high does it reach? Label the ladder first. Your final height should be less than five meters."},
          {"k":"steps","items":["Draw the triangle. Wall vertical, ground horizontal, ladder as hypotenuse at 60°.","Name what is asked. Height is opposite the 60° angle; the ladder length is the hypotenuse.","Pick the ratio. Sin(60°) = opposite/hypotenuse = height/5.","Solve. Height = 5 × sin(60°) ≈ 5 × 0.866 ≈ 4.33 m.","Sanity-check. The height must be less than the ladder length; 4.33 < 5, and sin 60° < 1, so it’s plausible."]},
        ],
      },
      {
        h2: "Habits to check before a test",
        blocks: [
          {"k":"p","t":"Before you move on, try a smaller angle. Sketch where the top of the ladder would end up and see if your expression agrees."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-sat",
    title: "How to study for the <em>SAT</em>",
    seoTitle: "How to study for the SAT",
    description: "Your SAT score report gives you a broad area to work on. The scratch paper next to your laptop can tell you much more about what happened on question twelve.",
    kicker: "Test Prep",
    datePublished: "2026-09-15",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the SAT","SAT prep","SAT strategy","SAT practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-use-practice-tests","how-to-ace-multiple-choice-tests","how-to-study-for-finals-week"],
    lede: "Your SAT score report gives you a broad area to work on. The scratch paper next to your laptop can tell you much more about what happened on question twelve.",
    takeaways: ["Label the relationship between sentences before choosing a transition."],
    faq: [{"q":"Do I need another prep book?","a":"Try the official practice questions first. Save a few untouched sets for later so you can tell whether the work is carrying over."},{"q":"How do I check whether I’ve improved?","a":"Use unfamiliar questions a few days later. If you can explain a transition or set up the equation before looking at the choices, keep that scratch work as an example."}],
    sections: [
      {
        h2: "The little word that changes the transition",
        blocks: [
          {"k":"p","t":"Take a transitions question you missed. Hide the choices. In the margin, summarize each sentence in a few words, like “expected a drop” and “sales went up.”"},
          {"k":"p","t":"Now you know there’s a contrast. If you picked a word that introduces an example, it won’t help to memorize more transitions until you’ve practiced spotting that relationship. Do the same thing with two fresh passages."},
        ],
      },
      {
        h2: "A practice run on your own laptop",
        blocks: [
          {"k":"p","t":"Before you try to go faster, sit down with a Bluebook practice test and the scratch paper you’d normally use. Try the calculator and the review controls during practice. Finding a button for the first time halfway through a math question is a lousy use of time."},
          {"k":"p","t":"When you check the results, label every wrong answer with the first thing that went wrong. “Algebra” is a huge topic. “I divided the left side by three and forgot the right” is something you can check tomorrow."},
        ],
      },
      {
        h2: "The math you can do before opening the calculator",
        blocks: [
          {"k":"p","t":"Suppose a jacket is reduced by 20% and now costs $64. Write 0.8 times the original price equals 64. The word “original” matters here. Adding 20% to the sale price won’t undo the discount."},
          {"k":"p","t":"Plug $80 back into the story. A fifth of $80 is $16, leaving $64. Practice that last check on a few other questions with discounts or growth. Ask a friend to change the numbers without telling you which operation to use."},
        ],
      },
      {
        h2: "What the review page can’t show you",
        blocks: [
          {"k":"p","t":"Fold your scratch paper into quarters before a practice module. Give each problem its number and keep crossed-out work readable. At the end, match the numbers on the page to the questions you flagged."},
          {"k":"p","t":"One section might be packed with arithmetic for a question you got right. Try solving it a different way. For a pair of linear equations, for instance, compare substitution with graphing. Which leaves you more confident about the answer, and which takes less time on the calculator you’ll use?"},
          {"k":"p","t":"If you try a new shortcut, test it on an awkward case with fractions or a negative solution. The easy examples in a video don’t always show where a shortcut becomes a nuisance."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-act",
    title: "How to study for the <em>ACT</em>",
    seoTitle: "How to study for the ACT",
    description: "There’s a particular kind of frustration in finishing an ACT practice section and realizing you knew how to do the last four questions. You just never got to them.",
    kicker: "Test Prep",
    datePublished: "2026-09-17",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the ACT","ACT prep","ACT strategy","ACT practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-sat","how-to-use-practice-tests","how-to-ace-multiple-choice-tests"],
    lede: "There’s a particular kind of frustration in finishing an ACT practice section and realizing you knew how to do the last four questions. You just never got to them.",
    takeaways: ["Use a recent practice form that matches the ACT you registered for."],
    faq: [{"q":"Should I rush the first few questions?","a":"Start at a pace where you can read accurately. Saving a minute costs too much if you have to go back and fix three avoidable mistakes."},{"q":"How do I practice with charts?","a":"Hide the answers and point to the row, column and unit named in the question. Say the value out loud before you look at the choices."}],
    sections: [
      {
        h2: "Find out where the clock went",
        blocks: [
          {"k":"p","t":"On a practice section, mark where you are at the halfway point. Afterward, find the first problem you kept rereading. Did you need a formula, or did you just hate leaving a question unfinished?"},
          {"k":"p","t":"Try the same stretch again with a plan for that moment. Make a choice, mark the question if the format allows and keep moving. Check how many of the later questions you can answer comfortably."},
        ],
      },
      {
        h2: "Use the copy you’ll sit for",
        blocks: [
          {"k":"p","t":"An older practice book can still be good for grammar drills. Before using its countdowns, compare the sections and directions with the current materials for your test date. Check which optional parts you’re taking, too."},
          {"k":"p","t":"Give each section a page of its own in your notebook. At the top, write how far you got. Below that, separate unfinished questions from ones you attempted and missed. They need different kinds of practice."},
        ],
      },
      {
        h2: "A fast check for English and reading",
        blocks: [
          {"k":"p","t":"When punctuation choices look almost identical, draw a slash between the two parts of the sentence. Read each part by itself. Can both stand alone? Try the punctuation that fits that structure and read the result in the paragraph."},
          {"k":"p","t":"For reading, keep a finger on the sentence you think proves your choice. Read one sentence further. If the writer qualifies the claim, go back to the options and look for the one that leaves room for the qualification."},
        ],
      },
      {
        h2: "The punctuation question you can make yourself",
        blocks: [
          {"k":"p","t":"Write “The lecture ended early, we caught the bus.” You’ve got two complete thoughts joined by a comma. Try making them separate sentences, then join them with “so.” Read both aloud and notice which version makes the relationship explicit."},
          {"k":"p","t":"Next try “Because the lecture ended early, we caught the bus.” The opening group of words now depends on the rest of the sentence. The comma is doing a different job."},
          {"k":"p","t":"Keep one example of each version on the same page. When you miss an English question, mark which of the patterns it resembles. If neither fits, add the new example in your own words."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-science",
    title: "How to <em>study science</em>",
    seoTitle: "How to study science",
    description: "An arrow in a textbook diagram can mean movement, a change over time or a cause. Try writing a verb above each arrow. The blank ones tell you what to ask in class.",
    kicker: "Subject Guides",
    datePublished: "2026-09-18",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study science","science study tips","biology study","chemistry study"],
    tools: ["ink","flashcards"],
    related: ["how-to-study-math","active-recall-vs-rereading","lecture-notes-that-actually-stick"],
    lede: "An arrow in a textbook diagram can mean movement, a change over time or a cause. Try writing a verb above each arrow. The blank ones tell you what to ask in class.",
    takeaways: ["Make a prediction before looking at the results."],
    faq: [{"q":"What if I can describe the graph but can’t explain it?","a":"Pick two points and say what changed between them. Then check the methods for anything else that changed at the same time."},{"q":"How do I prepare for a question about an unfamiliar experiment?","a":"Practice identifying what was changed, what was measured and which comparison would help answer the question."}],
    sections: [
      {
        h2: "Draw the experiment from the caption",
        blocks: [
          {"k":"p","t":"Read the caption, cover the figure and sketch what you think the graph should look like. Give both axes names and units. Put in the comparison group, even if you’re guessing about the shape."},
          {"k":"p","t":"Now uncover the figure. Maybe both lines rise when you only expected one to. That’s a much better starting point for a lab discussion than “the results were unexpected.”"},
        ],
      },
      {
        h2: "Sketch a process from memory",
        blocks: [
          {"k":"p","t":"A rough drawing is easier to correct than a page you’ve spent an hour making pretty. Start with boxes for the main parts and add a short explanation beside each connection."},
          {"k":"steps","items":["Close the book. Draw the process on paper: boxes, arrows, labels: as best you can.","Open the book and correct what you got wrong, in a different color.","Wait a day, redraw it from memory again. The second redraw is usually 90% correct: that’s the learning."]},
        ],
      },
      {
        h2: "Write questions about what changes",
        blocks: [
          {"k":"p","t":"Make a card that changes one condition. If the answer is just the name of a stage, try asking what would happen if that stage were missing."},
          {"k":"deflist","items":[{"t":"Biology","d":"\"What are the inputs and outputs of the light reactions?\" not \"What is photosynthesis?\""},{"t":"Chemistry","d":"\"Why does this reaction release heat?\" not \"What is enthalpy?\""},{"t":"Physics","d":"\"A ball is thrown upward: what forces act on it at the top?\" not \"What is projectile motion?\""},{"t":"Any course","d":"\"Which mechanism explains this observation?\": the exam’s favorite question shape"}]},
        ],
      },
      {
        h2: "When two things change together",
        blocks: [
          {"k":"p","t":"Imagine the students who went to more review sessions scored higher. Can we give the sessions all the credit? Students who already had time to study may also have found it easier to attend. Check how the groups were formed before you write your conclusion."},
        ],
      },
      {
        h2: "Check the labels and units",
        blocks: [
          {"k":"p","t":"Read your answer as if the diagram had been printed without the question. Could someone tell what you measured, what changed and which line belongs to which group?"},
          {"k":"mistakes","items":[{"bad":"The two lines cross but look identical","good":"Add a key that still works in black and white."},{"bad":"The axes have names but no units","good":"Show whether the horizontal axis means seconds or minutes."}]},
        ],
      },
      {
        h2: "A week of review",
        blocks: [
          {"k":"p","t":"Early in the week, try a past question without the chapter heading to guide you. Bring the hardest part to a tutorial. Later, sketch the setup again and explain what you would expect if one condition changed. Keep the last evening for checking the details you got wrong."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-history",
    title: "How to <em>study history</em>",
    seoTitle: "How to study history",
    description: "A timeline looks very convincing once all the arrows are in. Pick one arrow and try to defend it with a source.",
    kicker: "Subject Guides",
    datePublished: "2026-09-20",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study history","history study tips","history exam prep","how to memorize history"],
    tools: ["ink","proof"],
    related: ["how-to-study-science","write-faster-on-exams","active-recall-vs-rereading"],
    lede: "A timeline looks very convincing once all the arrows are in. Pick one arrow and try to defend it with a source.",
    takeaways: ["Distinguish what happened earlier from what helped cause a change."],
    faq: [{"q":"How exact do the dates need to be?","a":"Check past prompts. For an essay you may need the sequence and decade, while an identification quiz may ask for the year."},{"q":"What should go on a history flashcard?","a":"Put a question about significance on the front. On the back, add one consequence and the source you’d use to support it."}],
    sections: [
      {
        h2: "Build the timeline twice",
        blocks: [
          {"k":"p","t":"First, put the events in order. Then hide the dates and redraw the timeline using only the connections you can explain. What changed for people between one event and the next?"},
          {"k":"p","t":"For a new tax and a later protest, you’ll need more than their dates. Look for a petition, a newspaper report or a letter where someone connects the two. Write down whose account it is."},
        ],
      },
      {
        h2: "Reading a chapter for an argument",
        blocks: [
          {"k":"p","t":"Start at the end of the chapter and find the author’s conclusion. Go back through the pages looking for one source that supports it and another that complicates it. Save the page numbers. You’ll want them when you write."},
        ],
      },
      {
        h2: "Dates worth remembering",
        blocks: [
          {"k":"p","t":"Choose the dates that help you rule out an explanation. If a new policy came after the first protests, it couldn’t have sparked those first protests. It might still explain why they grew."},
          {"k":"deflist","items":[{"t":"For events","d":"\"What caused the French Revolution?\" not \"When was the French Revolution?\""},{"t":"For themes","d":"\"How did industrialization change society?\" not \"What is industrialization?\""},{"t":"For people","d":"\"Why was this person significant?\" not \"When was this person born?\""}]},
        ],
      },
      {
        h2: "Weighing the causes of an event",
        blocks: [
          {"k":"p","t":"Try the question “Which factor mattered most in the outbreak of World War I?” Choose a criterion for “most.” If you mean what made a local conflict spread, say so before you start ranking causes."},
          {"k":"steps","items":["List the candidate causes. Alliances, militarism, imperialism, nationalism, the assassination.","Weigh each by mechanism. Which one made war more likely, not just present?"]},
        ],
      },
      {
        h2: "Two ways to explain the same change",
        blocks: [
          {"k":"p","t":"Write a short account focused on the decisions of leaders. Then try again with the economic or social pressures in the foreground. Which events are harder to explain in each account?"},
        ],
      },
      {
        h2: "Check the evidence in your essay",
        blocks: [
          {"k":"p","t":"Check the subjects of your sentences. If you keep writing “people believed,” go back to the source and name the group whose views you can document."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-literature",
    title: "How to <em>study literature</em>",
    seoTitle: "How to study literature",
    description: "Half the class has underlined the same beautiful sentence. For the essay, you might get further with the plain little sentence that follows it.",
    kicker: "Subject Guides",
    datePublished: "2026-09-21",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study literature","literature study tips","literature exam","how to analyze literature"],
    tools: ["margin","proof"],
    related: ["how-to-study-history","write-faster-on-exams","active-recall-vs-rereading"],
    lede: "Half the class has underlined the same beautiful sentence. For the essay, you might get further with the plain little sentence that follows it.",
    takeaways: ["Save a few words on either side of a quotation."],
    faq: [{"q":"What if my reading differs from the one in class?","a":"Show how you got there. Acknowledge the detail that led to the other reading and explain why you give another passage more weight."},{"q":"Do I have to annotate every page?","a":"No. Mark changes in voice, odd repetitions and passages you’d genuinely want to find again. Leave a word in the margin explaining why."}],
    sections: [
      {
        h2: "Read the weird line out loud",
        blocks: [
          {"k":"p","t":"Maybe the narrator has been calling the house “ours” for six pages and suddenly calls it “the house.” Copy both phrases with page numbers. Read the sentences around them aloud."},
          {"k":"p","t":"Write one possible explanation, then go looking for the next “ours.” If it comes back when a particular character returns, you’ve got a more interesting argument than “the house symbolizes isolation.”"},
        ],
      },
      {
        h2: "Patterns to mark as you read",
        blocks: [
          {"k":"p","t":"A repeated image is a good place to start looking. Mark the first and last time it shows up, then read what’s happening around it. Has the speaker changed their mind?"},
          {"k":"deflist","items":[{"t":"Recurring images","d":"What do they symbolize?"},{"t":"Character contradictions","d":"What do they reveal?"},{"t":"Structural shifts","d":"How does the form mirror the content?"},{"t":"Tone changes","d":"Where does the narrator’s attitude shift?"},{"t":"Allusions","d":"What is the author referencing?"}]},
        ],
      },
      {
        h2: "Trying a close reading",
        blocks: [
          {"k":"p","t":"Take Robert Frost’s “The Road Not Taken.” Compare how the speaker describes the two paths at the fork with how he imagines telling the story later. Keep both descriptions in front of you."},
          {"k":"steps","items":["Read literally first. A traveler chooses between two roads and reflects on the choice years later.","Mark the pattern. The poem claims the roads were \"really about the same,\" yet the speaker insists the choice \"made all the difference.\" That contradiction is the poem.","Ask what it means. Is this nostalgia, self-deception, or the human need to narrate chance as choice?","Argue one reading. The poem is about how we retroactively construct meaning: the difference was made by the telling, not the traveling.","Check against the text. Every claim cites a line; no claim rests on \"it feels like.\""]},
        ],
      },
      {
        h2: "Building a paragraph around a quotation",
        blocks: [
          {"k":"p","t":"Draft a claim about that difference. For example, the speaker imagines a much tidier story about his choice than the one we saw him make. Pick a phrase from each part and explain how the later description changes the way we read the earlier one."},
        ],
      },
      {
        h2: "When an essay turns into a plot summary",
        blocks: [
          {"k":"p","t":"Cover the plot summary in your draft. If the paragraph still makes a point about a word, an image or the structure of the scene, keep going. If it disappears, go back to the passage."},
          {"k":"mistakes","items":[{"bad":"The paragraph just retells a scene","good":"Quote a word that changes how you read the scene."},{"bad":"The quotation fills most of the paragraph","good":"Keep only the phrase you explain."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-psychology",
    title: "How to <em>study psychology</em>",
    seoTitle: "How to study psychology",
    description: "You recognize every term on the review sheet. Then the quiz gives you a story about a student and a bus stop without a single familiar keyword.",
    kicker: "Subject Guides",
    datePublished: "2026-09-23",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study psychology","psychology study tips","psychology exam","psychology flashcards"],
    tools: ["margin","flashcards"],
    related: ["how-to-study-science","how-to-study-history","active-recall-vs-rereading"],
    lede: "You recognize every term on the review sheet. Then the quiz gives you a story about a student and a bus stop without a single familiar keyword.",
    takeaways: ["Pair a definition with a case where it almost fits."],
    faq: [{"q":"How do I remember similar studies?","a":"Put them side by side. Cover the results and use the differences in what the researchers measured to remind yourself which study was which."},{"q":"What belongs on a study card about an experiment?","a":"Describe the setup on the front and ask what conclusion it supports. Include a limitation on the back."}],
    sections: [
      {
        h2: "Swap one detail in the example",
        blocks: [
          {"k":"p","t":"A student starts coming early because the instructor gives out practice questions before class. Now imagine the questions are handed out at the end and the student keeps coming early anyway."},
          {"k":"p","t":"What else might explain the behavior? Maybe the bus schedule changed. Before attaching a theory to a short case, jot down what you observed and what you’d need to ask the student."},
        ],
      },
      {
        h2: "Grouping terms by theory",
        blocks: [
          {"k":"p","t":"On a page for each theory, write the sort of question it helps answer. Put the same everyday example on two pages. You might describe a study habit in terms of past rewards on one and expectations on the other."},
        ],
      },
      {
        h2: "Applying a concept to a case",
        blocks: [
          {"k":"p","t":"In a textbook example, a player earns a bonus after an unpredictable number of completed puzzles. What determines the reward? Count completed puzzles, then compare that with a version where the first puzzle after an unpredictable amount of time earns the bonus. The first uses a variable ratio and the second a variable interval."},
        ],
      },
      {
        h2: "Reliability and validity",
        blocks: [
          {"k":"p","t":"Imagine a scale that reads two kilos too high every time. The readings agree with each other, yet they miss the true weight. Now try the same distinction with a questionnaire that asks about sleep when the researchers want to measure stress."},
        ],
      },
      {
        h2: "Checking an explanation against the evidence",
        blocks: [
          {"k":"p","t":"Return to the methods section and check what the researchers measured directly. If the author offers two possible explanations, keep both in your notes until you can explain what evidence would distinguish them."},
          {"k":"mistakes","items":[{"bad":"Two terms seem interchangeable","good":"Invent a case where only one would fit."},{"bad":"A study sounds convincing","good":"Check what the comparison group did and how the outcome was measured."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-economics",
    title: "How to <em>study economics</em>",
    seoTitle: "How to study economics",
    description: "There’s a big difference between drawing a neat supply and demand graph and knowing which line to move when the question mentions a bad harvest.",
    kicker: "Subject Guides",
    datePublished: "2026-09-25",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study economics","economics study tips","econ exam","supply and demand study"],
    tools: ["ink","flashcards"],
    related: ["how-to-study-math","how-to-study-psychology","active-recall-vs-rereading"],
    lede: "There’s a big difference between drawing a neat supply and demand graph and knowing which line to move when the question mentions a bad harvest.",
    takeaways: ["Say what stayed fixed each time you redraw a market."],
    faq: [{"q":"Why am I always shifting the wrong curve?","a":"Write “buyers” and “sellers” beside the diagram. Decide whose willingness to trade changed at the original price before touching either curve."},{"q":"Do I need to memorize the shape of every curve?","a":"Learn what a point on each curve means. Try explaining why a second point would be higher or lower before drawing it."}],
    sections: [
      {
        h2: "Put the campus café on your graph",
        blocks: [
          {"k":"p","t":"The café raises the price of coffee. On your first graph, show what happens to the quantity students want at the new price, holding everything else fixed."},
          {"k":"p","t":"On a fresh graph, keep the price the same and imagine the library next door starts opening at six in the morning. Would more people want coffee at that price? Write down your assumption before moving the curve."},
        ],
      },
      {
        h2: "Start with the decision someone faces",
        blocks: [
          {"k":"p","t":"For a rent increase, start with one tenant deciding whether to move. What alternatives exist? What would moving cost? Now switch to a landlord deciding whether to rent out a spare unit. The same price can change two decisions in different ways."},
        ],
      },
      {
        h2: "Sketching a change in supply or demand",
        blocks: [
          {"k":"p","t":"Suppose a 20% increase in price goes with an 8% decrease in quantity demanded, other things equal. Using those supplied percentages, price elasticity of demand is −8 divided by 20, or −0.4. Its magnitude is below one, so demand is inelastic over this example. You’d need more information to calculate how much tax a government collected."},
        ],
      },
      {
        h2: "Predictions and value judgments",
        blocks: [
          {"k":"p","t":"“A fare increase will reduce ridership” is a claim you could check with data. “The city should keep fares low” depends partly on what you think the city should prioritize. An essay can include both if you make the connection clear."},
        ],
      },
      {
        h2: "Check a diagram before you hand it in",
        blocks: [
          {"k":"p","t":"Cover the question and read the graph. Can you tell which point came first? Are the axes labeled with the good, the price unit and the time period? Add the missing pieces before drawing more arrows."},
          {"k":"mistakes","items":[{"bad":"The graph has two curves labeled D","good":"Mark the original with a 1 and the new curve with a 2."},{"bad":"The answer says “demand rose”","good":"Check whether you mean a larger quantity at one price or a shift of the curve."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-philosophy",
    title: "How to <em>study philosophy</em>",
    seoTitle: "How to study philosophy",
    description: "A good way to lose an afternoon is to argue with page twelve and then discover on page thirteen that the author has already answered you.",
    kicker: "Subject Guides",
    datePublished: "2026-09-26",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study philosophy","philosophy study tips","philosophy exam","how to read philosophy"],
    tools: ["ink","proof"],
    related: ["how-to-study-literature","how-to-study-history","write-faster-on-exams"],
    lede: "A good way to lose an afternoon is to argue with page twelve and then discover on page thirteen that the author has already answered you.",
    takeaways: ["Mark which premises you supplied yourself."],
    faq: [{"q":"Can I use a made-up example?","a":"Yes, if the assignment allows it. Keep the details simple enough that changing one condition clearly tests the claim."},{"q":"How do I make sense of a very long sentence?","a":"Write the main claim on one line. Add each condition underneath and check which ones narrow the claim."}],
    sections: [
      {
        h2: "Give the argument a fair shot",
        blocks: [
          {"k":"p","t":"Before writing “I disagree,” finish the sentence “This would make sense if …” Check the reading to see whether the author already defends the assumption you just supplied."},
          {"k":"p","t":"Try your objection against that version. If it only works against the shorter version in your notes, you may have found a problem with your summary. That’s worth catching before the seminar."},
        ],
      },
      {
        h2: "Mark the conclusion in the reading",
        blocks: [
          {"k":"p","t":"For the first read, mark any sentence where the author seems to be giving a reason. On the next pass, try putting “therefore” between the reasons and the conclusion. Read it back against the original passage."},
        ],
      },
      {
        h2: "Reconstructing an argument",
        blocks: [
          {"k":"p","t":"Try Descartes’ “I think, therefore I am.” Suppose someone doubts everything, including whether they exist. What has to be happening for that doubt to occur? Write the narrowest conclusion you can defend before adding claims about a body or the world."},
        ],
      },
      {
        h2: "Writing the objection and reply",
        blocks: [
          {"k":"p","t":"Let the objection target a particular premise or an inference. Give the writer a reply that takes your objection seriously. If the reply changes your mind, it’s fine to revise the thesis you started with."},
        ],
      },
      {
        h2: "When an example misses the point",
        blocks: [
          {"k":"p","t":"Ask a friend to restate what your counterexample is meant to show. If they focus on an incidental detail, simplify the story and try again."},
          {"k":"mistakes","items":[{"bad":"The example changes several assumptions","good":"Keep one difference and try the argument again."},{"bad":"The objection just states your opinion","good":"Show which premise you doubt and why."}]},
        ],
      },
      {
        h2: "A seminar exercise for two people",
        blocks: [
          {"k":"p","t":"Each person has a minute to explain the same passage. One starts with the conclusion and works back. The other starts with the premises and works forward. Compare the point where you thought the argument needed extra help."},
          {"k":"p","t":"If your partner thinks you’ve added a premise, try locating it in the text. It may be a reasonable interpretation without being something the author says directly. Mark it that way in your draft."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-art-history",
    title: "How to <em>study art history</em>",
    seoTitle: "How to study art history",
    description: "On a laptop every painting is about eleven inches wide. That’s an easy detail to forget when you’re comparing how two works were meant to be seen.",
    kicker: "Subject Guides",
    datePublished: "2026-09-28",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study art history","art history study tips","art history exam","how to memorize art history"],
    tools: ["margin","ink"],
    related: ["how-to-study-history","how-to-study-literature","active-recall-vs-rereading"],
    lede: "On a laptop every painting is about eleven inches wide. That’s an easy detail to forget when you’re comparing how two works were meant to be seen.",
    takeaways: ["Note the size and intended setting alongside the artist and date."],
    faq: [{"q":"How do I prepare for an unfamiliar image?","a":"Practice describing a work you haven’t studied. Support your best guess with two visible details and say what you’d want to verify."},{"q":"Should I memorize every date?","a":"Use your instructor’s list. Practice placing works in order and explaining the change you can see between them."}],
    sections: [
      {
        h2: "Look before you read the wall label",
        blocks: [
          {"k":"p","t":"Give yourself a minute with an image and cover the caption. Where does your eye go first? Trace the line, patch of light or repeated shape that took it there."},
          {"k":"p","t":"Then check the dimensions. A thumbnail makes a pocket-sized portrait and a wall painting look oddly similar. Stand roughly the right distance from a wall and imagine trying to see the whole work."},
        ],
      },
      {
        h2: "Put two works on a timeline",
        blocks: [
          {"k":"p","t":"Choose two works your class has discussed together. Write down when and where each was made, who commissioned it if known and where a viewer would have encountered it. Try explaining a visible difference using one of those details."},
        ],
      },
      {
        h2: "Reviewing with images",
        blocks: [
          {"k":"p","t":"Use one image without a caption. Identify what you can from the image before turning it over. Keep a separate note for details like the patron’s name that you’d have to recall from the reading."},
          {"k":"deflist","items":[{"t":"For images","d":"\"What movement does this belong to and why?\""},{"t":"For artists","d":"\"What is this artist known for and how did they innovate?\""},{"t":"For periods","d":"\"What characterizes this period and how does it differ from the last?\""},{"t":"For techniques","d":"\"How does this technique create the effect?\""}]},
        ],
      },
      {
        h2: "From a visual detail to an argument",
        blocks: [
          {"k":"p","t":"For a portrait, compare the height of the viewer’s eye with the sitter’s. Try looking from a lower angle. Describe what happens to your sense of distance or authority and point to the feature that gave you that impression."},
        ],
      },
      {
        h2: "Comparing works across traditions",
        blocks: [
          {"k":"p","t":"A timeline from one region won’t necessarily explain what was happening elsewhere at the same moment. Look up the local terms and intended use of each object in your assigned sources. Choose a comparison both can reasonably support."},
        ],
      },
      {
        h2: "Details to check on an identification question",
        blocks: [
          {"k":"p","t":"Keep a running pair of images you confuse. Write one visible difference beneath each. Test yourself with different crops so you can still recognize a work when the slide changes."},
          {"k":"mistakes","items":[{"bad":"Confusing an artist with a movement","good":"Make separate prompts for who made the work and the tradition it belongs to."},{"bad":"Recognizing only the lecture slide","good":"Find a detail image and locate it on the whole work."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-nursing-school",
    title: "How to study for <em>nursing school</em>",
    seoTitle: "How to study for nursing school",
    description: "You can know a whole page of terms and still lose your place halfway through a simulated handoff. It helps to practice saying the words while someone else listens.",
    kicker: "Subject Guides",
    datePublished: "2026-09-29",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for nursing school","nursing school study tips","NCLEX prep","nursing exam study"],
    tools: ["flashcards","margin"],
    related: ["how-to-study-science","how-to-study-math","how-to-use-practice-tests"],
    lede: "You can know a whole page of terms and still lose your place halfway through a simulated handoff. It helps to practice saying the words while someone else listens.",
    takeaways: ["Use fictional cases for practice and keep patient details out of personal notes."],
    faq: [{"q":"How do I study with a classmate on another rotation?","a":"Use a shared course scenario. Take turns giving a short report and checking it against the instructor’s criteria."},{"q":"How should I prepare for a skills check?","a":"Use the current checklist from your instructor. Practice in the approved setting and ask for feedback on the point where you had to pause."}],
    sections: [
      {
        h2: "Bring one question to the debrief",
        blocks: [
          {"k":"p","t":"As soon as a simulation ends, write down the moment you hesitated. “I wasn’t sure which detail to report first” is easier for an instructor to help with than “I need to work on confidence.”"},
          {"k":"p","t":"After the debrief, rewrite that part of your handoff using the course rubric. Practice it with a classmate who missed the simulation. Ask what they’d still need to know."},
        ],
      },
      {
        h2: "Practicing with course questions",
        blocks: [
          {"k":"p","t":"Use a case your instructor has already discussed. Read the exact question, underline the task and write why you chose your answer. Compare your explanation with the course rationale. If they differ, bring both to class instead of trying to settle the question from a group chat."},
        ],
      },
      {
        h2: "Reviewing after a skills class",
        blocks: [
          {"k":"p","t":"Take a blank copy of the skills rubric. Mark the parts you needed prompting on and the parts you could explain to someone else. At the next supervised practice, ask someone to watch the one transition you keep forgetting."},
        ],
      },
      {
        h2: "What to check in your study notes",
        blocks: [
          {"k":"p","t":"Keep your course references and dates beside any corrections. If two sources disagree, ask which applies to the simulation you’re preparing for. Use your program’s approved materials for clinical procedures."},
        ],
      },
      {
        h2: "A practice session between placements",
        blocks: [
          {"k":"p","t":"Ask a partner to pick an approved classroom scenario. Have them read just the opening information while you take notes. Give your report, then ask them to repeat back what they heard. This feels a little awkward the first time. It’s also a good way to find a sentence that meant something different to your listener."},
          {"k":"p","t":"Now compare the two sets of notes with the rubric. Pick a single thing to improve and repeat the handoff, swapping roles. Save the questions neither of you could answer for your next supervised session."},
          {"k":"p","t":"At home, write the prompt on one side of a card and the part of the rubric you missed on the other. Use a different scenario when you review it so you have to think about the wording again."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-engineering",
    title: "How to <em>study engineering</em>",
    seoTitle: "How to study engineering",
    description: "A solution that’s off by a factor of a thousand is annoying. A solution that looks perfectly reasonable because two mistakes canceled is harder to catch.",
    kicker: "Subject Guides",
    datePublished: "2026-10-01",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study engineering","engineering study tips","engineering exam","how to solve engineering problems"],
    tools: ["proof","flashcards"],
    related: ["how-to-study-math","how-to-study-science","how-to-study-for-nursing-school"],
    lede: "A solution that’s off by a factor of a thousand is annoying. A solution that looks perfectly reasonable because two mistakes canceled is harder to catch.",
    takeaways: ["Label the reference point and units directly on the sketch."],
    faq: [{"q":"Do I need to redo a problem I got right?","a":"Try changing a support or moving a load. If you know exactly which terms change, you can probably move on."},{"q":"What if the official solution uses a different method?","a":"Compare the assumptions and sign conventions first. Ask your instructor to check your setup if you can’t reconcile the answers."}],
    sections: [
      {
        h2: "Make your diagram earn its space",
        blocks: [
          {"k":"p","t":"Cover the calculations on a worked statics problem. Look only at the sketch. Could you tell which way you decided was positive? Could a lab partner tell where each distance starts?"},
          {"k":"p","t":"Draw it again with a different origin and work out which distances change. If you get a different physical answer, line up the moment equations before blaming the calculator."},
        ],
      },
      {
        h2: "Before opening the solutions",
        blocks: [
          {"k":"p","t":"Give a worked example a first attempt while the solution is covered. If you needed help setting it up, draw a new diagram from a different angle and try just that part again."},
          {"k":"steps","items":["Read the worked example slowly. Cover the solution, predict the next step before reading it.","Do the \"try it\" problem immediately after, while the pattern is fresh: this is where learning happens.","Only then attempt the homework problems, easiest first. Struggle is productive; flailing on problem 1 while skipping to problem 8 is not.","For every problem you can’t solve, write down exactly where you got stuck: that sentence is your office-hours question."]},
        ],
      },
      {
        h2: "Going back over a lab",
        blocks: [
          {"k":"p","t":"Put the measured value beside your prediction. Check whether you used the same units and reference point. Before writing “human error,” name something in the setup that could have pushed the measurement in the direction you observed."},
        ],
      },
      {
        h2: "A statics example",
        blocks: [
          {"k":"p","t":"A force of 100 N acts at 30° above the positive horizontal axis. Sketch the two perpendicular components. Which one should be larger? Use that prediction to check whether you’ve swapped sine and cosine."},
          {"k":"steps","items":["Draw the vector. Arrow from the block at 30° above horizontal; label magnitude 100 N.","Resolve horizontally: Fₓ = 100 × cos(30°) ≈ 86.6 N, pointing right.","Resolve vertically: Fᵧ = 100 × sin(30°) = 50 N, pointing up.","Check the components — 86.6² + 50² ≈ 100², so the components recombine to the original force."]},
        ],
      },
      {
        h2: "Checking your setup",
        blocks: [
          {"k":"p","t":"Try adding the components back as vectors. If the resulting direction doesn’t match the original arrow, check the sign convention before you redo all the arithmetic."},
          {"k":"mistakes","items":[{"bad":"Distances measured from different points","good":"Mark one origin and label the distances from it."},{"bad":"The answer has the right magnitude but points left","good":"Check the signs on the original diagram."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-gre",
    title: "How to study for the <em>GRE</em>",
    seoTitle: "How to study for the GRE",
    description: "A GRE practice score doesn’t tell you whether you ran out of time or genuinely didn’t know how to start. Take another look before you read the solutions.",
    kicker: "Test Prep",
    datePublished: "2026-10-02",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the GRE","GRE prep","GRE strategy","GRE practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-sat","how-to-study-for-the-act","how-to-use-practice-tests"],
    lede: "A GRE practice score doesn’t tell you whether you ran out of time or genuinely didn’t know how to start. Take another look before you read the solutions.",
    takeaways: ["Separate problems you can solve slowly from ones you still need to learn."],
    faq: [{"q":"Should I split my week evenly between verbal and quant?","a":"Compare a recent practice set with the goals for your programs. Give the weaker skill a few extra sessions and keep a short check-in for the other."},{"q":"What do I do with unfamiliar words?","a":"Keep the sentence around the word. Record the clue that would have helped you guess the meaning and check it against a dictionary."}],
    sections: [
      {
        h2: "Make a second pass with no clock",
        blocks: [
          {"k":"p","t":"Pick a GRE quantitative comparison you missed. Before reading the explanation, try a negative value, a fraction and zero wherever the conditions permit them. Write the two quantities beside each other."},
          {"k":"p","t":"If their order changes, save the pair of examples. If the order stays the same, you still need a reason it always will. A few friendly numbers can make a shaky answer look solid."},
        ],
      },
      {
        h2: "Two blanks, one sentence",
        blocks: [
          {"k":"p","t":"On a text completion problem, read past the first blank. A tiny “although” near the end can change the kind of word you’re looking for. Write a rough prediction for whichever blank has the clearest clue."},
          {"k":"p","t":"Try the whole sentence again with both words in place. You might love one word so much you’re making excuses for the other. Cover the first half and see whether the second half works on its own terms."},
        ],
      },
      {
        h2: "Make time to write a whole essay",
        blocks: [
          {"k":"p","t":"It’s easy to collect essay prompts and plan to write one eventually. Choose one now. Sketch a position and a counterexample, then write far enough to see whether your example really supports the claim."},
          {"k":"p","t":"Afterward, read the first sentence of every paragraph in order. If two do the same job, give one a different example or use it to explain a limit to your argument. Repeat with an unfamiliar topic under the official timing."},
        ],
      },
      {
        h2: "Keep a page of counterexamples",
        blocks: [
          {"k":"p","t":"Draw two columns for the quantities in a comparison question. Suppose the first is x and the second is x squared, with x positive. Try x equal to 2. The second quantity is bigger. Try one half and the first is bigger. At 1 they match."},
          {"k":"p","t":"Now change the restriction to x greater than 1. Which rows can stay? Explain why multiplying a positive number greater than 1 by itself increases it. That explanation does the work that a list of examples can’t."},
          {"k":"p","t":"Keep the restriction visible on every line. It’s surprisingly easy to get excited about a counterexample and realize the question ruled it out in the first sentence."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-mcat",
    title: "How to study for the <em>MCAT</em>",
    seoTitle: "How to study for the MCAT",
    description: "By the end of a long MCAT practice day it’s tempting to check the score, close the laptop and swear you’ll review it tomorrow. Leave yourself a few notes before you do.",
    kicker: "Test Prep",
    datePublished: "2026-10-04",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the MCAT","MCAT prep","MCAT strategy","MCAT practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-gre","how-to-study-for-nursing-school","how-to-use-practice-tests"],
    lede: "By the end of a long MCAT practice day it’s tempting to check the score, close the laptop and swear you’ll review it tomorrow. Leave yourself a few notes before you do.",
    takeaways: ["Distinguish a missed passage detail from a gap in background knowledge."],
    faq: [{"q":"What if reviewing a practice exam takes two days?","a":"Split it up. Start with the items you felt sure about and missed, then come back for the guesses while you can still recall your reasoning."},{"q":"How do I fit CARS in with the sciences?","a":"Give a passage its own slot while you’re alert. Compare the author’s argument with the answer you picked before moving on to science review."}],
    sections: [
      {
        h2: "Keep the passage beside your corrections",
        blocks: [
          {"k":"p","t":"For each missed science question, underline the exact piece of information the passage gave you. In a different color, write the fact you had to bring in from class."},
          {"k":"p","t":"If the answer was hiding in a figure legend, another evening of textbook review probably won’t fix it. Practice reading a new figure with the surrounding paragraph covered, then compare your interpretation with the text."},
        ],
      },
      {
        h2: "Read a figure before you read its explanation",
        blocks: [
          {"k":"p","t":"Take a practice passage you’ve finished and cover the text under the graph. Identify the groups, find the units and state the biggest difference you can see. Keep the explanation for later."},
          {"k":"p","t":"Now read the caption. If you confused a change from baseline with a final value, sketch the two versions. Getting that distinction right can change several answers tied to one figure."},
        ],
      },
      {
        h2: "The long afternoon",
        blocks: [
          {"k":"p","t":"During a full practice run, mark the first point where you start rereading sentences or forgetting what the question asked. Check whether it’s the same subject or the same time of day on your next attempt."},
          {"k":"p","t":"Practice a later section on its own as a comparison. If it feels fine on a fresh morning, try another longer run following the official break schedule. Pack the things you plan to bring and check what’s permitted ahead of time."},
        ],
      },
      {
        h2: "Make one page for a passage that went badly",
        blocks: [
          {"k":"p","t":"Draw the setup described in the passage. Underneath it put a sentence about what the researchers were trying to distinguish. Leave room for a rough sketch of the results. Work from memory first and use the passage to fill the gaps."},
          {"k":"p","t":"Take each question you missed and put its number next to the part of the sketch you needed. If three questions all depend on the same comparison, work on that comparison before adding three new topics to your review list."},
          {"k":"p","t":"Show the sketch to someone who hasn’t seen the passage. Ask which groups they would compare to answer your question. Their first guess may tell you exactly which label you left out."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-lsat",
    title: "How to study for the <em>LSAT</em>",
    seoTitle: "How to study for the LSAT",
    description: "A convincing LSAT answer can do a beautiful job of weakening an argument you were asked to strengthen. Keep the question in view while you work.",
    kicker: "Test Prep",
    datePublished: "2026-10-06",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the LSAT","LSAT prep","LSAT strategy","LSAT practice test"],
    tools: ["timer","ink"],
    related: ["how-to-study-for-the-gre","how-to-study-for-the-mcat","how-to-use-practice-tests"],
    lede: "A convincing LSAT answer can do a beautiful job of weakening an argument you were asked to strengthen. Keep the question in view while you work.",
    takeaways: ["Use current LSAT practice materials for Logical Reasoning and Reading Comprehension."],
    faq: [{"q":"What about the games in my used prep book?","a":"Skip those for current LSAT prep. Check the [LSAT FAQ](https://www.lsac.org/lsat/frequently-asked-questions-about-lsat) and use recent official questions to set up your timed runs."},{"q":"Should I drill only the hardest questions?","a":"Include a mix. Watch for ordinary questions where you spend a long time deciding between two answers and still get one wrong."}],
    sections: [
      {
        h2: "Find the jump in the argument",
        blocks: [
          {"k":"p","t":"“People who joined the club got higher grades, so joining the club improves grades.” Underline what the speaker observed. Box what they want you to believe. Could students who already had higher grades have been more likely to join?"},
          {"k":"p","t":"Now read the task. Evidence about grades before joining might weaken the claim or strengthen it, depending on what the numbers say. Decide which direction you need before you read the choices."},
        ],
      },
      {
        h2: "Review before you find out the score",
        blocks: [
          {"k":"p","t":"On a timed set, flag the answers you feel uneasy about. Once time is up, try them again in a different color without consulting the key. Write down one reason for each change."},
          {"k":"p","t":"A wrong answer that becomes right with a little more time deserves different practice from one you’d defend for an hour. For the second kind, quote the specific wording that makes your choice fail."},
        ],
      },
      {
        h2: "Keep track of who’s speaking",
        blocks: [
          {"k":"p","t":"For a dense reading passage, leave a two-word note beside each paragraph. “Old view,” “new evidence” and “author objects” are enough if they help you find the shift later."},
          {"k":"p","t":"For paired passages, pick one question both writers could answer. Write a sentence for each writer. If you can’t point to a line supporting one of the sentences, soften that claim before answering a question about where they disagree."},
        ],
      },
      {
        h2: "Try writing the wrong answer",
        blocks: [
          {"k":"p","t":"Make up a question about the club example. Ask which fact would make it less plausible that club membership improves grades. Write an answer about how friendly the members are. It sounds relevant because it mentions the club, but it leaves the grade comparison untouched."},
          {"k":"p","t":"Now write an answer about how the club selects students. Suppose membership is open only to students who already have top grades. Read the two answers back to back and explain which part of the original argument each affects."},
          {"k":"p","t":"Try the same exercise with a real practice question you’ve finished. A convincing wrong choice often borrows the nouns from the passage while doing very little to its reasoning."},
        ],
      },
    ],
  },
  {
    slug: "how-to-improve-your-gpa",
    title: "How to <em>improve your GPA</em>",
    seoTitle: "How to improve your GPA",
    description: "The dashboard says you’re doing fine in one class and badly in another. Before you panic, check whether either instructor has entered more than one grade.",
    kicker: "Study Methods",
    datePublished: "2026-10-07",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to improve GPA","raise GPA","GPA improvement","how to get better grades"],
    tools: ["boxed","flashcards"],
    related: ["building-a-weekly-study-routine","how-to-focus-when-studying","how-to-study-for-finals-week"],
    lede: "The dashboard says you’re doing fine in one class and badly in another. Before you panic, check whether either instructor has entered more than one grade.",
    takeaways: ["Check course weights and credit hours separately."],
    faq: [{"q":"Does retaking a class replace the old grade?","a":"Policies vary. Ask your registrar how both attempts count before you build a semester around a retake."},{"q":"What should I ask my advisor?","a":"Bring your transcript and two possible course schedules. Ask how repeat credits, prerequisites and workload affect each option."}],
    sections: [
      {
        h2: "Check the gradebook’s arithmetic",
        blocks: [
          {"k":"p","t":"A displayed 92 can mean you’ve earned 92% on the work graded so far. It doesn’t tell you how much of the course is left. Find the weights in the syllabus before deciding where to put Saturday afternoon."},
          {"k":"p","t":"If a project counts for 30% of the course, improving it by ten percentage points adds three points to the final course percentage. Do the same calculation for the quiz you were going to spend all day redoing."},
        ],
      },
      {
        h2: "Choose where to spend the next hour",
        blocks: [
          {"k":"p","t":"Write the next graded task for each course and find out how much it counts. If the next big assignment has a draft deadline or a feedback session, put that date down too. You may have a chance to improve the work before it’s graded."},
        ],
      },
      {
        h2: "After a disappointing grade",
        blocks: [
          {"k":"p","t":"Read the comments with the rubric open. Pick a single line where you lost points and ask what a stronger answer would have included. Try applying that feedback to a fresh paragraph or problem before the next assignment."},
        ],
      },
      {
        h2: "Calculating the effect of another term",
        blocks: [
          {"k":"p","t":"Suppose your first 15 credits averaged 2.8 on a four-point scale. That’s 42 grade points. Another 15 credits at 3.4 add 51. Divide the new total of 93 by 30 credits and you get 3.1 overall. The simple average works here because the credit loads match. Use the credit-weighted calculation if they differ."},
        ],
      },
      {
        h2: "One change to make this week",
        blocks: [
          {"k":"p","t":"Choose one change that affects work you can still submit. Book a writing appointment before the draft is due, for instance. Check your degree audit with an advisor if you’re unsure which courses count."},
        ],
      },
      {
        h2: "When the course site leaves blanks",
        blocks: [
          {"k":"p","t":"Make a copy of the grading breakdown. In one column write what you’ve earned so far. In another, put a reasonable estimate for work still to come. Keep the two columns separate so a missing grade doesn’t quietly become a zero."},
          {"k":"p","t":"Try another version with a slightly lower exam score. If your plan depends on full credit for everything left, talk through the options with your advisor while there’s still time to change your schedule."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-music-theory",
    title: "How to <em>study music theory</em>",
    seoTitle: "How to study music theory",
    description: "It’s pretty easy to write a chord label above a stack of notes. Hearing that same chord go by in a recording is a different homework assignment.",
    kicker: "Subject Guides",
    datePublished: "2026-10-09",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study music theory","music theory study tips","music theory exam","ear training"],
    tools: ["flashcards","ink"],
    related: ["how-to-study-art-history","how-to-study-literature","active-recall-vs-rereading"],
    lede: "It’s pretty easy to write a chord label above a stack of notes. Hearing that same chord go by in a recording is a different homework assignment.",
    takeaways: ["Compare what you hear with what you’ve written on the staff."],
    faq: [{"q":"What if I’m uncomfortable singing?","a":"Hum quietly or pick out the line on a keyboard. You’re checking where the pitches move, so vocal quality doesn’t matter."},{"q":"How do I stop guessing intervals?","a":"Sing the lower pitch first. Try to produce the upper one before playing it back, then practice the same interval from another starting note."}],
    sections: [
      {
        h2: "Sing the part you usually skip",
        blocks: [
          {"k":"p","t":"Play the outer voices of a short progression. Then sing the bass while you play the melody. If you lose the bass at the cadence, circle that measure and slow it down."},
          {"k":"p","t":"Go back to the score and label the bass notes before adding Roman numerals. A familiar chord can sound oddly different when the root isn’t on the bottom."},
        ],
      },
      {
        h2: "Listen to a phrase before labeling it",
        blocks: [
          {"k":"p","t":"Play the opening note, try singing the next one and check it on the keyboard. Move the whole phrase to a different starting note. If it falls apart, slow down at the first leap."},
          {"k":"steps","items":["Sing the pattern first. Intervals, scales, chord progressions: until your voice produces it without thinking.","Find it in real music. Pick three songs you know and locate the concept in each. \"Hotel California\" intro is a famous Am–F–C–G; the verse of \"Let It Be\" is I–V–vi–IV.","Write it down. Notation is just the recording of what you already heard."]},
        ],
      },
      {
        h2: "Short ear training sessions",
        blocks: [
          {"k":"p","t":"Record a few intervals with enough silence between them to answer. Shuffle the clips later. Keep track of the pair you confuse and play them back to back from the same root."},
        ],
      },
      {
        h2: "Following a chord progression",
        blocks: [
          {"k":"p","t":"Try I–V–vi–IV in C major. Write the notes of each triad, play the progression and listen to the move from V to vi. Play it again with I in place of vi and describe what changes."},
          {"k":"steps","items":["Name the key: C major means C is home; every chord gets named by its scale degree.","Identify each chord: I = C major (home), V = G major (dominant tension), vi = A minor (relative minor), IV = F major (subdominant)."]},
        ],
      },
      {
        h2: "Checking a written exercise",
        blocks: [
          {"k":"p","t":"Check the key signature before adding accidentals. If your chord label and the sound disagree, play the notes one at a time and compare the spelling with the scale you’re using."},
          {"k":"mistakes","items":[{"bad":"The right notes appear in the wrong order","good":"Play the bass on its own and check the inversion."},{"bad":"A chord sounds different after transposing","good":"Compare the intervals above the new root."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-gmat",
    title: "How to study for the <em>GMAT</em>",
    seoTitle: "How to study for the GMAT",
    description: "Your scratch paper can give away a GMAT habit that’s costing you time. Look for long calculations underneath questions that only asked whether a number was positive.",
    kicker: "Test Prep",
    datePublished: "2026-10-10",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the GMAT","GMAT prep","GMAT strategy","GMAT practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-gre","how-to-study-for-the-lsat","how-to-use-practice-tests"],
    lede: "Your scratch paper can give away a GMAT habit that’s costing you time. Look for long calculations underneath questions that only asked whether a number was positive.",
    takeaways: ["Practice Quantitative Reasoning, Verbal Reasoning and Data Insights using the [current GMAT structure](https://www.mba.com/exams/gmat-exam/about/exam-structure)."],
    faq: [{"q":"Do I have to calculate the exact value?","a":"Read the question again. Sometimes all you need is enough information to answer yes or no consistently."},{"q":"How do I pick a section order to practice?","a":"Try two orders on different practice days. Compare where your attention starts slipping as well as how many questions you finish."}],
    sections: [
      {
        h2: "Try to prove you don’t have enough information",
        blocks: [
          {"k":"p","t":"Take the question “Is x positive?” Suppose you’re told x² = 9. Both 3 and −3 work. You’ve got a definite reason that statement alone won’t settle it."},
          {"k":"p","t":"Cover that statement completely before trying the next one. If it says x > 1, you can answer yes without ever finding x. Carrying the first statement into the second is an easy way to miss these."},
        ],
      },
      {
        h2: "Read the table headings twice",
        blocks: [
          {"k":"p","t":"Imagine a table of regional sales. One column gives revenue in thousands and the next gives growth as a percentage. Cover the data and restate the question first. Does it ask which region grew fastest or which added the most dollars?"},
          {"k":"p","t":"Make a small example where those give different answers. Going from 10 to 15 is a bigger percentage jump than going from 100 to 120. The second increase adds more units. Keep the original units beside your calculations."},
        ],
      },
      {
        h2: "A verbal review you can do on the train",
        blocks: [
          {"k":"p","t":"Take one practice argument and write its conclusion as a separate sentence. Underneath, list only the reasons the writer gives. See whether you can make all those reasons true while the conclusion still fails."},
          {"k":"p","t":"When you get back to your desk, compare your objection with the answer choices. If yours would have been a good answer to a different task, underline the exact verb in the question that ruled it out."},
        ],
      },
      {
        h2: "Use a table with a deliberately awkward row",
        blocks: [
          {"k":"p","t":"Draw a table with customers and purchases for two stores. Give the larger store twice as many customers but only a few more purchases. Rank the stores by purchases. Then rank them again by purchases per customer."},
          {"k":"p","t":"If the ranking changes, explain it as if you’re sending a one-line update to a manager. Say which measure you used. The words you had to add to that sentence are the same ones to check when you read a Data Insights prompt."},
          {"k":"p","t":"Try a third store with a missing customer count. Decide which rankings you can still complete. This is a neat way to practice deciding when there’s enough information to answer a narrower question."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-bar-exam",
    title: "How to study for the <em>bar exam</em>",
    seoTitle: "How to study for the bar exam",
    description: "Halfway through a practice essay you remember the rule almost word for word. Then you look down and realize you’ve barely mentioned either person in the question.",
    kicker: "Test Prep",
    datePublished: "2026-10-12",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the bar exam","bar exam prep","MBE study","bar exam strategy"],
    tools: ["timer","proof"],
    related: ["how-to-study-for-the-lsat","how-to-study-for-the-mcat","how-to-use-practice-tests"],
    lede: "Halfway through a practice essay you remember the rule almost word for word. Then you look down and realize you’ve barely mentioned either person in the question.",
    takeaways: ["Check the format and sample materials for your jurisdiction and sitting."],
    faq: [{"q":"Should I memorize a sample answer?","a":"Use it to see what the writer did with the facts. Try applying the same rule to a new problem where one important fact changes."},{"q":"What should I do with a missed multiple-choice item?","a":"Write the rule you applied and the one the explanation uses. Identify the fact that made the second one relevant."}],
    sections: [
      {
        h2: "Mark your answer against the facts",
        blocks: [
          {"k":"p","t":"Try a short essay from the materials for your jurisdiction. Highlight every sentence in your answer that uses a fact from the prompt. A big unmarked paragraph is usually where you’ve spent too long reciting a rule."},
          {"k":"p","t":"Compare your answer with the sample. Pick one fact the writer used that you ignored. Explain how it changes the analysis, then rewrite just that paragraph before attempting a new essay."},
        ],
      },
      {
        h2: "Match the paper to your sitting",
        blocks: [
          {"k":"p","t":"A hand-me-down bar prep binder can be a terrific source of exercises. Before copying its schedule, compare the tasks with the published instructions for the exam you’ll take. Set aside any old timing charts that don’t match."},
          {"k":"p","t":"Pick one sample task and count how long you spend reading, planning and writing. Borrow time from the part that ran long on your next attempt. It’s much easier to shorten a five-minute introduction once you know that’s where the time went."},
        ],
      },
      {
        h2: "Work from the assignment back to the file",
        blocks: [
          {"k":"p","t":"For a performance task with a file of materials, read the assignment first. Put the audience, required document and questions at the top of your scratch page. Draft headings while the request is still clear."},
          {"k":"p","t":"As you read the supplied authorities, put a short rule and page reference under the heading where you’ll use it. Add the relevant facts beside it. Check that the final document answers the request in the form you were asked to produce."},
        ],
      },
      {
        h2: "Go back to the answer you left unfinished",
        blocks: [
          {"k":"p","t":"Draw a line at the point where time ran out. Above the line, highlight repeated explanations. Below it, list the issues you meant to cover. Pick the most significant missing issue and see how many sentences you’d need to give it a fair answer."},
          {"k":"p","t":"Now make that space by cutting from the top. You might find you wrote the same rule in the introduction and again when you applied it. Keep the clearer version and spend the recovered lines on facts."},
          {"k":"p","t":"Use the shorter outline for a fresh problem. If you still run out of time, practice making the outline itself shorter before trying to type faster."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-dat",
    title: "How to study for the <em>DAT</em>",
    seoTitle: "How to study for the DAT",
    description: "When two DAT diagrams look identical after a minute of staring, a scrap of paper can be more useful than another explanation.",
    kicker: "Test Prep",
    datePublished: "2026-10-13",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the DAT","DAT prep","dental admission test","DAT practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-mcat","how-to-study-science","how-to-use-practice-tests"],
    lede: "When two DAT diagrams look identical after a minute of staring, a scrap of paper can be more useful than another explanation.",
    takeaways: ["Practice each perceptual task separately before doing a mixed set."],
    faq: [{"q":"Why do my untimed scores look so much better?","a":"Track where you slow down. Spending most of a set on two rotations can hide how quickly you handle the rest."},{"q":"When should I combine sections?","a":"Try a longer official practice run once you know the directions. Note what happens to accuracy later in the sitting and practice that transition again."}],
    sections: [
      {
        h2: "Unfold the paper yourself",
        blocks: [
          {"k":"p","t":"For a hole-punching practice item, draw the unfolded square on scratch paper. Work backward one fold at a time, adding the reflected marks. Commit to a pattern before looking at the options."},
          {"k":"p","t":"At home, fold a scrap of paper the same way and mark the layers to check your drawing. The useful part is finding the first fold where you reflected across the wrong edge."},
        ],
      },
      {
        h2: "Where the science points went",
        blocks: [
          {"k":"p","t":"Label a missed practice question with what you tried first. “Guessed the shape from memory” and “forgot to convert milliliters” call for different fixes, even if both sit under chemistry in the score report."},
          {"k":"p","t":"Try a new question on the same idea after checking the explanation. For a calculation, estimate the size of the answer first. For a biology diagram, explain the relationship between two labels with the names covered."},
        ],
      },
      {
        h2: "A reading passage with too many names",
        blocks: [
          {"k":"p","t":"On a long practice passage, give each paragraph a short job description. “Introduces the debate” or “tests the second explanation” is easier to find later than a list of unfamiliar names."},
          {"k":"p","t":"Go back through a completed set and find the sentence that supports each answer. If a question took forever, see whether you searched in the wrong paragraph or found the right sentence and misread it. Time a fresh passage after changing just that habit."},
        ],
      },
      {
        h2: "One page for the shapes that fool you",
        blocks: [
          {"k":"p","t":"Draw two columns marked “what I saw” and “what I missed.” After a spatial practice set, sketch only the part of each figure that settled the question. Maybe two edges looked equal until you compared them from the same starting point."},
          {"k":"p","t":"Put a small mark on the corner you used to orient yourself. Rotate the drawing and try to find that corner again. If it disappears into a different part of the shape, trace the neighboring edges in order."},
          {"k":"p","t":"Try another short set later without your sketches. Check whether the same feature is still catching you out before spending a whole evening on that type of item."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-pcat",
    title: "The <em>PCAT</em> was retired. What now?",
    seoTitle: "The PCAT was retired. What now?",
    description: "Found a PCAT book on a friend’s shelf and wondered why you can’t find a registration date? The exam has been retired. Here’s what to check instead.",
    kicker: "Test Prep",
    datePublished: "2026-10-15",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["PCAT retirement","pharmacy school prerequisites","pharmacy admissions"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-dat","how-to-study-for-the-mcat","how-to-use-practice-tests"],
    lede: "Found a PCAT book on a friend’s shelf and wondered why you can’t find a registration date? The exam has been retired. Here’s what to check instead.",
    takeaways: ["Use the requirements for the year you intend to start pharmacy school."],
    faq: [{"q":"Should I send an old PCAT score?","a":"Check with the program before spending time tracking it down. Ask whether they accept historical scores and whether they want one in your situation."},{"q":"Is there any use for an old prep book?","a":"You can use relevant questions for a current chemistry or biology class. Follow the class syllabus and ignore the old admissions countdown."}],
    sections: [
      {
        h2: "Cross the test off your list",
        blocks: [
          {"k":"p","t":"The PCAT was retired on January 10, 2024. [PharmCAS confirms the retirement](https://www.pharmcas.org/application-instructions/standardized-tests/) and points applicants to the school directory. You can put that secondhand prep book down."},
          {"k":"p","t":"The old study schedules still turn up in searches. Look at the entering year on every admissions page you’ve bookmarked, especially if someone passed you a spreadsheet from a previous application cycle."},
        ],
      },
      {
        h2: "Turn a program page into a short checklist",
        blocks: [
          {"k":"p","t":"Pick one school you’re seriously considering. Save its admissions page and record the application cycle, deadlines and prerequisites in the same place. Keep a column for things you still need to confirm."},
          {"k":"p","t":"A lab listed separately from a lecture is worth checking against your transcript. If the course titles differ, save the catalog description from the year you took the class. That’s more useful to an admissions office than your best guess at equivalence."},
        ],
      },
      {
        h2: "An email you can adapt",
        blocks: [
          {"k":"p","t":"“I’m applying for fall entry and checking the chemistry prerequisite. My transcript lists the lecture and lab separately. Would these courses meet the requirement together? I’ve included the course descriptions below.” Add the course numbers and credit hours before sending."},
          {"k":"p","t":"Save the reply beside that school’s checklist. If you’re applying to several programs, keep separate rows for them. One school’s answer won’t necessarily carry over to the next."},
        ],
      },
      {
        h2: "A sample week for sorting out prerequisites",
        blocks: [
          {"k":"p","t":"On Monday, download your unofficial transcript and pick two programs. Use the exact course numbers from the transcript when you fill in the requirements. Leave a question mark wherever you’re relying on a similar course title."},
          {"k":"p","t":"On Wednesday, take the question marks to an advisor. Write down which ones the advisor can confirm and which need a reply from the program. Keep a copy of the requirement you were looking at when you asked."},
          {"k":"p","t":"At the end of the week, look for any course you still need that only runs during one term. Check its prerequisites and enrollment dates before building the rest of your timetable around it."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-oat",
    title: "How to study for the <em>OAT</em>",
    seoTitle: "How to study for the OAT",
    description: "On an OAT practice set it’s easy to spend five minutes chasing an algebra error when the sketch was off from the beginning.",
    kicker: "Test Prep",
    datePublished: "2026-10-16",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the OAT","OAT prep","optometry admission test","OAT practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-dat","how-to-study-physics","how-to-use-practice-tests"],
    lede: "On an OAT practice set it’s easy to spend five minutes chasing an algebra error when the sketch was off from the beginning.",
    takeaways: ["Compare two versions of a physics problem with one detail changed."],
    faq: [{"q":"What if I get the right number but the wrong sign?","a":"Write the sign convention from your course beside your diagram and label each distance before substituting values."},{"q":"How should I use a full practice run?","a":"Follow the timing and breaks in current official materials. Keep track of which tasks are hardest toward the end, then compare with a shorter session."}],
    sections: [
      {
        h2: "A useful way to spend the bus ride",
        blocks: [
          {"k":"p","t":"Take one optics diagram from your OAT practice set and cover the answer. Sketch the rays from memory, then put the original beside your drawing. Did you move the object closer to the lens without noticing?"},
          {"k":"p","t":"Try drawing it again with the object in a different position. Predict what should change about the image before you do any arithmetic. Save both sketches on the same page."},
        ],
      },
      {
        h2: "A reading exercise for dense passages",
        blocks: [
          {"k":"p","t":"Pick a science passage outside your favorite subject. Give each paragraph a short label, then explain the author’s point in plain language. Circle any sentence where the writer changes from describing a finding to explaining it."},
          {"k":"p","t":"For each answer, check whether the question wants the finding or the explanation. If you used something you knew from class, find out whether the passage itself backs it up."},
        ],
      },
      {
        h2: "A mixed set for the weekend",
        blocks: [
          {"k":"p","t":"Combine a few quantitative questions with a few science questions. Put the units beside every answer and a dot next to anything you guessed. Review the dots before you look at the score."},
          {"k":"p","t":"Keep the ones you missed for different reasons. A conversion slip gets a quick redo. A problem where you couldn’t draw the setup goes back to the textbook example. Try a fresh version of each a couple of days later."},
        ],
      },
      {
        h2: "Put a unit beside each number",
        blocks: [
          {"k":"p","t":"Choose a physics problem with distances given in two different units. Rewrite the values in the same unit before putting them into the equation. On a second page, keep the original units and write the conversion factors out in full."},
          {"k":"p","t":"Compare the two setups. If they disagree, check the first place a length was squared. A conversion that works perfectly for centimeters can cause a surprise when you’re dealing with square centimeters."},
          {"k":"p","t":"Start a fresh problem and see if you can predict the order of magnitude of the answer from the diagram. Even a rough estimate can tell you to look for a missing conversion."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-fe-exam",
    title: "How to study for the <em>FE exam</em>",
    seoTitle: "How to study for the FE exam",
    description: "Knowing the equation and finding it in a long reference handbook are separate skills. Time both on your next FE practice set.",
    kicker: "Test Prep",
    datePublished: "2026-10-18",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the FE exam","FE exam prep","fundamentals of engineering","FE practice test"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-engineering","how-to-study-for-the-mcat","how-to-use-practice-tests"],
    lede: "Knowing the equation and finding it in a long reference handbook are separate skills. Time both on your next FE practice set.",
    takeaways: ["Practice finding formulas with the reference tools available on test day."],
    faq: [{"q":"Should I memorize page numbers?","a":"I’d learn the section names and distinctive search terms. Page numbers can change between editions."},{"q":"How do I choose topics after a few years out of school?","a":"Compare the current discipline outline with a practice set. Start with a recurring skill that several missed problems share, such as unit conversion."}],
    sections: [
      {
        h2: "Find the equation with the clock running",
        blocks: [
          {"k":"p","t":"Choose a practice question for your FE discipline. Open the reference handbook and search for the first word you’d naturally type. If you get twenty hits, try the technical term in the solution."},
          {"k":"p","t":"Keep a tiny list of searches that got you to the right place. Next time, start with a fresh copy of the handbook. A bookmarked page on your laptop can make you look a lot quicker than you are."},
        ],
      },
      {
        h2: "Spend a session on setup alone",
        blocks: [
          {"k":"p","t":"Grab three problems from different parts of your discipline’s exam outline. For each one, draw the system, list the information you’re given and write the units the answer should have. Stop before solving."},
          {"k":"p","t":"Compare those first lines with the worked solutions. You might find the algebra is fine and you’ve been using the wrong length in the diagram every time. Redraw that example with the dimensions in a different order."},
        ],
      },
      {
        h2: "Mix the topics before timing yourself",
        blocks: [
          {"k":"p","t":"A chapter heading gives away the method. Pull a small mixed set from your practice materials and cover the headings. Identify the kind of problem before you look for an equation."},
          {"k":"p","t":"Once that feels familiar, time the set using the rules for your exam. Note where the minutes went. A slow handbook search calls for a different drill than a long series of calculator entries."},
        ],
      },
      {
        h2: "What to do with a formula you found too late",
        blocks: [
          {"k":"p","t":"On a fresh page, copy the heading above the equation and the definition of each symbol you mixed up. Find the line that states when the equation applies. That’s the bit that’s easy to skip when you’re watching the clock."},
          {"k":"p","t":"Give yourself two similar-looking questions from your prep materials. Write one sentence about why the formula fits the first and what would have to change for it to fit the second."},
          {"k":"p","t":"On the next attempt, start from the handbook contents again. See if you can locate the right section using only the words in the problem. If you still need a solution hint, add that term to the search list."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-toefl",
    title: "How to study for the <em>TOEFL</em>",
    seoTitle: "How to study for the TOEFL",
    description: "The first time you play back a speaking exercise, all you may hear is how strange your voice sounds. Give yourself one specific thing to listen for.",
    kicker: "Test Prep",
    datePublished: "2026-10-20",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the TOEFL","TOEFL prep","TOEFL strategy","TOEFL practice test"],
    tools: ["timer","proof"],
    related: ["how-to-learn-a-language","how-to-study-for-the-sat","how-to-use-practice-tests"],
    lede: "The first time you play back a speaking exercise, all you may hear is how strange your voice sounds. Give yourself one specific thing to listen for.",
    takeaways: ["Choose recent official prompts and record yourself under their time limits."],
    faq: [{"q":"Should I write out my whole response?","a":"Try keywords first. A full script is useful for spotting grammar mistakes afterward, but it’s hard to read one and still sound conversational."},{"q":"How can I practice reading on a short break?","a":"Use a short notice or course email. Cover it and explain who needs to act, what they should do and when. Check the wording afterward."}],
    sections: [
      {
        h2: "Listen to the recording just once",
        blocks: [
          {"k":"p","t":"Answer a sample TOEFL speaking prompt and put your phone across the desk. Play it back without reading your notes. Where do you have to lean in or replay a sentence?"},
          {"k":"p","t":"Record a second take with a shorter opening and a pause before the example. Keep the better version. The next day, try a new prompt so you know whether the change helped beyond that one answer."},
        ],
      },
      {
        h2: "The notes you can still read afterward",
        blocks: [
          {"k":"p","t":"Listen to a short campus announcement once. Write the change, who it affects and anything the listener needs to do. Leave space for corrections. A speaker might suggest Monday and settle on Tuesday."},
          {"k":"p","t":"Play it again and circle the words that signal the change. If you wrote down both dates with no clue which one won, try crossing out the old plan as soon as you hear the correction."},
        ],
      },
      {
        h2: "Practice writing to a real reader",
        blocks: [
          {"k":"p","t":"Imagine you’ve missed a group meeting because the room changed. Write a short email asking where to find the notes and offering to take the next task. Give the reader enough context to answer without guessing."},
          {"k":"p","t":"Check your draft against a current official sample task. Underline where you addressed each part of the request. Read it aloud for missing words and revise the line that sounds least like something you’d say."},
        ],
      },
      {
        h2: "One message, three kinds of practice",
        blocks: [
          {"k":"p","t":"Make a recording of a friend reading a short notice. “The writing workshop is moving from Hall B to the library. We’re still meeting at four. Bring the introduction to your paper, even if it’s rough.” Listen once and jot down what changed."},
          {"k":"p","t":"Send a spoken summary to an imaginary classmate who missed the notice. Then write an email asking whether a handwritten draft is okay. Compare the spoken and written versions. Did you turn the change of room into a change of time?"},
          {"k":"p","t":"For another round, have the friend change just one detail. See whether you pick up the new information or end up repeating yesterday’s message out of habit."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-ielts",
    title: "How to study for the <em>IELTS</em>",
    seoTitle: "How to study for the IELTS",
    description: "A memorized IELTS speaking answer can fall apart at the first “Why?” Try practicing the second question as often as the first.",
    kicker: "Test Prep",
    datePublished: "2026-10-21",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the IELTS","IELTS prep","IELTS strategy","IELTS practice test"],
    tools: ["timer","proof"],
    related: ["how-to-study-for-the-toefl","how-to-learn-a-language","how-to-use-practice-tests"],
    lede: "A memorized IELTS speaking answer can fall apart at the first “Why?” Try practicing the second question as often as the first.",
    takeaways: ["Practice follow-up questions with someone who hasn’t seen your notes."],
    faq: [{"q":"Do I need impressive vocabulary?","a":"Use words you can handle comfortably. A precise everyday verb often explains more than a long phrase you’ve rehearsed."},{"q":"How can I review listening errors?","a":"Use a transcript after your first attempt. Mark whether you missed a sound, a change of plan or the spelling of a word you heard correctly."}],
    sections: [
      {
        h2: "Stretch a short answer without padding it",
        blocks: [
          {"k":"p","t":"“Do you like your neighborhood?” Try answering with a place you go and a reason you go there. “There’s a bakery downstairs. On Saturdays I get there early enough for the bread to still be warm.”"},
          {"k":"p","t":"Have a friend ask an unexpected follow-up. Maybe the bakery closes next week. What would you miss? A small detail gives you somewhere to go when the next question arrives."},
        ],
      },
      {
        h2: "The word that changes the whole answer",
        blocks: [
          {"k":"p","t":"In a reading exercise, copy the statement beside the passage it refers to. Underline words like “only,” “all” and “first.” Check whether the passage gives you enough information to decide that exact claim."},
          {"k":"p","t":"A passage saying some students take the bus doesn’t establish that most do. It doesn’t rule it out either. Practice explaining what extra information would let you decide."},
        ],
      },
      {
        h2: "Give a reader one job",
        blocks: [
          {"k":"p","t":"Use a sample writing prompt for the version of IELTS you’re taking. Ask someone to read your response without seeing the prompt and tell you what they think you were asked to do."},
          {"k":"p","t":"If they miss half the task, check where you addressed that part. A single phrase in the conclusion may need a paragraph of its own. Try another draft with a clear example and enough time left to check the word endings."},
        ],
      },
      {
        h2: "A listening drill with a correction in it",
        blocks: [
          {"k":"p","t":"Record a short exchange with a partner. One person suggests next Thursday, then remembers the room is booked and proposes Friday instead. Add a time that stays the same. Listen once and fill in a blank calendar entry."},
          {"k":"p","t":"Compare the entry with the recording. If the first date is still there, listen for the phrase that canceled it. “Hang on” or “I’ve just remembered” can be more useful than trying to capture every noun."},
          {"k":"p","t":"Reverse roles and write a new exchange about an address or a price. Keep the spelling and word limits from your official practice instructions in mind when checking the final entry."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-nclex",
    title: "How to study for the <em>NCLEX</em>",
    seoTitle: "How to study for the NCLEX",
    description: "After a practice set, the score is usually the first thing you want to talk about. A much more useful conversation starts with “I almost picked the other answer because …”",
    kicker: "Test Prep",
    datePublished: "2026-10-23",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the NCLEX","NCLEX prep","NCLEX practice questions","NCLEX study plan"],
    tools: ["flashcards","timer"],
    related: ["how-to-study-for-nursing-school","how-to-ace-multiple-choice-tests","how-to-use-practice-tests"],
    lede: "After a practice set, the score is usually the first thing you want to talk about. A much more useful conversation starts with “I almost picked the other answer because …”",
    takeaways: ["Use the current test plan for your NCLEX exam when choosing practice sets."],
    faq: [{"q":"What should I bring to a review session?","a":"Take a summary of the concept you missed and your reasoning from permitted practice materials. Leave actual exam content out of it."},{"q":"Should I compare the length of my practice test with a friend’s?","a":"Compare the kinds of questions you found difficult instead. Different practice products and settings make raw question counts hard to interpret."}],
    sections: [
      {
        h2: "Stop reading signals into the last question",
        blocks: [
          {"k":"p","t":"Halfway through a practice set you get a question that feels almost too easy. It’s tempting to start calculating how well you must be doing. You still have a question in front of you."},
          {"k":"p","t":"Read the task again. Does it ask for a first step, a finding or a statement that needs follow-up? Write that distinction in your review notes if it changes the answer you’d picked."},
        ],
      },
      {
        h2: "Study the directions as closely as the content",
        blocks: [
          {"k":"p","t":"Open an official sample item and read only the directions. Say what a complete response would look like. Check whether you need one choice, several selections or a response for each row."},
          {"k":"p","t":"On your first practice attempt, take the time to notice how you record an answer. Check every row before moving on. A blank you didn’t see is a different issue from a concept you didn’t understand."},
        ],
      },
      {
        h2: "Take a case apart after practice",
        blocks: [
          {"k":"p","t":"Use a fictional case from your course materials. Put each update in a separate column. Cover later information and explain what was available when you answered the first question."},
          {"k":"p","t":"When you check the rationale, mark the first place where your reasoning changed. If the explanation still feels unclear, ask an instructor to walk through that item with you. Write a fresh practice question based on the concept afterward."},
        ],
      },
      {
        h2: "A way to use the explanation twice",
        blocks: [
          {"k":"p","t":"Read the explanation after checking your answer. Put it away and write a short reason for ruling out the option you found most tempting. Open the explanation again. Did you use the same information, or did you supply a detail that wasn’t in the case?"},
          {"k":"p","t":"The next day, try a related practice item without your notes. Compare the tasks before you compare your answers. Two questions about the same concept may ask you to do quite different things with the information."},
          {"k":"p","t":"If you and a classmate still disagree, take the wording from an approved sample and your two explanations to your instructor. It gives them a specific point to address."},
        ],
      },
    ],
  },
  {
    slug: "how-to-learn-gre-vocabulary",
    title: "How to learn <em>GRE vocabulary</em>",
    seoTitle: "How to learn GRE vocabulary",
    description: "You know you’ve seen the word. You even remember where it sits on the vocabulary list. Unfortunately the rest of the list didn’t come with it.",
    kicker: "Test Prep",
    datePublished: "2026-10-24",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["GRE vocabulary","how to learn GRE words","GRE verbal prep","GRE vocab list"],
    tools: ["flashcards","ink"],
    related: ["how-to-study-for-the-gre","how-to-study-for-the-sat","how-to-learn-a-language"],
    lede: "You know you’ve seen the word. You even remember where it sits on the vocabulary list. Unfortunately the rest of the list didn’t come with it.",
    takeaways: ["Save a sentence that separates two words you keep confusing."],
    faq: [{"q":"Should I copy the dictionary definition?","a":"Keep it nearby to check accuracy. On the card, write a sentence where choosing the wrong word noticeably changes the meaning."},{"q":"Which words should I keep?","a":"Start with ones you missed in a passage or mixed up twice. Add the sentence that made you hesitate."}],
    sections: [
      {
        h2: "Make the sentence do some work",
        blocks: [
          {"k":"p","t":"Try “The committee was ___ about the proposal, praising the goal while worrying about the cost.” Before looking at any answers, pencil in “torn.” Now you have a reason to consider “ambivalent.”"},
          {"k":"p","t":"Change the ending to “and couldn’t be bothered to read it.” Would the same word fit? Putting “ambivalent” next to “indifferent” can save a lot of fuzzy flashcard reviews."},
        ],
      },
      {
        h2: "Words in their GRE question formats",
        blocks: [
          {"k":"p","t":"For a completion question, try filling the gap with a rough phrase before reading the choices. For sentence equivalence, read the completed sentence with each of your two picks. Do both versions make roughly the same point?"},
        ],
      },
      {
        h2: "Use the clues around a word",
        blocks: [
          {"k":"p","t":"Write the sentence where you found the word on one side. Put the meaning it has in that sentence on the other. If it’s a word you’ve seen with a different meaning, save both sentences."},
          {"k":"cards","items":[{"f":"ephemeral","r":"lasting a very short time — \"The beauty of cherry blossoms is ephemeral.\""},{"f":"obfuscate","r":"to make unclear or confusing — \"The report obfuscates the real problem with jargon.\""},{"f":"lucid","r":"clear and easy to understand — \"She gave a lucid explanation of the theory.\""},{"f":"pragmatic","r":"dealing with things sensibly — \"Take a pragmatic approach: ship the fix, refine later.\""},{"f":"ambivalent","r":"having mixed feelings — \"He felt ambivalent about the promotion's travel.\""},{"f":"reticent","r":"reluctant to speak — \"The witness was reticent, answering only what was asked.\""}]},
        ],
      },
      {
        h2: "A short daily review",
        blocks: [
          {"k":"p","t":"Use the few minutes before class to answer yesterday’s cards. Later in the day, write one new sentence using the word that gave you trouble. Try it on a friend and ask what they thought the sentence meant."},
        ],
      },
      {
        h2: "When the list gets too long",
        blocks: [
          {"k":"p","t":"If every card is starting to look familiar, shuffle the order and remove the first-letter hints. Pause new words for a couple of days if you’re rushing through the old ones."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-physics",
    title: "How to study <em>physics</em>",
    seoTitle: "How to study physics",
    description: "It’s surprisingly easy to write zero in the wrong box when a physics question says “at the highest point.” A three-frame sketch can catch that.",
    kicker: "Subject Guides",
    datePublished: "2026-10-26",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study physics","physics study tips","physics problems","physics concepts"],
    tools: ["proof","margin"],
    related: ["how-to-study-math","how-to-study-engineering","how-to-study-science"],
    lede: "It’s surprisingly easy to write zero in the wrong box when a physics question says “at the highest point.” A three-frame sketch can catch that.",
    takeaways: ["Draw separate arrows for velocity and acceleration."],
    faq: [{"q":"What if I picked down as positive?","a":"That’s fine. Check every signed quantity against that choice, including the initial velocity."},{"q":"How do I practice without doing the same calculation again?","a":"Change the initial speed and predict whether the height doubles, halves or changes some other way. Then run the numbers."}],
    sections: [
      {
        h2: "Freeze the picture at the top",
        blocks: [
          {"k":"p","t":"Draw a ball on the way up, at its highest point and on the way down. Add velocity arrows in one color and acceleration arrows in another. Ignore air resistance for this sketch."},
          {"k":"p","t":"If the middle frame has no arrows at all, ask what makes the ball start coming down. Its velocity briefly reaches zero. Gravity is still acting. Go back to the equation with that distinction in mind."},
        ],
      },
      {
        h2: "Starting a new problem",
        blocks: [
          {"k":"p","t":"Before you reach for a formula, pick the object you’re tracking. Sketch the beginning and end of the motion. Give yourself a direction for positive values and put it on the page."},
        ],
      },
      {
        h2: "Choosing an equation",
        blocks: [
          {"k":"p","t":"If time never appears in the question, try looking for a relation between the other quantities first. Check whether the assumptions behind it apply. A constant-acceleration equation needs a reason to treat acceleration as constant."},
          {"k":"deflist","items":[{"t":"Read carefully","d":"Identify what’s given and what’s asked."},{"t":"Draw a diagram","d":"Visualize the situation before solving."},{"t":"List equations","d":"Choose the right physics principles."},{"t":"Solve step by step","d":"Show your work, check units."},{"t":"Sanity-check","d":"Does the answer make physical sense?"}]},
        ],
      },
      {
        h2: "Calculating the height of the throw",
        blocks: [
          {"k":"p","t":"Throw a ball straight up at 20 m/s. How far above the release point does it rise? Ignore air resistance and use an upward positive axis. The initial speed and the velocity at the top are enough to get started."},
          {"k":"steps","items":["What is given? Initial velocity 20 m/s upward, final velocity 0 at the top, acceleration −9.8 m/s².","What is asked? Maximum height. A distance, so the kinematics equation with v² is the tool.","Pick the equation: v² = u² + 2as, solve for s.","Solve: 0 = 400 + 2(−9.8)s, so s = 400/19.6 ≈ 20.4 m."]},
        ],
      },
      {
        h2: "Check your answer against the sketch",
        blocks: [
          {"k":"p","t":"Try an extreme case. If you release the ball with no upward speed at all, your expression for the extra height should give zero. This catches some errors even when you don’t have a key."},
          {"k":"mistakes","items":[{"bad":"A negative answer for speed","good":"Check whether you calculated a signed velocity."},{"bad":"The object seems to stop accelerating at the top","good":"Redraw the acceleration arrow just before and just after that instant."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-chemistry",
    title: "How to study <em>chemistry</em>",
    seoTitle: "How to study chemistry",
    description: "Before you type anything into the calculator, take a guess at the unit your chemistry answer should have. It’s an easy check to skip when the numbers look familiar.",
    kicker: "Subject Guides",
    datePublished: "2026-10-27",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study chemistry","chemistry study tips","chemistry problems","chemistry concepts"],
    tools: ["proof","flashcards"],
    related: ["how-to-study-science","how-to-study-math","how-to-study-engineering"],
    lede: "Before you type anything into the calculator, take a guess at the unit your chemistry answer should have. It’s an easy check to skip when the numbers look familiar.",
    takeaways: ["Use the unit you want at the end to orient each conversion factor."],
    faq: [{"q":"Why do I keep missing points for rounding?","a":"Keep the extra digits in intermediate steps and check the course rules for significant figures when you report the answer."},{"q":"What if I can follow the solution but can’t start?","a":"Write the given quantity at the left of the page and the requested unit at the right. Ask which conversion connects them."}],
    sections: [
      {
        h2: "Leave the units in until the end",
        blocks: [
          {"k":"p","t":"Say you’ve got 18 grams of water and you’re using a rounded molar mass of 18 grams per mole. Write the conversion as 1 mole over 18 grams. Cross out grams on the page."},
          {"k":"p","t":"You’re left with about one mole. If your line gives you grams squared per mole, flip the conversion factor. The calculator would have been perfectly happy to multiply those numbers."},
        ],
      },
      {
        h2: "A chemistry problem on paper",
        blocks: [
          {"k":"p","t":"Start with a balanced equation if the question involves a reaction. Circle what you’ve been given and underline the substance the question asks about. Similar names can hide a change from one substance to another."},
          {"k":"steps","items":["Write the given mass beside the correct formula.","Convert it to moles. Use the balanced equation to find the mole ratio.","Convert the amount of product into the requested units and check the rounding."]},
        ],
      },
      {
        h2: "Recognizing the kind of calculation",
        blocks: [
          {"k":"p","t":"Keep one worked example of each kind of calculation. Cover the heading and ask which clue tells you where to begin. For a concentration question, check whether the volume belongs to the whole solution or just the solvent."},
          {"k":"deflist","items":[{"t":"Stoichiometry","d":"Mole-to-mole conversions: the foundation of everything."},{"t":"Balancing equations","d":"Atoms must balance on both sides."},{"t":"Molarity","d":"Moles per liter: the workhorse of solution chemistry."},{"t":"Equilibrium","d":"Reactions that go both ways: know the equilibrium constant."},{"t":"Acids and bases","d":"PH, pOH, titrations: know the definitions cold."}]},
        ],
      },
      {
        h2: "Another conversion to try",
        blocks: [
          {"k":"p","t":"Try a second example with carbon dioxide. Using a rounded molar mass of 44 grams per mole, how many moles are in 11 grams? The sample weighs a quarter as much as one mole. Dividing 11 grams by 44 grams per mole gives 0.25 mole, which agrees with that estimate."},
        ],
      },
      {
        h2: "Where the units go wrong",
        blocks: [
          {"k":"p","t":"Write out the conversion from milliliters to liters at least once on the page. If your answer is off by a factor of a thousand, that’s a good line to revisit."},
          {"k":"mistakes","items":[{"bad":"Grams cancel but the substance changes","good":"Write the chemical formula beside each quantity."},{"bad":"A coefficient appears in the molar mass","good":"Calculate the mass of one mole before using the reaction ratio."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-biology",
    title: "How to study <em>biology</em>",
    seoTitle: "How to study biology",
    description: "You can spend an entire evening coloring a biology diagram and still have no idea why the arrows point that way. Try a rough pencil version first.",
    kicker: "Subject Guides",
    datePublished: "2026-10-29",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study biology","biology study tips","biology systems","biology memorization"],
    tools: ["margin","flashcards"],
    related: ["how-to-study-science","how-to-study-chemistry","how-to-study-for-nursing-school"],
    lede: "You can spend an entire evening coloring a biology diagram and still have no idea why the arrows point that way. Try a rough pencil version first.",
    takeaways: ["Write down what each arrow represents before memorizing a diagram."],
    faq: [{"q":"How much detail belongs on a first sketch?","a":"Keep enough to explain the relationship the question asks about. Add names and exceptions on a second pass in another color."},{"q":"Can I use flashcards for a whole process?","a":"Ask what comes immediately before and after a step. Redraw the complete process separately so you can see how those steps fit."}],
    sections: [
      {
        h2: "Give the arrows names",
        blocks: [
          {"k":"p","t":"Sketch a food web from your notes. Pick one arrow and say exactly what travels in that direction. Now check the legend. You might have drawn who eats whom while the diagram shows energy moving to the consumer."},
          {"k":"p","t":"Cover one species and explain what you’d expect to change first. Then find a second possible effect and say what you had to assume to predict it."},
        ],
      },
      {
        h2: "Sketch the connections first",
        blocks: [
          {"k":"p","t":"Read the diagram once and put it away. Draw the parts you remember, then use a different color for the connections you needed to check. Try explaining one connection without saying “and then it goes here.”"},
        ],
      },
      {
        h2: "What changes across topics",
        blocks: [
          {"k":"p","t":"For a cell diagram, track what crosses a boundary. For an ecosystem, follow energy from one organism to another. Keep the question small enough to answer with a single sketch."},
          {"k":"deflist","items":[{"t":"Cells","d":"The basic unit of life: understand structure and function."},{"t":"Genetics","d":"DNA, genes, inheritance: know how traits pass down."},{"t":"Evolution","d":"Natural selection, speciation, adaptation: know the mechanisms."},{"t":"Physiology","d":"How organisms function: know the systems (circulatory, respiratory, etc.)."},{"t":"Ecology","d":"How organisms interact: know the relationships and flows."}]},
        ],
      },
      {
        h2: "A recall exercise you can try",
        blocks: [
          {"k":"p","t":"Start with the name of a process from class. Draw a box around it and add inputs on the left and outputs on the right. Compare with your notes. Now open the box and sketch the stage you found hardest to explain."},
        ],
      },
      {
        h2: "Checking the story behind the diagram",
        blocks: [
          {"k":"p","t":"Check the scale of your explanation. It’s easy to start a sentence about one cell and end it talking about a whole organism. Add the missing link if your reader has to guess how you got there."},
          {"k":"mistakes","items":[{"bad":"A diagram shows two processes with the same arrow","good":"Give each connection a verb and check the legend."},{"bad":"The answer jumps straight from a cell to an organ","good":"Explain what changes in the tissue between those two steps."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-mcat-cars",
    title: "How to study for the <em>MCAT CARS</em>",
    seoTitle: "How to study for the MCAT CARS",
    description: "A CARS passage can spend two paragraphs explaining an idea and one quiet sentence disagreeing with it. That sentence is very easy to miss.",
    kicker: "Test Prep",
    datePublished: "2026-10-30",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["MCAT CARS","how to study for CARS","MCAT reading comprehension","CARS strategy"],
    tools: ["timer","ink"],
    related: ["how-to-study-for-the-mcat","how-to-study-literature","how-to-use-practice-tests"],
    lede: "A CARS passage can spend two paragraphs explaining an idea and one quiet sentence disagreeing with it. That sentence is very easy to miss.",
    takeaways: ["Keep the narrator’s position separate from quoted viewpoints."],
    faq: [{"q":"What if I know the author is wrong?","a":"For a CARS question, answer from the passage. Save the disagreement for after the timed set."},{"q":"Should I read faster if I’m behind?","a":"Check where the time went first. If you keep hunting for the same paragraph, a few useful notes during the first read might save time."}],
    sections: [
      {
        h2: "Whose opinion did you just underline?",
        blocks: [
          {"k":"p","t":"Mark the moment the writer starts describing a critic’s view. Put a second mark where the writer responds. Summarize the two views separately before going anywhere near the answer choices."},
          {"k":"p","t":"Now take the answer that fooled you. If it’s true of the critic but the question asks what the author believes, you’ve found a reading habit worth practicing on a fresh passage."},
        ],
      },
      {
        h2: "Draw a line through the extra claim",
        blocks: [
          {"k":"p","t":"Suppose the passage argues that museums should offer free admission on Sundays so more families can visit. One option says the writer wants to abolish admission fees altogether. Underline “altogether.” Where does the passage go that far?"},
          {"k":"p","t":"Write a version the author could defend. If the only change you made was to add “on Sundays,” keep an eye on the scope of the other answers you missed."},
        ],
      },
      {
        h2: "A passage you didn’t enjoy",
        blocks: [
          {"k":"p","t":"Pick an unfamiliar subject and give each paragraph a short note about its purpose. Try “sets up puzzle,” “offers explanation” or “raises a problem.” Skip the proper names for now."},
          {"k":"p","t":"Cover the text and summarize the argument using those notes. When you reopen it, look for the sentence that would force you to change your summary. That’s often a better place to slow down next time than the opening paragraph."},
        ],
      },
      {
        h2: "Review a change of mind",
        blocks: [
          {"k":"p","t":"On a practice passage, keep track of one choice you crossed out and came back to. After the set, copy the phrase that made you switch. Was it something in the text, or did the answer just start sounding familiar?"},
          {"k":"p","t":"Try defending both choices using a short piece of the passage. If both seem possible, change the question slightly. Would one be a better answer if you were asked about a single paragraph instead of the whole argument?"},
          {"k":"p","t":"When you read the official explanation, compare its evidence with yours. If you both picked the same sentence, spend your time on how you interpreted it. Reading the whole passage again may miss the point where your reasoning split."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-statistics",
    title: "How to study <em>statistics</em>",
    seoTitle: "How to study statistics",
    description: "The arithmetic on a statistics problem can be flawless and the last sentence can still cost you points. Check who that sentence is about.",
    kicker: "Subject Guides",
    datePublished: "2026-11-01",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study statistics","statistics study tips","statistics problems","statistics concepts"],
    tools: ["proof","flashcards"],
    related: ["how-to-study-math","how-to-study-economics","how-to-study-science"],
    lede: "The arithmetic on a statistics problem can be flawless and the last sentence can still cost you points. Check who that sentence is about.",
    takeaways: ["Name the group your data describes in the final sentence."],
    faq: [{"q":"When should I start worrying about sampling?","a":"Before you calculate anything. Write down who could have made it into the sample and how they were chosen."},{"q":"What belongs next to a formula in my notes?","a":"Add the sort of data it takes, the assumptions you need to check and a sentence explaining what the result means."}],
    sections: [
      {
        h2: "Translate your answer back into the survey",
        blocks: [
          {"k":"p","t":"Suppose 40 of 100 students in the library say they commute. Write “40% of the students we asked in the library commute.” Now try replacing “students we asked in the library” with “students at our university.”"},
          {"k":"p","t":"That’s a much bigger claim. Who was missing when you handed out the survey? Someone on the last bus home might have had a different answer."},
        ],
      },
      {
        h2: "Start with the question the data can answer",
        blocks: [
          {"k":"p","t":"Before computing a mean, look at a plot or a sorted list. If a few values are much larger than the rest, calculate the median too. Explain why you’d report one or both for this particular group."},
        ],
      },
      {
        h2: "Choosing a method",
        blocks: [
          {"k":"p","t":"Write down the outcome, how it was measured and whether you’re comparing the same people twice or two separate groups. Match those details to the assumptions in the course examples."},
        ],
      },
      {
        h2: "Putting a result into words",
        blocks: [
          {"k":"p","t":"Suppose the median commute in a sample is 25 minutes. At least half the reported commutes were 25 minutes or less, and at least half were 25 minutes or more. Several students could have reported exactly 25. You still don’t know the longest trip or the average travel time."},
        ],
      },
      {
        h2: "Common interpretation errors",
        blocks: [
          {"k":"p","t":"Read the final sentence twice. Look for a claim about cause that goes beyond the design, or a claim about everyone when you only measured a small group."},
          {"k":"mistakes","items":[{"bad":"A result is described as large because the p-value is small","good":"Look at the estimated difference in the original units."},{"bad":"The conclusion mentions everyone on campus","good":"Compare the students you reached with the population you want to describe."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-acc",
    title: "How to study for an <em>accounting exam</em>",
    seoTitle: "How to study for an accounting exam",
    description: "The debits and credits balance. Unfortunately the revenue is in the wrong month. A two-date sketch can save you a long hunt through an accounting worksheet.",
    kicker: "Test Prep",
    datePublished: "2026-11-03",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["accounting exam prep","accounting study guide","accrual accounting"],
    tools: ["proof","flashcards"],
    related: ["how-to-study-for-the-bar-exam","how-to-study-economics","how-to-study-for-the-fe-exam"],
    lede: "The debits and credits balance. Unfortunately the revenue is in the wrong month. A two-date sketch can save you a long hunt through an accounting worksheet.",
    takeaways: ["Put the transaction date and the date revenue is earned side by side."],
    faq: [{"q":"Is this for a particular ACC exam?","a":"This guide covers accounting coursework. Use your course outline to choose the standards and question types you’ll be assessed on."},{"q":"How do I practice adjusting entries?","a":"Draw the period boundary. Label what has been earned, used or paid by that date, then compare it with what’s already on the books."}],
    sections: [
      {
        h2: "Follow the money across two dates",
        blocks: [
          {"k":"p","t":"A customer pays in April for a service you’ll provide in May. In an accrual accounting exercise, draw a line between those dates. What does the business still owe the customer at the end of April?"},
          {"k":"p","t":"When cash comes in, record the obligation as unearned revenue. After the work is complete, reduce that liability and recognize the revenue. Check that you haven’t counted the cash twice."},
        ],
      },
      {
        h2: "Read the entry in plain English",
        blocks: [
          {"k":"p","t":"Pick a transaction from the homework. Before opening your chart of accounts, write what the business received and what it gave or promised in exchange. Keep the business’s point of view throughout."},
          {"k":"p","t":"For a purchase on credit, ask whether cash changed hands yet. Cover the account names in your solution and try to reconstruct the story from the entry. If the story sounds like a cash purchase, check your credit again."},
        ],
      },
      {
        h2: "Why a balanced trial balance can still be wrong",
        blocks: [
          {"k":"p","t":"Write an entry for the right amount in the wrong expense account. Total debits still equal total credits. This is why checking the totals alone won’t tell you whether a report is useful."},
          {"k":"p","t":"Compare the date, amount and description on the original document with what you recorded. Then follow the entry through to the statement. Mark the first place where the meaning changed."},
        ],
      },
      {
        h2: "Try a month-end worksheet",
        blocks: [
          {"k":"p","t":"Take the April example and put $600 on the invoice. Make three columns for cash, unearned revenue and service revenue. Assume the business starts with zero in each account and has no other transactions."},
          {"k":"p","t":"After the April payment, cash is $600 and the business owes $600 worth of work. In May, after it finishes the service, cash is still $600. Unearned revenue falls to zero and service revenue for May is $600."},
          {"k":"p","t":"Now try a version where only half the work is done in May and the rest in June, with revenue earned evenly as work is completed. Which columns change each month? Check that the total revenue over the three months still comes to $600."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-cpa",
    title: "How to study for the <em>CPA</em>",
    seoTitle: "How to study for the CPA",
    description: "With five exhibits open it’s easy to forget where a number came from. The hardest part of checking your CPA practice answer might be retracing your own work.",
    kicker: "Test Prep",
    datePublished: "2026-11-04",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the CPA","CPA exam prep","CPA study plan","CPA certification"],
    tools: ["timer","proof"],
    related: ["how-to-study-for-the-acc","how-to-study-for-the-bar-exam","how-to-study-economics"],
    lede: "With five exhibits open it’s easy to forget where a number came from. The hardest part of checking your CPA practice answer might be retracing your own work.",
    takeaways: ["Practice tracing a reported figure back to its supporting document."],
    faq: [{"q":"Should I wait until I’ve finished the lectures to try simulations?","a":"Try a short task as soon as you recognize the topic. You’ll find out quickly which parts of the lecture you need again."},{"q":"Can I study from a friend’s old review course?","a":"Check its coverage and applicable dates against current official materials first. Be especially careful with questions that rely on changing rules."}],
    sections: [
      {
        h2: "Keep a trail through the exhibits",
        blocks: [
          {"k":"p","t":"During a CPA practice simulation, jot a short source beside every figure you enter. “Invoice 3, net of return” will mean more in twenty minutes than another unlabeled number."},
          {"k":"p","t":"When your total disagrees with the solution, trace a single entry back through the documents. Did you use the invoice date, the payment date or the reporting date? Check which one the task called for."},
        ],
      },
      {
        h2: "Use the blueprint as a checklist",
        blocks: [
          {"k":"p","t":"Open the current exam blueprint for the section you’ve scheduled. Pick a task you recognize and underline its verb. If it asks you to prepare a schedule, see how far you get starting from a blank sheet."},
          {"k":"p","t":"Keep a separate list of tasks you can recognize in multiple choice but can’t yet complete on your own. Choose one for the next longer session when you have space to lay out the exhibits."},
        ],
      },
      {
        h2: "Make a small change to the facts",
        blocks: [
          {"k":"p","t":"Go back to a missed question and move one date across the reporting boundary. Decide which part of your reasoning changes before looking at the answers. Use the rules in your current course materials to check."},
          {"k":"p","t":"Keep the two versions together. If you’re still mixing them up, take the pair to a tutor. It’s much easier to explain where you’re stuck when the two examples differ in just one place."},
        ],
      },
      {
        h2: "Practice handing a worksheet to someone else",
        blocks: [
          {"k":"p","t":"Take a completed practice schedule and hide the solution. Ask a classmate to choose a subtotal at random. Explain the starting balance, which entries changed it and where each amount came from without recalculating everything."},
          {"k":"p","t":"If you get stuck, add a brief note to the worksheet. “Excluded because it belongs to next month” is more useful than another check mark. Include the supporting date so the note makes sense when you reopen it."},
          {"k":"p","t":"Try the exercise alone by putting the schedule away overnight. If you can still trace the subtotal in the morning, the notes are probably doing their job."},
        ],
      },
    ],
  },
  {
    slug: "how-to-write-a-research-paper",
    title: "How to write a <em>research paper</em>",
    seoTitle: "How to write a research paper",
    description: "You’ve downloaded twelve papers and called them all some version of “final.” Before you open a thirteenth, try writing the question each of the first twelve could answer.",
    kicker: "Writing",
    datePublished: "2026-11-06",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to write a research paper","research paper guide","academic writing","research paper structure"],
    tools: ["ink","proof"],
    related: ["write-faster-on-exams","how-to-study-literature","how-to-run-a-study-group"],
    lede: "You’ve downloaded twelve papers and called them all some version of “final.” Before you open a thirteenth, try writing the question each of the first twelve could answer.",
    takeaways: ["Save page numbers when you take notes, including for paraphrases."],
    faq: [{"q":"Can I change my thesis halfway through?","a":"Absolutely. Save a copy of the old draft first. Write the new claim at the top and mark which paragraphs still help you defend it."},{"q":"How many sources do I need?","a":"Follow the assignment minimum. Then check your claims. A paragraph with three citations can still leave its main point unsupported."}],
    sections: [
      {
        h2: "Keep the source attached to the sentence",
        blocks: [
          {"k":"p","t":"While you’re drafting, put the author and page right beside the claim, even if the citation looks ugly. Mark exact quotations immediately. Otherwise you’ll be searching three PDFs for a phrase at midnight."},
          {"k":"p","t":"Before submitting, read each paragraph with the source open. Does the article say the policy caused a change, or that the two happened around the same time? Change the verb if the evidence is narrower."},
        ],
      },
      {
        h2: "Narrowing a research question",
        blocks: [
          {"k":"p","t":"“Campus housing” could fill a bookshelf. “How did the opening of a new residence hall affect the bus routes students used?” gives you a chance to decide which records you’d need. Check whether those records are available before settling on the question."},
        ],
      },
      {
        h2: "Reading and taking useful notes",
        blocks: [
          {"k":"p","t":"For each source, jot down the question the author asked and the evidence they used. If your paper needs a comparison across years and the source covers one semester, write that limitation beside the citation."},
          {"k":"flow","items":[{"t":"Ask a question","d":"specific enough to answer, broad enough to research"},{"t":"Find sources","d":"peer-reviewed articles, books, credible websites"},{"t":"Take notes","d":"summarize each source's argument and evidence"},{"t":"Build an argument","d":"connect the sources into a thesis"},{"t":"Write and revise","d":"the draft is never the final product"}]},
        ],
      },
      {
        h2: "Revising a thesis as the evidence changes",
        blocks: [
          {"k":"p","t":"Say your first draft argues that a new bus route increased library visits. The library records show more evening visits, but opening hours changed that term too. Narrow the claim to the pattern you can document and make the competing explanation part of the discussion."},
        ],
      },
      {
        h2: "Ordering your paragraphs",
        blocks: [
          {"k":"p","t":"Write a one-line summary of each paragraph on a separate page. Read those lines in order. Move background information ahead of the first paragraph that depends on it and combine paragraphs that keep proving the same point."},
          {"k":"deflist","items":[{"t":"Introduction","d":"The question, the context, and the thesis."},{"t":"Literature review","d":"What’s already known: the gap your paper fills."},{"t":"Methodology","d":"How you found your sources and built your argument."},{"t":"Results/Analysis","d":"The evidence and what it means."},{"t":"Discussion","d":"The implications, the limitations, the future research."}]},
        ],
      },
      {
        h2: "What to check before submitting",
        blocks: [
          {"k":"p","t":"Check that every in-text citation has a matching reference. Open the submitted file once after exporting it. A table that fit in your editor can spill off the page in a PDF."},
          {"k":"mistakes","items":[{"bad":"Two paragraphs in a row summarize different authors","good":"Add a sentence about where they agree or why their findings differ."},{"bad":"The bibliography includes a source you dropped","good":"Check the assignment’s rules for works consulted and works cited."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-clep",
    title: "How to study for the <em>CLEP</em>",
    seoTitle: "How to study for the CLEP",
    description: "There’s a difference between earning three credits and getting out of the class you were hoping to skip. Check that detail before paying for CLEP prep.",
    kicker: "Test Prep",
    datePublished: "2026-11-07",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the CLEP","CLEP prep","CLEP exam guide","credit by exam"],
    tools: ["timer","flashcards"],
    related: ["how-to-use-practice-tests","how-to-ace-multiple-choice-tests","how-to-study-for-the-sat"],
    lede: "There’s a difference between earning three credits and getting out of the class you were hoping to skip. Check that detail before paying for CLEP prep.",
    takeaways: ["Confirm which requirement the exam would satisfy at your school."],
    faq: [{"q":"What if two colleges give different answers?","a":"Use the policy of the school awarding your degree. If you’re planning to transfer, ask the destination school too."},{"q":"Should I buy a full textbook?","a":"Check the library first. If you’re missing just a couple of units, a borrowed introductory text and official practice materials may cover the gap."}],
    sections: [
      {
        h2: "Ask what the credit will count toward",
        blocks: [
          {"k":"p","t":"Email the office that evaluates transfer or exam credit. Include your degree program, the exact CLEP exam name and the requirement you hope to meet. Ask what score they require for your catalog year."},
          {"k":"p","t":"If the reply says “elective credit,” check your degree audit. You may already have all the electives you need. It’s worth finding that out before your first practice test."},
        ],
      },
      {
        h2: "Check how much of the course you remember",
        blocks: [
          {"k":"p","t":"Pull up the outline for the particular subject you’ve chosen. Mark topics you’ve studied in a class, ones you’ve only heard mentioned and ones you’ve never seen. Attempt a few questions from each group."},
          {"k":"p","t":"A familiar chapter title can be misleading. If you’ve studied the topic but can’t answer the sample question, compare what the question asks with what your earlier class covered."},
        ],
      },
      {
        h2: "Study one missing unit",
        blocks: [
          {"k":"p","t":"Suppose you remember the branches of government but mix up their powers. Draw a table with a row for each branch and add one example of an action it can take. Check the details against your textbook."},
          {"k":"p","t":"Close the book and try a question that describes the action without naming the branch. Then reverse the exercise. Give the name of the branch and explain which action fits and why."},
        ],
      },
      {
        h2: "Turn the course outline into a short mock test",
        blocks: [
          {"k":"p","t":"Choose a topic you know well and one you’ve barely touched. Use the published sample questions to see whether you’ll need to recognize terms, apply a rule or interpret a passage. Pick a small set with a similar mix of tasks."},
          {"k":"p","t":"Set a time limit based on the instructions for that subject. When time is up, finish the remaining items in a different color. Separate errors on familiar material from questions you didn’t get to."},
          {"k":"p","t":"Use a different set next time. If the weak unit is improving but you’re still running out of time on the familiar one, practice that part on its own before adding another chapter."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-anatomy",
    title: "How to study <em>anatomy</em>",
    seoTitle: "How to study anatomy",
    description: "The muscle was obvious on the color-coded atlas page. On the lab model everything is the same shade of beige.",
    kicker: "Subject Guides",
    datePublished: "2026-11-09",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study anatomy","anatomy study tips","anatomy systems","anatomy memorization"],
    tools: ["margin","flashcards"],
    related: ["how-to-study-for-nursing-school","how-to-study-biology","how-to-study-science"],
    lede: "The muscle was obvious on the color-coded atlas page. On the lab model everything is the same shade of beige.",
    takeaways: ["Find a landmark you can recognize from more than one angle."],
    faq: [{"q":"How do I practice for stations without a lab partner?","a":"Use unlabeled course images. Shuffle the order and make yourself name the structure and one neighbor before revealing the labels."},{"q":"Should I draw even if I’m terrible at it?","a":"Stick figures and rough outlines work. Aim to put neighboring structures in the right places and label the view."}],
    sections: [
      {
        h2: "Turn the picture around",
        blocks: [
          {"k":"p","t":"Cover the labels on an arm diagram and find the thumb side. Now use a second picture with the arm rotated. Locate the radius using the same landmark before checking the key."},
          {"k":"p","t":"If you instantly reach for the left edge of the page, your first diagram may have taught you a location on paper. Practice with a model or a different view from the atlas."},
        ],
      },
      {
        h2: "A short lab review",
        blocks: [
          {"k":"p","t":"Choose a region from today’s lab. Point to the largest landmark you recognize, then describe the structure beside it. Turn the model and repeat without using left or right on the page as your only clue."},
        ],
      },
      {
        h2: "Different ways to study each system",
        blocks: [
          {"k":"p","t":"For bones, trace the edges and joints. For a muscle, follow its course between attachments. For a vessel, point out where it goes next. Check the terms against the atlas your course uses."},
          {"k":"deflist","items":[{"t":"Skeletal","d":"Bones, joints, articulations: know the major bones and their functions."},{"t":"Muscular","d":"Muscle groups, actions, innervations: know the major muscles."},{"t":"Nervous","d":"Brain, spinal cord, nerves: know the major structures and pathways."},{"t":"Cardiovascular","d":"Heart, vessels, blood: know the circulation and the heart’s chambers."},{"t":"Respiratory","d":"Lungs, airways, gas exchange: know the anatomy and the mechanics."}]},
        ],
      },
      {
        h2: "Practicing with a blank diagram",
        blocks: [
          {"k":"p","t":"Draw a rough outline of the heart and label the chambers from memory. Add a mark for the viewer’s position. Compare the sketch with a diagram from another angle and trace where the same chambers appear. Correct the original drawing in a second color."},
        ],
      },
      {
        h2: "When labels start to look alike",
        blocks: [
          {"k":"p","t":"Before a practical, ask someone to point near the edge of a structure instead of the middle. Check whether the pin is asking for the whole structure or a particular feature."},
          {"k":"mistakes","items":[{"bad":"Left and right keep switching","good":"Mark the subject’s left before labeling an anterior view."},{"bad":"Two structures have similar names","good":"Say the full name while pointing to its nearest landmark."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-cfa",
    title: "How to study for the <em>CFA</em>",
    seoTitle: "How to study for the CFA",
    description: "A calculator can give you a beautifully precise answer for the wrong number of periods. Spend a few seconds on the timeline before you start keying things in.",
    kicker: "Test Prep",
    datePublished: "2026-11-10",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the CFA","CFA exam prep","CFA study plan","CFA certification"],
    tools: ["timer","proof"],
    related: ["how-to-study-for-the-cpa","how-to-study-for-the-acc","how-to-study-economics"],
    lede: "A calculator can give you a beautifully precise answer for the wrong number of periods. Spend a few seconds on the timeline before you start keying things in.",
    takeaways: ["Match the rate to the length of each period."],
    faq: [{"q":"Should I keep a formula sheet while practicing?","a":"Use it to check a first attempt, then put it away for a fresh question. Add a short note about when each formula applies."},{"q":"How should I review a case with several questions?","a":"Check whether one early misunderstanding affected several answers. Correct the shared assumption and attempt the later parts again."}],
    sections: [
      {
        h2: "Write the period above the rate",
        blocks: [
          {"k":"p","t":"On a CFA practice problem, put the cash flows on a timeline and label the gaps in months or years. Now check whether the rate you’ve written belongs to one gap or the entire year."},
          {"k":"p","t":"Before changing a calculator setting, predict whether the result should rise or fall if the discount rate increases. Check that prediction against a single positive future cash flow first."},
        ],
      },
      {
        h2: "Keep your calculator settings in the notes",
        blocks: [
          {"k":"p","t":"On the next quantitative set, write down the inputs for a problem you missed. Include anything the calculator carries between problems. Clear the old entries and try it again from scratch."},
          {"k":"p","t":"If you get a different result, repeat the pair of problems in the original order. You’ll learn more from reproducing the error than from copying the answer key’s keystrokes."},
        ],
      },
      {
        h2: "Slow down for the ethics examples",
        blocks: [
          {"k":"p","t":"Take a case from the current curriculum. Make a column for what each person knew and another for when they learned it. Leave gaps where the case doesn’t say."},
          {"k":"p","t":"Compare the explanation with your table. Underline the fact the explanation relies on and look up the relevant passage in the assigned standards. Change that fact in your notes and ask what you’d have to reconsider."},
        ],
      },
      {
        h2: "A second look at a missed calculation",
        blocks: [
          {"k":"p","t":"Copy just the inputs onto an index card. On the back, put the time unit, what the result represents and a rough range you’d expect. Leave the exact number off for now."},
          {"k":"p","t":"Come back a few days later and set up the problem without using your earlier keystrokes. Compare the result with the range before checking the solution. If the answer is plausible but wrong, check whether you solved for the value on the wrong date."},
          {"k":"p","t":"Next, move the first payment forward one period and sketch the new timeline. Explain which part of your setup changes. That’s a more revealing check than repeating the original problem until the keys feel familiar."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-pmp",
    title: "How to study for the <em>PMP</em>",
    seoTitle: "How to study for the PMP",
    description: "Two PMP answers can sound like things you’d do in the same meeting. The question may be asking which one belongs at the beginning.",
    kicker: "Test Prep",
    datePublished: "2026-11-12",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the PMP","PMP exam prep","PMP study plan","project management certification"],
    tools: ["timer","proof"],
    related: ["how-to-study-for-the-cpa","how-to-study-for-the-cfa","how-to-run-a-study-group"],
    lede: "Two PMP answers can sound like things you’d do in the same meeting. The question may be asking which one belongs at the beginning.",
    takeaways: ["Distinguish a request from an approved change in each scenario."],
    faq: [{"q":"What if my workplace handles this differently?","a":"List the assumptions you’re bringing from work. Cross out anything the scenario doesn’t tell you and revisit the remaining choices."},{"q":"Should I make cards for every term?","a":"Keep cards for terms you confuse. Put an example decision on the front and explain where the term fits on the back."}],
    sections: [
      {
        h2: "Read the last word of the question again",
        blocks: [
          {"k":"p","t":"A stakeholder asks for a new feature just before the team finishes. Write down what’s known about the request. Has anyone checked the impact yet? Who has authority to decide?"},
          {"k":"p","t":"An answer about implementing an approved change might be perfectly reasonable later. If the question asks what to do first, explain what would have to happen before that answer makes sense."},
        ],
      },
      {
        h2: "Give the team a voice in the example",
        blocks: [
          {"k":"p","t":"Suppose the team has missed several delivery dates. Before picking a recovery plan, list a few possibilities. Maybe a review queue is growing. Maybe work keeps arriving after the team agrees on a plan."},
          {"k":"p","t":"For each possibility, write the question you’d ask at the next meeting. Compare those questions with the information already in the scenario. Cross off any explanation the prompt rules out."},
        ],
      },
      {
        h2: "Practice switching project settings",
        blocks: [
          {"k":"p","t":"Take a sample question and describe how this team makes decisions. Who sets priorities? How does a change get reviewed? Use the current exam outline and your prep materials to check the terms."},
          {"k":"p","t":"Try the scenario again with a different decision process. Explain which actions can stay the same and which need different approval. This makes it easier to see when you’ve been answering every question as if it happened at your office."},
        ],
      },
      {
        h2: "Sort a set of tempting answers",
        blocks: [
          {"k":"p","t":"Draw a line down the page. On one side, put actions that would help you learn more about the problem. On the other, put decisions you could take once you have enough information. Keep an extra space for things the team has already done."},
          {"k":"p","t":"Reread the prompt and check which actions it explicitly says have happened. If the impact has already been assessed, an answer about starting an assessment might take the team backward."},
          {"k":"p","t":"Ask a study partner to remove one sentence from the scenario. Compare your choices before and after. It’s a useful way to find the precise detail that made one response more reasonable."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-the-usmle",
    title: "How to study for the <em>USMLE</em>",
    seoTitle: "How to study for the USMLE",
    description: "The review screen says “correct,” but you were one click away from choosing something else. That’s a question worth spending another minute on.",
    kicker: "Test Prep",
    datePublished: "2026-11-13",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for the USMLE","USMLE Step 1 prep","USMLE study plan","USMLE practice questions"],
    tools: ["timer","flashcards"],
    related: ["how-to-study-for-the-nclex","how-to-study-for-the-mcat","how-to-study-anatomy"],
    lede: "The review screen says “correct,” but you were one click away from choosing something else. That’s a question worth spending another minute on.",
    takeaways: ["Track the reason behind a changed answer as well as the score."],
    faq: [{"q":"Can I use the same plan for every Step?","a":"Start with sample items and the content outline for the Step you’re taking. Adjust your practice around the tasks you struggle to finish."},{"q":"What belongs in a study group?","a":"Bring a concept you can explain and one question you still have. Use permitted examples and keep patient information and confidential exam material out of the discussion."}],
    sections: [
      {
        h2: "Review the answer you almost chose",
        blocks: [
          {"k":"p","t":"After a USMLE practice block, pick a question where you changed your mind. Write down the phrase that changed it. Read the explanation and see if the writer relied on that detail too."},
          {"k":"p","t":"If you landed on the right answer for an unrelated reason, flag it. Bring the underlying concept to a study partner using a new example from your course materials."},
        ],
      },
      {
        h2: "Turn a long explanation into a short question",
        blocks: [
          {"k":"p","t":"Close the question bank after reading a rationale. Ask yourself what you’d have needed to remember to make the choice without seeing the options. Write a short prompt in your own words about that idea."},
          {"k":"p","t":"If the prompt ends up half a page long, you may be trying to capture the entire case. Narrow it to the distinction you missed and check it against a course reference."},
        ],
      },
      {
        h2: "Plan around a rotation",
        blocks: [
          {"k":"p","t":"Find a small set you can finish and review in the same sitting on a busy day. Leave longer timed blocks for days when you can follow the official practice conditions without checking the clock for your next commitment."},
          {"k":"p","t":"At the end of the week, compare the short sets with the longer ones. If you’re making different errors late in the longer blocks, practice that transition. If it’s the same topic every time, schedule a review with a classmate or instructor."},
        ],
      },
      {
        h2: "Work backward from a familiar diagram",
        blocks: [
          {"k":"p","t":"Choose a figure from the course material that came up in your last practice block. Cover its title and labels. Give yourself a minute to say what the axes or structures represent and what relationship the figure is illustrating."},
          {"k":"p","t":"Uncover the caption. If the figure is familiar but you missed its point, compare it with another representation of the same concept. Explain how a change shown in the diagram would appear in a table or a short written description."},
          {"k":"p","t":"Use a fresh practice item later to check whether you can recognize the idea without that particular picture. If you still need the picture, sketch a simpler version you can reproduce from memory."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-computer-science",
    title: "How to study <em>computer science</em>",
    seoTitle: "How to study computer science",
    description: "Your code works for the sample input. Before you submit, give it the most annoying little example you can think of.",
    kicker: "Subject Guides",
    datePublished: "2026-11-15",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study computer science","CS study tips","computer science exam prep","learn programming"],
    tools: ["timer","ink"],
    related: ["how-to-study-engineering","how-to-study-math","how-to-study-for-finals-week"],
    lede: "Your code works for the sample input. Before you submit, give it the most annoying little example you can think of.",
    takeaways: ["Add a test for the smallest input that exposed the bug."],
    faq: [{"q":"Do I need to type every lecture example?","a":"Pick one that contains a decision you don’t understand. Predict the output, run it and change one input at a time."},{"q":"How do I study for a paper coding exam?","a":"Trace a short program by hand with a column for each variable. Check your trace by running it afterward."}],
    sections: [
      {
        h2: "Make the bug small enough to draw",
        blocks: [
          {"k":"p","t":"A function that’s supposed to return the largest number in a list passes every example in the handout. Try a list containing just −3 and −8. If it returns zero, look at the starting value."},
          {"k":"p","t":"Trace the value after each comparison. Try initializing it from the first element and decide what should happen for an empty list. Keep both examples around the next time you change the function."},
        ],
      },
      {
        h2: "Experiments to run after lecture",
        blocks: [
          {"k":"p","t":"Try a version of the lecture example where the loop runs once, then one where it never runs. Write the expected output in a comment before running either. If you’re surprised, print the changing variable inside the loop and follow it one line at a time."},
          {"k":"steps","items":["Learn one concept. Variables, pointers, recursion, whichever is current.","Code it yourself. Type every example, don’t copy-paste.","Break it deliberately. Change inputs, remove a base case, watch what fails.","Solve problems. Past exams and assignment variants, timed.","Review your bugs. Each debugging session is a lesson in how code fails."]},
        ],
      },
      {
        h2: "How to practice for different CS classes",
        blocks: [
          {"k":"p","t":"Check what the next assignment asks you to produce. A working program, a runtime argument and a diagram of memory use all need different practice."},
          {"k":"table","head":["Course type","What it tests","Best method"],"rows":[["Programming courses","Pattern recognition + implementation","Problem-set reps, timed"],["Theory courses","Proof writing and derivations","Hand-written proofs until automatic"],["Systems courses","How things work","Build small versions yourself"],["Math-heavy courses","Formal reasoning + code","Problem sets with code as verification"]]},
        ],
      },
      {
        h2: "Debugging habits worth changing",
        blocks: [
          {"k":"p","t":"Keep a file of small failing examples and add a sentence about what fixed each one. Search it before you spend another evening chasing an error message you’ve seen before."},
        ],
      },
      {
        h2: "What a small project teaches you",
        blocks: [
          {"k":"p","t":"Build something you can finish in a weekend, like a script that counts the words in your notes. Hand it a blank file and a file with a lot of extra spaces. Ask someone else to run it using only the instructions you wrote. You’ll find out which parts of the setup you’ve taken for granted."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-law-school-exams",
    title: "How to study for <em>law school exams</em>",
    seoTitle: "How to study for law school exams",
    description: "A law school outline can tell you the rule in ten seconds. Figuring out why the professor bothered to mention that last email takes longer.",
    kicker: "Test Prep",
    datePublished: "2026-11-17",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for law school exams","law school exam prep","IRAC method","law school outline"],
    tools: ["timer","ink"],
    related: ["how-to-study-for-the-bar-exam","how-to-write-a-research-paper","how-to-study-for-finals-week"],
    lede: "A law school outline can tell you the rule in ten seconds. Figuring out why the professor bothered to mention that last email takes longer.",
    takeaways: ["Keep the strongest counterargument beside your preferred conclusion."],
    faq: [{"q":"Should I bring a long outline to an open-book exam?","a":"If allowed, keep it as a reference. Practice with a short index first so you know where to find the exception you need."},{"q":"What if the professor doesn’t provide sample answers?","a":"Compare outlines with a classmate after writing independently. Bring one disagreement about a fact or rule to office hours."}],
    sections: [
      {
        h2: "Give the other side a paragraph",
        blocks: [
          {"k":"p","t":"Pick the fact that makes your conclusion least comfortable. In a contracts hypothetical, maybe somebody started work before the last email arrived. What argument would the other side build around that timing?"},
          {"k":"p","t":"Write that paragraph before checking the model answer. Then compare which facts both of you used. Add the missing question to your outline where you’d look for it under pressure."},
        ],
      },
      {
        h2: "Match your practice to the exam",
        blocks: [
          {"k":"p","t":"Find a past paper from your instructor if one is available. Check what you’ll have access to, how much time you’ll have and whether the questions are weighted equally. Practice one answer in that format before you finish your outline."},
          {"k":"table","head":["Exam type","What it tests","Best prep"],"rows":[["Issue-spotting","Find every issue in a fact pattern","Hypos + past exams, timed"],["Policy essay","Argue a position with cases","Thesis practice + counterarguments"],["Closed-book doctrinal","Rule recall + application","Outlines + flashcard drills"],["Take-home","Depth + polish","Draft early, revise ruthlessly"]]},
        ],
      },
      {
        h2: "Using IRAC on one issue",
        blocks: [
          {"k":"p","t":"Try the issue, rule, application and conclusion structure on a single disputed point. Give the application enough space to explain why each side would care about the facts you picked."},
          {"k":"steps","items":["Name the particular issue raised by this fact.","Set out the rule and any exception you’ll use.","Show how each side could apply that rule to the facts.","Say which argument you find stronger and why."]},
        ],
      },
      {
        h2: "Finding a rule quickly",
        blocks: [
          {"k":"p","t":"Index your outline using the facts that would send you looking for a rule. Try “reply arrived late” alongside the formal term. Test the index on a hypothetical you haven’t read before."},
        ],
      },
      {
        h2: "What to check in a practice answer",
        blocks: [
          {"k":"p","t":"Make a list of the people in the question and check each against your answer. If someone disappears halfway through, ask whether you overlooked an issue or decided it didn’t matter. Give a reason either way."},
          {"k":"mistakes","items":[{"bad":"The rule fills most of the paragraph","good":"Apply one element to a disputed fact before introducing the next."},{"bad":"The conclusion seems too easy","good":"Give the opposing side the best fact in the question and try again."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-for-medical-school",
    title: "How to study for <em>medical school</em>",
    seoTitle: "How to study for medical school",
    description: "Monday’s lecturer used a diagram. Wednesday’s used a table. By Friday you can recite both and still haven’t noticed they describe the same process.",
    kicker: "Subject Guides",
    datePublished: "2026-11-18",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study for medical school","med school study tips","medical school survival guide","Anki medical school"],
    tools: ["flashcards","ink"],
    related: ["how-to-study-for-the-usmle","how-to-study-for-nursing-school","how-to-study-anatomy"],
    lede: "Monday’s lecturer used a diagram. Wednesday’s used a table. By Friday you can recite both and still haven’t noticed they describe the same process.",
    takeaways: ["Use a shared diagram to connect lectures from different courses."],
    faq: [{"q":"Do I have to finish a shared deck?","a":"Check it against your course objectives. Set aside cards you can’t connect to this block and ask about unfamiliar terminology before memorizing it."},{"q":"How should I review a practice question I missed?","a":"Identify the first clue you interpreted differently from the explanation. Try a new practice example about that distinction later in the week."}],
    sections: [
      {
        h2: "Compare two lectures that use different words",
        blocks: [
          {"k":"p","t":"Take one diagram from physiology and find the same structure in your anatomy notes. Add the function beside each label. Draw a question mark beside any arrow you can’t explain without the lecturer talking."},
          {"k":"p","t":"Bring the sketch to a classmate and ask them to talk through it from the other end. Pay attention to the point where you start using the same term for different things."},
        ],
      },
      {
        h2: "Planning around lectures and labs",
        blocks: [
          {"k":"p","t":"Pick a system from this week’s objectives. Leave a blank page for the connections between lectures. After each class add one new link to the page and a question where the explanation seems incomplete."},
        ],
      },
      {
        h2: "Switching between course formats",
        blocks: [
          {"k":"p","t":"Before committing an evening to cards, check the upcoming task. Identifying an unfamiliar view in the lab takes a different kind of practice from recalling a definition."},
        ],
      },
      {
        h2: "Keeping up with a shared deck",
        blocks: [
          {"k":"p","t":"Take ten cards you’ve missed more than once. Separate the ones with confusing wording from the ones that need a better explanation. Edit the first group. For the second, go back to the lecture or ask a tutor to walk through the concept with you."},
        ],
      },
      {
        h2: "Questions to ask before a block exam",
        blocks: [
          {"k":"p","t":"Have a classmate choose a diagram from the start of the block. Explain how it relates to the most recent lecture. Circle any link where you needed them to supply a word or finish a sentence."},
        ],
      },
      {
        h2: "A tutorial where everyone has read a different amount",
        blocks: [
          {"k":"p","t":"Ask everyone to bring one question from a shared learning objective. Start by giving the group a few minutes to draw or write a response alone. Compare the first place where the explanations diverge."},
          {"k":"p","t":"Open the course reference together and add the correction to the diagram. Keep unresolved points on a separate page for the facilitator. At the next meeting, start with a new example of the concept you disagreed about."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-business",
    title: "How to study <em>business</em>",
    seoTitle: "How to study business",
    description: "“Stay open later” sounds good in a case discussion until someone asks how many extra customers would have to show up.",
    kicker: "Subject Guides",
    datePublished: "2026-11-20",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study business","business school study tips","case study method","business frameworks"],
    tools: ["ink","timer"],
    related: ["how-to-study-economics","how-to-study-psychology","how-to-study-for-finals-week"],
    lede: "“Stay open later” sounds good in a case discussion until someone asks how many extra customers would have to show up.",
    takeaways: ["State the assumption that would change your recommendation."],
    faq: [{"q":"What if the case leaves out a number?","a":"Label your estimate and try a range. Tell the reader where your decision would change instead of presenting the estimate as a fact."},{"q":"What should I bring to a case discussion?","a":"Bring your decision, the number that influenced it most and one question you’d want the company to answer."}],
    sections: [
      {
        h2: "Put a price on the recommendation",
        blocks: [
          {"k":"p","t":"A café in your case study is considering longer hours. Suppose the extra shift costs $90 and each additional order contributes $3 after variable costs. You need 30 extra orders just to cover the shift."},
          {"k":"p","t":"Look for evidence that those orders would be new. If regulars simply come in later, your recommendation changes. Write down what you’d want to measure during a trial week."},
        ],
      },
      {
        h2: "Choosing a framework for a case",
        blocks: [
          {"k":"p","t":"Start with what the person in the case has to decide. If the choice is between two locations, a list of the company’s strengths may be interesting but won’t tell you which lease to sign. Choose a framework that brings out a difference between the sites."},
          {"k":"deflist","items":[{"t":"SWOT","d":"Strengths, weaknesses, opportunities, threats: the internal/external audit that starts most strategy cases."},{"t":"Porter's five forces","d":"Competitive intensity: supplier, buyer, rival, substitute, entrant power."},{"t":"Marketing mix (4Ps)","d":"Product, price, place, promotion: the levers of any marketing decision."},{"t":"Break-even & ROI","d":"The quantitative backbone: when does this decision pay, and by how much?"},{"t":"BCG matrix","d":"Stars, cash cows, question marks, dogs: portfolio logic for product decisions."}]},
        ],
      },
      {
        h2: "Different kinds of business coursework",
        blocks: [
          {"k":"p","t":"Use the actual assignment to choose your practice. If you’re presenting a case, have someone interrupt you with a question about your assumptions. If it’s a spreadsheet exercise, change a cell and predict which totals should move."},
          {"k":"table","head":["Course type","What it tests","Best method"],"rows":[["Marketing","Frameworks + consumer psychology","Cases + campaign analysis"],["Finance","Quantitative reasoning","Problem sets + ratio drills"],["Management/OB","Case analysis + people problems","Case discussions + frameworks"],["Accounting","Rules + application","Journal entries + statement problems"],["Strategy","Integration across functions","Capstone cases + synthesis"]]},
        ],
      },
      {
        h2: "Writing a recommendation",
        blocks: [
          {"k":"p","t":"Write the recommendation in the first sentence. Give the strongest alternative a fair hearing, then say which piece of evidence tipped the decision. Finish with a way to find out whether the choice was working after a month."},
        ],
      },
      {
        h2: "Checking the assumptions in your draft",
        blocks: [
          {"k":"p","t":"Look at the numbers in your slides. Could a teammate find each one in the case or reproduce your calculation? Label estimates so nobody has to defend them as reported figures."},
          {"k":"mistakes","items":[{"bad":"The slides report revenue as profit","good":"Show the costs you subtracted."},{"bad":"The plan assumes every order is new","good":"Test a version where some customers simply shop later."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-communications",
    title: "How to study <em>communications</em>",
    seoTitle: "How to study communications",
    description: "A campus email with the subject “Important update” could be about a snow day or a parking permit. Either way, it’s a good specimen for communications class.",
    kicker: "Subject Guides",
    datePublished: "2026-11-21",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study communications","communications study tips","media studies exam prep","rhetorical analysis"],
    tools: ["ink","timer"],
    related: ["how-to-study-business","how-to-study-psychology","how-to-write-a-research-paper"],
    lede: "A campus email with the subject “Important update” could be about a snow day or a parking permit. Either way, it’s a good specimen for communications class.",
    takeaways: ["Compare two versions of the same message before judging its effect."],
    faq: [{"q":"How do I know what the audience felt?","a":"You may not. Separate what you can see in the message from what you’d need interviews, comments or a survey to establish."},{"q":"Will a screenshot count as evidence?","a":"It can show what was published. Keep the date and source, follow your class rules and avoid exposing private information."}],
    sections: [
      {
        h2: "Rewrite the campus alert for a different audience",
        blocks: [
          {"k":"p","t":"Imagine the library closes early during finals. For a student already inside, the first useful detail is when to pack up. For a commuter, it might be which other building is open."},
          {"k":"p","t":"Draft both messages in the same word count. Underline what you moved to the beginning and explain the choice using the audience’s situation. Now you have evidence for a discussion of framing."},
        ],
      },
      {
        h2: "Choosing a communication theory",
        blocks: [
          {"k":"p","t":"Pick one feature you can point to, such as the order of stories on a homepage. Decide whether your question concerns the choice of topics, the way a topic is described or how readers respond. You’ll need different evidence for each."},
          {"k":"deflist","items":[{"t":"Agenda-setting","d":"What topics appear most often? Which ones get the most prominent spots?"},{"t":"Framing","d":"Is a tuition increase described in dollars per day or dollars per year? How does that affect your first impression?"},{"t":"Identification","d":"Who is included when a campaign says “we”?"},{"t":"Uses and gratifications","d":"Why might someone choose the campus radio show over the student paper?"}]},
        ],
      },
      {
        h2: "Matching your notes to the assignment",
        blocks: [
          {"k":"p","t":"For a presentation, record the first minute and check when the audience learns what you want them to do. For an analysis paper, save a copy of the message so you can quote it accurately even if it changes."},
          {"k":"table","head":["Course type","What it tests","Best method"],"rows":[["Theory courses","Framework application","Essay analysis of real messages"],["Media studies","Close reading of texts/images","Content analysis + semiotics"],["Public relations","Strategy + writing","Campaign analysis + messaging"],["Journalism","Reporting + AP style","Deadline writing + interviews"],["Digital/media","Platform + algorithm analysis","Metrics + virality case studies"]]},
        ],
      },
      {
        h2: "Analyzing a message",
        blocks: [
          {"k":"p","t":"Try describing the same photo with two captions. Under one, describe the size of a crowd. Under the other, describe how long people waited. Explain which details of the photograph become easier to notice under each caption."},
        ],
      },
      {
        h2: "Checking the claims in your analysis",
        blocks: [
          {"k":"p","t":"Highlight the sentences where you predict a reaction. If you have no audience research, make the prediction explicit and suggest how you’d check it."},
          {"k":"mistakes","items":[{"bad":"The analysis says an ad was successful","good":"Say how you’d measure success and whether you have those data."},{"bad":"The opening summarizes the whole campaign","good":"Choose one message and explain the creative decision you’re investigating."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-sociology",
    title: "How to study <em>sociology</em>",
    seoTitle: "How to study sociology",
    description: "“Nobody came to the meeting” is an observation. “Nobody cares” is a surprisingly big leap. There’s a sociology question in between.",
    kicker: "Subject Guides",
    datePublished: "2026-11-23",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study sociology","sociology study tips","sociology exam prep","sociological theory"],
    tools: ["ink","margin"],
    related: ["how-to-study-business","how-to-study-communications","how-to-study-psychology"],
    lede: "“Nobody came to the meeting” is an observation. “Nobody cares” is a surprisingly big leap. There’s a sociology question in between.",
    takeaways: ["Connect individual decisions to the options people have available."],
    faq: [{"q":"Is an example from my own life enough?","a":"It’s a useful starting point. Look for course evidence that supports your interpretation and a case where the same explanation falls short."},{"q":"How do I remember which theorist said what?","a":"Use one shared example and write a different question for each theorist. Check those questions against the assigned readings."}],
    sections: [
      {
        h2: "Ask who could afford to show up",
        blocks: [
          {"k":"p","t":"Imagine a student society holds every meeting at six. Its officers decide commuters simply aren’t interested. Check the bus schedule, the cost of parking and when evening shifts start."},
          {"k":"p","t":"Now write two competing explanations for low attendance. What would you expect to happen if the club offered a lunchtime meeting? Think about who would be excluded by that change too."},
        ],
      },
      {
        h2: "Comparing three approaches",
        blocks: [
          {"k":"p","t":"Go back to the meeting example. One question is what the club does for its members. Another is who gets to choose the meeting time. A third asks how newcomers figure out whether they’re welcome. Notice how the evidence you’d want changes each time."},
          {"k":"deflist","items":[{"t":"Functionalism","d":"Society is a system of interdependent parts working toward stability: Durkheim, Parsons, Merton. Ask: what function does this serve?"},{"t":"Conflict theory","d":"Society is shaped by power and inequality: Marx, Weber, critical race theory. Ask: who benefits, who loses?"},{"t":"Symbolic interactionism","d":"Society is constructed through everyday interactions and meanings: Mead, Goffman, Blumer. Ask: how do people interpret this?"}]},
        ],
      },
      {
        h2: "Matching your study method to the course",
        blocks: [
          {"k":"p","t":"Give each reading a short note about its method. That makes it easier to find a survey, interview or observation to compare when you’re preparing an essay."},
          {"k":"table","head":["Course type","What it tests","Best method"],"rows":[["Intro theory","Framework application","Essay analysis of social trends"],["Research methods","Study design + critique","Methods comparison + critique exercises"],["Social problems","Policy analysis","Case studies + policy evaluation"],["Inequality","Intersectional analysis","Data interpretation + theory application"],["Criminology","Theory + data","Theory application + statistical literacy"]]},
        ],
      },
      {
        h2: "Reading a methods section",
        blocks: [
          {"k":"p","t":"Start with the people who could take part. Who got the invitation and who answered? Now look at the exact wording of one survey question or interview prompt. How much of the conclusion could you defend with the answers to that question alone?"},
          {"k":"deflist","items":[{"t":"Quantitative","d":"Numbers, statistics, surveys: tests hypotheses about patterns and relationships. The data is the evidence."},{"t":"Qualitative","d":"Interviews, observation, ethnography: explores meanings and processes. The narrative is the evidence."},{"t":"Mixed methods","d":"Both: quantitative for patterns, qualitative for meanings. The gold standard for complex questions."}]},
        ],
      },
      {
        h2: "Check what your evidence supports",
        blocks: [
          {"k":"p","t":"If you’re using an individual example to illustrate a wider pattern, name the evidence for the pattern separately. Give the reader enough information to see where the example fits."},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-political-science",
    title: "How to study <em>political science</em>",
    seoTitle: "How to study political science",
    description: "You can follow every headline about an election and still struggle to explain how the same votes could produce a different outcome.",
    kicker: "Subject Guides",
    datePublished: "2026-11-24",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study political science","political science study tips","pol sci exam prep","political theory"],
    tools: ["ink","margin"],
    related: ["how-to-study-sociology","how-to-study-psychology","how-to-study-economics"],
    lede: "You can follow every headline about an election and still struggle to explain how the same votes could produce a different outcome.",
    takeaways: ["Separate what an electoral rule determines from what voters might do."],
    faq: [{"q":"How current should my examples be?","a":"Follow the assignment. A well-documented older case can be easier to compare than a breaking story where the facts are still changing."},{"q":"How do I compare countries without writing two separate essays?","a":"Organize the paragraphs by the question you’re asking. Discuss both countries in each paragraph and explain why the difference matters."}],
    sections: [
      {
        h2: "Count the votes under a different rule",
        blocks: [
          {"k":"p","t":"Three candidates get 45, 35 and 20 votes. A plurality rule gives the first candidate the win. A rule requiring a majority leaves you with another question. Where would supporters of the third candidate go in a runoff?"},
          {"k":"p","t":"Make up two possible splits and calculate the results. Keep the original totals fixed. Now you can explain how a rule matters without claiming to know anyone’s second choice."},
        ],
      },
      {
        h2: "Comparing explanations for political outcomes",
        blocks: [
          {"k":"p","t":"Pick a policy decision from the course and list who had the formal authority to make it. On another page, list who had a reason to push for it. Compare the lists before deciding whose influence you need to explain."},
          {"k":"deflist","items":[{"t":"Pluralism","d":"Power is dispersed among competing groups: elections, interest groups, parties. Ask: who is competing, and who wins?"},{"t":"Elite theory","d":"Power concentrates in a small ruling class: Mills, Domhoff. Ask: who makes decisions?"},{"t":"Rational choice","d":"Actors are self-interested utility maximizers: Downs, Buchanan. Ask: what incentives shape behavior?"},{"t":"Institutionalism","d":"Institutions shape political outcomes: March, Olsen, historical institutionalism. Ask: how do rules and norms constrain choices?"}]},
        ],
      },
      {
        h2: "Studying different parts of the course",
        blocks: [
          {"k":"p","t":"In a comparative class, use the same question for two cases. For theory, try reconstructing an argument from the reading and writing the strongest response you can think of. Check the assignment before investing hours in a chronology."},
          {"k":"table","head":["Course type","What it tests","Best method"],"rows":[["Intro theory","Framework application","Essay analysis of political trends"],["Comparative politics","Institutional analysis","Case comparison + regime analysis"],["IR / foreign policy","Theory + current events","Case studies + policy analysis"],["American politics","Institutions + behavior","Election analysis + constitutional reasoning"],["Political theory","Textual analysis","Close reading + argument reconstruction"]]},
        ],
      },
      {
        h2: "Reading a quantitative paper",
        blocks: [
          {"k":"p","t":"Find the unit behind a single row in the data. Is it a voter, a district or a country in a particular year? If the table is about districts, be careful about what you infer about individual voters."},
          {"k":"deflist","items":[{"t":"Quantitative","d":"Statistics, econometrics, game theory: tests hypotheses about patterns and outcomes. Common in political behavior and formal theory."},{"t":"Qualitative","d":"Case studies, archival research, fieldwork: explores meanings and processes. Common in comparative politics and political theory."},{"t":"Mixed methods","d":"Both: quantitative for patterns, qualitative for mechanisms. The gold standard for complex questions."}]},
        ],
      },
      {
        h2: "When an argument needs more evidence",
        blocks: [
          {"k":"p","t":"Write one sentence about what else might have produced the outcome. Look for a case where your preferred explanation would predict a different result. Decide whether it makes you narrow your argument."},
          {"k":"mistakes","items":[{"bad":"A country name stands in for an explanation","good":"Name the institution or historical event you think matters."},{"bad":"A chart shows a trend but has no dates","good":"Check whether the proposed cause came before the change."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-education",
    title: "How to study <em>education</em>",
    seoTitle: "How to study education",
    description: "“The students were engaged” is an easy sentence to write after a school visit. Try replacing it with something a second observer could have seen.",
    kicker: "Subject Guides",
    datePublished: "2026-11-26",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study education","education study tips","education major exam prep","pedagogy"],
    tools: ["ink","margin"],
    related: ["how-to-study-for-nursing-school","how-to-study-psychology","how-to-study-sociology"],
    lede: "“The students were engaged” is an easy sentence to write after a school visit. Try replacing it with something a second observer could have seen.",
    takeaways: ["Separate what happened in the classroom from your interpretation."],
    faq: [{"q":"What if the lesson doesn’t fit the theory?","a":"Describe the mismatch. Ask your mentor what happened earlier in the unit before deciding which part of the theory needs another look."},{"q":"How much description should I include?","a":"Give the reader enough to understand the moment you chose. Use the remaining space to explain why that moment changed your thinking."}],
    sections: [
      {
        h2: "Write down the wait after the question",
        blocks: [
          {"k":"p","t":"In a field observation, notice what happens between a teacher asking a question and calling on someone. Did students write first? Compare ideas in pairs? Did the same hands go up each time?"},
          {"k":"p","t":"Keep your notes anonymous. In a separate paragraph, connect one detail to the reading and suggest what you’d watch for next time. A quiet room by itself tells you very little about who understood."},
        ],
      },
      {
        h2: "Matching theories to classroom examples",
        blocks: [
          {"k":"p","t":"Choose a classroom moment from your notes. Try explaining it with two ideas from the course reading. What would you need to see or hear from the students to decide between those explanations?"},
          {"k":"deflist","items":[{"t":"Constructivism","d":"Learning is built, not transmitted: Piaget, Vygotsky. Ask: how does the student construct meaning?"},{"t":"Behaviorism","d":"Learning is shaped by reinforcement and punishment: Skinner, Watson. Ask: what behaviors are being reinforced?"},{"t":"Developmental psychology","d":"Learning depends on developmental stage: Piaget, Erikson. Ask: is this age-appropriate?"},{"t":"Differentiation","d":"Instruction adapts to learner needs: Tomlinson. Ask: how does this lesson reach every student?"}]},
        ],
      },
      {
        h2: "Planning for different assignments",
        blocks: [
          {"k":"p","t":"If the assignment is a lesson plan, write the learning goal first. Ask a classmate to look only at the activity and guess the goal. Where they guess differently, add a clearer way for students to show what they learned."},
          {"k":"table","head":["Course type","What it tests","Best method"],"rows":[["Foundations","Theory application","Essay analysis of classroom moments"],["Child development","Stage theory + observation","Observation notes + theory application"],["Curriculum design","Lesson planning","Unit design + assessment alignment"],["Special education","IEP + differentiation","Case studies + accommodation strategies"],["Educational psychology","Learning theory","Experiment analysis + theory application"]]},
        ],
      },
      {
        h2: "Using field notes in a reflection",
        blocks: [
          {"k":"p","t":"Put a line down the middle of a page. On the left, describe what happened in order. On the right, add your interpretation after the session. Follow the placement’s confidentiality rules and leave out identifying details."},
          {"k":"deflist","items":[{"t":"Observation notes","d":"What you saw, what you expected, what surprised you: the raw material for theory application."},{"t":"Reflection journals","d":"Your analysis of why something worked or failed: the space where theory meets practice."},{"t":"Student work samples","d":"Evidence of learning: the data that shows whether your teaching worked."}]},
        ],
      },
      {
        h2: "Before you hand in an observation report",
        blocks: [
          {"k":"p","t":"Replace broad descriptions like “everyone understood” with the evidence you have. A few volunteers answering correctly may tell you very little about the students who didn’t speak."},
          {"k":"mistakes","items":[{"bad":"Your reflection says the lesson went well","good":"Describe what learners could do at the end."},{"bad":"Only volunteers appear in the notes","good":"Ask what evidence the teacher had about quieter students."}]},
        ],
      },
    ],
  },
  {
    slug: "how-to-study-anthropology",
    title: "How to study <em>anthropology</em>",
    seoTitle: "How to study anthropology",
    description: "A backpack on a chair can reserve a seat for half an hour without anyone saying a word. Imagine explaining that arrangement to someone who’s never been to your campus.",
    kicker: "Subject Guides",
    datePublished: "2026-11-28",
    dateModified: "2026-12-12",
    readMinutes: 2,
    keywords: ["how to study anthropology","anthropology study tips","anthropology exam prep","four fields anthropology"],
    tools: ["ink","margin"],
    related: ["how-to-study-sociology","how-to-study-political-science","how-to-study-education"],
    lede: "A backpack on a chair can reserve a seat for half an hour without anyone saying a word. Imagine explaining that arrangement to someone who’s never been to your campus.",
    takeaways: ["Keep participants’ explanations distinct from your interpretation."],
    faq: [{"q":"Can two people in the same group disagree about a custom?","a":"Of course. Keep both accounts in your notes and ask whether the speakers’ roles or experiences help explain the difference."},{"q":"How do I prepare for a short essay?","a":"Choose a concept and a scene from a reading. Explain how the concept changes what you notice, then name one detail it leaves unexplained."}],
    sections: [
      {
        h2: "What does a backpack on a chair mean?",
        blocks: [
          {"k":"p","t":"Picture a crowded campus café. Someone leaves a bag on an empty chair and walks away. You might read that as “seat taken.” What would you need to hear from the people at the table to know whether they agree?"},
          {"k":"p","t":"Write a short account from the perspective of a regular, then another from someone visiting for the first time. Mark where you guessed. Compare that exercise with how the ethnographer in your reading presents participants’ own explanations."},
        ],
      },
      {
        h2: "Four fields and the evidence they use",
        blocks: [
          {"k":"p","t":"Try studying the same meal four ways. What objects might remain afterward? How do people decide who serves first? What words do they use to offer food? What can you learn about diet from physical evidence? Think about what each source leaves out."},
          {"k":"table","head":["Field","Evidence","Core question","Example"],"rows":[["Archaeology","Artifacts, sites, stratigraphy","What did past people do and why?","A pottery style spreading = trade or migration?"],["Cultural","Field notes, interviews, observation","What do living people believe and do?","Why do Nuer practice ghost marriage?"],["Linguistic","Speech, narratives, categories","How does language structure thought?","Does the language have separate words for blue and green?"],["Biological","Bones, genes, primate behavior","How did humans evolve and vary?","What does pelvis shape tell us about bipedalism?"]]},
        ],
      },
      {
        h2: "Reading ethnographic field notes",
        blocks: [
          {"k":"p","t":"Find a scene in the assigned ethnography where someone explains a practice to the researcher. Mark the participant’s words and the author’s interpretation separately. Look for a note about how the author got access to the setting."},
          {"k":"deflist","items":[{"t":"Participant observation","d":"Immersion: you live the routine, learn the categories, and let the analysis emerge. Malinowski made this the discipline’s method."},{"t":"Thick description","d":"Geertz: describing behavior with its layers of meaning. Not \"she bowed\" but what the bow meant, to whom, in that moment."},{"t":"Reflexivity","d":"Where might the researcher’s presence or assumptions have changed what they noticed?"},{"t":"Key informants","d":"Who helped the researcher understand local practices? What other accounts could you compare with theirs?"},{"t":"Emic vs etic","d":"The insider’s view vs the analyst’s view: exams ask you to argue which is more valid for a given question."}]},
        ],
      },
      {
        h2: "Two perspectives on a practice",
        blocks: [
          {"k":"p","t":"An emic account attends to the categories people use themselves. An etic analysis brings in concepts that can help compare settings. For the café example, try contrasting what regulars call “saving a seat” with a study of who gets to use scarce public space."},
        ],
      },
      {
        h2: "Checking your interpretation",
        blocks: [
          {"k":"p","t":"Return to your first description and underline every word that assigns a motive. If you wrote “selfishly,” for instance, ask whose judgment that is and what observation it rests on."},
          {"k":"mistakes","items":[{"bad":"One participant speaks for the whole group","good":"Find a second account or narrow your claim."},{"bad":"Your description treats a custom as strange","good":"Name the expectation you brought to the scene."}]},
        ],
      },
    ],
  },
  {
    slug: "iterra-pricing-plans",
    title: "Iterra pricing: what’s <em>free</em>, and what the plans add",
    seoTitle: "Iterra pricing — free forever, plus AI plans at $1.99 and $9.99",
    description: "Every tool in Iterra stays free. The new plans only cover Ask iterra’s AI usage — more conversations, more actions, deeper help. Here’s exactly what each tier includes.",
    kicker: "Iterra",
    datePublished: "2026-12-14",
    dateModified: "2026-12-14",
    readMinutes: 3,
    keywords: ["iterra pricing","iterra plus","iterra pro","is iterra free","ai study app pricing"],
    tools: [],
    related: ["iterra-ai-study-companion","why-iterra-stays-free","plan-a-semester","building-a-weekly-study-routine"],
    lede: "Every tool in Iterra stays free. The new plans only cover Ask iterra’s AI usage — more conversations, more actions, deeper help. Here’s exactly what each tier includes.",
    takeaways: ["Nothing in the terrain is paywalled — the plans only raise the AI ceiling."],
    faq: [
      {"q":"Is Iterra really free?","a":"Yes. All nine tools — Planning, Daily Board, Attendance, Timer, Flashcards, Notes, Study Materials, Calculations and Assessments — are free with no account required. Your data stays on your device."},
      {"q":"What do the paid plans actually buy?","a":"Only AI usage: a higher monthly allowance for Ask iterra, priority model access, and earlier access to new agent features. No tool, no file, no feature outside the assistant is gated."},
      {"q":"Can I use Iterra without paying for AI?","a":"Absolutely — that’s the design. Every action iterra can take rides the same intake system the rest of the app uses, so nothing depends on the assistant being switched on."},
      {"q":"Why are there two paid tiers?","a":"$1.99 covers students who want iterra alongside them all term. $9.99 is for heavy daily use — bigger allowances and first access to whatever the agent learns to do next."},
    ],
    sections: [
      {
        h2: "The short version",
        blocks: [
          {"k":"p","t":"Iterra now has an assistant that can do things, not just answer questions — it files assignments, books study blocks, drafts flashcards and briefs your day. Running an AI that acts on your behalf costs real money per conversation, so there are plans. Everything else was, is, and stays free."},
          {"k":"table","caption":"Iterra plans at a glance","head":["Plan","Price","What it covers"],"rows":[["Free","$0","The whole terrain, plus Ask iterra chat, actions and the daily brief card"],["Iterra+","$1.99/mo","Everything in Free, with a higher monthly AI allowance, priority model access and proactive nudges"],["Iterra Pro","$9.99/mo","Everything in Iterra+, with the highest allowance and first access to new agent powers"]]},
        ],
      },
      {
        h2: "What “AI usage” means here",
        blocks: [
          {"k":"p","t":"Every message you send to Ask iterra is one AI conversation, and every batch of actions it performs rides along inside that same conversation — filing three assignments and booking two study blocks is still one message. The plans meter that conversation volume, nothing else."},
          {"k":"p","t":"The terrain itself never asks for a card. No subscription unlocks a tool, a view, an export or a backup. If the assistant disappeared tomorrow, Iterra would still do everything it did yesterday."},
        ],
      },
      {
        h2: "Why the free tier isn’t a trial",
        blocks: [
          {"k":"p","t":"A trial expires and teaches you to hoard it. The free tier is the product: the full atlas of tools, plus a real allowance of assistant use every month — enough to brief your day, file a term’s worth of deadlines and plan a week of blocks."},
          {"k":"callout","tone":"tip","t":"Start free and see whether the assistant earns its keep. If it does, Iterra+ is about a coffee’s worth per month; if it doesn’t, you lost nothing — the tools were never behind it."},
        ],
      },
      {
        h2: "What changes at $1.99 and $9.99",
        blocks: [
          {"k":"deflist","items":[{"t":"Iterra+ — $1.99/month","d":"For students who want iterra alongside them all term: a higher monthly AI allowance, priority access when demand is high, and proactive nudges — iterra noticing a deadline cluster before you do."},{"t":"Iterra Pro — $9.99/month","d":"For heavy daily users: the highest allowance, first access to new agent capabilities as they ship, and a direct line to the studio’s priorities."}]},
          {"k":"p","t":"Both paid tiers are early — checkout isn’t wired yet, and the pricing page will say so plainly when it is. The free tier works today, in full."},
        ],
      },
      {
        h2: "The part we’re not doing",
        blocks: [
          {"k":"p","t":"We’re not metering your notes, your streaks or your semester. The apps were built local-first on purpose — your syllabus, your decks and your gradebook live on your device, and no plan changes that. The only thing a plan buys is a bigger share of the assistant."},
        ],
      },
    ],
  },
  {
    slug: "iterra-ai-study-companion",
    title: "What <em>Ask iterra</em> can actually do for your week",
    seoTitle: "What Ask iterra can do — the AI study companion, honestly explained",
    description: "Ask iterra isn’t a chatbot taped to the corner. It reads your courses, deadlines and routines, then files, plans and schedules on your behalf — with receipts you can check.",
    kicker: "Iterra",
    datePublished: "2026-12-15",
    dateModified: "2026-12-15",
    readMinutes: 3,
    keywords: ["ask iterra","ai study assistant","ai that plans your study","study companion app"],
    tools: ["syllabus","boxed","timer","flashcards","rhythm"],
    related: ["iterra-pricing-plans","why-iterra-stays-free","time-blocking-for-students","building-a-weekly-study-routine","how-to-study-for-finals-week"],
    lede: "Ask iterra isn’t a chatbot taped to the corner. It reads your courses, deadlines and routines, then files, plans and schedules on your behalf — with receipts you can check.",
    takeaways: ["Every action iterra takes shows up as a receipt — you approve anything hard to undo."],
    faq: [
      {"q":"Does iterra make decisions for me?","a":"No. It proposes and executes only what you ask for. Anything destructive — dropping a commitment, finishing a focus session — waits for your explicit approve."},
      {"q":"What if iterra gets something wrong?","a":"Actions go through the same intake system the rest of the app uses, so a missed course or a bad date comes back as an honest error, not a silent corruption. You can undo anything in the tools themselves."},
      {"q":"Do I need AI for Iterra to be useful?","a":"No — every feature works without it. The assistant is a faster pair of hands, never a dependency."},
      {"q":"Where does my data go when I chat?","a":"Your question and a compact digest of your workspace go to the AI provider for that one reply. The terrain itself stays local-first; see the privacy notes in Settings."},
    ],
    sections: [
      {
        h2: "It starts in the top bar",
        blocks: [
          {"k":"p","t":"Ask iterra lives in the workspace header next to Search — one click and a panel drops down, on every screen, surviving every navigation. Type naturally: “file my essay due Friday for MTH” or “what should I review first today?”"},
          {"k":"p","t":"Under each reply, iterra shows what it did — filed, booked, drafted — as receipts with the handler’s own report. When it’s mid-action you’ll see it working: a live timer, the current step named, and the panel docks to a sidebar so you watch the terrain change."},
        ],
      },
      {
        h2: "A real week, assisted",
        blocks: [
          {"k":"steps","items":["Monday morning: the brief card on Today counts your deadlines and offers a one-tap day brief — what’s due, what’s planned, where the gaps are.","You tap it. iterra reads the terrain and proposes study blocks for your top priorities; each one lands on the Planning folio as a real slip you can move or drop.","Wednesday: “quiz Friday for BIO — make me a deck.” iterra files the commitment if it isn’t there and drafts five to twelve flashcards in one send.","Friday: “start a 50-minute focus block for the MTH problem set.” The timer starts, labelled and linked to the commitment it’s serving."]},
        ],
      },
      {
        h2: "What it can and can’t touch",
        blocks: [
          {"k":"p","t":"iterra acts through the same doors you do — the intake bus every tool already answers. It can file courses and commitments, book and defer study blocks, generate paced study plans, add board tasks, plan and check routines, draft decks and notes, log activity, steer the focus timer, and take you anywhere in the app."},
          {"k":"p","t":"It can’t see your screen, can’t invent records, and can’t do anything you couldn’t do yourself — faster, maybe, but never more powerful. When it isn’t sure which course you mean, it asks instead of guessing."},
        ],
      },
      {
        h2: "The guardrails are the feature",
        blocks: [
          {"k":"p","t":"Anything irreversible — dropping a commitment, retiring work, finishing a live session — pauses on an approve card until you say run. Everything else executes immediately, because filing a draft or booking a block is cheap to undo and you asked for it."},
          {"k":"quote","t":"The assistant should feel like a sharp study partner leaning over your shoulder — not a black box making decisions behind you."},
        ],
      },
      {
        h2: "Try it once",
        blocks: [
          {"k":"p","t":"Open Today and tap “Brief my day” on the iterra card — or just ask in the top bar: “what’s due this week, and can you set up blocks for it?” One conversation is enough to see whether it earns a permanent spot in your term."},
        ],
      },
    ],
  },
  {
    slug: "why-iterra-stays-free",
    title: "Why the <em>whole terrain</em> stays free",
    seoTitle: "Why Iterra's tools stay free — and what the AI plans pay for",
    description: "Study apps love to meter everything: notes after three, exports behind a paywall, streaks that vanish. Iterra took the opposite bet — the tools are free, forever; only the AI assistant has plans.",
    kicker: "Iterra",
    datePublished: "2026-12-16",
    dateModified: "2026-12-16",
    readMinutes: 3,
    keywords: ["free study app","local first software","why is iterra free","student software pricing"],
    tools: [],
    related: ["iterra-pricing-plans","iterra-ai-study-companion","local-first-software","how-to-avoid-study-burnout","plan-a-semester"],
    lede: "Study apps love to meter everything: notes after three, exports behind a paywall, streaks that vanish. Iterra took the opposite bet — the tools are free, forever; only the AI assistant has plans.",
    takeaways: ["Your notes, decks and gradebook were never for sale — they live on your device."],
    faq: [
      {"q":"How does Iterra make money then?","a":"Only through optional AI plans. The assistant costs real compute per message, so it’s the one thing with usage tiers — everything else is the product, given away."},
      {"q":"Will free tools ever get paywalled?","a":"No. The pricing page states it plainly: plans cover AI usage only. If that ever changed, it would be a different product."},
      {"q":"Why local-first?","a":"Because a semester’s worth of notes and deadlines shouldn’t depend on a company’s uptime or a subscription staying active. Your data on your device works even if we disappear."},
    ],
    sections: [
      {
        h2: "The meter everyone else installed",
        blocks: [
          {"k":"p","t":"Count the study apps you’ve tried. The notebook that locks your third lecture. The planner that exports to PDF for premium only. The flashcard app that resets your streak if you miss a Tuesday — then sells you the streak back."},
          {"k":"p","t":"None of that is villainy; it’s arithmetic. Storage, sync and support cost money, and the easiest bill to send is the one attached to your own work. Iterra just chose a different arithmetic."},
        ],
      },
      {
        h2: "What we actually charge for",
        blocks: [
          {"k":"p","t":"Ask iterra sends your question and a compact digest of your workspace to an AI provider, and every reply costs compute. That’s the one genuinely metered thing in the product — so it’s the only thing with plans: $0 for a real monthly allowance, $1.99 for more, $9.99 for the heaviest use."},
          {"k":"keypoint","label":"The rule","t":"If a feature works without the assistant, it will never require a plan. The assistant is help you can decline — the terrain is yours either way."},
        ],
      },
      {
        h2: "Local-first is the other half",
        blocks: [
          {"k":"p","t":"Iterra’s tools keep your data on your device by default — your syllabus, decks, notes and gradebook aren’t hostage to an account that could be suspended, a server that could go down, or a pricing page that could change. Sync and backup exist, but they extend your workspace; they don’t own it."},
          {"k":"p","t":"It’s the same philosophy as the pricing: build the thing students need first, then ask only for what genuinely costs something to run."},
        ],
      },
      {
        h2: "What this means for you",
        blocks: [
          {"k":"checklist","items":["Use every tool free, forever — no account, no card, no expiry.","Try Ask iterra within the free allowance; upgrade only if it earns the spend.","Keep your data yours — export and back up from Settings whenever you like."]},
        ],
      },
    ],
  },
];

export const GUIDE_BY_SLUG = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));
