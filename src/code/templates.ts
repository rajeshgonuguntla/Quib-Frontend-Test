import type { CodeTemplate, ProjectFile } from './model';

const file = (path: string, language: ProjectFile['language'], content: string): ProjectFile => ({
  path,
  language,
  content: content.replace(/^\n/, ''),
});

const personalHtml = file('index.html', 'html', `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>My site</title>
</head>
<body>
  <header>
    <h1 id="greeting">Hello, I'm a Cubit builder</h1>
    <p>This page is a work in progress.</p>
  </header>
  <main>
    <h2>Projects</h2>
    <ul id="projects"></ul>
    <button id="wave" type="button">Say hello</button>
  </main>
</body>
</html>
`);

const personalCss = file('styles.css', 'css', `
body {
  margin: 0;
  padding: 32px;
  font-family: Inter, system-ui, sans-serif;
  background: #ffffff;
  color: #0a0a0a;
}
button {
  background: #e8650a;
  color: #ffffff;
  border: 0;
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 16px;
}
`);

const personalJs = file('script.js', 'javascript', `
const projects = [];

function renderProjects() {
  const list = document.querySelector('#projects');
  list.textContent = '';
  for (const name of projects) {
    const item = document.createElement('li');
    item.textContent = name;
    list.appendChild(item);
  }
}

document.querySelector('#wave').addEventListener('click', () => {
  const greeting = document.querySelector('#greeting');
  greeting.textContent = 'Hello from my site';
});

renderProjects();
`);

const personalHtmlNamed = personalHtml.content.replace(
  'Hello, I\'m a Cubit builder',
  'Hello, I\'m Sam',
);

const personalJsProjects = personalJs.content.replace(
  'const projects = [];',
  'const projects = ["Word game", "SAT flashcards"];',
);

const personalCssStyled = personalCss.content.replace(
  'background: #ffffff;',
  'background: #f6f6f6;',
).replace(
  'color: #0a0a0a;',
  'color: #0a0a0a;\n}\nh1 {\n  font-size: 40px;',
);

const personalJsNamed = personalJsProjects.replace(
  "greeting.textContent = 'Hello from my site';",
  "greeting.textContent = 'Hello, I\\'m Sam';",
);

const quizHtml = file('index.html', 'html', `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Quiz game</title>
</head>
<body>
  <p id="score">Score: 0</p>
  <h1 id="prompt">Loading…</h1>
  <div id="choices"></div>
  <p id="result"></p>
</body>
</html>
`);

const quizCss = file('styles.css', 'css', `
body {
  margin: 0;
  padding: 32px;
  font-family: Inter, system-ui, sans-serif;
  background: #ffffff;
  color: #0a0a0a;
}
button {
  display: block;
  margin: 8px 0;
  min-height: 44px;
  padding: 10px 14px;
  border: 1px solid #eaeaea;
  border-radius: 8px;
  background: #ffffff;
  font-size: 16px;
}
`);

const quizJs = file('quiz.js', 'javascript', `
const questions = [
  {
    prompt: 'Which word means the opposite of scarce?',
    choices: ['rare', 'abundant', 'tiny'],
    answer: 1,
  },
  {
    prompt: 'A concise sentence is one that is…',
    choices: ['long and detailed', 'short and clear', 'hard to read'],
    answer: 1,
  },
];

let index = 0;
let score = 0;

function showQuestion() {
  const question = questions[index];
  document.querySelector('#prompt').textContent = question.prompt;
  document.querySelector('#score').textContent = 'Score: ' + score;
  const choices = document.querySelector('#choices');
  choices.textContent = '';
  question.choices.forEach((choice, choiceIndex) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = choice;
    button.addEventListener('click', () => choose(choiceIndex));
    choices.appendChild(button);
  });
}

function choose(choiceIndex) {
  const question = questions[index];
  const result = document.querySelector('#result');
  result.textContent = 'You picked choice ' + choiceIndex;
}

showQuestion();
`);

const quizJsChecked = quizJs.content.replace(
  "result.textContent = 'You picked choice ' + choiceIndex;",
  `if (choiceIndex === question.answer) {
    result.textContent = 'Correct';
  } else {
    result.textContent = 'Try again';
  }`,
);

const quizJsScored = quizJsChecked.replace(
  `if (choiceIndex === question.answer) {
    result.textContent = 'Correct';
  } else {
    result.textContent = 'Try again';
  }`,
  `if (choiceIndex === question.answer) {
    score += 1;
    result.textContent = 'Correct';
  } else {
    result.textContent = 'Try again';
  }
  document.querySelector('#score').textContent = 'Score: ' + score;`,
);

