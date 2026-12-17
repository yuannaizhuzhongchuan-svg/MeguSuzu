const STORAGE_KEY = "imHungryData";

let data = {
  foods: [],
  points: 0,
  nickname: "ゲスト",
  shopping: [],
  recipes: [],
  ownedSkins: ["standard"],
  currentSkin: "standard",
  ownedItems: [],
  currentCharacter: "",
  stickersOn: []
};

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    data = { ...data, ...JSON.parse(saved) };
  }
} catch (error) {
  console.log("保存データを読み込めませんでした。");
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

const main = document.getElementById("main-content");

function showPage(page) {
  if (page === "home") showHome();
  if (page === "foods") showFoods();
  if (page === "points") showPoints();
  if (page === "notices") showNotices();
  if (page === "settings") showSettings();
}

function showHome() {
  main.innerHTML = `
    <section class="panel">
      <h2>こんにちは、${escapeHTML(data.nickname)}さん！</h2>
      <p>今日もおうちの食材を大切に使おう！</p>
      <div class="home-fridge-area">
        ${fridgeHTML(data.currentSkin, true)}
        ${characterHTML()}
      </div>
      <p>登録している食材：${data.foods.length}個</p>
      <p>現在のポイント：${data.points} pt</p>
      <button onclick="showFoods()">食材を確認する</button>
      <button onclick="showNotices()">お知らせを見る</button>
    </section>
  `;
}

function showFoods() {
  main.innerHTML = `
    <section class="panel">
      <h2>🥬 食材一覧</h2>
      <button onclick="showAddFood()">＋ 食材を登録する</button>
      <div id="food-list"></div>
    </section>
  `;
  renderFoodList();
}

function showAddFood(index = -1) {
  const food = index >= 0 ? data.foods[index] : {
    name: "", quantity: "1個", bestBefore: "", useBy: ""
  };

  main.innerHTML = `
    <section class="panel">
      <h2>${index >= 0 ? "食材を編集" : "食材を登録"}</h2>
      <label>食材の名前</label>
      <input id="food-name" value="${escapeHTML(food.name)}" placeholder="例：たまご">
      <label>数量</label>
      <input id="food-quantity" value="${escapeHTML(food.quantity)}" placeholder="例：3個">
      <label>賞味期限</label>
      <input id="food-best" type="date" value="${food.bestBefore || ""}">
      <label>消費期限</label>
      <input id="food-use" type="date" value="${food.useBy || ""}">
      <button onclick="saveFood(${index})">保存する</button>
      <button class="secondary" onclick="showFoods()">戻る</button>
    </section>
  `;
}

function saveFood(index) {
  const name = document.getElementById("food-name").value.trim();
  const quantity = document.getElementById("food-quantity").value.trim();

  if (!name) {
    showToast("食材の名前を入力してね！");
    return;
  }

  const food = {
    name,
    quantity: quantity || "1個",
    bestBefore: document.getElementById("food-best").value,
    useBy: document.getElementById("food-use").value
  };

  if (index >= 0) {
    data.foods[index] = food;
  } else {
    data.foods.push(food);
  }

  saveData();
  showFoods();
}

function renderFoodList() {
  const list = document.getElementById("food-list");

  if (!data.foods.length) {
    list.innerHTML = "<p>まだ食材が登録されていないよ。</p>";
    return;
  }

  list.innerHTML = data.foods.map((food, index) => `
    <div class="food-card">
      <h3>${escapeHTML(food.name)}</h3>
      <p>数量：${escapeHTML(food.quantity)}</p>
      <p>賞味期限：${food.bestBefore || "未設定"}</p>
      <p>消費期限：${food.useBy || "未設定"}</p>
      <button onclick="showAddFood(${index})">編集</button>
      <button class="secondary" onclick="deleteFood(${index})">削除</button>
    </div>
  `).join("");
}

function deleteFood(index) {
  showConfirm("この食材を削除する？", () => {
    data.foods.splice(index, 1);
    saveData();
    showFoods();
  });
}

function getExpiringFoods() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return data.foods.filter(food => {
    const date = food.useBy || food.bestBefore;
    if (!date) return false;

    const expiry = new Date(date + "T00:00:00");
    const days = Math.ceil((expiry - today) / 86400000);
    return days >= 0 && days <= 7;
  });
}

