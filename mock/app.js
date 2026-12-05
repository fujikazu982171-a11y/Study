// 画面の認識合わせ用モック。データは保存せず、再読み込みすると最初の状態に戻る。
// 入力された文字は textContent / value で扱い、HTMLとして解釈させない。

const LABELS = [
  { id: "red", name: "赤" },
  { id: "yellow", name: "黄" },
  { id: "green", name: "緑" },
  { id: "blue", name: "青" },
];

// ---------- データ ----------

let nextId = 1;
const newId = () => nextId++;

// 今日から days 日ずらした日付を "YYYY-MM-DD" で返す（PCの日付を使う）
function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function createCard(title, extra = {}) {
  return { id: newId(), title, description: "", due: "", labels: [], ...extra };
}

function createList(name, cards = []) {
  return { id: newId(), name, cards };
}

let lists = [
  createList("未着手", [
    createCard("要件定義書を見直す", { labels: ["red"], due: dateFromToday(6) }),
    createCard("ER図をもとにテーブルを考える", { labels: ["blue", "green"] }),
    createCard("期限が過ぎているカードの例", { due: dateFromToday(-2) }),
    createCard("タイトルが長いカードの例です。折り返して表示されるので、全部の文字を読むことができます"),
  ]),
  createList("作業中", [
    createCard("画面のモックを確認する", {
      labels: ["yellow"],
      due: dateFromToday(0),
      description: "見た目と操作を確認する。\n気になる点はメモする。",
    }),
  ]),
  createList("完了", [
    createCard("要件定義書を作る", { labels: ["green"], due: dateFromToday(-5) }),
  ]),
];

const findList = (listId) => lists.find((list) => list.id === listId);

function findCard(cardId) {
  for (const list of lists) {
    const card = list.cards.find((c) => c.id === cardId);
    if (card) return { list, card };
  }
  return null;
}

// ---------- 画面の部品 ----------

const $ = (id) => document.getElementById(id);

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function button(className, text, onClick) {
  const el = element("button", className, text);
  el.type = "button";
  el.addEventListener("click", onClick);
  return el;
}

// ---------- 保存（モックでは画面のデータを書き換えるだけ） ----------

let toastTimer;

// 変更を反映する。「保存を失敗させる」がオンなら操作前の状態に戻して false を返す
function save(change) {
  const before = structuredClone(lists);
  change();
  if (!$("mock-fail-save").checked) return true;

  lists = before;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 4000);
  return false;
}

// ---------- ボード画面 ----------

function render() {
  const board = $("board");
  const { scrollLeft, scrollTop } = board;
  board.replaceChildren(...lists.map(renderList), renderAddList());
  board.scrollLeft = scrollLeft;
  board.scrollTop = scrollTop;
}

function renderList(list) {
  const section = element("section", "list");
  section.dataset.listId = list.id;

  const header = element("div", "list-header");
  header.draggable = true;
  header.addEventListener("dragstart", (e) => startDrag(e, "list", list.id, section));

  const name = button("list-name", list.name, () => {
    header.draggable = false; // 文字を選択できるように、編集中は並べ替えを止める
    inlineEdit(name, {
      value: list.name,
      maxLength: 50,
      saveOnBlur: true,
      onClose: () => { header.draggable = true; },
      onSubmit: (value) => {
        if (value === list.name) return;
        if (save(() => { findList(list.id).name = value; })) {
          list.name = value;
          name.textContent = value;
        } else {
          render();
        }
      },
    });
  });

  const remove = button("icon-button", "×", async () => {
    const current = findList(list.id);
    if (!(await confirmDelete(`リスト『${current.name}』と中のカードを削除しますか？`))) return;
    save(() => { lists = lists.filter((l) => l.id !== list.id); });
    render();
  });
  remove.setAttribute("aria-label", "リストを削除");

  header.append(name, remove);

  const cards = element("div", "cards");
  cards.append(...list.cards.map(renderCard));

  const add = button("add-button", "+カード", () => {
    inlineEdit(add, {
      placeholder: "タイトルを入力して Enter",
      maxLength: 100,
      onSubmit: (title) => {
        save(() => { findList(list.id).cards.push(createCard(title)); });
        render();
      },
    });
  });

  section.append(header, cards, add);
  return section;
}

