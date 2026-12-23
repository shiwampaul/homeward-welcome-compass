export const LESSON_CATEGORIES = [
  "Greetings",
  "Getting around",
  "Food",
  "Housing",
  "Shopping",
  "Everyday help",
] as const;

export type LessonCategory = (typeof LESSON_CATEGORIES)[number];

export type LessonPlanDay = { day: number; category: LessonCategory; title: string };

const TOPICS: [LessonCategory, string][] = [
  ["Greetings", "Hello and goodbye"],
  ["Greetings", "Introducing yourself"],
  ["Greetings", "Please, thank you, sorry"],
  ["Getting around", "Tickets and public transport"],
  ["Getting around", "Asking for directions"],
  ["Food", "Ordering food and drinks"],
  ["Food", "Dietary needs and allergies"],
  ["Shopping", "Prices and paying"],
  ["Housing", "Looking for a room"],
  ["Everyday help", "I do not understand"],
  ["Greetings", "Small talk: where are you from?"],
  ["Getting around", "Numbers, time and dates"],
  ["Food", "At the supermarket"],
  ["Housing", "Talking to a landlord"],
  ["Shopping", "Clothes and sizes"],
  ["Everyday help", "At the doctor"],
  ["Everyday help", "At the pharmacy"],
  ["Getting around", "Taxi, bike and walking"],
  ["Housing", "Problems at home: repairs and bills"],
  ["Everyday help", "At the bank"],
  ["Greetings", "At university or work"],
  ["Food", "Eating with friends"],
  ["Everyday help", "Offices and paperwork"],
  ["Shopping", "Phone and internet plans"],
  ["Getting around", "Travelling between cities"],
  ["Housing", "Neighbours and house rules"],
  ["Everyday help", "Emergencies"],
  ["Greetings", "Making plans and invitations"],
  ["Food", "Cooking and recipes"],
  ["Greetings", "Review: a full conversation"],
];

/** The 30-day beginner plan: one topic per day. */
export const LESSON_PLAN: LessonPlanDay[] = TOPICS.map(([category, title], i) => ({
  day: i + 1,
  category,
  title,
}));

export type LessonPhrase = { phrase: string; pronunciation: string; meaning: string };

export type Lesson = {
  id: string;
  day: number;
  title: string;
  category: string;
  destinationLanguage: string;
  sourceLanguage: string;
  phrases: LessonPhrase[];
};

/** The next day to study: the first day not yet completed (30 once everything is done). */
export function nextLessonDay(completedDays: number[]): number {
  const done = new Set(completedDays);
  for (const { day } of LESSON_PLAN) if (!done.has(day)) return day;
  return LESSON_PLAN.length;
}
