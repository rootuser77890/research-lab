// Change this number for the counter experiment.
const step = 1;
const find = selector => document.querySelector(selector);
const result = find('#result');
find('#add').onclick = () => result.value = Number(result.value) + step;
find('#reset').onclick = () => result.value = 0;

// Keep your work in this browser across page reloads.
const boxes = [...document.querySelectorAll('input')];
const notes = find('textarea');
const saved = JSON.parse(localStorage.getItem('lab') || '{}');
notes.value = saved.notes || '';
document.body.classList.toggle('dark', !!saved.dark);
boxes.forEach((box,i) => box.checked = !!saved.done?.[i]);
function update(){
  const done = boxes.map(box => box.checked);
  const total = done.filter(Boolean).length;
  const dark = document.body.classList.contains('dark');
  find('#progress').value = total;
  find('#count').textContent = total + ' of 3 complete';
  find('#theme').textContent = dark ? '☀' : '☾';
  find('#start').textContent = total === 3 ? 'Review lessons →' : total ? 'Continue learning →' : 'Start learning →';
  localStorage.setItem('lab', JSON.stringify({done, dark, notes:notes.value}));
}
boxes.forEach(box => box.onchange = update);
notes.oninput = update;
find('#theme').onclick = () => { document.body.classList.toggle('dark'); update(); };
update();
