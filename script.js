// Список всех задач
let tasks = [];

// Текущий фильтр: all, active, done, waiting
let currentFilter = "all";

// Id задачи, которую сейчас редактируем (null, если добавляем новую)
let editingId = null;

// Таймеры активных задач, которые сейчас на экране
let timers = [];

// Элементы страницы
let titleInput = document.getElementById("titleInput");
let descriptionInput = document.getElementById("descriptionInput");
let dateInput = document.getElementById("dateInput");
let saveButton = document.getElementById("saveButton");
let cancelButton = document.getElementById("cancelButton");
let formTitle = document.getElementById("formTitle");
let searchInput = document.getElementById("searchInput");
let filterBox = document.getElementById("filterBox");
let taskList = document.getElementById("taskList");
let statTotal = document.getElementById("statTotal");
let statDone = document.getElementById("statDone");
let statActive = document.getElementById("statActive");
let statWaiting = document.getElementById("statWaiting");
let statTime = document.getElementById("statTime");

// Загрузка задач из localStorage
function loadTasks() {
  let saved = localStorage.getItem("tasks");
  if (saved) {
    tasks = JSON.parse(saved);
  }
}

// Сохранение задач в localStorage
function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

// Поиск задачи по id
function findTask(id) {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id == id) {
      return tasks[i];
    }
  }
  return null;
}

// Выбор правильной формы слова (1 час, 2 часа, 5 часов)
function getWord(number, one, few, many) {
  let lastTwo = number % 100;
  let last = number % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return many;
  }
  if (last == 1) {
    return one;
  }
  if (last >= 2 && last <= 4) {
    return few;
  }
  return many;
}

// Текст статуса задачи
function getStatusText(status) {
  if (status == "active") {
    return "Выполняется";
  }
  if (status == "done") {
    return "Выполнена";
  }
  return "Ожидает";
}

// Дата из формата 2026-11-23 в формат 23.11.2026
function formatDate(dateText) {
  if (dateText == "") {
    return "не указана";
  }
  let parts = dateText.split("-");
  return parts[2] + "." + parts[1] + "." + parts[0];
}

// Время из миллисекунд в формат 14:30
function formatTime(ms) {
  if (ms == null) {
    return "—";
  }
  let date = new Date(ms);
  let hours = date.getHours();
  let minutes = date.getMinutes();
  if (hours < 10) {
    hours = "0" + hours;
  }
  if (minutes < 10) {
    minutes = "0" + minutes;
  }
  return hours + ":" + minutes;
}

// Продолжительность из миллисекунд в текст (часы, минуты, секунды)
function formatDuration(ms) {
  let totalSeconds = Math.floor(ms / 1000);
  if (totalSeconds < 1) {
    return "0 секунд";
  }
  let hours = Math.floor(totalSeconds / 3600);
  let minutes = Math.floor((totalSeconds % 3600) / 60);
  let seconds = totalSeconds % 60;
  let text = "";
  if (hours > 0) {
    text = hours + " " + getWord(hours, "час", "часа", "часов");
  }
  if (minutes > 0) {
    if (text != "") {
      text = text + " ";
    }
    text = text + minutes + " " + getWord(minutes, "минута", "минуты", "минут");
  }
  if (seconds > 0) {
    if (text != "") {
      text = text + " ";
    }
    text = text + seconds + " " + getWord(seconds, "секунда", "секунды", "секунд");
  }
  return text;
}

// Время таймера из миллисекунд в формат 01:05:09
function formatTimer(ms) {
  if (ms < 0) {
    ms = 0;
  }
  let totalSeconds = Math.floor(ms / 1000);
  let hours = Math.floor(totalSeconds / 3600);
  let minutes = Math.floor((totalSeconds % 3600) / 60);
  let seconds = totalSeconds % 60;
  if (hours < 10) {
    hours = "0" + hours;
  }
  if (minutes < 10) {
    minutes = "0" + minutes;
  }
  if (seconds < 10) {
    seconds = "0" + seconds;
  }
  return hours + ":" + minutes + ":" + seconds;
}