const quizJsNext = quizJsScored.replace(
  "document.querySelector('#score').textContent = 'Score: ' + score;",
  `document.querySelector('#score').textContent = 'Score: ' + score;
  if (choiceIndex === question.answer) {
    index += 1;
    if (index >= questions.length) {
      result.textContent = 'Finished. Score: ' + score;
      return;
    }
    showQuestion();
  }`,
);

const cardHtml = file('index.html', 'html', `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SAT flashcards</title>
</head>
<body>
  <p id="count"></p>
  <button id="face" type="button">Loading…</button>
  <div class="row">
    <button id="flip" type="button">Flip</button>
    <button id="next" type="button">Next card</button>
  </div>
</body>
</html>
`);

const cardCss = file('styles.css', 'css', `
body {
  margin: 0;
  padding: 32px;
  font-family: Inter, system-ui, sans-serif;
  background: #ffffff;
  color: #0a0a0a;
}
#face {
  display: block;
  width: min(100%, 420px);
  min-height: 160px;
  margin: 12px 0;
  padding: 24px;
  border: 1px solid #eaeaea;
  border-radius: 12px;
  background: #f5f5f5;
  font-size: 22px;
  text-align: left;
}
.row button {
  min-height: 44px;
  margin-right: 8px;
  padding: 10px 14px;
  border: 0;
  border-radius: 8px;
  background: #e8650a;
  color: #ffffff;
  font-size: 16px;
}
`);

const cardJs = file('cards.js', 'javascript', `
const cards = [
  { term: 'ambiguous', meaning: 'open to more than one meaning' },
  { term: 'concise', meaning: 'short and clear' },
  { term: 'infer', meaning: 'decide from evidence, without being told directly' },
  { term: 'undermine', meaning: 'weaken an idea or argument' },
];

let index = 0;
let showingMeaning = false;

function render() {
  const card = cards[index];
  document.querySelector('#face').textContent = showingMeaning ? card.meaning : card.term;
  document.querySelector('#count').textContent = (index + 1) + ' of ' + cards.length;
}

document.querySelector('#flip').addEventListener('click', () => {
  document.querySelector('#face').textContent = 'Flip is not wired up yet';
});

document.querySelector('#next').addEventListener('click', () => {
  document.querySelector('#face').textContent = 'Next is not wired up yet';
});

render();
`);

const cardJsFlip = cardJs.content.replace(
  `document.querySelector('#flip').addEventListener('click', () => {
  document.querySelector('#face').textContent = 'Flip is not wired up yet';
});`,
  `document.querySelector('#flip').addEventListener('click', () => {
  showingMeaning = !showingMeaning;
  render();
});`,
);

const cardJsNext = cardJsFlip.replace(
  `document.querySelector('#next').addEventListener('click', () => {
  document.querySelector('#face').textContent = 'Next is not wired up yet';
});`,
  `document.querySelector('#next').addEventListener('click', () => {
  index = (index + 1) % cards.length;
  showingMeaning = false;
  render();
});`,
);

const cardJsWithKnown = `${cardJsNext.replace(
  'let showingMeaning = false;',
  'let showingMeaning = false;\nlet known = 0;',
).replace(
  `document.querySelector('#count').textContent = (index + 1) + ' of ' + cards.length;`,
  `document.querySelector('#count').textContent = (index + 1) + ' of ' + cards.length + ' · known ' + known;`,
)}

document.querySelector('#face').addEventListener('click', () => {
  if (!showingMeaning) return;
  known += 1;
  render();
});
`;

const guessStart = file('main.py', 'python', `
import random

secret = random.randint(1, 20)
print("I'm thinking of a number from 1 to 20.")
print("Next step: ask the player for a guess.")
`);

const guessOnce = file('main.py', 'python', `
import random

secret = random.randint(1, 20)
print("I'm thinking of a number from 1 to 20.")
guess = int(input("Your guess: "))
print("You guessed", guess)
`);

const guessCompare = file('main.py', 'python', `
import random

secret = random.randint(1, 20)
print("I'm thinking of a number from 1 to 20.")
guess = int(input("Your guess: "))
if guess == secret:
    print("Correct")
elif guess < secret:
    print("Too low")
else:
    print("Too high")
`);

const guessLoop = file('main.py', 'python', `
import random

secret = random.randint(1, 20)
print("I'm thinking of a number from 1 to 20.")
while True:
    guess = int(input("Your guess: "))
    if guess == secret:
        print("Correct")
        break
    if guess < secret:
        print("Too low")
    else:
        print("Too high")
`);

const todoHtml = file('index.html', 'html', `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>To-do list</title>
</head>
<body>
  <h1>Today</h1>
  <form id="add-form">
    <input id="task-input" type="text" placeholder="Add a task" />
    <button type="submit">Add</button>
  </form>
  <ul id="tasks"></ul>
</body>
</html>
`);

