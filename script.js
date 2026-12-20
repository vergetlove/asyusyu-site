import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const cloudReady = SUPABASE_URL.startsWith("https://") &&
  SUPABASE_ANON_KEY.length > 20 &&
  !SUPABASE_URL.includes("YOUR_PROJECT") &&
  !SUPABASE_ANON_KEY.includes("YOUR_ANON_KEY");
const supabase = cloudReady ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const defaults = {
  introText: "Я хотел сделать для тебя что-то маленькое, но особенное.\nВыбирай, какой момент сегодня откроем 💗",
  birthdayDate: "13.10",
  birthdayMessage: "Асюсю, пусть даже с небольшим опозданием, я хочу ещё раз поздравить тебя с днём рождения — 13 октября. ❤️\n\nЯ желаю тебе побольше поводов улыбаться, спокойствия внутри, исполнения самых заветных желаний и людей рядом, с которыми можно быть собой.\n\nТы очень важный для меня человек. Надеюсь, впереди у тебя будет много счастливых дней, а я постараюсь сделать некоторые из них ещё счастливее. Люблю тебя.",
  birthdaySign: "Обнимаю крепко. Твой человек ❤️",
  anniversaryDate: "20.11.2023",
  anniversaryMessage: "20.11.2023 — день, с которого началась наша история. И я правда рад, что однажды всё сложилось именно так.\n\nЗа это время у нас появились свои моменты, шутки, воспоминания и маленькие вещи, которые понятны только нам. Я не знаю, что приготовило будущее, но точно знаю, что хочу встречать его рядом с тобой.\n\nСпасибо, что ты есть в моей жизни, Асюсю. Я выбираю тебя — снова и снова. ❤️",
  anniversarySign: "Ты — моё любимое совпадение.",
  birthdayPhoto: "",
  anniversaryPhoto: ""
};
let data = {...defaults};
let currentSession = null;
const $ = id => document.getElementById(id);

function render() {
  ["introText","birthdayDate","birthdayMessage","birthdaySign","anniversaryDate","anniversaryMessage","anniversarySign"].forEach(k => {
    const el = $(k); if (el) el.textContent = data[k] ?? "";
  });
  $("anniversaryStamp").textContent = (data.anniversaryDate || "").replaceAll(".", " · ");
  renderPhoto("birthday"); renderPhoto("anniversary");
}
function renderPhoto(which) {
  const frame = $(which+"PhotoFrame");
  if (data[which+"Photo"]) {
    const img = document.createElement("img");
    img.alt = "Наше фото"; img.src = data[which+"Photo"];
    frame.replaceChildren(img);
  } else {
    frame.innerHTML = '<div class="photo-placeholder">♡<small>здесь будет наше фото</small></div>';
  }
}
function showPage(id) {
  ["home","birthday","anniversary"].forEach(x => $(x).classList.toggle("hidden", x !== id));
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));

function fillEditor() {
  $("introTextInput").value = data.introText;
  ["birthdayDate","birthdayMessage","birthdaySign","anniversaryDate","anniversaryMessage","anniversarySign"].forEach(k => $(k+"Input").value = data[k] ?? "");
  $("birthdayPhotoInput").value = "";
  $("anniversaryPhotoInput").value = "";
}
function openEditor() {
  fillEditor();
  $("loginModal").classList.add("hidden");
  $("editorModal").classList.remove("hidden");
}
$("editOpen").addEventListener("click", async () => {
  if (!cloudReady) {
    alert("Сначала подключи Supabase. Открой README_SUPABASE_RU.txt и выполни настройку — это нужно, чтобы редактор работал с любого устройства.");
    return;
  }
  const { data: sessionData } = await supabase.auth.getSession();
  currentSession = sessionData.session;
  if (currentSession) openEditor();
  else $("loginModal").classList.remove("hidden");
});
$("loginClose").addEventListener("click", () => $("loginModal").classList.add("hidden"));
$("editClose").addEventListener("click", () => $("editorModal").classList.add("hidden"));
$("editorModal").addEventListener("click", e => { if(e.target === $("editorModal")) $("editorModal").classList.add("hidden"); });
$("loginModal").addEventListener("click", e => { if(e.target === $("loginModal")) $("loginModal").classList.add("hidden"); });

