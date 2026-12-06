import { loadTasks, addTask, updateTask, deleteTask, onTasksChanged } from "../lib/tasks.js";

const form = document.getElementById("add-form");
const input = document.getElementById("add-input");
const hint = document.getElementById("add-hint");
const list = document.getElementById("task-list");
const empty = document.getElementById("empty");

let editingId = null; // 수정 중에는 다시 그리지 않음

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) {
    hint.hidden = false;
    input.focus();
    return;
  }
  hint.hidden = true;
  input.value = "";
  await addTask(title);
});

input.addEventListener("input", () => {
  if (input.value.trim()) hint.hidden = true;
});

function render(tasks) {
  if (editingId) return;
  list.replaceChildren(...tasks.map(renderTask));
  empty.hidden = tasks.length > 0;
}

function renderTask(task) {
  const li = document.createElement("li");
  li.className = "task" + (task.done ? " done" : "");

  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = task.done;
  check.title = task.done ? "미완료로 되돌리기" : "완료";
  check.addEventListener("change", () => updateTask(task.id, { done: check.checked }));

  const title = document.createElement("span");
  title.className = "title";
  title.textContent = task.title;
  title.title = "더블클릭해서 수정";
  title.addEventListener("dblclick", () => startEdit(li, title, task));

  const editBtn = document.createElement("button");
  editBtn.textContent = "수정";
  editBtn.addEventListener("click", () => startEdit(li, title, task));

  const delBtn = document.createElement("button");
  delBtn.textContent = "삭제";
  delBtn.addEventListener("click", () => deleteTask(task.id));

  li.append(check, title, editBtn, delBtn);
  return li;
}

function startEdit(li, titleEl, task) {
  if (editingId) return;
  editingId = task.id;

  const field = document.createElement("input");
  field.type = "text";
  field.className = "edit-input";
  field.maxLength = 200;
  field.value = task.title;
  titleEl.replaceWith(field);
  field.focus();
  field.select();

  let finished = false;
  const finish = async (save) => {
    if (finished) return;
    finished = true;
    const value = field.value.trim();
    editingId = null;
    if (save && value && value !== task.title) {
      await updateTask(task.id, { title: value }); // onChanged가 다시 그림
    } else {
      render(await loadTasks());
    }
  };

  field.addEventListener("keydown", (e) => {
    if (e.isComposing) return; // 한글 조합 중 Enter 무시
    if (e.key === "Enter") finish(true);
    else if (e.key === "Escape") {
      e.preventDefault(); // 팝업이 닫히지 않게
      finish(false);
    }
  });
  field.addEventListener("blur", () => finish(true));
}

onTasksChanged(render);
render(await loadTasks());