const todoCss = file('styles.css', 'css', `
body {
  margin: 0;
  padding: 32px;
  font-family: Inter, system-ui, sans-serif;
  background: #ffffff;
  color: #0a0a0a;
}
input, button {
  min-height: 44px;
  font-size: 16px;
}
button {
  margin-left: 8px;
  padding: 10px 14px;
  border: 0;
  border-radius: 8px;
  background: #e8650a;
  color: #ffffff;
}
li { margin: 8px 0; }
`);

const todoJs = file('todo.js', 'javascript', `
const tasks = [];

function render() {
  const list = document.querySelector('#tasks');
  list.textContent = '';
  for (const task of tasks) {
    const item = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = task.text;
    if (task.done) label.style.textDecoration = 'line-through';
    item.appendChild(label);
    list.appendChild(item);
  }
}

document.querySelector('#add-form').addEventListener('submit', (event) => {
  event.preventDefault();
});

render();
`);

const todoJsAdd = todoJs.content.replace(
  `document.querySelector('#add-form').addEventListener('submit', (event) => {
  event.preventDefault();
});`,
  `document.querySelector('#add-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.querySelector('#task-input');
  const text = input.value.trim();
  if (!text) return;
  tasks.push({ text, done: false });
  input.value = '';
  render();
});`,
);

const todoJsDone = todoJsAdd.replace(
  `item.appendChild(label);
    list.appendChild(item);`,
  `label.addEventListener('click', () => {
      task.done = !task.done;
      render();
    });
    item.appendChild(label);
    list.appendChild(item);`,
);

const todoJsDelete = todoJsDone.replace(
  `item.appendChild(label);
    list.appendChild(item);`,
  `item.appendChild(label);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.addEventListener('click', () => {
      const at = tasks.indexOf(task);
      if (at >= 0) tasks.splice(at, 1);
      render();
    });
    item.appendChild(remove);
    list.appendChild(item);`,
);