function renderCard(card) {
  const el = element("div", "card");
  el.dataset.cardId = card.id;
  el.draggable = true;
  el.tabIndex = 0;

  if (card.labels.length > 0) {
    const labels = element("div", "card-labels");
    for (const label of LABELS.filter((l) => card.labels.includes(l.id))) {
      const bar = element("span", `card-label ${label.id}`);
      bar.title = label.name;
      labels.append(bar);
    }
    el.append(labels);
  }

  el.append(element("div", "card-title", card.title));

  if (card.due) {
    const [year, month, day] = card.due.split("-").map(Number);
    const thisYear = new Date().getFullYear();
    const text = year === thisYear ? `${month}/${day}` : `${year}/${month}/${day}`;
    const overdue = card.due < dateFromToday(0);
    el.append(element("div", overdue ? "due overdue" : "due", `期限 ${text}`));
  }

  el.addEventListener("click", () => openDetail(card.id));
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      openDetail(card.id);
    }
  });
  el.addEventListener("dragstart", (e) => startDrag(e, "card", card.id, el));
  return el;
}

function renderAddList() {
  const wrapper = element("div", "add-list");
  const add = button("add-button", "+リスト", () => {
    inlineEdit(add, {
      placeholder: "リスト名を入力して Enter",
      maxLength: 50,
      onSubmit: (name) => {
        save(() => { lists.push(createList(name)); });
        render();
      },
    });
  });
  wrapper.append(add);
  return wrapper;
}

// target を入力欄に差し替える。Enterで確定、Escで取りやめ。
// 欄の外を押した場合は、saveOnBlur が true なら確定、それ以外は取りやめ。
function inlineEdit(target, { value = "", placeholder = "", maxLength, saveOnBlur = false, onSubmit, onClose }) {
  const input = element("input", "inline-input");
  input.type = "text";
  input.value = value;
  input.placeholder = placeholder;
  input.maxLength = maxLength;

  let closed = false;
  const close = (submit) => {
    if (closed) return;
    closed = true;
    const text = input.value.trim(); // 前後の空白を除く。空欄なら登録しない
    input.replaceWith(target);
    onClose?.();
    if (submit && text) onSubmit(text);
  };

  input.addEventListener("keydown", (e) => {
    if (e.isComposing || e.keyCode === 229) return; // 日本語変換中のキーは無視
    if (e.key === "Enter") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(false);
    }
  });
  input.addEventListener("blur", () => close(saveOnBlur));

  target.replaceWith(input);
  input.focus();
  input.select();
}

// ---------- ドラッグ＆ドロップ ----------

let drag = null; // { type: "card" | "list", id, source, placeholder, index, listId }

function startDrag(e, type, id, source) {
  const placeholder = element("div", type === "list" ? "placeholder list-placeholder" : "placeholder");
  placeholder.style.height = `${source.offsetHeight}px`;
  drag = { type, id, source, placeholder, index: null, listId: null };

  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", "");
  if (type === "list") e.dataTransfer.setDragImage(source, 20, 20);
  // 直後に見た目を変えると、ドラッグ中の画像まで薄くなるため、少し遅らせる
  setTimeout(() => source.classList.add("dragging"));
}

// ドラッグ中の要素を除いた items のうち、マウス位置が何番目に当たるかを返す
function dropIndex(items, position, axis) {
  const index = items.findIndex((item) => {
    const rect = item.getBoundingClientRect();
    const middle = axis === "x" ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
    return position < middle;
  });
  return index === -1 ? items.length : index;
}

$("board").addEventListener("dragover", (e) => {
  if (!drag) return;
  const board = $("board");

  if (drag.type === "list") {
    e.preventDefault();
    const others = [...board.querySelectorAll(".list")].filter((el) => el !== drag.source);
    drag.index = dropIndex(others, e.clientX, "x");
    board.insertBefore(drag.placeholder, others[drag.index] ?? board.querySelector(".add-list"));
    return;
  }

  const section = e.target.closest(".list");
  if (!section) return;
  e.preventDefault();
  const container = section.querySelector(".cards");
  const others = [...container.querySelectorAll(".card")].filter((el) => el !== drag.source);
  drag.index = dropIndex(others, e.clientY, "y");
  drag.listId = Number(section.dataset.listId);
  container.insertBefore(drag.placeholder, others[drag.index] ?? null);
});

$("board").addEventListener("drop", (e) => {
  if (!drag || drag.index === null) return;
  e.preventDefault();
  const { type, id, index, listId } = drag;
  endDrag();

  save(() => {
    if (type === "list") {
      const moved = findList(id);
      lists = lists.filter((l) => l !== moved);
      lists.splice(index, 0, moved);
    } else {
      const { list, card } = findCard(id);
      list.cards = list.cards.filter((c) => c !== card);
      findList(listId).cards.splice(index, 0, card);
    }
  });
  render();
});

function endDrag() {
  if (!drag) return;
  drag.source.classList.remove("dragging");
  drag.placeholder.remove();
  drag = null;
}

document.addEventListener("dragend", endDrag);