// Обновление таймеров активных задач (вызывается каждую секунду)
function updateTimers() {
  for (let i = 0; i < timers.length; i++) {
    let ms = Date.now() - timers[i].startTime;
    timers[i].element.textContent = "Продолжительность: " + formatTimer(ms);
  }
}

// Очистка формы и возврат в режим добавления
function resetForm() {
  titleInput.value = "";
  descriptionInput.value = "";
  dateInput.value = "";
  editingId = null;
  formTitle.textContent = "Новая задача";
  saveButton.textContent = "Добавить задачу";
  cancelButton.hidden = true;
}

// Добавление новой задачи или сохранение изменений
function saveTask() {
  let title = titleInput.value.trim();
  if (title == "") {
    alert("Введите название задачи");
    return;
  }

  if (editingId == null) {
    let newTask = {
      id: Date.now(),
      title: title,
      description: descriptionInput.value.trim(),
      date: dateInput.value,
      startTime: null,
      endTime: null,
      duration: 0,
      status: "waiting"
    };
    tasks.push(newTask);
  } else {
    let task = findTask(editingId);
    task.title = title;
    task.description = descriptionInput.value.trim();
    task.date = dateInput.value;
  }

  saveTasks();
  resetForm();
  updateStats();
  showTasks();
}

// Редактирование задачи: заполняем форму её данными
function editTask(id) {
  let task = findTask(id);
  titleInput.value = task.title;
  descriptionInput.value = task.description;
  dateInput.value = task.date;
  editingId = id;
  formTitle.textContent = "Редактирование задачи";
  saveButton.textContent = "Сохранить изменения";
  cancelButton.hidden = false;
  titleInput.focus();
}

// Удаление задачи
function deleteTask(id) {
  let answer = confirm("Удалить эту задачу?");
  if (answer == false) {
    return;
  }

  let newTasks = [];
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id != id) {
      newTasks.push(tasks[i]);
    }
  }
  tasks = newTasks;

  if (editingId == id) {
    resetForm();
  }

  saveTasks();
  updateStats();
  showTasks();
}

// Начало выполнения задачи
function startTask(id) {
  let task = findTask(id);
  if (task.status != "waiting") {
    return;
  }

  task.startTime = Date.now();
  task.status = "active";

  if (task.date == "") {
    let today = new Date();
    let month = today.getMonth() + 1;
    let day = today.getDate();
    if (month < 10) {
      month = "0" + month;
    }
    if (day < 10) {
      day = "0" + day;
    }
    task.date = today.getFullYear() + "-" + month + "-" + day;
  }

  saveTasks();
  updateStats();
  showTasks();
}

// Завершение задачи и расчёт продолжительности
function finishTask(id) {
  let task = findTask(id);
  if (task.status != "active") {
    return;
  }

  task.endTime = Date.now();
  task.duration = task.endTime - task.startTime;
  if (task.duration < 0) {
    task.duration = 0;
  }
  task.status = "done";

  saveTasks();
  updateStats();
  showTasks();
}

// Обновление статистики
function updateStats() {
  let done = 0;
  let active = 0;
  let waiting = 0;
  let totalTime = 0;

  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].status == "done") {
      done = done + 1;
      totalTime = totalTime + tasks[i].duration;
    } else if (tasks[i].status == "active") {
      active = active + 1;
    } else {
      waiting = waiting + 1;
    }
  }

  statTotal.textContent = tasks.length;
  statDone.textContent = done;
  statActive.textContent = active;
  statWaiting.textContent = waiting;

  if (totalTime == 0) {
    statTime.textContent = "0 минут";
  } else {
    statTime.textContent = formatDuration(totalTime);
  }
}

// Выбор фильтра
function setFilter(name) {
  currentFilter = name;
  let buttons = filterBox.getElementsByTagName("button");
  for (let i = 0; i < buttons.length; i++) {
    if (buttons[i].getAttribute("data-filter") == name) {
      buttons[i].className = "box18";
    } else {
      buttons[i].className = "box17";
    }
  }
  showTasks();
}