function showNotices() {
  const foods = getExpiringFoods();

  main.innerHTML = `
    <section class="panel">
      <h2>🔔 お知らせ</h2>
      ${
        foods.length
          ? foods.map(food => `
              <div class="food-card">
                <strong>${escapeHTML(food.name)}</strong>
                <p>期限が近づいているよ。早めに使おう！</p>
              </div>
            `).join("")
          : "<p>今のところ、7日以内に期限が来る食材はないよ！</p>"
      }
    </section>
  `;
}

function showPoints() {
  main.innerHTML = `
    <section class="panel">
      <h2>⭐ ポイント</h2>
      <h1>${data.points} pt</h1>
      <p>レシピを作るとポイントがもらえるよ！</p>
      <button onclick="showRecipes()">レシピを見る</button>
      <button onclick="showShop()">🎁 ポイント交換</button>
    </section>
  `;
}

// ---------- ポイント交換ショップ ----------

// 冷蔵庫の着せかえ
const FRIDGE_SKINS = [
  { id: "standard", name: "スタンダード", price: 0, description: "いつもの冷蔵庫" },
  { id: "pink", name: "さくらピンク", price: 100, description: "やさしい春色" },
  { id: "mint", name: "ミントグリーン", price: 150, description: "さわやかなミント色" },
  { id: "retro", name: "レトロクリーム", price: 300, description: "なつかしい昭和の雰囲気" },
  { id: "wood", name: "ナチュラルウッド", price: 400, description: "木目のぬくもり" },
  { id: "night", name: "ミッドナイト", price: 500, description: "星空のような夜色" },
  { id: "gold", name: "ゴールド", price: 1000, description: "きらきらの特別仕様" }
];

// キャラクター（ホームで1人だけ一緒にいてくれる）
const CHARACTERS = [
  { id: "chara-onigiri", emoji: "🍙", name: "おにぎりくん", price: 80, line: "今日もいっしょにがんばろう！" },
  { id: "chara-egg", emoji: "🐣", name: "ぴよたま", price: 120, line: "たまごは早めに使ってね、ぴよ！" },
  { id: "chara-cat", emoji: "🐱", name: "れいぞうネコ", price: 200, line: "冷蔵庫の見張りはまかせてにゃ" },
  { id: "chara-penguin", emoji: "🐧", name: "ひえひえペンギン", price: 250, line: "ひんやり快適だよ〜" },
  { id: "chara-bear", emoji: "🐻", name: "はらぺこクマ", price: 350, line: "おなかすいた…なにか作ろう？" },
  { id: "chara-chef", emoji: "🧑‍🍳", name: "シェフさん", price: 600, line: "今日のおすすめレシピはいかが？" }
];

// ステッカー（冷蔵庫にいくつでも貼れる）
const STICKERS = [
  { id: "st-heart", emoji: "❤️", name: "ハート", price: 30 },
  { id: "st-star", emoji: "⭐", name: "スター", price: 30 },
  { id: "st-carrot", emoji: "🥕", name: "にんじん", price: 40 },
  { id: "st-strawberry", emoji: "🍓", name: "いちご", price: 40 },
  { id: "st-flower", emoji: "🌸", name: "さくら", price: 50 },
  { id: "st-rainbow", emoji: "🌈", name: "にじ", price: 80 },
  { id: "st-clover", emoji: "🍀", name: "よつば", price: 100 },
  { id: "st-crown", emoji: "👑", name: "おうかん", price: 200 }
];

const SHOP_TABS = [
  { id: "skins", label: "🧊 冷蔵庫" },
  { id: "characters", label: "🐣 キャラ" },
  { id: "stickers", label: "🌸 ステッカー" }
];

let currentShopTab = "skins";

function getSkin(id) {
  return FRIDGE_SKINS.find(skin => skin.id === id) || FRIDGE_SKINS[0];
}

function findShopItem(id) {
  return [...FRIDGE_SKINS, ...CHARACTERS, ...STICKERS].find(item => item.id === id);
}