// ---------- カード詳細画面 ----------

let openCardId = null;

function updateModalState() {
  const modalOpen = !$("detail").hidden || !$("confirm").hidden;
  $("app").inert = modalOpen; // 重ねた画面の後ろを操作できないようにする
  $("detail").inert = !$("confirm").hidden;
}

function openDetail(cardId) {
  openCardId = cardId;
  fillDetail();
  $("detail").hidden = false;
  updateModalState();
  $("detail-close").focus();
}

// データの内容を詳細画面に表示する
function fillDetail() {
  const { card } = findCard(openCardId);
  $("detail-title").value = card.title;
  $("detail-due").value = card.due;
  $("detail-description").value = card.description;
  $("detail-labels").replaceChildren(...LABELS.map((label) => {
    const el = button(`label-button ${label.id}`, label.name, () => toggleLabel(label.id));
    el.dataset.label = label.id;
    el.setAttribute("aria-pressed", card.labels.includes(label.id));
    return el;
  }));
}

// 開いているカードの1項目を保存する
function updateCard(key, value) {
  const { card } = findCard(openCardId);
  if (card[key] === value) return;
  const saved = save(() => { findCard(openCardId).card[key] = value; });
  if (!saved) fillDetail();
  render();
}

function toggleLabel(labelId) {
  const { labels } = findCard(openCardId).card;
  const next = labels.includes(labelId) ? labels.filter((l) => l !== labelId) : [...labels, labelId];
  updateCard("labels", next);
  for (const el of $("detail-labels").children) {
    el.setAttribute("aria-pressed", findCard(openCardId).card.labels.includes(el.dataset.label));
  }
}

function saveTitle() {
  const title = $("detail-title").value.trim();
  if (title) updateCard("title", title);
  $("detail-title").value = findCard(openCardId).card.title; // 空欄なら変更前に戻す
}

function saveDescription() {
  updateCard("description", $("detail-description").value);
}

function hideDetail() {
  const cardId = openCardId;
  $("detail").hidden = true;
  openCardId = null;
  updateModalState();
  document.querySelector(`.card[data-card-id="${cardId}"]`)?.focus();
}

// 入力中の内容を保存して閉じる
function closeDetail() {
  if (openCardId === null) return;
  saveTitle();
  saveDescription();
  hideDetail();
}

$("detail-title").addEventListener("change", saveTitle);
$("detail-description").addEventListener("change", saveDescription);
$("detail-due").addEventListener("change", (e) => updateCard("due", e.target.value));
$("detail-due-clear").addEventListener("click", () => {
  updateCard("due", "");
  $("detail-due").value = findCard(openCardId).card.due;
});
$("detail-close").addEventListener("click", closeDetail);

$("detail-delete").addEventListener("click", async () => {
  const cardId = openCardId;
  const { card } = findCard(cardId);
  if (!(await confirmDelete(`カード『${card.title}』を削除しますか？`))) return;
  const deleted = save(() => {
    const { list } = findCard(cardId);
    list.cards = list.cards.filter((c) => c.id !== cardId);
  });
  render();
  if (deleted) hideDetail();
});

// 画面の外側を押したら閉じる（欄の中から外へ文字を選択した場合は閉じない）
let pressedOutside = false;
$("detail").addEventListener("mousedown", (e) => { pressedOutside = e.target === $("detail"); });
$("detail").addEventListener("click", (e) => {
  if (pressedOutside && e.target === $("detail")) closeDetail();
});

// ---------- 削除の確認画面 ----------

let answerConfirm = null;

function confirmDelete(message) {
  $("confirm-message").textContent = message;
  $("confirm").hidden = false;
  updateModalState();
  $("confirm-cancel").focus();
  return new Promise((resolve) => { answerConfirm = resolve; });
}

function closeConfirm(result) {
  $("confirm").hidden = true;
  updateModalState();
  answerConfirm?.(result);
  answerConfirm = null;
}

$("confirm-ok").addEventListener("click", () => closeConfirm(true));
$("confirm-cancel").addEventListener("click", () => closeConfirm(false));

// Esc：確認画面が出ていれば確認画面だけ、そうでなければ詳細画面を閉じる
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.isComposing || e.keyCode === 229) return;
  if (!$("confirm").hidden) {
    e.preventDefault();
    closeConfirm(false);
  } else if (openCardId !== null) {
    e.preventDefault();
    closeDetail();
  }
});

// ---------- 読み込みの失敗（モック専用の操作） ----------

$("mock-load-error").addEventListener("click", () => {
  $("load-error").hidden = false;
  $("app").inert = true;
  $("reload").focus();
});
$("reload").addEventListener("click", () => location.reload());

render();