// Показ списка задач с учётом фильтра и поиска
function showTasks() {
  taskList.innerHTML = "";
  timers = [];
  let searchText = searchInput.value.toLowerCase();
  let shown = 0;

  for (let i = 0; i < tasks.length; i++) {
    let task = tasks[i];
    let matchFilter = currentFilter == "all" || task.status == currentFilter;
    let matchSearch = task.title.toLowerCase().indexOf(searchText) != -1;

    if (matchFilter && matchSearch) {
      shown = shown + 1;

      // Карточка задачи
      let card = document.createElement("article");
      card.className = "box20";

      // Верхняя строка: название и статус
      let topRow = document.createElement("div");
      topRow.className = "box21";
      let title = document.createElement("h3");
      title.className = "box22";
      title.textContent = task.title;
      let badge = document.createElement("span");
      badge.textContent = getStatusText(task.status);
      if (task.status == "active") {
        badge.className = "box26";
      } else if (task.status == "done") {
        badge.className = "box27";
      } else {
        badge.className = "box25";
      }
      topRow.appendChild(title);
      topRow.appendChild(badge);
      card.appendChild(topRow);

      // Описание
      if (task.description != "") {
        let description = document.createElement("p");
        description.className = "box23";
        description.textContent = task.description;
        card.appendChild(description);
      }

      // Дата, время и продолжительность
      let durationText = "—";
      if (task.status == "done") {
        durationText = formatDuration(task.duration);
      }
      if (task.status == "active") {
        durationText = formatTimer(Date.now() - task.startTime);
      }
      let lines = [
        "Дата: " + formatDate(task.date),
        "Начало: " + formatTime(task.startTime),
        "Окончание: " + formatTime(task.endTime),
        "Продолжительность: " + durationText
      ];
      for (let j = 0; j < lines.length; j++) {
        let line = document.createElement("p");
        line.className = "box24";
        line.textContent = lines[j];
        card.appendChild(line);

        // Строку продолжительности активной задачи обновляет таймер
        if (task.status == "active" && j == 3) {
          timers.push({ element: line, startTime: task.startTime });
        }
      }

      // Кнопки задачи
      let buttonRow = document.createElement("div");
      buttonRow.className = "box13";

      let startButton = document.createElement("button");
      startButton.className = "box28";
      startButton.textContent = "Начать";
      startButton.addEventListener("click", function () {
        startTask(task.id);
      });

      let finishButton = document.createElement("button");
      finishButton.className = "box28";
      finishButton.textContent = "Завершить";
      finishButton.addEventListener("click", function () {
        finishTask(task.id);
      });

      let editButton = document.createElement("button");
      editButton.className = "box28";
      editButton.textContent = "Редактировать";
      editButton.addEventListener("click", function () {
        editTask(task.id);
      });

      let deleteButton = document.createElement("button");
      deleteButton.className = "box29";
      deleteButton.textContent = "Удалить";
      deleteButton.addEventListener("click", function () {
        deleteTask(task.id);
      });

      // Начать показываем только ожидающей задаче
      if (task.status == "waiting") {
        buttonRow.appendChild(startButton);
      }
      // Завершить показываем только выполняющейся задаче
      if (task.status == "active") {
        buttonRow.appendChild(finishButton);
      }
      buttonRow.appendChild(editButton);
      buttonRow.appendChild(deleteButton);
      card.appendChild(buttonRow);

      taskList.appendChild(card);
    }
  }

  // Сообщение, если нечего показывать
  if (shown == 0) {
    let empty = document.createElement("div");
    empty.className = "box30";
    if (tasks.length == 0) {
      empty.textContent = "Задач пока нет. Добавьте первую задачу выше.";
    } else {
      empty.textContent = "По вашему запросу задач не найдено.";
    }
    taskList.appendChild(empty);
  }
}

// Кнопки формы
saveButton.addEventListener("click", saveTask);
cancelButton.addEventListener("click", resetForm);

// Поиск при вводе текста
searchInput.addEventListener("input", showTasks);

// Кнопки фильтров
let filterButtons = filterBox.getElementsByTagName("button");
for (let i = 0; i < filterButtons.length; i++) {
  let button = filterButtons[i];
  button.addEventListener("click", function () {
    setFilter(button.getAttribute("data-filter"));
  });
}

// Таймер обновляется раз в секунду
setInterval(updateTimers, 1000);

// Запуск приложения
loadTasks();
updateStats();
showTasks();
