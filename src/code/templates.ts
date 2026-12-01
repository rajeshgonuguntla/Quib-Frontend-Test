import { languageFromPath } from './project';
import type { CodeProject, CodeTemplate, WorkspaceFile } from './types';

function file(path: string, content: string): WorkspaceFile {
  return { path, content: content.replace(/^\n/, ''), language: languageFromPath(path) };
}

const personalHtmlStart = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>My site</title>
</head>
<body>
  <header>
    <h1>Your name</h1>
    <p class="tagline">What you are learning to build</p>
  </header>
  <main>
    <section id="about">
      <h2>About</h2>
      <p id="bio">Write one sentence about you.</p>
    </section>
    <section id="projects">
      <h2>Projects</h2>
      <ul id="project-list">
        <li>First project idea</li>
      </ul>
    </section>
    <button id="contact-toggle" type="button">Show contact</button>
    <p id="contact" hidden>you@example.com</p>
  </main>
</body>
</html>
`;

const personalCssStart = `body {
  margin: 0;
  font-family: Inter, system-ui, sans-serif;
  line-height: 1.5;
}

header, main {
  padding: 24px;
}
`;

const personalJsStart = `const button = document.querySelector('#contact-toggle');
const contact = document.querySelector('#contact');

button.addEventListener('click', () => {
  // Show the contact line from here.
});
`;

const personalHtmlNamed = personalHtmlStart.replace('<h1>Your name</h1>', '<h1>Alex Rivera</h1>');
const personalHtmlBio = personalHtmlNamed.replace(
  '<p id="bio">Write one sentence about you.</p>',
  '<p id="bio">I am learning to build small pages with HTML, CSS, and JavaScript.</p>',
);
const personalCssStyled = `body {
  margin: 0;
  font-family: Inter, system-ui, sans-serif;
  line-height: 1.5;
  color: #0a0a0a;
  background: #ffffff;
}

header, main {
  max-width: 640px;
  margin: 0 auto;
  padding: 32px 24px;
}

h1 {
  font-size: 40px;
  letter-spacing: -0.03em;
  margin: 0 0 8px;
}

.tagline, h2 {
  margin: 0 0 12px;
}

button {
  min-height: 40px;
  padding: 0 14px;
}
`;
const personalHtmlProjects = personalHtmlBio.replace(
  '<li>First project idea</li>',
  '<li>First project idea</li>\n        <li>SAT flashcards</li>',
);
const personalJsDone = `const button = document.querySelector('#contact-toggle');
const contact = document.querySelector('#contact');

button.addEventListener('click', () => {
  contact.hidden = !contact.hidden;
  button.textContent = contact.hidden ? 'Show contact' : 'Hide contact';
});
`;

const quizHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Quiz</title>
</head>
<body>
  <main>
    <h1>Quick quiz</h1>
    <p id="score">Score: 0</p>
    <p id="prompt">Question shows here</p>
    <div id="choices"></div>
    <p id="feedback"></p>
    <button id="next" type="button">Next</button>
  </main>
</body>
</html>
`;

const quizCss = `body {
  margin: 24px;
  font-family: Inter, system-ui, sans-serif;
  line-height: 1.5;
}

button {
  min-height: 40px;
  margin: 4px 8px 0 0;
  padding: 0 12px;
}
`;

const quizJsStart = `const QUESTIONS = [
  // Add objects: { prompt, choices, answer }
];

let index = 0;
let score = 0;

function render() {
  // Show the current question in #prompt.
}

document.querySelector('#next').addEventListener('click', () => {
  // Move to the next question.
});

render();
`;

const quizJsQuestions = `const QUESTIONS = [
  { prompt: 'Which word means to praise?', choices: ['censure', 'laud', 'opaque'], answer: 1 },
  { prompt: 'Most SAT reading questions ask you to', choices: ['ignore the text', 'find evidence', 'memorize dates'], answer: 1 },
];

let index = 0;
let score = 0;

function render() {
  // Show the current question in #prompt.
}

document.querySelector('#next').addEventListener('click', () => {
  // Move to the next question.
});

render();
`;

const quizJsPrompt = `const QUESTIONS = [
  { prompt: 'Which word means to praise?', choices: ['censure', 'laud', 'opaque'], answer: 1 },
  { prompt: 'Most SAT reading questions ask you to', choices: ['ignore the text', 'find evidence', 'memorize dates'], answer: 1 },
];

let index = 0;
let score = 0;
const promptEl = document.querySelector('#prompt');

function render() {
  const question = QUESTIONS[index];
  promptEl.textContent = question ? question.prompt : 'Quiz finished';
}

document.querySelector('#next').addEventListener('click', () => {
  // Move to the next question.
});

render();
`;

