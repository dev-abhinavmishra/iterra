import { ArrowUpRight } from 'lucide-react';
import { PLACE_MAP } from '../places';

const choices = {
  courses: [
    ['syllabus', 'Add your courses', 'Set term dates and add the classes you’re taking.'],
    ['boxed', 'Plan today', 'Pick your priorities and give each one time on the board.'],
    ['rhythm', 'Build a routine', 'Choose the days you want to study each week.'],
  ],
  library: [
    ['ink', 'Write a note', 'Capture a lecture, an idea or a question to revisit.'],
    ['flashcards', 'Create a deck', 'Turn a list of terms into cards for self-testing.'],
    ['proof', 'Add a problem', 'Work through a question and check your solution.'],
  ],
};

export function StartTools({ section, onEnter }: {
  section: keyof typeof choices;
  onEnter: (id: string) => void;
}) {
  return <section className="study-start">
    <h2>{section === 'courses' ? 'Set up your semester' : 'Start your collection'}</h2>
    <div>
      {choices[section].map(([id, title, description], index) => (
        <button key={id} type="button" onClick={() => onEnter(id)}>
          <img src={`/atlas/valley-${index}.png`} alt="" width="480" height="220" />
          <span>{PLACE_MAP[id].glyph}{PLACE_MAP[id].app}<ArrowUpRight size={16} /></span>
          <strong>{title}</strong>
          <small>{description}</small>
        </button>
      ))}
    </div>
  </section>;
}