export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    id: 'personal-site',
    title: 'Personal website',
    summary: 'A one-page site with your name, a short project list, and a button.',
    runtime: 'web',
    files: [personalHtml, personalCss, personalJs],
    steps: [
      {
        id: 'name',
        title: 'Put your name in the heading',
        body: 'The preview already runs. Change the heading so it uses your name.',
        hint: 'The heading is the h1 with id "greeting" in index.html. Change only the text between the tags. What name should a visitor see?',
        proposals: [{ path: 'index.html', nextContent: personalHtmlNamed }],
      },
      {
        id: 'projects',
        title: 'List two projects',
        body: 'The projects array in script.js is empty. Add two names and make sure they show up in the list.',
        hint: 'renderProjects walks the projects array and adds an li for each name. What two strings would you put in that array?',
        proposals: [{ path: 'script.js', nextContent: personalJsProjects }],
      },
      {
        id: 'style',
        title: 'Change the page colors',
        body: 'Give the page a light background and make the heading larger in styles.css.',
        hint: 'body sets the background. A separate h1 rule can set font-size. Which two values do you want to try?',
        proposals: [{ path: 'styles.css', nextContent: personalCssStyled }],
      },
      {
        id: 'wave',
        title: 'Make the button say your name',
        body: 'Clicking Say hello should put your name in the heading.',
        hint: 'The click listener already finds #greeting. What sentence should textContent become?',
        proposals: [{ path: 'script.js', nextContent: personalJsNamed }],
      },
    ],
  },
  {
    id: 'quiz-game',
    title: 'Quiz game',
    summary: 'Two original vocabulary questions, a score, and a next question.',
    runtime: 'web',
    files: [quizHtml, quizCss, quizJs],
    steps: [
      {
        id: 'read',
        title: 'Read how a question is stored',
        body: 'Run the preview. Each question has a prompt, choices, and an answer index.',
        hint: 'Look at the first object in questions. answer: 1 means the second choice, because indexes start at 0. Which choice is index 1?',
      },
      {
        id: 'check',
        title: 'Say whether the choice is correct',
        body: 'choose() currently only echoes the index. Tell the player Correct or Try again.',
        hint: 'Compare choiceIndex with question.answer. Which branch should run when they match?',
        proposals: [{ path: 'quiz.js', nextContent: quizJsChecked }],
      },
      {
        id: 'score',
        title: 'Add a point for a correct answer',
        body: 'score already exists. Increase it only when the answer is right, and show it.',
        hint: 'score += 1 belongs in the correct branch, not the try-again branch. Where is that branch?',
        proposals: [{ path: 'quiz.js', nextContent: quizJsScored }],
      },
      {
        id: 'next',
        title: 'Move to the next question',
        body: 'After a correct answer, show the next question, and stop after the last one.',
        hint: 'index points at the current question. What should happen when index reaches questions.length?',
        proposals: [{ path: 'quiz.js', nextContent: quizJsNext }],
      },
    ],
  },
  {
    id: 'sat-flashcards',
    title: 'SAT flashcard app',
    summary: 'Flip original vocabulary cards and move to the next word.',
    runtime: 'web',
    files: [cardHtml, cardCss, cardJs],
    steps: [
      {
        id: 'term',
        title: 'Show the first word',
        body: 'Run the preview. The card should show a word, and the count should say which card you are on.',
        hint: 'render() reads cards[index]. The term is the word and the meaning is the definition. Which one should show before a flip?',
      },
      {
        id: 'flip',
        title: 'Flip the card',
        body: 'The Flip button should switch between the word and its meaning.',
        hint: 'showingMeaning is a boolean. Flipping means set it to the opposite, then call render(). What is the opposite of false?',
        proposals: [{ path: 'cards.js', nextContent: cardJsFlip }],
      },
      {
        id: 'next',
        title: 'Go to the next card',
        body: 'Next card should advance, wrap around after the last card, and show the word again.',
        hint: 'index can move with % cards.length so it wraps. Should showingMeaning stay true on a new card?',
        proposals: [{ path: 'cards.js', nextContent: cardJsNext }],
      },
      {
        id: 'known',
        title: 'Count cards you know',
        body: 'Clicking the face while the meaning is showing should increase a known count.',
        hint: 'known needs a starting number. The click should only count when showingMeaning is true. Where would you check that?',
        proposals: [{ path: 'cards.js', nextContent: cardJsWithKnown }],
      },
    ],
  },
  {
    id: 'guessing-game',
    title: 'Number guessing game',
    summary: 'A Python game that picks a number and answers too low or too high.',
    runtime: 'python',
    files: [guessStart],
    steps: [
      {
        id: 'run',
        title: 'Run the program',
        body: 'Press Run. The program picks a secret from 1 to 20 and prints two lines. It does not ask for a guess yet.',
        hint: 'secret is created with random.randint. What do the two print lines tell the player?',
      },
      {
        id: 'guess',
        title: 'Ask for one guess',
        body: 'Use input() to read a guess and print it back. The browser will ask you for Python input.',
        hint: 'input() returns text. int(...) turns that text into a number. What happens if the player types a word instead?',
        proposals: [{ path: 'main.py', nextContent: guessOnce.content }],
      },
      {
        id: 'compare',
        title: 'Compare the guess to the secret',
        body: 'Print Correct, Too low, or Too high for that one guess.',
        hint: 'Three branches: equal, less than secret, and everything else. Which comparison matches Too low?',
        proposals: [{ path: 'main.py', nextContent: guessCompare.content }],
      },
      {
        id: 'loop',
        title: 'Repeat until the guess is correct',
        body: 'Keep asking until the player gets it, then stop.',
        hint: 'A while True loop asks again. break leaves the loop. Which branch should break?',
        proposals: [{ path: 'main.py', nextContent: guessLoop.content }],
      },
    ],
  },
  {
    id: 'todo-list',
    title: 'To-do list',
    summary: 'Add a task, mark it done, and delete it. All in the browser.',
    runtime: 'web',
    files: [todoHtml, todoCss, todoJs],
    steps: [
      {
        id: 'preview',
        title: 'Run the preview',
        body: 'You should see a heading, a text field, and an Add button. The list is empty on purpose.',
        hint: 'The form id is add-form and the list id is tasks. Which element should receive new items?',
      },
      {
        id: 'add',
        title: 'Add a task on submit',
        body: 'Read the input, store { text, done: false }, clear the field, and render.',
        hint: 'event.preventDefault() stops the page from reloading. After you push a task, which function draws the list?',
        proposals: [{ path: 'todo.js', nextContent: todoJsAdd }],
      },
      {
        id: 'done',
        title: 'Mark a task done',
        body: 'Clicking the task text should toggle task.done and draw a line through it.',
        hint: 'render() already checks task.done for the line-through. The click handler only needs to flip that boolean. What is the opposite of task.done?',
        proposals: [{ path: 'todo.js', nextContent: todoJsDone }],
      },
      {
        id: 'delete',
        title: 'Delete a task',
        body: 'Add a Delete button on each row that removes that task and renders again.',
        hint: 'tasks.indexOf(task) finds the row. splice removes it. After that, what do you call so the list updates?',
        proposals: [{ path: 'todo.js', nextContent: todoJsDelete }],
      },
    ],
  },
];

export function templateById(id: string | null | undefined): CodeTemplate | null {
  if (!id) return null;
  return CODE_TEMPLATES.find((template) => template.id === id) ?? null;
}