const quizJsScore = `const QUESTIONS = [
  { prompt: 'Which word means to praise?', choices: ['censure', 'laud', 'opaque'], answer: 1 },
  { prompt: 'Most SAT reading questions ask you to', choices: ['ignore the text', 'find evidence', 'memorize dates'], answer: 1 },
];

let index = 0;
let score = 0;
let locked = false;
const promptEl = document.querySelector('#prompt');
const choicesEl = document.querySelector('#choices');
const scoreEl = document.querySelector('#score');
const feedbackEl = document.querySelector('#feedback');

function render() {
  const question = QUESTIONS[index];
  promptEl.textContent = question ? question.prompt : 'Quiz finished';
  choicesEl.textContent = '';
  if (!question) return;
  question.choices.forEach((choice, choiceIndex) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = choice;
    button.addEventListener('click', () => choose(choiceIndex));
    choicesEl.appendChild(button);
  });
  locked = false;
}

function choose(choiceIndex) {
  if (locked) return;
  locked = true;
  const question = QUESTIONS[index];
  if (choiceIndex === question.answer) {
    score += 1;
    feedbackEl.textContent = 'That matches.';
  } else {
    feedbackEl.textContent = 'Not this one.';
  }
  scoreEl.textContent = 'Score: ' + score;
}

document.querySelector('#next').addEventListener('click', () => {
  // Move to the next question.
});

render();
`;

const quizJsNext = quizJsScore.replace(
  `document.querySelector('#next').addEventListener('click', () => {
  // Move to the next question.
});`,
  `document.querySelector('#next').addEventListener('click', () => {
  if (index < QUESTIONS.length) index += 1;
  render();
});`,
);

const quizJsDone = `const QUESTIONS = [
  { prompt: 'Which word means to praise?', choices: ['censure', 'laud', 'opaque'], answer: 1 },
  { prompt: 'Most SAT reading questions ask you to', choices: ['ignore the text', 'find evidence', 'memorize dates'], answer: 1 },
];

let index = 0;
let score = 0;
let locked = false;
const promptEl = document.querySelector('#prompt');
const choicesEl = document.querySelector('#choices');
const scoreEl = document.querySelector('#score');
const feedbackEl = document.querySelector('#feedback');
const nextBtn = document.querySelector('#next');

function render() {
  const question = QUESTIONS[index];
  choicesEl.textContent = '';
  if (!question) {
    promptEl.textContent = 'Quiz finished';
    feedbackEl.textContent = 'Score ' + score + ' of ' + QUESTIONS.length;
    nextBtn.hidden = true;
    return;
  }
  promptEl.textContent = question.prompt;
  question.choices.forEach((choice, choiceIndex) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = choice;
    button.addEventListener('click', () => choose(choiceIndex));
    choicesEl.appendChild(button);
  });
  feedbackEl.textContent = '';
  locked = false;
}

function choose(choiceIndex) {
  if (locked) return;
  locked = true;
  const question = QUESTIONS[index];
  if (choiceIndex === question.answer) {
    score += 1;
    feedbackEl.textContent = 'That matches.';
  } else {
    feedbackEl.textContent = 'Not this one.';
  }
  scoreEl.textContent = 'Score: ' + score;
}

nextBtn.addEventListener('click', () => {
  if (!locked && QUESTIONS[index]) {
    feedbackEl.textContent = 'Pick an answer first.';
    return;
  }
  index += 1;
  render();
});

render();
`;

const cardsHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SAT words</title>
</head>
<body>
  <main>
    <h1>SAT words</h1>
    <p id="progress">Card 1</p>
    <button id="card" type="button"><span id="face">word</span></button>
    <div class="row">
      <button id="prev" type="button">Previous</button>
      <button id="next" type="button">Next</button>
      <button id="known" type="button">I know this</button>
    </div>
    <p id="known-count">Known: 0</p>
  </main>
</body>
</html>
`;

const cardsCss = `body {
  margin: 24px;
  font-family: Inter, system-ui, sans-serif;
}

#card {
  display: block;
  width: min(100%, 360px);
  min-height: 140px;
  margin: 12px 0;
  text-align: left;
  padding: 20px;
}