$("loginButton").addEventListener("click", async () => {
  $("loginError").textContent = "";
  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;
  if (!email || !password) { $("loginError").textContent = "Введи email и пароль."; return; }
  $("loginButton").disabled = true;
  const { data: result, error } = await supabase.auth.signInWithPassword({email, password});
  $("loginButton").disabled = false;
  if (error) { $("loginError").textContent = "Не получилось войти. Проверь email и пароль."; return; }
  currentSession = result.session;
  openEditor();
});
$("logoutButton").addEventListener("click", async () => {
  await supabase.auth.signOut();
  currentSession = null;
  $("editorModal").classList.add("hidden");
  alert("Ты вышел из панели редактирования.");
});

async function loadCloudContent() {
  if (!cloudReady) return;
  const { data: row, error } = await supabase.from("site_content").select("content").eq("id", 1).maybeSingle();
  if (!error && row?.content) data = {...defaults, ...row.content};
  render();
}
async function uploadPhoto(which, file) {
  if (!file) return data[which+"Photo"] || "";
  if (file.size > 5 * 1024 * 1024) throw new Error("Фото больше 5 МБ. Уменьши его и попробуй снова.");
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${which}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("site-photos").upload(path, file, {upsert:true, contentType:file.type});
  if (error) throw error;
  const { data: urlData } = supabase.storage.from("site-photos").getPublicUrl(path);
  return urlData.publicUrl;
}
$("saveEditor").addEventListener("click", async () => {
  if (!currentSession) { alert("Сначала войди в панель."); return; }
  const next = {
    introText: $("introTextInput").value,
    birthdayDate: $("birthdayDateInput").value,
    birthdayMessage: $("birthdayMessageInput").value,
    birthdaySign: $("birthdaySignInput").value,
    anniversaryDate: $("anniversaryDateInput").value,
    anniversaryMessage: $("anniversaryMessageInput").value,
    anniversarySign: $("anniversarySignInput").value,
    birthdayPhoto: data.birthdayPhoto,
    anniversaryPhoto: data.anniversaryPhoto
  };
  $("saveEditor").disabled = true;
  try {
    next.birthdayPhoto = await uploadPhoto("birthday", $("birthdayPhotoInput").files[0]);
    next.anniversaryPhoto = await uploadPhoto("anniversary", $("anniversaryPhotoInput").files[0]);
    const { error } = await supabase.from("site_content").upsert({id:1, content:next});
    if (error) throw error;
    data = {...defaults, ...next};
    render();
    $("editorModal").classList.add("hidden");
    alert("Сохранено! Изменения уже доступны на сайте у Аси ❤️");
  } catch(e) {
    alert("Не удалось сохранить: " + (e.message || "проверь настройки Supabase и подключение."));
  } finally { $("saveEditor").disabled = false; }
});
document.querySelectorAll("[data-remove]").forEach(b => b.addEventListener("click", () => {
  data[b.dataset.remove+"Photo"] = "";
  $(b.dataset.remove+"PhotoInput").value = "";
  renderPhoto(b.dataset.remove);
  alert("Чтобы удалить фото окончательно, сохрани изменения после этого.");
}));

// Live elapsed-time counter from 20 Nov 2023, 00:00 in the visitor's local time.
function updateTogetherCounter() {
  const start = new Date(2023, 10, 20, 0, 0, 0);
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - start.getTime()) / 1000));
  const format = n => new Intl.NumberFormat("ru-RU").format(n);
  if (!$("daysTogether")) return;
  $("daysTogether").textContent = format(Math.floor(elapsedSeconds / 86400));
  $("hoursTogether").textContent = format(Math.floor(elapsedSeconds / 3600));
  $("minutesTogether").textContent = format(Math.floor(elapsedSeconds / 60));
  $("secondsTogether").textContent = format(elapsedSeconds);
}
updateTogetherCounter();
setInterval(updateTogetherCounter, 1000);
render();
loadCloudContent();