function isOwned(id) {
  return data.ownedSkins.includes(id) || data.ownedItems.includes(id);
}

// 冷蔵庫の見た目を作る（big=true ならホームの大きい冷蔵庫。ステッカーも貼る）
function fridgeHTML(skinId, big = false) {
  const skin = getSkin(skinId);
  const stickers = big
    ? data.stickersOn
        .map(id => STICKERS.find(s => s.id === id))
        .filter(Boolean)
        .map((s, i) => `<span class="sticker sticker-${i % 8}">${s.emoji}</span>`)
        .join("")
    : "";
  return `
    <div class="fridge skin-${skin.id} ${big ? "" : "fridge-mini"}" ${big ? 'onclick="showFoods()"' : ""}>
      <div class="fridge-handle"></div>
      ${stickers}
      ${big ? "<h2>冷蔵庫</h2><p>タップして中を見る</p>" : ""}
    </div>
  `;
}

// ホームに出すキャラクター
function characterHTML() {
  const chara = CHARACTERS.find(c => c.id === data.currentCharacter);
  if (!chara) return "";
  return `
    <div class="home-character">
      <span class="character-emoji">${chara.emoji}</span>
      <div class="speech">${chara.line}</div>
    </div>
  `;
}

function showShop(tab = currentShopTab) {
  currentShopTab = tab;
  const tabs = SHOP_TABS.map(t =>
    `<button class="shop-tab ${t.id === tab ? "active" : ""}" onclick="showShop('${t.id}')">${t.label}</button>`
  ).join("");

  let items = "";
  let hint = "";
  if (tab === "skins") {
    hint = "冷蔵庫を着せかえよう！";
    items = FRIDGE_SKINS.map(skin => shopItemHTML(skin, fridgeHTML(skin.id), skin.description,
      data.currentSkin === skin.id, `useSkin('${skin.id}')`, "使う", "使用中")).join("");
  } else if (tab === "characters") {
    hint = "ホームでいっしょにいてくれる仲間だよ（1人まで）";
    items = CHARACTERS.map(c => shopItemHTML(c, `<div class="shop-emoji">${c.emoji}</div>`, c.line,
      data.currentCharacter === c.id, `toggleCharacter('${c.id}')`, "つれていく", "はずす")).join("");
  } else {
    hint = "冷蔵庫にいくつでも貼れるよ";
    items = STICKERS.map(s => shopItemHTML(s, `<div class="shop-emoji">${s.emoji}</div>`, "",
      data.stickersOn.includes(s.id), `toggleSticker('${s.id}')`, "貼る", "はがす")).join("");
  }

  main.innerHTML = `
    <section class="panel">
      <h2>🎁 ポイント交換</h2>
      <p>今のポイント：<strong>${data.points} pt</strong></p>
      <div class="shop-tabs">${tabs}</div>
      <p class="shop-hint">${hint}</p>
      <div class="shop-grid">${items}</div>
      <button class="secondary" onclick="showPoints()">戻る</button>
    </section>
  `;
}

// 商品カード1枚分。active=使用中かどうか
function shopItemHTML(item, picture, description, active, useAction, useLabel, activeLabel) {
  let button;
  if (!isOwned(item.id)) {
    button = `<button ${data.points < item.price ? "disabled" : ""} onclick="buyItem('${item.id}')">${item.price} pt で交換</button>`;
  } else if (active) {
    // 冷蔵庫は「使用中」で押せない、キャラ・ステッカーは押すとはずせる
    button = currentShopTab === "skins"
      ? `<button class="secondary" disabled>${activeLabel}</button>`
      : `<button class="secondary" onclick="${useAction}">${activeLabel}</button>`;
  } else {
    button = `<button onclick="${useAction}">${useLabel}</button>`;
  }
  return `
    <div class="shop-item ${active ? "using" : ""}">
      ${picture}
      <h3>${item.name}</h3>
      ${description ? `<p>${description}</p>` : ""}
      ${button}
    </div>
  `;
}