.row button {
  min-height: 40px;
  margin-right: 8px;
  padding: 0 12px;
}
`;

const cardsJsStart = `const CARDS = [
  // { word, definition }
];

let index = 0;
let showingDefinition = false;
const known = new Set();

function render() {
  // Put the current word in #face.
}

document.querySelector('#card').addEventListener('click', () => {
  // Flip between the word and the definition.
});

render();
`;

const cardsJsData = `const CARDS = [
  { word: 'laud', definition: 'to praise' },
  { word: 'ambiguous', definition: 'open to more than one meaning' },
  { word: 'pragmatic', definition: 'dealing with things sensibly' },
];

let index = 0;
let showingDefinition = false;
const known = new Set();

function render() {
  // Put the current word in #face.
}

document.querySelector('#card').addEventListener('click', () => {
  // Flip between the word and the definition.
});

render();
`;

const cardsJsWord = `const CARDS = [
  { word: 'laud', definition: 'to praise' },
  { word: 'ambiguous', definition: 'open to more than one meaning' },
  { word: 'pragmatic', definition: 'dealing with things sensibly' },
];

let index = 0;
let showingDefinition = false;
const known = new Set();
const face = document.querySelector('#face');
const progress = document.querySelector('#progress');

function render() {
  const card = CARDS[index];
  face.textContent = card.word;
  showingDefinition = false;
  progress.textContent = 'Card ' + (index + 1) + ' of ' + CARDS.length;
}

document.querySelector('#card').addEventListener('click', () => {
  // Flip between the word and the definition.
});

render();
`;

const cardsJsFlip = `const CARDS = [
  { word: 'laud', definition: 'to praise' },
  { word: 'ambiguous', definition: 'open to more than one meaning' },
  { word: 'pragmatic', definition: 'dealing with things sensibly' },
];

let index = 0;
let showingDefinition = false;
const known = new Set();
const face = document.querySelector('#face');
const progress = document.querySelector('#progress');

function render() {
  const card = CARDS[index];
  face.textContent = showingDefinition ? card.definition : card.word;
  progress.textContent = 'Card ' + (index + 1) + ' of ' + CARDS.length;
}

document.querySelector('#card').addEventListener('click', () => {
  showingDefinition = !showingDefinition;
  render();
});

render();
`;

const cardsJsNav = `const CARDS = [
  { word: 'laud', definition: 'to praise' },
  { word: 'ambiguous', definition: 'open to more than one meaning' },
  { word: 'pragmatic', definition: 'dealing with things sensibly' },
];

let index = 0;
let showingDefinition = false;
const known = new Set();
const face = document.querySelector('#face');
const progress = document.querySelector('#progress');

function render() {
  const card = CARDS[index];
  face.textContent = showingDefinition ? card.definition : card.word;
  progress.textContent = 'Card ' + (index + 1) + ' of ' + CARDS.length;
}

document.querySelector('#card').addEventListener('click', () => {
  showingDefinition = !showingDefinition;
  render();
});

document.querySelector('#next').addEventListener('click', () => {
  index = (index + 1) % CARDS.length;
  showingDefinition = false;
  render();
});

document.querySelector('#prev').addEventListener('click', () => {
  index = (index - 1 + CARDS.length) % CARDS.length;
  showingDefinition = false;
  render();
});

render();
`;

const cardsJsDone = `const CARDS = [
  { word: 'laud', definition: 'to praise' },
  { word: 'ambiguous', definition: 'open to more than one meaning' },
  { word: 'pragmatic', definition: 'dealing with things sensibly' },
];

let index = 0;
let showingDefinition = false;
const known = new Set();
const face = document.querySelector('#face');
const progress = document.querySelector('#progress');
const knownCount = document.querySelector('#known-count');

function render() {
  const card = CARDS[index];
  face.textContent = showingDefinition ? card.definition : card.word;
  progress.textContent = 'Card ' + (index + 1) + ' of ' + CARDS.length;
  knownCount.textContent = 'Known: ' + known.size;
}

document.querySelector('#card').addEventListener('click', () => {
  showingDefinition = !showingDefinition;
  render();
});

document.querySelector('#next').addEventListener('click', () => {
  index = (index + 1) % CARDS.length;
  showingDefinition = false;
  render();
});

document.querySelector('#prev').addEventListener('click', () => {
  index = (index - 1 + CARDS.length) % CARDS.length;
  showingDefinition = false;
  render();
});