function buyItem(id) {
  const item = findShopItem(id);
  if (!item || isOwned(id)) return;
  if (data.points < item.price) {
    showToast(`ポイントが足りないよ！あと${item.price - data.points} pt`);
    return;
  }
  showConfirm(`${item.price} pt で「${item.name}」と交換する？`, () => {
    data.points -= item.price;
    if (FRIDGE_SKINS.includes(item)) {
      data.ownedSkins.push(id);
      data.currentSkin = id;
    } else {
      data.ownedItems.push(id);
      if (CHARACTERS.includes(item)) data.currentCharacter = id;
      if (STICKERS.includes(item)) data.stickersOn.push(id);
    }
    saveData();
    showShop();
    showToast(`「${item.name}」をゲット！ホームを見てみてね`);
  });
}

function useSkin(id) {
  if (!isOwned(id)) return;
  data.currentSkin = id;
  saveData();
  showShop();
}

function toggleCharacter(id) {
  if (!isOwned(id)) return;
  data.currentCharacter = data.currentCharacter === id ? "" : id;
  saveData();
  showShop();
}

function toggleSticker(id) {
  if (!isOwned(id)) return;
  if (data.stickersOn.includes(id)) {
    data.stickersOn = data.stickersOn.filter(s => s !== id);
  } else {
    data.stickersOn.push(id);
  }
  saveData();
  showShop();
}

// 最初から入っているレシピ
const DEFAULT_RECIPES = [
  {
    name: "たまご焼き",
    difficulty: "かんたん",
    ingredients: "卵2個、砂糖小さじ1、塩少々",
    steps: [
      "卵をボウルに割り入れる。",
      "砂糖と塩を加えてよく混ぜる。",
      "フライパンを弱めの中火で温める。",
      "卵液を少し流し入れ、半熟になったら端から巻く。",
      "残りの卵液も少しずつ加え、巻きながら焼く。",
      "火が通ったら皿に移し、食べやすく切る。"
    ]
  },
  {
    name: "野菜炒め",
    difficulty: "ふつう",
    ingredients: "キャベツ100g、にんじん1/3本、油小さじ1、塩こしょう少々",
    steps: [
      "キャベツを食べやすい大きさに切る。",
      "にんじんを薄切りにする。",
      "フライパンに油を入れて中火で温める。",
      "にんじんを入れて炒める。",
      "キャベツを加えて、しんなりするまで炒める。",
      "塩こしょうで味を整える。"
    ]
  }
];

// 難易度ごとのポイント（自分で追加したレシピもこの表で決まる）
const DIFFICULTY_POINTS = { "かんたん": 50, "ふつう": 100, "むずかしい": 150 };

// 最初のレシピ＋自分で追加したレシピをまとめて返す
function getAllRecipes() {
  const defaults = DEFAULT_RECIPES.map(recipe => ({ ...recipe, custom: false }));
  const customs = data.recipes.map((recipe, customIndex) => ({ ...recipe, custom: true, customIndex }));
  return [...defaults, ...customs].map(recipe => ({
    ...recipe,
    points: DIFFICULTY_POINTS[recipe.difficulty] || 50
  }));
}

function showRecipes() {
  const recipes = getAllRecipes();

  main.innerHTML = `
    <section class="panel">
      <h2>🍳 レシピ</h2>
      <button onclick="showAddRecipe()">＋ レシピを追加する</button>
      ${recipes.map((recipe, index) => `
        <div class="food-card">
          <h3>${escapeHTML(recipe.name)}${recipe.custom ? "（マイレシピ）" : ""}</h3>
          <p>難易度：${escapeHTML(recipe.difficulty)}</p>
          <p>獲得ポイント：${recipe.points} pt</p>
          <button onclick="showRecipeDetail(${index})">作り方を見る</button>
          ${recipe.custom ? `<button class="secondary" onclick="deleteRecipe(${recipe.customIndex})">削除</button>` : ""}
        </div>
      `).join("")}
      <button class="secondary" onclick="showPoints()">戻る</button>
    </section>
  `;
}