document.querySelector('#known').addEventListener('click', () => {
  const card = CARDS[index];
  if (known.has(card.word)) known.delete(card.word);
  else known.add(card.word);
  render();
});

render();
`;

const guessStart = `import random

secret = 0
guesses = []
tries = 0

print("secret", secret)
print("guesses", guesses)
print("tries", tries)
`;

const guessSecret = `import random

secret = random.randint(1, 20)
guesses = []
tries = 0

print("secret", secret)
print("guesses", guesses)
print("tries", tries)
`;

const guessList = `import random

secret = random.randint(1, 20)
guesses = [5, 12, 9]
tries = 0

print("secret", secret)
for guess in guesses:
    print("trying", guess)
print("tries", tries)
`;

const guessCompare = `import random

secret = random.randint(1, 20)
guesses = [5, 12, 9]
tries = 0

print("secret", secret)
for guess in guesses:
    if guess < secret:
        print(guess, "is lower")
    elif guess > secret:
        print(guess, "is higher")
    else:
        print(guess, "is correct")
print("tries", tries)
`;

const guessCount = `import random

secret = random.randint(1, 20)
guesses = [5, 12, 9]
tries = 0

print("secret", secret)
for guess in guesses:
    tries = tries + 1
    if guess < secret:
        print(guess, "is lower")
    elif guess > secret:
        print(guess, "is higher")
    else:
        print(guess, "is correct")
print("tries", tries)
`;

const guessDone = `import random

secret = random.randint(1, 20)
guesses = [5, 12, 9, secret]
tries = 0
won = False

print("secret", secret)
for guess in guesses:
    tries = tries + 1
    if guess < secret:
        print(guess, "is lower")
    elif guess > secret:
        print(guess, "is higher")
    else:
        print(guess, "is correct")
        won = True
        break

if won:
    print("finished in", tries, "tries")
else:
    print("out of guesses after", tries, "tries")
`;

const todoHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>To-do</title>
</head>
<body>
  <main>
    <h1>To-do</h1>
    <form id="todo-form">
      <input id="todo-input" type="text" placeholder="Add a task" />
      <button type="submit">Add</button>
    </form>
    <ul id="todo-list"></ul>
  </main>
</body>
</html>
`;

const todoCss = `body {
  margin: 24px;
  font-family: Inter, system-ui, sans-serif;
}

form {
  display: flex;
  gap: 8px;
}

input, button {
  min-height: 40px;
  font: inherit;
}

li.done {
  text-decoration: line-through;
}
`;

const todoJsStart = `const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value;
  // Read the task and add it to the list.
});
`;

const todoJsRead = `const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  console.log(text);
});
`;

const todoJsAdd = `const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  const item = document.createElement('li');
  item.textContent = text;
  list.appendChild(item);
  input.value = '';
});
`;

const todoJsDone = `const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  const item = document.createElement('li');
  item.textContent = text;
  list.appendChild(item);
  input.value = '';
});

list.addEventListener('click', (event) => {
  const item = event.target.closest('li');
  if (!item) return;
  item.classList.toggle('done');
});
`;

const todoJsGuard = `const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const item = document.createElement('li');
  item.textContent = text;
  list.appendChild(item);
  input.value = '';
});

list.addEventListener('click', (event) => {
  const item = event.target.closest('li');
  if (!item) return;
  item.classList.toggle('done');
});
`;

export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    id: 'personal-site',
    title: 'Personal website',
    summary: 'A one-page site with your name, a short bio, and a contact toggle.',
    kind: 'web',
    intro: 'This is a one-page site. Start with step 1. Learn mode gives a hint. Build mode drafts the step so you can accept or reject it.',
    files: [
      file('index.html', personalHtmlStart),
      file('styles.css', personalCssStart),
      file('script.js', personalJsStart),
    ],
    steps: [
      {
        id: 'name',
        title: 'Put a name in the heading',
        instruction: 'Replace “Your name” in the h1. An example name is fine if you want to change it later.',
        hint: 'The heading is the h1 in index.html. Change the text between the tags, and leave the tags in place.',
        files: [{ path: 'index.html', content: personalHtmlNamed }],
      },
      {
        id: 'bio',
        title: 'Write a one-sentence bio',
        instruction: 'Replace the placeholder in the About paragraph with one sentence.',
        hint: 'Find the paragraph whose id is bio. One sentence is enough. What do you want a visitor to know?',
        files: [{ path: 'index.html', content: personalHtmlBio }],
      },
      {
        id: 'style',
        title: 'Give the page a type scale',
        instruction: 'In the stylesheet, set a text color, cap the width, and make the heading larger than the body.',
        hint: 'styles.css already sets the font. Add a max-width on the header and main, and a larger font-size on h1.',
        files: [{ path: 'styles.css', content: personalCssStyled }],
      },
      {
        id: 'projects',
        title: 'Add a second project',
        instruction: 'Add another list item under Projects.',
        hint: 'The list id is project-list. A new li goes next to the one that is already there.',
        files: [{ path: 'index.html', content: personalHtmlProjects }],
      },
      {
        id: 'contact',
        title: 'Toggle the contact line',
        instruction: 'When the button is clicked, show or hide the contact paragraph and update the button label.',
        hint: 'script.js already selects the button and the paragraph. The paragraph uses the hidden attribute. Flip that, then set the button text.',
        files: [{ path: 'script.js', content: personalJsDone }],
      },
    ],
  },
  {
    id: 'quiz-game',
    title: 'Quiz game',
    summary: 'Two questions, a score, and a result when the quiz ends.',
    kind: 'web',
    intro: 'This quiz has empty questions on purpose. Fill them in, then show one question at a time.',
    files: [
      file('index.html', quizHtml),
      file('styles.css', quizCss),
      file('script.js', quizJsStart),
    ],
    steps: [
      {
        id: 'questions',
        title: 'Add two questions',
        instruction: 'Each question needs a prompt, a choices array, and the index of the right choice.',
        hint: 'Look at the QUESTIONS array in script.js. An object can hold prompt, choices, and answer. answer is the position in choices, starting at 0.',
        files: [{ path: 'script.js', content: quizJsQuestions }],
      },
      {
        id: 'prompt',
        title: 'Show the current question',
        instruction: 'render should write the current prompt into the page.',
        hint: 'QUESTIONS[index] is the current object. Set the text of the element with id prompt.',
        files: [{ path: 'script.js', content: quizJsPrompt }],
      },
      {
        id: 'score',
        title: 'Check an answer and update the score',
        instruction: 'Render a button per choice. A correct click adds 1 to the score.',
        hint: 'Create a button for each choice. Compare the clicked position with question.answer before you change score.',
        files: [{ path: 'script.js', content: quizJsScore }],
      },
      {
        id: 'next',
        title: 'Move to the next question',
        instruction: 'The Next button should advance index and call render again.',
        hint: 'Add 1 to index, then call render. What should happen when index passes the last question?',
        files: [{ path: 'script.js', content: quizJsNext }],
      },
      {
        id: 'end',
        title: 'Show a result when the quiz ends',
        instruction: 'After the last question, show the score and hide Next.',
        hint: 'If QUESTIONS[index] is missing, you are past the end. Write the score into the feedback line.',
        files: [{ path: 'script.js', content: quizJsDone }],
      },
    ],
  },
  {
    id: 'sat-flashcards',
    title: 'SAT flashcards',
    summary: 'Flip a card, move through a small deck, and mark words you know.',
    kind: 'web',
    intro: 'A small SAT word deck. The card starts empty so you can add the words yourself.',
    files: [
      file('index.html', cardsHtml),
      file('styles.css', cardsCss),
      file('script.js', cardsJsStart),
    ],
    steps: [
      {
        id: 'cards',
        title: 'Add three word cards',
        instruction: 'Each card needs a word and a short definition.',
        hint: 'CARDS is an array of objects. Two fields are enough: word and definition. Add three.',
        files: [{ path: 'script.js', content: cardsJsData }],
      },
      {
        id: 'show-word',
        title: 'Show the current word',
        instruction: 'render should put the current word on the card and update the card count.',
        hint: 'CARDS[index].word is the text for #face. The progress line can say which card this is.',
        files: [{ path: 'script.js', content: cardsJsWord }],
      },
      {
        id: 'flip',
        title: 'Flip to the definition',
        instruction: 'Clicking the card switches between the word and the definition.',
        hint: 'You already have showingDefinition. Flip that boolean, then render the matching field.',
        files: [{ path: 'script.js', content: cardsJsFlip }],
      },
      {
        id: 'move',
        title: 'Add previous and next',
        instruction: 'Next and Previous change index and show the word side again.',
        hint: 'Keep index inside the array. The remainder operator wraps around. Reset showingDefinition when you move.',
        files: [{ path: 'script.js', content: cardsJsNav }],
      },
      {
        id: 'known',
        title: 'Count words you know',
        instruction: 'I know this toggles the current word in a set and updates the count.',
        hint: 'known is a Set. Add the word if it is missing, delete it if it is already there, then write known.size into the page.',
        files: [{ path: 'script.js', content: cardsJsDone }],
      },
    ],
  },
  {
    id: 'number-guess',
    title: 'Number guessing game',
    summary: 'Python picks a number. A list of guesses prints lower, higher, or correct.',
    kind: 'python',
    intro: 'Python runs in the browser. This runner cannot ask for typed input, so guesses live in a list you can change and run again.',
    files: [file('game.py', guessStart)],
    steps: [
      {
        id: 'secret',
        title: 'Pick a secret number',
        instruction: 'Set secret to a random integer from 1 to 20 and print it while you learn.',
        hint: 'random is already imported. randint(1, 20) returns one integer in that range. Assign it to secret.',
        files: [{ path: 'game.py', content: guessSecret }],
      },
      {
        id: 'guesses',
        title: 'Try a list of guesses',
        instruction: 'Put at least three numbers in guesses and print each one.',
        hint: 'A list looks like [5, 12, 9]. A for loop visits each number. Print the number inside the loop.',
        files: [{ path: 'game.py', content: guessList }],
      },
      {
        id: 'compare',
        title: 'Say lower, higher, or correct',
        instruction: 'Compare each guess with secret and print which way to go.',
        hint: 'if guess < secret means the guess is lower. elif covers greater. else means it matched.',
        files: [{ path: 'game.py', content: guessCompare }],
      },
      {
        id: 'count',
        title: 'Count the guesses',
        instruction: 'Increase tries by one on every guess, then print the total.',
        hint: 'tries = tries + 1 belongs inside the loop, before you print the comparison.',
        files: [{ path: 'game.py', content: guessCount }],
      },
      {
        id: 'stop',
        title: 'Stop when the guess is correct',
        instruction: 'Leave the loop on a correct guess and print whether the game was won.',
        hint: 'break ends the loop early. A boolean can remember that a guess matched, so the line after the loop knows which message to print.',
        files: [{ path: 'game.py', content: guessDone }],
      },
    ],
  },
  {
    id: 'todo-list',
    title: 'To-do list',
    summary: 'Add tasks, skip empty ones, and mark a task done.',
    kind: 'web',
    intro: 'The form is on the page. The script still has to read it, add a row, and mark one done.',
    files: [
      file('index.html', todoHtml),
      file('styles.css', todoCss),
      file('script.js', todoJsStart),
    ],
    steps: [
      {
        id: 'read',
        title: 'Read the input',
        instruction: 'On submit, take the trimmed text from the field. Log it so you can see it in the browser console.',
        hint: 'The submit handler already calls preventDefault and reads input.value. trim() removes extra spaces. console.log shows the text when you run the preview.',
        files: [{ path: 'script.js', content: todoJsRead }],
      },
      {
        id: 'add',
        title: 'Add the task to the list',
        instruction: 'Create a list item, set its text, and append it. Clear the field.',
        hint: 'document.createElement("li") makes the row. appendChild puts it in #todo-list. Set input.value to an empty string afterward.',
        files: [{ path: 'script.js', content: todoJsAdd }],
      },
      {
        id: 'done',
        title: 'Mark a task done',
        instruction: 'Clicking a row toggles a done class. The stylesheet draws a line through it.',
        hint: 'Listen for click on the list, not on each future row. closest("li") finds the row. classList.toggle("done") flips the class.',
        files: [{ path: 'script.js', content: todoJsDone }],
      },
      {
        id: 'empty',
        title: 'Skip empty tasks',
        instruction: 'If the trimmed text is empty, return before you add a row.',
        hint: 'You already trim the text. An empty string is falsy. Return early so appendChild never runs.',
        files: [{ path: 'script.js', content: todoJsGuard }],
      },
    ],
  },
];

export function templateById(id: string | null | undefined): CodeTemplate | undefined {
  if (!id) return undefined;
  return CODE_TEMPLATES.find((template) => template.id === id);
}

export function createProject(template: CodeTemplate, id?: string): CodeProject {
  const projectId = id ?? (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `project-${Date.now()}`);
  return {
    id: projectId,
    templateId: template.id,
    title: template.title,
    files: template.files.map((item) => ({ ...item })),
    activePath: template.files[0]?.path ?? '',
    completedStepIds: [],
    mode: 'learn',
    messages: [{ role: 'assistant', content: template.intro }],
  };
}