function showAddRecipe() {
  main.innerHTML = `
    <section class="panel">
      <h2>レシピを追加</h2>
      <label>料理の名前</label>
      <input id="recipe-name" placeholder="例：カレーライス">
      <label>難易度</label>
      <select id="recipe-difficulty">
        ${Object.entries(DIFFICULTY_POINTS).map(([level, points]) =>
          `<option value="${level}">${level}（${points} pt）</option>`
        ).join("")}
      </select>
      <label>材料</label>
      <textarea id="recipe-ingredients" placeholder="例：じゃがいも2個、にんじん1本、カレールー1/2箱"></textarea>
      <label>作り方（1行に1ステップ）</label>
      <textarea id="recipe-steps" rows="6" placeholder="野菜を切る。&#10;鍋で炒める。&#10;水を入れて煮込む。"></textarea>
      <button onclick="saveRecipe()">保存する</button>
      <button class="secondary" onclick="showRecipes()">戻る</button>
    </section>
  `;
}

function saveRecipe() {
  const name = document.getElementById("recipe-name").value.trim();
  const difficulty = document.getElementById("recipe-difficulty").value;
  const ingredients = document.getElementById("recipe-ingredients").value.trim();
  const steps = document.getElementById("recipe-steps").value
    .split("\n")
    .map(step => step.trim())
    .filter(step => step);

  if (!name) {
    showToast("料理の名前を入力してね！");
    return;
  }
  if (!steps.length) {
    showToast("作り方を1つ以上入力してね！");
    return;
  }

  data.recipes.push({ name, difficulty, ingredients, steps });
  saveData();
  showRecipes();
}

function deleteRecipe(customIndex) {
  showConfirm("このレシピを削除する？", () => {
    data.recipes.splice(customIndex, 1);
    saveData();
    showRecipes();
  });
}

function showRecipeDetail(index) {
  const recipe = getAllRecipes()[index];

  main.innerHTML = `
    <section class="panel">
      <h2>${escapeHTML(recipe.name)}</h2>
      <h3>材料</h3>
      <p>${escapeHTML(recipe.ingredients) || "未入力"}</p>
      <h3>作り方</h3>
      <ol>${recipe.steps.map(step => `<li>${escapeHTML(step)}</li>`).join("")}</ol>
      <button onclick="completeRecipe(${index})">作った！</button>
      <button class="secondary" onclick="showRecipes()">戻る</button>
    </section>
  `;
}

function completeRecipe(index) {
  const recipe = getAllRecipes()[index];
  data.points += recipe.points;
  saveData();
  showToast(`${recipe.points}ポイント獲得！`);
  showPoints();
}

function showSettings() {
  main.innerHTML = `
    <section class="panel">
      <h2>⚙️ 設定</h2>
      <label>ニックネーム</label>
      <input id="nickname" value="${escapeHTML(data.nickname)}">
      <button onclick="saveNickname()">保存する</button>
      <button class="secondary" onclick="exportData()">データを書き出す</button>
    </section>
  `;
}

function saveNickname() {
  const nickname = document.getElementById("nickname").value.trim();
  if (!nickname) {
    showToast("ニックネームを入力してね！");
    return;
  }
  data.nickname = nickname;
  saveData();
  showSettings();
}

function exportData() {
  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "im-hungry-data.json";
  link.click();
  URL.revokeObjectURL(url);
}

// ---------- アプリ内のポップアップ（ブラウザの confirm / alert の代わり） ----------

// はい／いいえを聞く。はいを押したら onYes を実行
function showConfirm(message, onYes) {
  closeDialog();
  const overlay = document.createElement("div");
  overlay.className = "dialog-overlay";
  overlay.innerHTML = `
    <div class="dialog" role="dialog" aria-modal="true">
      <p>${escapeHTML(message)}</p>
      <div class="dialog-buttons">
        <button class="secondary" data-answer="no">やめる</button>
        <button data-answer="yes">OK</button>
      </div>
    </div>
  `;
  overlay.addEventListener("click", event => {
    const answer = event.target.dataset.answer;
    if (event.target === overlay || answer === "no") closeDialog();
    if (answer === "yes") {
      closeDialog();
      onYes();
    }
  });
  document.body.appendChild(overlay);
}

function closeDialog() {
  document.querySelectorAll(".dialog-overlay").forEach(el => el.remove());
}

// 画面の下に数秒だけメッセージを出す
function showToast(message) {
  document.querySelectorAll(".toast").forEach(el => el.remove());
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

document.querySelectorAll("#navigation button").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

showPage("home");

