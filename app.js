/* =========================================
   Pokémon Sleep Optimizer
   JavaScript：アプリの動作・データ管理
========================================= */


/* =========================================
   1. 保存設定
========================================= */

const BOX_STORAGE_KEY = "pokemonSleepBox";
const THEME_STORAGE_KEY = "pokemonSleepTheme";
const BASIC_SETTINGS_STORAGE_KEY = "pokemonSleepBasicSettings";
const SLEEP_SETTINGS_STORAGE_KEY = "pokemonSleepSleepSettings";
const FIELD_SETTINGS_STORAGE_KEY = "pokemonSleepFieldSettings";
const COOKING_SETTINGS_STORAGE_KEY = "pokemonSleepCookingSettings";
const EVENT_SETTINGS_STORAGE_KEY = "pokemonSleepEventSettings";


/* =========================================
   2. CSVの項目名
========================================= */

const CSV_HEADERS = [
  "ニックネーム", "ポケモン", "レベル", "スキルレベル",
  "食材1", "食材2", "食材3", "メインスキル",
  "せいかく", "まっしろミント", "Lv10", "Lv25",
  "Lv50", "Lv70", "Lv80", "一緒に眠った時間",
  "色違い", "お気に入り"
];


/* =========================================
   3. アプリ内データ
========================================= */

let pokemonBox = [];
let csvPendingPokemon = [];
let basicSettings = {};
let sleepSettings = {};
let fieldSettings = {};
let cookingSettings = {};
let eventSettings = {};


/* =========================================
   4. 基本設定の初期値
========================================= */

const DEFAULT_BASIC_SETTINGS = {
  potCapacity: "",
  researchRank: "",
  tapMode: "all",
  tapAll: "30",
  tapMonday: "30",
  tapTuesday: "30",
  tapWednesday: "30",
  tapThursday: "30",
  tapFriday: "30",
  tapSaturday: "30",
  tapSunday: "30",
  playStyle: "maximum",
  weeklyGoal: "energy",
  startDay: "1",
  startTime: "04:00",
  startEnergy: "0",
  endDay: "1",
  endTime: "03:00",
  goodCampTicket: false,
  genkiAlwaysFull: false,
  genkiSleepScore: "",
  genkiHealerCount: "0",
  genkiHealerAmount: "0",
  genkiCookingRecovery: true,
  // 曜日ごとのおこう（月〜日、各日最大3個まで同時使用可）
  incenseByDay: [[], [], [], [], [], [], []],
  // グッドスリープデー（月〜日）: ""=なし / "full"=満月当日 /
  // "adjacent"=満月の前日・翌日
  goodSleepDayByDay: ["", "", "", "", "", "", ""],
  // ポケモンのおこう（月〜日、種族名。""=なし。1回の
  // リサーチで1つまでで、おこう3枠のうち1枠を使う）
  pokemonIncenseByDay: ["", "", "", "", "", "", ""],
  // 分割睡眠2回目（昼間）のおこう（月〜日、各回最大3個まで。
  // 1回目とは別にセットできる前提で、分割睡眠ONのときに使う）
  splitIncenseByDay: [[], [], [], [], [], [], []],
  // 分割睡眠2回目のポケモンのおこう（月〜日、種族名）
  splitPokemonIncenseByDay: ["", "", "", "", "", "", ""],
  // 特別ピックアップ出現の指定（月〜日、その曜日の夜の
  // 1回目リサーチ）。""=なし / "ミュウ" / "ダークライ"。
  // 出現率は公式未公開のため確率には入れず、出現したと
  // 指定した夜だけ通常枠とは別に+1匹として計算する。
  // グッドスリープデー（ミュウ）／ニュームーンデー
  // （ダークライ）でも自動では出現前提にしない
  specialPickupByDay: ["", "", "", "", "", "", ""],
  // 分割睡眠2回目（昼間）の特別ピックアップ出現の指定
  // （月〜日）。実仕様では1回目のみだが、ユーザーの希望で
  // 2回目にも置けるようにし、指定時は2回目リサーチに
  // +1匹と寝顔報酬平均を反映する
  splitSpecialPickupByDay: ["", "", "", "", "", "", ""]
};

// おこうの種類と効果（出典: ゲームエイト「おこうの使い方と効果一覧」
// 2026-12-19確認。おこうは同時に3つまでセットでき、次回の
// 睡眠リサーチで消費される。ポケモンのおこうは1日1つまでで
// 3枠のうち1枠を使い、対象ポケモンが追加枠として確定出現する
// （出典: ゲームエイト同記事・Bulbapedia「Incense (Sleep)」
// 2026-12-19確認））
// リサーチランクの上限（2026-12-19時点で70。出典: 攻略・検証Wiki
// 「リサーチランク」）。上限到達後は睡眠リサーチのリサーチEXPが
// 1EXP＝ゆめのかけら1個に変換される。上限が解放されたらこの値を更新する
const RESEARCH_RANK_CAP = 70;

const INCENSE_TYPES = [
  { key: "luck", label: "こううん", effect: "リサーチのかけら×2" },
  { key: "focus", label: "しゅうちゅう", effect: "リサーチEXP×2" },
  { key: "growth", label: "せいちょう", effect: "睡眠EXP×2（表示のみ）" },
  { key: "recovery", label: "かいふく", effect: "げんき回復×2" },
  { key: "friendship", label: "なかよし", effect: "チャンス確定（計算外）" }
];

// グッドスリープデーのねむけパワー倍率
// 出典: 公式告知「グッドスリープデー#42」・Bulbapedia
// 「Good Sleep Day」（2026-12-19確認）
// - 満月の前日・翌日: ×1.5（曜日によらない）
// - 満月当日: 月曜×4 / 火曜×3 / 水曜×2.5 / それ以外×2
// dayIndex は月=0〜日=6
function goodSleepDayMultiplier(dayIndex, kind) {
  if (kind === "adjacent") return 1.5;
  if (kind !== "full") return 1;
  return [4, 3, 2.5, 2, 2, 2, 2][dayIndex] || 2;
}

function normalizeGoodSleepDayByDay(value) {
  const days = Array.isArray(value) ? value : [];
  return Array.from({ length: 7 }, (_, day) =>
    ["full", "adjacent"].includes(days[day]) ? days[day] : ""
  );
}

// 特別ピックアップ出現の指定（月〜日）。旧データや不正値は
// 「なし」に寄せる
function normalizeSpecialPickupByDay(value) {
  const days = Array.isArray(value) ? value : [];
  return Array.from({ length: 7 }, (_, day) => {
    const name =
      typeof days[day] === "string" ? days[day].trim() : "";
    return ["ミュウ", "ダークライ"].includes(name)
      ? name
      : "";
  });
}

// 実在が確認されているポケモンのおこう（種族名）
// 出典: ポケモンWiki「おこう (Sleep)」一覧（2025-10-10版）、
// 攻略・検証Wiki「どうぐ/おこう」のウィークリーミッション一覧、
// Bulbapedia「Incense (Sleep)」の特別なポケモンのおこう
// （ライコウ・エンテイ・スイクン・クレセリア・ミュウツー・
// ラティアス・ラティオス）ほか、2026-12-19時点で確認できたもの。
// 確認できていない種族のおこうは選択できない。
const AVAILABLE_POKEMON_INCENSE = new Set([
  "フシギダネ",
  "ヒトカゲ",
  "ゼニガメ",
  "トランセル",
  "コラッタ",
  "ラッタ",
  "ピカチュウ",
  "ピカチュウ (ハロウィン)",
  "ピカチュウ (ホリデー)",
  "ピッピ",
  "ロコン",
  "ロコン (アローラ)",
  "プリン",
  "コダック",
  "ガーディ",
  "ゴローン",
  "ヤドン",
  "カモネギ",
  "ゴース",
  "イワーク",
  "カイロス",
  "メタモン",
  "イーブイ",
  "イーブイ (ホリデー)",
  "ミニリュウ",
  "チコリータ",
  "ヒノアラシ",
  "ワニノコ",
  "ピチュー",
  "ネイティ",
  "メリープ",
  "ウパー",
  "ウパー (パルデア)",
  "ヤミカラス",
  "ヘラクロス",
  "ニューラ",
  "デリバード",
  "ライコウ",
  "エンテイ",
  "スイクン",
  "ヨーギラス",
  "キモリ",
  "アチャモ",
  "ミズゴロウ",
  "ラルトス",
  "ナマケロ",
  "クチート",
  "ココドラ",
  "プラスル",
  "マイナン",
  "チルット",
  "カゲボウズ",
  "アブソル",
  "ソーナノ",
  "コリンク",
  "フワンテ",
  "ウソハチ",
  "マネネ",
  "ピンプク",
  "リオル",
  "グレッグル",
  "クレセリア",
  "ムンナ",
  "ワシボン",
  "ニンフィア",
  "デデンネ",
  "アゴジムシ",
  "ヌイコグマ",
  "キュワワー",
  "ミミッキュ",
  "ウッウ",
  "エレズン",
  "ニャオハ",
  "ホゲータ",
  "クワッス",
  "パモ",
  "ミュウツー",
  "ラティアス",
  "ラティオス",
  "チゴラス",
  "オンバット",
  "アブリー",
  "ツボツボ",
  "ジジーロン",
  "ポッチャマ",
  "ナックラー",
  "タツベイ",
  "イシズマイ",
  "ユキカブリ",
  "サンド",
  "バケッチャ (こだましゅ)",
  "バケッチャ (ちゅうだましゅ)",
  "バケッチャ (おおだましゅ)",
  "バケッチャ (ギガだましゅ)",
  "トゲデマル",
  "アルクジラ",
  "ナエトル",
  "ミカルゲ",
  "タマザラシ (ホリデー)",
  // パック販売で入手できるもの（2026-12-19確認。
  // 出典: 攻略・検証Wiki「ショップ関連」期間限定パック一覧、
  // ゲームエイト各パック記事、公式告知）
  "ヒコザル",
  "カヌチャン",
  "ピカチュウ (キャプテン)",
  "タマゲタケ",
  "モンメン",
  "ルチャブル",
  "ムウマ",
  "ガーディ (ヒスイ)",
  // 限定ミッション報酬で実在確認（ハロウィン2026）
  "イーブイ (ハロウィン)",
  // ホリデー2026（2026-12-21 15:00から使用可能。
  // ユキハミ・リオル (ホリデー) は限定ミッション報酬と
  // パック、モスノウは新登場告知で実在確認）
  "ユキハミ",
  "モスノウ",
  "リオル (ホリデー)"
]);

// パック販売限定（期間限定パック同梱）のおこう
const PACK_ONLY_POKEMON_INCENSE = new Set([
  "ヒコザル",
  "カヌチャン",
  "ピカチュウ (キャプテン)",
  "タマゲタケ",
  "モンメン",
  "ルチャブル",
  "ムウマ",
  "ガーディ (ヒスイ)"
]);

// おこう入力の表記ゆれを吸収して正式な種族名に直す。
// 「ラティオスのおこう」の接尾辞、ひらがな、空白、
// 全角／半角括弧、半角カタカナの違いを許容する。
// 実在しないおこうは null を返す
// （normalizeSearchText は後方で定義されるが、関数宣言
// のため巻き上げられてここから呼べる）
function normalizeIncenseSearchText(text) {
  return normalizeSearchText(text)
    .replace(/(ノ)?(オコウ|オ香|御香)$/, "");
}

function resolvePokemonIncenseName(value) {
  const query = normalizeIncenseSearchText(value);
  if (!query) return null;
  for (const name of AVAILABLE_POKEMON_INCENSE) {
    if (normalizeSearchText(name) === query) return name;
  }
  return null;
}

function normalizePokemonIncenseByDay(value) {
  const days = Array.isArray(value) ? value : [];
  return Array.from({ length: 7 }, (_, day) => {
    const name =
      typeof days[day] === "string" ? days[day] : "";
    if (!name.trim()) return "";
    // 実在が確認されているおこうだけを、正式な種族名で残す
    return resolvePokemonIncenseName(name) || "";
  });
}

function normalizeIncenseByDay(value) {
  const validKeys = new Set(INCENSE_TYPES.map(item => item.key));
  const days = Array.isArray(value) ? value : [];
  return Array.from({ length: 7 }, (_, day) => {
    const list = Array.isArray(days[day]) ? days[day] : [];
    return [...new Set(list.filter(key => validKeys.has(key)))]
      .slice(0, 3);
  });
}

// 時刻の曜日別設定を整える。曜日別が無い旧データは
// 全曜日共通の旧設定（fallback）を全曜日に引き継ぐ
function normalizeTimeByDay(value, fallback, defaultTime) {
  const fallbackTime =
    /^\d{2}:\d{2}$/.test(fallback || "")
      ? fallback
      : defaultTime;
  const days = Array.isArray(value) ? value : [];
  return Array.from({ length: 7 }, (_, day) =>
    /^\d{2}:\d{2}$/.test(days[day] || "")
      ? days[day]
      : fallbackTime
  );
}

function normalizeMeasureStartByDay(value, fallback) {
  return normalizeTimeByDay(value, fallback, "23:00");
}

function weekdayIndex(dayIndex) {
  return ((dayIndex % 7) + 7) % 7;
}

// その曜日の夜の計測開始時刻（GO Plus+使用時）
function getGoPlusMeasureStartTime(dayIndex) {
  const byDay = normalizeMeasureStartByDay(
    sleepSettings.goPlusMeasureStartByDay,
    sleepSettings.goPlusMeasureStartTime
  );
  return byDay[weekdayIndex(dayIndex)];
}

// その曜日の夜に開始した計測の終了時刻（翌朝。GO Plus+使用時）
function getGoPlusMeasureEndTime(dayIndex) {
  const byDay = normalizeTimeByDay(
    sleepSettings.goPlusMeasureEndByDay,
    sleepSettings.goPlusMeasureEndTime,
    "07:30"
  );
  return byDay[weekdayIndex(dayIndex)];
}

// 分割睡眠2回目（その曜日の昼間）の就寝・起床時刻
function getSplitSleepBedtime(dayIndex) {
  const byDay = normalizeTimeByDay(
    sleepSettings.splitSleepBedtimeByDay,
    sleepSettings.splitSleepBedtime,
    "14:00"
  );
  return byDay[weekdayIndex(dayIndex)];
}

function getSplitSleepWakeTime(dayIndex) {
  const byDay = normalizeTimeByDay(
    sleepSettings.splitSleepWakeTimeByDay,
    sleepSettings.splitSleepWakeTime,
    "15:30"
  );
  return byDay[weekdayIndex(dayIndex)];
}

// 食事時間の曜日別設定を整える。曜日別が無い旧データは
// 全曜日共通の食事時間（fallback）を全曜日に引き継ぐ
const MEAL_TIME_KEYS = ["breakfast", "lunch", "dinner"];
const MEAL_TIME_DEFAULTS = {
  breakfast: "08:00",
  lunch: "13:00",
  dinner: "19:00"
};

function normalizeMealTimesByDay(value, fallback) {
  const common = fallback || {};
  const days = Array.isArray(value) ? value : [];
  return Array.from({ length: 7 }, (_, day) => {
    const entry =
      days[day] && typeof days[day] === "object"
        ? days[day]
        : {};
    const result = {};
    MEAL_TIME_KEYS.forEach(key => {
      result[key] =
        /^\d{2}:\d{2}$/.test(entry[key] || "")
          ? entry[key]
          : /^\d{2}:\d{2}$/.test(common[key] || "")
            ? common[key]
            : MEAL_TIME_DEFAULTS[key];
    });
    return result;
  });
}

// その曜日の食事時間（朝食・昼食・夕食）
function getMealTimesForDay(dayIndex) {
  const byDay = normalizeMealTimesByDay(
    cookingSettings.mealTimesByDay,
    cookingSettings.mealTimes
  );
  return byDay[weekdayIndex(dayIndex)];
}


/* =========================================
   5. 睡眠設定の初期値
========================================= */

const DEFAULT_SLEEP_SETTINGS = {
  sleepMode: "all",

  sleepAllBedtime: "23:00",
  sleepAllWakeTime: "07:30",

  sleepMondayBedtime: "23:00",
  sleepMondayWakeTime: "07:30",
  sleepTuesdayBedtime: "23:00",
  sleepTuesdayWakeTime: "07:30",
  sleepWednesdayBedtime: "23:00",
  sleepWednesdayWakeTime: "07:30",
  sleepThursdayBedtime: "23:00",
  sleepThursdayWakeTime: "07:30",
  sleepFridayBedtime: "23:00",
  sleepFridayWakeTime: "07:30",
  sleepSaturdayBedtime: "23:00",
  sleepSaturdayWakeTime: "07:30",
  sleepSundayBedtime: "23:00",
  sleepSundayWakeTime: "07:30",

  splitSleepEnabled: false,
  // 分割睡眠2回目の就寝・起床時刻（全曜日共通の旧設定。
  // 曜日別が無い旧データの移行元として残し、保存時は
  // 月曜の値と同期する）
  splitSleepBedtime: "14:00",
  splitSleepWakeTime: "15:30",
  // 分割睡眠2回目の曜日別設定（月〜日。その曜日の昼間。
  // 空の場合は共通設定を全曜日に引き継ぐ）
  splitSleepBedtimeByDay: [],
  splitSleepWakeTimeByDay: [],

  goPlusEnabled: false,
  // 計測開始時刻（全曜日共通の旧設定。曜日別が無い旧データの
  // 移行元として残し、保存時は月曜の値と同期する）
  goPlusMeasureStartTime: "23:00",
  // 計測開始時刻の曜日別設定（月〜日。その曜日の夜に計測を
  // 開始する時刻）
  goPlusMeasureStartByDay: [
    "23:00", "23:00", "23:00", "23:00",
    "23:00", "23:00", "23:00"
  ],
  // 計測終了時刻（全曜日共通の旧設定。曜日別が無い旧データの
  // 移行元として残し、保存時は月曜の夜分の値と同期する）
  goPlusMeasureEndTime: "07:30",
  // 計測終了時刻の曜日別設定（月〜日。その曜日の夜に開始した
  // 計測が翌朝に終了する時刻。空の場合は共通設定を引き継ぐ）
  goPlusMeasureEndByDay: [],
  goPlusFriendshipLevel: 20
};


/* =========================================
   6. フィールド・きのみ設定
========================================= */

// きのみ全18種類
const BERRY_LIST = [
  "キーのみ",
  "ヒメリのみ",
  "オレンのみ",
  "ウブのみ",
  "ドリのみ",
  "チーゴのみ",
  "クラボのみ",
  "カゴのみ",
  "フィラのみ",
  "シーヤのみ",
  "マゴのみ",
  "ラムのみ",
  "オボンのみ",
  "ブリーのみ",
  "ヤチェのみ",
  "ウイのみ",
  "ベリブのみ",
  "モモンのみ"
];

// 通常フィールドの固定きのみ
const FIXED_FIELD_BERRIES = {
  cyan: ["オレンのみ", "モモンのみ", "シーヤのみ"],
  taupe: ["ヒメリのみ", "フィラのみ", "オボンのみ"],
  snowdrop: ["チーゴのみ", "キーのみ", "ウイのみ"],
  lapis: ["ドリのみ", "マゴのみ", "クラボのみ"],
  oldGold: ["ウブのみ", "ブリーのみ", "ベリブのみ"],
  amber: ["カゴのみ", "ラムのみ", "ヤチェのみ"]
};

// フィールド名
const FIELD_NAMES = {
  greengrass: "ワカクサ本島",
  cyan: "シアンの砂浜",
  taupe: "トープ洞窟",
  snowdrop: "ウノハナ雪原",
  lapis: "ラピスラズリ湖畔",
  oldGold: "ゴールド旧発電所",
  amber: "アンバー渓谷",
  greengrassEX: "ワカクサ本島 EX",
  cyanEX: "シアンの砂浜 EX"
};

// 睡眠リサーチの通常出現数（3〜8匹）の必要ねむけパワー閾値。
// 配列は出現数4・5・6・7・8匹になる下限。
// 出典: ポケモンスリープ攻略・検証Wiki「睡眠リサーチ/ねむけパワー」
// （ワカクサ本島〜ラピスラズリ湖畔、2026-12-20確認）、
// 同「リサーチフィールド/ゴールド旧発電所」。
// アンバー渓谷・ワカクサ本島EX・シアンの砂浜EXは検証段階で、
// Wikiではゴールド旧発電所と同じ値の可能性が高いとされているため
// 同じ閾値を近似として使う（結果画面の注記にも明記）。
const RESEARCH_SPAWN_THRESHOLDS = {
  greengrass: [965232, 2073695, 4626380, 8331417, 19563553],
  cyan: [1574330, 3511234, 7162381, 13488264, 30491710],
  taupe: [1829448, 4626380, 9935824, 19563553, 43706487],
  snowdrop: [2821380, 7162381, 15469184, 28772756, 65693395],
  lapis: [3153520, 7730435, 16659808, 30491710, 68664246],
  oldGold: [6010340, 14339775, 30491720, 49915500, 97371700],
  amber: [6010340, 14339775, 30491720, 49915500, 97371700],
  greengrassEX: [6010340, 14339775, 30491720, 49915500, 97371700],
  cyanEX: [6010340, 14339775, 30491720, 49915500, 97371700]
};
const RESEARCH_SPAWN_THRESHOLDS_APPROX_FIELDS = [
  "amber", "greengrassEX", "cyanEX"
];

function researchSpawnCount(fieldId, drowsyPower) {
  const thresholds =
    RESEARCH_SPAWN_THRESHOLDS[fieldId] ||
    RESEARCH_SPAWN_THRESHOLDS.greengrass;
  let count = 3;
  thresholds.forEach(threshold => {
    if (drowsyPower >= threshold) count += 1;
  });
  return count;
}

// フィールドごとの説明
const FIELD_DESCRIPTIONS = {
  greengrass: "18種類のきのみから3種類を選択できます。",
  cyan: "オレン・モモン・シーヤのみが出現します。",
  taupe: "ヒメリ・フィラ・オボンのみが出現します。",
  snowdrop: "チーゴ・キー・ウイのみが出現します。",
  lapis: "ドリ・マゴ・クラボのみが出現します。",
  oldGold: "ウブ・ブリー・ベリブのみが出現します。",
  amber: "カゴ・ラム・ヤチェのみが出現します。",
  greengrassEX: "メインきのみ1種類とサブきのみ2種類を設定できます。",
  cyanEX: "メインきのみはオレン・モモン・シーヤから選択します。"
};

// 初期フィールド設定
const DEFAULT_FIELD_DATA = {
  bonus: 0,
  berries: ["", "", ""],

  // 通常ワカクサ本島のきのみ設定方式
  greengrassBerryMode: "individual",

  // EXフィールドのきのみ設定方式
  exBerryMode: "individual",

  // EXフィールドのボーナス
  exBonus: "berry"
};


/* =========================================
   7. タップ頻度の設定項目
========================================= */

const TAP_KEYS = [
  "tapMonday",
  "tapTuesday",
  "tapWednesday",
  "tapThursday",
  "tapFriday",
  "tapSaturday",
  "tapSunday"
];

const TAP_LABELS = [
  "月曜日", "火曜日", "水曜日",
  "木曜日", "金曜日", "土曜日", "日曜日"
];


/* =========================================
   8. 睡眠設定の曜日項目
========================================= */

const SLEEP_DAYS = [
  { key: "Monday", label: "月曜日" },
  { key: "Tuesday", label: "火曜日" },
  { key: "Wednesday", label: "水曜日" },
  { key: "Thursday", label: "木曜日" },
  { key: "Friday", label: "金曜日" },
  { key: "Saturday", label: "土曜日" },
  { key: "Sunday", label: "日曜日" }
];


/* =========================================
   9. タップ頻度の選択肢を作成
========================================= */

function createTapOptions() {
  const options = [{ value: "1", label: "毎分（1分）" }];

  for (let minutes = 30; minutes <= 1440; minutes += 30) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    let label = "";

    if (hours === 0) {
      label = `${minutes}分`;
    } else if (remainingMinutes === 0) {
      label = `${hours}時間`;
    } else {
      label = `${hours}時間${remainingMinutes}分`;
    }

    options.push({
      value: String(minutes),
      label
    });
  }

  return options;
}


/* =========================================
   10. タップ頻度のプルダウンを作成
========================================= */

function setupTapSelectOptions() {
  const selectIds = ["tapAll", ...TAP_KEYS];
  const options = createTapOptions();

  selectIds.forEach(id => {
    const select = document.getElementById(id);
    if (!select) return;

    select.replaceChildren();

    options.forEach(data => {
      const option = document.createElement("option");
      option.value = data.value;
      option.textContent = data.label;
      select.appendChild(option);
    });
  });
}


/* =========================================
   11. ポケモンデータの読み込み
========================================= */

function loadPokemonBox() {
  try {
    const savedData = localStorage.getItem(BOX_STORAGE_KEY);

    if (!savedData) {
      pokemonBox = [];
      return;
    }

    const parsedData = JSON.parse(savedData);

    pokemonBox = Array.isArray(parsedData)
      ? parsedData
      : [];

  } catch (error) {
    console.error("ポケモンデータの読み込みに失敗しました。", error);
    pokemonBox = [];
  }
}


/* =========================================
   12. ポケモンデータの保存
========================================= */

function savePokemonBox() {
  try {
    localStorage.setItem(
      BOX_STORAGE_KEY,
      JSON.stringify(pokemonBox)
    );

    return true;

  } catch (error) {
    console.error("ポケモンデータの保存に失敗しました。", error);
    alert("データを保存できませんでした。空き容量を確認してください。");
    return false;
  }
}


/* =========================================
   13. 基本設定の読み込み
========================================= */

function loadBasicSettings() {
  try {
    const savedData = localStorage.getItem(BASIC_SETTINGS_STORAGE_KEY);

    if (!savedData) {
      basicSettings = { ...DEFAULT_BASIC_SETTINGS };
      return;
    }

    const parsedData = JSON.parse(savedData);

    basicSettings = {
      ...DEFAULT_BASIC_SETTINGS,
      ...parsedData
    };

    if (!Object.prototype.hasOwnProperty.call(parsedData, "tapMode")) {
      const oldTapValues = TAP_KEYS.map(
        key => String(parsedData[key] ?? "")
      );

      const filledValues = oldTapValues.filter(value => value !== "");

      if (filledValues.length > 0) {
        const allSame = filledValues.every(
          value => value === filledValues[0]
        );

        if (allSame && filledValues.length === TAP_KEYS.length) {
          basicSettings.tapMode = "all";
          basicSettings.tapAll = filledValues[0];
        } else {
          basicSettings.tapMode = "individual";
        }
      }
    }

    basicSettings.incenseByDay =
      normalizeIncenseByDay(basicSettings.incenseByDay);
    basicSettings.goodSleepDayByDay =
      normalizeGoodSleepDayByDay(
        basicSettings.goodSleepDayByDay
      );
    basicSettings.pokemonIncenseByDay =
      normalizePokemonIncenseByDay(
        basicSettings.pokemonIncenseByDay
      );
    basicSettings.splitIncenseByDay =
      normalizeIncenseByDay(basicSettings.splitIncenseByDay);
    basicSettings.splitPokemonIncenseByDay =
      normalizePokemonIncenseByDay(
        basicSettings.splitPokemonIncenseByDay
      );
    basicSettings.specialPickupByDay =
      normalizeSpecialPickupByDay(
        basicSettings.specialPickupByDay
      );
    basicSettings.splitSpecialPickupByDay =
      normalizeSpecialPickupByDay(
        basicSettings.splitSpecialPickupByDay
      );
    if (!["energy", "dreamShards"].includes(basicSettings.weeklyGoal)) {
      basicSettings.weeklyGoal = "energy";
    }

    if (!basicSettings.tapAll) {
      const firstValue = TAP_KEYS
        .map(key => basicSettings[key])
        .find(value => value !== "");

      basicSettings.tapAll = firstValue || "30";
    }

  } catch (error) {
    console.error("基本設定の読み込みに失敗しました。", error);
    basicSettings = { ...DEFAULT_BASIC_SETTINGS };
  }
}


/* =========================================
   14. 基本設定の保存
========================================= */

function saveBasicSettings() {
  try {
    localStorage.setItem(
      BASIC_SETTINGS_STORAGE_KEY,
      JSON.stringify(basicSettings)
    );

    return true;

  } catch (error) {
    console.error("基本設定の保存に失敗しました。", error);
    alert("基本設定を保存できませんでした。");
    return false;
  }
}


/* =========================================
   15. 睡眠設定の読み込み
========================================= */

function loadSleepSettings() {
  try {
    const savedData = localStorage.getItem(SLEEP_SETTINGS_STORAGE_KEY);

    if (!savedData) {
      sleepSettings = { ...DEFAULT_SLEEP_SETTINGS };
      return;
    }

    const parsedData = JSON.parse(savedData);
    sleepSettings = {
      ...DEFAULT_SLEEP_SETTINGS,
      ...parsedData
    };
    // 曜日別計測開始が無い旧データは共通設定を全曜日に引き継ぐ
    sleepSettings.goPlusMeasureStartByDay =
      normalizeMeasureStartByDay(
        parsedData.goPlusMeasureStartByDay,
        sleepSettings.goPlusMeasureStartTime
      );
    // 曜日別の計測終了・分割睡眠が無い旧データは
    // 共通設定を全曜日に引き継ぐ
    sleepSettings.goPlusMeasureEndByDay =
      normalizeTimeByDay(
        parsedData.goPlusMeasureEndByDay,
        sleepSettings.goPlusMeasureEndTime,
        "07:30"
      );
    sleepSettings.splitSleepBedtimeByDay =
      normalizeTimeByDay(
        parsedData.splitSleepBedtimeByDay,
        sleepSettings.splitSleepBedtime,
        "14:00"
      );
    sleepSettings.splitSleepWakeTimeByDay =
      normalizeTimeByDay(
        parsedData.splitSleepWakeTimeByDay,
        sleepSettings.splitSleepWakeTime,
        "15:30"
      );
    sleepSettings.goPlusFriendshipLevel = Math.min(
      20,
      Math.max(
        0,
        Math.floor(
          Number(sleepSettings.goPlusFriendshipLevel) || 0
        )
      )
    );

  } catch (error) {
    console.error("睡眠設定の読み込みに失敗しました。", error);
    sleepSettings = { ...DEFAULT_SLEEP_SETTINGS };
  }
}


/* =========================================
   16. 睡眠設定の保存
========================================= */

function saveSleepSettings() {
  try {
    localStorage.setItem(
      SLEEP_SETTINGS_STORAGE_KEY,
      JSON.stringify(sleepSettings)
    );

    return true;

  } catch (error) {
    console.error("睡眠設定の保存に失敗しました。", error);
    alert("睡眠設定を保存できませんでした。");
    return false;
  }
}


/* =========================================
   17. フィールド設定の読み込み
========================================= */

function loadFieldSettings() {
  try {
    const savedData = localStorage.getItem(FIELD_SETTINGS_STORAGE_KEY);

    if (!savedData) {
      fieldSettings = {
        selectedField: "greengrass",
        fields: {}
      };
      return;
    }

    const parsedData = JSON.parse(savedData);

    fieldSettings = {
      selectedField: parsedData.selectedField || "greengrass",
      fields: parsedData.fields || {}
    };

  } catch (error) {
    console.error("フィールド設定の読み込みに失敗しました。", error);

    fieldSettings = {
      selectedField: "greengrass",
      fields: {}
    };
  }
}


/* =========================================
   18. フィールド設定の保存
========================================= */

function saveFieldSettings() {
  try {
    localStorage.setItem(
      FIELD_SETTINGS_STORAGE_KEY,
      JSON.stringify(fieldSettings)
    );

    return true;

  } catch (error) {
    console.error("フィールド設定の保存に失敗しました。", error);

    const status = document.getElementById("fieldEventSettingsStatus");

    if (status) {
      status.textContent = "フィールド設定を保存できませんでした。";
    }

    return false;
  }
}


/* =========================================
   19. フィールドごとの初期データを取得
========================================= */

function getFieldData(fieldId) {
  if (!fieldSettings.fields[fieldId]) {
    fieldSettings.fields[fieldId] = {
      ...DEFAULT_FIELD_DATA,
      berries: ["", "", ""]
    };
  }

  const data = fieldSettings.fields[fieldId];

  return {
    ...DEFAULT_FIELD_DATA,
    ...data,

    // きのみ配列を3枠に整える
    berries: Array.isArray(data.berries)
      ? [
          ...data.berries,
          "",
          "",
          ""
        ].slice(0, 3)
      : ["", "", ""],

    // 古い保存データにも対応
    greengrassBerryMode:
      ["individual", "allMatch", "allMismatch"].includes(
        data.greengrassBerryMode
      )
        ? data.greengrassBerryMode
        : "individual",

    exBerryMode:
      ["individual", "allMatch", "allMismatch"].includes(
        data.exBerryMode
      )
        ? data.exBerryMode
        : "individual"
  };
}


/* =========================================
   20. フィールドのきのみ選択肢を取得
========================================= */

function getBerryOptions(fieldId, position, selectedBerries) {
  let options = [...BERRY_LIST];

  // シアンEXのメインきのみは3種類に限定
  if (fieldId === "cyanEX" && position === 0) {
    options = ["オレンのみ", "モモンのみ", "シーヤのみ"];
  }

  // 他の位置で選択済みのきのみは除外
  const usedBerries = selectedBerries.filter(
    (berry, index) => berry && index !== position
  );

  return options.filter(
    berry => !usedBerries.includes(berry)
  );
}


/* =========================================
   21. きのみ選択欄を作成
========================================= */

function createBerrySelects(container, fieldId, berries, prefix) {
  if (!container) return;

  container.replaceChildren();

  const positionLabels = [
    "メインきのみ",
    "サブきのみ1",
    "サブきのみ2"
  ];

  for (let index = 0; index < 3; index++) {
    const wrapper = document.createElement("div");
    wrapper.className = "berry-position-item";

    const label = document.createElement("label");
    label.textContent = positionLabels[index];

    const select = document.createElement("select");
    select.id = `${prefix}${index + 1}`;

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "きのみを選択";

    select.appendChild(placeholder);

    const options = getBerryOptions(
      fieldId,
      index,
      berries
    );

    options.forEach(berry => {
      const option = document.createElement("option");
      option.value = berry;
      option.textContent = berry;
      select.appendChild(option);
    });

    select.value = berries[index] || "";

    // 前の位置が未選択なら次の位置は選べない
    select.disabled =
      index > 0 && !berries[index - 1];

    select.addEventListener("change", () => {
      const currentData = getFieldData(fieldId);

      const newBerries = [...currentData.berries];

      newBerries[index] = select.value;

      // 前の位置を変更した場合、後ろの位置を再確認
      for (let i = index + 1; i < 3; i++) {
        if (!newBerries[i]) continue;

        if (
          !newBerries[index] ||
          newBerries.slice(0, i).includes(newBerries[i])
        ) {
          newBerries[i] = "";
        }
      }

      currentData.berries = newBerries;

      fieldSettings.fields[fieldId] = currentData;

      saveFieldSettings();

      renderBerrySelectors();
    });

    wrapper.append(label, select);
    container.appendChild(wrapper);
  }
}


/* =========================================
   22. きのみ選択欄を更新
========================================= */

function renderBerrySelectors() {
  const fieldId = fieldSettings.selectedField;
  const data = getFieldData(fieldId);

  // 通常ワカクサ本島
  if (fieldId === "greengrass") {
    const container = document.getElementById(
      "greengrassBerryPositions"
    );

    if (data.greengrassBerryMode === "individual") {
      createBerrySelects(
        container,
        fieldId,
        data.berries,
        "greengrassBerry"
      );
    } else if (container) {
      container.replaceChildren();
    }
  }

  // EXフィールド
  if (
    fieldId === "greengrassEX" ||
    fieldId === "cyanEX"
  ) {
    const container = document.getElementById(
      "exBerryPositions"
    );

    if (data.exBerryMode === "individual") {
      createBerrySelects(
        container,
        fieldId,
        data.berries,
        "exBerry"
      );
    } else if (container) {
      container.replaceChildren();
    }
  }
}


/* =========================================
   23. フィールド設定の画面表示
========================================= */

function renderFieldSettings() {
  const fieldSelect = document.getElementById("fieldSelect");

  if (!fieldSelect) return;

  const fieldId = fieldSettings.selectedField || "greengrass";

  fieldSelect.value = fieldId;

  const data = getFieldData(fieldId);

  const isEX =
    fieldId === "greengrassEX" ||
    fieldId === "cyanEX";

  const fixedBerries = FIXED_FIELD_BERRIES[fieldId];

  // フィールド説明
  const description = document.getElementById("fieldDescription");

  if (description) {
    description.textContent =
      FIELD_DESCRIPTIONS[fieldId] || "";
  }

  // フィールドボーナス
  const bonusInput = document.getElementById("fieldBonus");

  if (bonusInput) {
    bonusInput.value = data.bonus;
  }

  // 通常フィールド・EXフィールドの表示切り替え
  const normalSettings = document.getElementById(
    "normalFieldBerrySettings"
  );

  const exSettings = document.getElementById(
    "exFieldSettings"
  );

  if (normalSettings) {
    normalSettings.hidden = isEX;
  }

  if (exSettings) {
    exSettings.hidden = !isEX;
  }

  // 固定きのみの表示
  const fixedDisplay = document.getElementById(
    "fixedBerryDisplay"
  );

  const fixedList = document.getElementById(
    "fixedBerryList"
  );

  if (fixedDisplay) {
    fixedDisplay.hidden = !fixedBerries;
  }

  if (fixedList) {
    fixedList.textContent = fixedBerries
      ? fixedBerries.join(" / ")
      : "";
  }

  // ワカクサ本島の設定
  const greengrassSettings = document.getElementById(
    "greengrassBerrySettings"
  );

  if (greengrassSettings) {
    greengrassSettings.hidden = fieldId !== "greengrass";
  }

  // ワカクサ本島のきのみ設定方式
  const greengrassMode = document.getElementById(
    "greengrassBerryMode"
  );

  if (greengrassMode) {
    greengrassMode.value = data.greengrassBerryMode;
  }

  // ワカクサ本島の個別きのみ選択欄
  const greengrassSelectionSettings = document.getElementById(
    "greengrassBerrySelectionSettings"
  );

  if (greengrassSelectionSettings) {
    greengrassSelectionSettings.hidden =
      data.greengrassBerryMode !== "individual";
  }

  // EXきのみ選択方式
  const exMode = document.getElementById("exBerryMode");

  if (exMode) {
    exMode.value = data.exBerryMode;
  }

  // EX個別きのみ選択欄
  const exSelectionSettings = document.getElementById(
    "exBerrySelectionSettings"
  );

  if (exSelectionSettings) {
    exSelectionSettings.hidden =
      data.exBerryMode !== "individual";
  }

  // EXボーナス
  const exBonus = document.getElementById("exBonusSelect");

  if (exBonus) {
    exBonus.value = data.exBonus;
  }

  renderBerrySelectors();
}


/* =========================================
   24. フィールド設定の操作
========================================= */

function setupFieldSettings() {
  const fieldSelect = document.getElementById("fieldSelect");
  const bonusInput = document.getElementById("fieldBonus");

  const greengrassMode = document.getElementById(
    "greengrassBerryMode"
  );

  const exMode = document.getElementById("exBerryMode");
  const exBonus = document.getElementById("exBonusSelect");

  if (!fieldSelect) return;

  // 初期フィールドの確認
  if (!FIELD_NAMES[fieldSettings.selectedField]) {
    fieldSettings.selectedField = "greengrass";
  }

  // フィールド切り替え
  fieldSelect.addEventListener("change", () => {
    fieldSettings.selectedField = fieldSelect.value;

    saveFieldSettings();
    renderFieldSettings();
  });

  // フィールドボーナスの変更
  if (bonusInput) {
    bonusInput.addEventListener("change", () => {
      const value = Number(bonusInput.value);

      if (
        !Number.isInteger(value) ||
        value < 0 ||
        value > 95
      ) {
        alert("フィールドボーナスは0～95の整数で入力してください。");

        const data = getFieldData(fieldSettings.selectedField);
        bonusInput.value = data.bonus;
        return;
      }

      const data = getFieldData(fieldSettings.selectedField);

      data.bonus = value;

      fieldSettings.fields[fieldSettings.selectedField] = data;

      saveFieldSettings();

      const status = document.getElementById(
        "fieldEventSettingsStatus"
      );

      if (status) {
        status.textContent = "フィールドボーナスを保存しました。";
      }
    });
  }

  // 通常ワカクサ本島のきのみ設定方式の変更
  if (greengrassMode) {
    greengrassMode.addEventListener("change", () => {
      const data = getFieldData("greengrass");

      data.greengrassBerryMode = greengrassMode.value;

      // 個別選択以外では個別きのみを空にする
      if (data.greengrassBerryMode !== "individual") {
        data.berries = ["", "", ""];
      }

      fieldSettings.fields.greengrass = data;

      saveFieldSettings();
      renderFieldSettings();
    });
  }

  // EXきのみ選択方式の変更
  if (exMode) {
    exMode.addEventListener("change", () => {
      const fieldId = fieldSettings.selectedField;
      const data = getFieldData(fieldId);

      data.exBerryMode = exMode.value;

      // 個別選択以外では個別きのみを空にする
      if (data.exBerryMode !== "individual") {
        data.berries = ["", "", ""];
      }

      fieldSettings.fields[fieldId] = data;

      saveFieldSettings();
      renderFieldSettings();
    });
  }

  // EXボーナスの変更
  if (exBonus) {
    exBonus.addEventListener("change", () => {
      const data = getFieldData(fieldSettings.selectedField);

      data.exBonus = exBonus.value;

      fieldSettings.fields[fieldSettings.selectedField] = data;

      saveFieldSettings();

      const status = document.getElementById(
        "fieldEventSettingsStatus"
      );

      if (status) {
        status.textContent = "EXボーナス設定を保存しました。";
      }
    });
  }

  renderFieldSettings();
}


/* =========================================
   25. 時刻から睡眠時間を計算
========================================= */

function calculateSleepDuration(bedtime, wakeTime) {
  if (!bedtime || !wakeTime) return null;

  const bedtimeParts = bedtime.split(":").map(Number);
  const wakeTimeParts = wakeTime.split(":").map(Number);

  if (
    bedtimeParts.length !== 2 ||
    wakeTimeParts.length !== 2 ||
    bedtimeParts.some(value => !Number.isInteger(value)) ||
    wakeTimeParts.some(value => !Number.isInteger(value))
  ) {
    return null;
  }

  const bedtimeMinutes =
    bedtimeParts[0] * 60 + bedtimeParts[1];

  let wakeMinutes =
    wakeTimeParts[0] * 60 + wakeTimeParts[1];

  if (
    bedtimeMinutes < 0 ||
    bedtimeMinutes >= 1440 ||
    wakeMinutes < 0 ||
    wakeMinutes >= 1440
  ) {
    return null;
  }

  if (wakeMinutes <= bedtimeMinutes) {
    wakeMinutes += 1440;
  }

  return wakeMinutes - bedtimeMinutes;
}


/* =========================================
   26. 睡眠時間を表示用の文字列に変換
========================================= */

function formatSleepDuration(minutes) {
  if (minutes === null || minutes === undefined) {
    return "時刻を確認してください";
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (remainingMinutes === 0) {
    return `${hours}時間`;
  }

  return `${hours}時間${remainingMinutes}分`;
}


/* =========================================
   27. 睡眠スコアの計算
========================================= */

// 16歳以上：510分（8時間30分）で100点
function calculateSleepScore(minutes) {
  if (minutes === null || minutes === undefined || minutes <= 0) {
    return 0;
  }

  return Math.min(
    Math.round(minutes / 510 * 100),
    100
  );
}


// 2回目の睡眠は1回目の残り点数を上限にする
function calculateSplitSleepScores(firstMinutes, secondMinutes) {
  const firstScore = calculateSleepScore(firstMinutes);

  const secondRawScore = calculateSleepScore(secondMinutes);

  const remainingScore = Math.max(
    0,
    100 - firstScore
  );

  const secondScore = Math.min(
    secondRawScore,
    remainingScore
  );

  return {
    firstScore,
    secondScore,
    totalScore: firstScore + secondScore
  };
}


/* =========================================
   28. スコア表示を作成
========================================= */

function createScoreElement(id, label) {
  let element = document.getElementById(id);

  if (element) return element;

  element = document.createElement("p");
  element.id = id;
  element.className = "sleep-score";
  element.textContent = label;

  return element;
}


/* =========================================
   29. 一括設定の睡眠時間・スコアを更新
========================================= */

function updateSleepAllDuration() {
  const bedtime = document.getElementById("sleepAllBedtime");
  const wakeTime = document.getElementById("sleepAllWakeTime");
  const duration = document.getElementById("sleepAllDuration");

  if (!bedtime || !wakeTime || !duration) return;

  const minutes = calculateSleepDuration(
    bedtime.value,
    wakeTime.value
  );

  duration.textContent = formatSleepDuration(minutes);

  const scoreElement = createScoreElement(
    "sleepAllScore",
    ""
  );

  scoreElement.textContent =
    `睡眠スコア：${calculateSleepScore(minutes)}点`;

  duration.parentElement.insertAdjacentElement(
    "afterend",
    scoreElement
  );

  updateSplitSleepScoreDisplay();
}


/* =========================================
   30. 分割睡眠の睡眠時間・スコアを更新
========================================= */

// 曜日別の分割睡眠2回目の入力欄を作成する
function createSplitSleepByDayInputs() {
  const container = document.getElementById("splitSleepByDay");
  if (!container || container.childElementCount > 0) return;
  SLEEP_DAYS.forEach((day, dayIndex) => {
    const row = document.createElement("div");
    row.className = "time-by-day-row";
    const label = document.createElement("label");
    label.textContent = day.label.replace("曜日", "");
    label.htmlFor = `splitSleepBedtime${day.key}`;
    const bedtimeInput = document.createElement("input");
    bedtimeInput.type = "time";
    bedtimeInput.id = `splitSleepBedtime${day.key}`;
    bedtimeInput.dataset.dayIndex = String(dayIndex);
    bedtimeInput.title = `${day.label}の2回目の就寝時刻`;
    const separator = document.createElement("span");
    separator.textContent = "〜";
    const wakeInput = document.createElement("input");
    wakeInput.type = "time";
    wakeInput.id = `splitSleepWakeTime${day.key}`;
    wakeInput.dataset.dayIndex = String(dayIndex);
    wakeInput.title = `${day.label}の2回目の起床時刻`;
    bedtimeInput.addEventListener(
      "change",
      updateSplitSleepDuration
    );
    wakeInput.addEventListener(
      "change",
      updateSplitSleepDuration
    );
    row.append(label, bedtimeInput, separator, wakeInput);
    container.appendChild(row);
  });
}

function readSplitSleepByDayFromInputs(
  fallbackBedtime,
  fallbackWakeTime
) {
  const bedtimes = [];
  const wakeTimes = [];
  SLEEP_DAYS.forEach(day => {
    const bedtime = document.getElementById(
      `splitSleepBedtime${day.key}`
    );
    const wakeTime = document.getElementById(
      `splitSleepWakeTime${day.key}`
    );
    bedtimes.push(
      bedtime && bedtime.value
        ? bedtime.value
        : fallbackBedtime
    );
    wakeTimes.push(
      wakeTime && wakeTime.value
        ? wakeTime.value
        : fallbackWakeTime
    );
  });
  return {
    bedtimes: normalizeTimeByDay(
      bedtimes,
      fallbackBedtime,
      "14:00"
    ),
    wakeTimes: normalizeTimeByDay(
      wakeTimes,
      fallbackWakeTime,
      "15:30"
    )
  };
}

function updateSplitSleepDuration() {
  const bedtime = document.getElementById("splitSleepBedtime");
  const wakeTime = document.getElementById("splitSleepWakeTime");
  const duration = document.getElementById("splitSleepDuration");

  if (!bedtime || !wakeTime || !duration) return;

  const byDay = readSplitSleepByDayFromInputs(
    bedtime.value,
    wakeTime.value
  );
  const minutesByDay = byDay.bedtimes.map((value, day) =>
    calculateSleepDuration(value, byDay.wakeTimes[day])
  );
  const allSame = minutesByDay.every(
    minutes => minutes === minutesByDay[0]
  );
  if (allSame) {
    duration.textContent =
      formatSleepDuration(minutesByDay[0]);
  } else {
    const dayNames = ["月", "火", "水", "木", "金", "土", "日"];
    duration.textContent = minutesByDay
      .map(
        (minutes, day) =>
          `${dayNames[day]} ${formatSleepDuration(minutes)}`
      )
      .join("／");
  }

  updateSplitSleepScoreDisplay();
  SLEEP_DAYS.forEach(day => {
    updateWeekdaySplitScore(day.key);
  });
}


/* =========================================
   31. 分割睡眠のスコア表示
========================================= */

function updateSplitSleepScoreDisplay() {
  const enabled = document.getElementById("splitSleepEnabled");

  const scoreElement = createScoreElement(
    "splitSleepScoreSummary",
    ""
  );

  const splitByDay = readSplitSleepByDayFromInputs(
    document.getElementById("splitSleepBedtime")?.value,
    document.getElementById("splitSleepWakeTime")?.value
  );
  const splitDurations = splitByDay.bedtimes.map(
    (value, day) =>
      calculateSleepDuration(value, splitByDay.wakeTimes[day])
  );

  if (!enabled || !enabled.checked) {
    scoreElement.textContent = "";
    return;
  }

  const allMode = document.getElementById("sleepModeAll");

  // 一括設定の場合
  if (allMode && allMode.checked) {
    const firstDuration = calculateSleepDuration(
      document.getElementById("sleepAllBedtime")?.value,
      document.getElementById("sleepAllWakeTime")?.value
    );

    if (
      splitDurations.every(
        minutes => minutes === splitDurations[0]
      )
    ) {
      const scores = calculateSplitSleepScores(
        firstDuration,
        splitDurations[0]
      );
      scoreElement.textContent =
        `2回目のスコア：${scores.secondScore}点 / 合計：${scores.totalScore}点`;
    } else {
      // 2回目が曜日別に違う場合は、2回目の曜日の昼間と
      // 前夜の1回目を組にして曜日ごとに表示する
      const dayNames = ["月", "火", "水", "木", "金", "土", "日"];
      scoreElement.textContent =
        "2回目のスコア（曜日別）：" +
        splitDurations
          .map((minutes, day) => {
            const scores = calculateSplitSleepScores(
              firstDuration,
              minutes
            );
            return `${dayNames[day]} ${scores.secondScore}点（合計${scores.totalScore}点）`;
          })
          .join("／");
    }

  } else {
    // 曜日別設定では曜日ごとに合計点が異なる
    scoreElement.textContent =
      "2回目のスコアと合計スコアは曜日別の欄に表示されます。";
  }

  const splitSettings = document.getElementById("splitSleepSettings");

  if (splitSettings) {
    splitSettings.appendChild(scoreElement);
  }
}


/* =========================================
   32. 曜日別睡眠設定の表示を作成
========================================= */

function createSleepWeekdayInputs() {
  const container = document.getElementById("sleepWeekdaySettings");

  if (!container) return;

  container.replaceChildren();

  SLEEP_DAYS.forEach(day => {
    const section = document.createElement("div");
    section.className = "sleep-weekday-item";

    const heading = document.createElement("h3");
    heading.textContent = day.label;

    const bedtimeLabel = document.createElement("label");
    bedtimeLabel.textContent = "就寝時刻";

    const bedtimeInput = document.createElement("input");
    bedtimeInput.type = "time";
    bedtimeInput.id = `sleep${day.key}Bedtime`;
    bedtimeInput.required = true;

    const wakeLabel = document.createElement("label");
    wakeLabel.textContent = "起床時刻";

    const wakeInput = document.createElement("input");
    wakeInput.type = "time";
    wakeInput.id = `sleep${day.key}WakeTime`;
    wakeInput.required = true;

    const durationLabel = document.createElement("p");
    durationLabel.textContent = "睡眠時間：";

    const durationValue = document.createElement("strong");
    durationValue.id = `sleep${day.key}Duration`;
    durationValue.textContent = "8時間30分";

    durationLabel.appendChild(durationValue);

    const scoreLabel = document.createElement("p");
    scoreLabel.id = `sleep${day.key}Score`;
    scoreLabel.className = "sleep-score";

    const totalScoreLabel = document.createElement("p");
    totalScoreLabel.id = `sleep${day.key}TotalScore`;
    totalScoreLabel.className = "sleep-score";

    const updateDuration = () => {
      const firstMinutes = calculateSleepDuration(
        bedtimeInput.value,
        wakeInput.value
      );

      durationValue.textContent =
        formatSleepDuration(firstMinutes);

      const firstScore = calculateSleepScore(firstMinutes);

      scoreLabel.textContent =
        `睡眠スコア：${firstScore}点`;

      updateWeekdaySplitScore(day.key);
    };

    bedtimeInput.addEventListener("change", updateDuration);
    wakeInput.addEventListener("change", updateDuration);

    section.append(
      heading,
      bedtimeLabel,
      bedtimeInput,
      wakeLabel,
      wakeInput,
      durationLabel,
      scoreLabel,
      totalScoreLabel
    );

    container.appendChild(section);
  });
}


/* =========================================
   33. 曜日別の分割睡眠スコアを更新
========================================= */

function updateWeekdaySplitScore(dayKey) {
  const enabled = document.getElementById("splitSleepEnabled");

  const firstDuration = calculateSleepDuration(
    document.getElementById(`sleep${dayKey}Bedtime`)?.value,
    document.getElementById(`sleep${dayKey}WakeTime`)?.value
  );

  // その曜日の夜の1回目と、翌日の昼間の2回目を組にする
  const dayIndex = SLEEP_DAYS.findIndex(
    day => day.key === dayKey
  );
  const nextDayKey =
    SLEEP_DAYS[(dayIndex + 1) % 7].key;
  const splitDuration = calculateSleepDuration(
    document.getElementById(
      `splitSleepBedtime${nextDayKey}`
    )?.value ||
      document.getElementById("splitSleepBedtime")?.value,
    document.getElementById(
      `splitSleepWakeTime${nextDayKey}`
    )?.value ||
      document.getElementById("splitSleepWakeTime")?.value
  );

  const scoreLabel = document.getElementById(
    `sleep${dayKey}Score`
  );

  const totalScoreLabel = document.getElementById(
    `sleep${dayKey}TotalScore`
  );

  if (!scoreLabel || !totalScoreLabel) return;

  const firstScore = calculateSleepScore(firstDuration);

  scoreLabel.textContent =
    `睡眠スコア：${firstScore}点`;

  if (enabled && enabled.checked) {
    const scores = calculateSplitSleepScores(
      firstDuration,
      splitDuration
    );

    totalScoreLabel.textContent =
      `分割睡眠込み：${scores.totalScore}点（2回目 ${scores.secondScore}点）`;

  } else {
    totalScoreLabel.textContent = "";
  }
}


/* =========================================
   34. 曜日別睡眠設定を画面に反映
========================================= */

function renderSleepWeekdaySettings() {
  SLEEP_DAYS.forEach(day => {
    const bedtime = document.getElementById(
      `sleep${day.key}Bedtime`
    );

    const wakeTime = document.getElementById(
      `sleep${day.key}WakeTime`
    );

    if (!bedtime || !wakeTime) return;

    bedtime.value =
      sleepSettings[`sleep${day.key}Bedtime`] || "23:00";

    wakeTime.value =
      sleepSettings[`sleep${day.key}WakeTime`] || "07:30";

    const duration = document.getElementById(
      `sleep${day.key}Duration`
    );

    if (duration) {
      const minutes = calculateSleepDuration(
        bedtime.value,
        wakeTime.value
      );

      duration.textContent = formatSleepDuration(minutes);
    }

    updateWeekdaySplitScore(day.key);
  });
}


/* =========================================
   35. 睡眠設定方式の表示切り替え
========================================= */

function updateSleepModeDisplay() {
  const allMode = document.getElementById("sleepModeAll");
  const individualMode = document.getElementById("sleepModeIndividual");

  const allSettings = document.getElementById("sleepAllSettings");
  const individualSettings = document.getElementById("sleepIndividualSettings");

  if (!allMode || !individualMode || !allSettings || !individualSettings) {
    return;
  }

  const isAllMode = allMode.checked;

  allSettings.hidden = !isAllMode;
  individualSettings.hidden = isAllMode;

  updateSplitSleepScoreDisplay();

  SLEEP_DAYS.forEach(day => {
    updateWeekdaySplitScore(day.key);
  });
}


/* =========================================
   36. 分割睡眠設定の表示切り替え
========================================= */

function updateSplitSleepDisplay() {
  const enabled = document.getElementById("splitSleepEnabled");
  const settings = document.getElementById("splitSleepSettings");

  if (!enabled || !settings) return;

  settings.hidden = !enabled.checked;

  updateSplitSleepScoreDisplay();

  SLEEP_DAYS.forEach(day => {
    updateWeekdaySplitScore(day.key);
  });
}


// 曜日別の計測開始・終了時刻の入力欄を作成する。
// 行の曜日は計測を開始する夜の曜日で、終了は翌朝の時刻
function createGoPlusMeasureStartInputs() {
  const container = document.getElementById(
    "goPlusMeasureStartByDay"
  );
  if (!container || container.childElementCount > 0) return;
  SLEEP_DAYS.forEach((day, dayIndex) => {
    const row = document.createElement("div");
    row.className = "time-by-day-row";
    const label = document.createElement("label");
    label.textContent = day.label.replace("曜日", "");
    label.htmlFor = `goPlusMeasureStart${day.key}`;
    const startInput = document.createElement("input");
    startInput.type = "time";
    startInput.id = `goPlusMeasureStart${day.key}`;
    startInput.dataset.dayIndex = String(dayIndex);
    startInput.title =
      `${day.label}の夜の計測開始時刻`;
    const separator = document.createElement("span");
    separator.textContent = "〜";
    const endInput = document.createElement("input");
    endInput.type = "time";
    endInput.id = `goPlusMeasureEnd${day.key}`;
    endInput.dataset.dayIndex = String(dayIndex);
    endInput.title =
      `${day.label}の夜に開始した計測の翌朝の終了時刻`;
    startInput.addEventListener(
      "change",
      updateGoPlusMeasureDuration
    );
    endInput.addEventListener(
      "change",
      updateGoPlusMeasureDuration
    );
    row.append(label, startInput, separator, endInput);
    container.appendChild(row);
  });
}

function readGoPlusMeasureStartByDayFromInputs(fallback) {
  return SLEEP_DAYS.map(day => {
    const input = document.getElementById(
      `goPlusMeasureStart${day.key}`
    );
    return input && input.value ? input.value : fallback;
  });
}

function readGoPlusMeasureEndByDayFromInputs(fallback) {
  return SLEEP_DAYS.map(day => {
    const input = document.getElementById(
      `goPlusMeasureEnd${day.key}`
    );
    return input && input.value ? input.value : fallback;
  });
}

// Pokémon GO Plus+の計測時間と睡眠スコアを表示する。
// 曜日別に開始・終了時刻が違う場合は曜日ごとの内訳を出す
function updateGoPlusMeasureDuration() {
  const start = document.getElementById("goPlusMeasureStartTime");
  const end = document.getElementById("goPlusMeasureEndTime");
  const duration = document.getElementById("goPlusMeasureDuration");
  const score = document.getElementById("goPlusMeasureScore");

  if (!start || !end || !duration || !score) return;

  const startByDay = normalizeMeasureStartByDay(
    readGoPlusMeasureStartByDayFromInputs(start.value),
    start.value
  );
  const endByDay = normalizeTimeByDay(
    readGoPlusMeasureEndByDayFromInputs(end.value),
    end.value,
    "07:30"
  );
  const minutesByDay = startByDay.map((value, day) =>
    calculateSleepDuration(value, endByDay[day])
  );
  const allSame = minutesByDay.every(
    minutes => minutes === minutesByDay[0]
  );
  if (allSame) {
    duration.textContent =
      formatSleepDuration(minutesByDay[0]);
    score.textContent =
      calculateSleepScore(minutesByDay[0]);
    return;
  }
  const dayNames = ["月", "火", "水", "木", "金", "土", "日"];
  duration.textContent = minutesByDay
    .map(
      (minutes, day) =>
        `${dayNames[day]} ${formatSleepDuration(minutes)}`
    )
    .join("／");
  score.textContent = minutesByDay
    .map(
      (minutes, day) =>
        `${dayNames[day]}${calculateSleepScore(minutes)}`
    )
    .join("／");
}


// Pokémon GO Plus+設定欄の表示を切り替える
function updateGoPlusDisplay() {
  const enabled = document.getElementById("goPlusEnabled");
  const settings = document.getElementById("goPlusSettings");

  if (!enabled || !settings) return;

  settings.hidden = !enabled.checked;
  updateGoPlusMeasureDuration();
}


function setupGoPlus() {
  const enabled = document.getElementById("goPlusEnabled");
  const start = document.getElementById("goPlusMeasureStartTime");
  const end = document.getElementById("goPlusMeasureEndTime");

  if (enabled) {
    enabled.addEventListener("change", updateGoPlusDisplay);
  }

  if (start) {
    // 一括設定を変更したら曜日別にも反映する
    start.addEventListener("change", () => {
      SLEEP_DAYS.forEach(day => {
        const input = document.getElementById(
          `goPlusMeasureStart${day.key}`
        );
        if (input) input.value = start.value;
      });
      updateGoPlusMeasureDuration();
    });
  }

  if (end) {
    // 一括設定を変更したら曜日別にも反映する
    end.addEventListener("change", () => {
      SLEEP_DAYS.forEach(day => {
        const input = document.getElementById(
          `goPlusMeasureEnd${day.key}`
        );
        if (input) input.value = end.value;
      });
      updateGoPlusMeasureDuration();
    });
  }
}


/* =========================================
   37. 睡眠設定を画面に反映
========================================= */

function renderSleepSettings() {
  const allBedtime = document.getElementById("sleepAllBedtime");
  const allWakeTime = document.getElementById("sleepAllWakeTime");

  if (allBedtime) {
    allBedtime.value = sleepSettings.sleepAllBedtime;
  }

  if (allWakeTime) {
    allWakeTime.value = sleepSettings.sleepAllWakeTime;
  }

  const allMode = document.getElementById("sleepModeAll");
  const individualMode = document.getElementById("sleepModeIndividual");

  if (allMode && individualMode) {
    allMode.checked = sleepSettings.sleepMode !== "individual";
    individualMode.checked = sleepSettings.sleepMode === "individual";
  }

  renderSleepWeekdaySettings();

  const splitEnabled = document.getElementById("splitSleepEnabled");
  const splitBedtime = document.getElementById("splitSleepBedtime");
  const splitWakeTime = document.getElementById("splitSleepWakeTime");

  if (splitEnabled) {
    splitEnabled.checked = Boolean(sleepSettings.splitSleepEnabled);
  }

  createSplitSleepByDayInputs();
  const splitBedtimeByDay = normalizeTimeByDay(
    sleepSettings.splitSleepBedtimeByDay,
    sleepSettings.splitSleepBedtime,
    "14:00"
  );
  const splitWakeTimeByDay = normalizeTimeByDay(
    sleepSettings.splitSleepWakeTimeByDay,
    sleepSettings.splitSleepWakeTime,
    "15:30"
  );
  SLEEP_DAYS.forEach((day, dayIndex) => {
    const bedtimeInput = document.getElementById(
      `splitSleepBedtime${day.key}`
    );
    const wakeInput = document.getElementById(
      `splitSleepWakeTime${day.key}`
    );
    if (bedtimeInput) {
      bedtimeInput.value = splitBedtimeByDay[dayIndex];
    }
    if (wakeInput) {
      wakeInput.value = splitWakeTimeByDay[dayIndex];
    }
  });

  if (splitBedtime) {
    // 一括欄は月曜の値を出す
    splitBedtime.value = splitBedtimeByDay[0];
  }

  if (splitWakeTime) {
    splitWakeTime.value = splitWakeTimeByDay[0];
  }

  const goPlus = document.getElementById("goPlusEnabled");

  if (goPlus) {
    goPlus.checked = Boolean(sleepSettings.goPlusEnabled);
  }

  const goPlusStart =
    document.getElementById("goPlusMeasureStartTime");
  const goPlusEnd =
    document.getElementById("goPlusMeasureEndTime");

  createGoPlusMeasureStartInputs();
  const measureStartByDay = normalizeMeasureStartByDay(
    sleepSettings.goPlusMeasureStartByDay,
    sleepSettings.goPlusMeasureStartTime
  );
  const measureEndByDay = normalizeTimeByDay(
    sleepSettings.goPlusMeasureEndByDay,
    sleepSettings.goPlusMeasureEndTime,
    "07:30"
  );
  SLEEP_DAYS.forEach((day, dayIndex) => {
    const startInput = document.getElementById(
      `goPlusMeasureStart${day.key}`
    );
    if (startInput) {
      startInput.value = measureStartByDay[dayIndex];
    }
    const endInput = document.getElementById(
      `goPlusMeasureEnd${day.key}`
    );
    if (endInput) {
      endInput.value = measureEndByDay[dayIndex];
    }
  });

  if (goPlusStart) {
    // 一括欄は全曜日同じならその値、違う場合は月曜の値を出す
    goPlusStart.value = measureStartByDay[0];
  }

  if (goPlusEnd) {
    goPlusEnd.value = measureEndByDay[0];
  }

  const goPlusFriendship = document.getElementById(
    "goPlusFriendshipLevel"
  );
  if (goPlusFriendship) {
    goPlusFriendship.value =
      sleepSettings.goPlusFriendshipLevel ?? 20;
  }

  updateGoPlusDisplay();
  updateSleepModeDisplay();
  updateSplitSleepDisplay();
  updateSleepAllDuration();
  updateSplitSleepDuration();
}


/* =========================================
   38. 睡眠設定の切り替え操作
========================================= */

function setupSleepMode() {
  const allMode = document.getElementById("sleepModeAll");
  const individualMode = document.getElementById("sleepModeIndividual");

  if (!allMode || !individualMode) return;

  allMode.addEventListener("change", () => {
    if (allMode.checked) updateSleepModeDisplay();
  });

  individualMode.addEventListener("change", () => {
    if (individualMode.checked) updateSleepModeDisplay();
  });
}


/* =========================================
   39. 睡眠時間の自動計算を設定
========================================= */

function setupSleepDurationEvents() {
  const allBedtime = document.getElementById("sleepAllBedtime");
  const allWakeTime = document.getElementById("sleepAllWakeTime");

  if (allBedtime) {
    allBedtime.addEventListener("change", updateSleepAllDuration);
  }

  if (allWakeTime) {
    allWakeTime.addEventListener("change", updateSleepAllDuration);
  }

  const splitBedtime = document.getElementById("splitSleepBedtime");
  const splitWakeTime = document.getElementById("splitSleepWakeTime");

  if (splitBedtime) {
    // 一括設定を変更したら曜日別にも反映する
    splitBedtime.addEventListener("change", () => {
      SLEEP_DAYS.forEach(day => {
        const input = document.getElementById(
          `splitSleepBedtime${day.key}`
        );
        if (input) input.value = splitBedtime.value;
      });
      updateSplitSleepDuration();
    });
  }

  if (splitWakeTime) {
    splitWakeTime.addEventListener("change", () => {
      SLEEP_DAYS.forEach(day => {
        const input = document.getElementById(
          `splitSleepWakeTime${day.key}`
        );
        if (input) input.value = splitWakeTime.value;
      });
      updateSplitSleepDuration();
    });
  }
}


/* =========================================
   40. 分割睡眠の切り替え操作
========================================= */

function setupSplitSleep() {
  const enabled = document.getElementById("splitSleepEnabled");

  if (!enabled) return;

  enabled.addEventListener("change", updateSplitSleepDisplay);
}


/* =========================================
   41. 睡眠設定の入力・保存
========================================= */

function setupSleepSettings() {
  const form = document.getElementById("sleepSettingsForm");
  const status = document.getElementById("sleepSettingsStatus");

  if (!form || !status) return;

  createSleepWeekdayInputs();
  renderSleepSettings();

  setupSleepMode();
  setupSleepDurationEvents();
  setupSplitSleep();
  setupGoPlus();

  form.addEventListener("submit", event => {
    event.preventDefault();

    const newSettings = { ...DEFAULT_SLEEP_SETTINGS };

    const allMode = document.getElementById("sleepModeAll");

    newSettings.sleepMode =
      allMode && allMode.checked ? "all" : "individual";

    const allBedtime = document.getElementById("sleepAllBedtime");
    const allWakeTime = document.getElementById("sleepAllWakeTime");

    if (allBedtime && allWakeTime) {
      newSettings.sleepAllBedtime = allBedtime.value;
      newSettings.sleepAllWakeTime = allWakeTime.value;
    }

    SLEEP_DAYS.forEach(day => {
      const bedtime = document.getElementById(
        `sleep${day.key}Bedtime`
      );

      const wakeTime = document.getElementById(
        `sleep${day.key}WakeTime`
      );

      if (bedtime && wakeTime) {
        newSettings[`sleep${day.key}Bedtime`] = bedtime.value;
        newSettings[`sleep${day.key}WakeTime`] = wakeTime.value;
      }
    });

    if (newSettings.sleepMode === "all") {
      SLEEP_DAYS.forEach(day => {
        newSettings[`sleep${day.key}Bedtime`] =
          newSettings.sleepAllBedtime;

        newSettings[`sleep${day.key}WakeTime`] =
          newSettings.sleepAllWakeTime;
      });
    }

    const splitEnabled = document.getElementById("splitSleepEnabled");
    const splitBedtime = document.getElementById("splitSleepBedtime");
    const splitWakeTime = document.getElementById("splitSleepWakeTime");

    newSettings.splitSleepEnabled =
      Boolean(splitEnabled && splitEnabled.checked);

    if (splitBedtime && splitWakeTime) {
      const splitByDay = readSplitSleepByDayFromInputs(
        splitBedtime.value,
        splitWakeTime.value
      );
      newSettings.splitSleepBedtimeByDay =
        splitByDay.bedtimes;
      newSettings.splitSleepWakeTimeByDay =
        splitByDay.wakeTimes;
      // 旧形式との互換のため共通設定は月曜の値と同期する
      newSettings.splitSleepBedtime =
        splitByDay.bedtimes[0];
      newSettings.splitSleepWakeTime =
        splitByDay.wakeTimes[0];
    }

    const goPlus = document.getElementById("goPlusEnabled");

    newSettings.goPlusEnabled =
      Boolean(goPlus && goPlus.checked);

    const goPlusStart =
      document.getElementById("goPlusMeasureStartTime");
    const goPlusEnd =
      document.getElementById("goPlusMeasureEndTime");

    if (goPlusStart) {
      newSettings.goPlusMeasureStartByDay =
        normalizeMeasureStartByDay(
          readGoPlusMeasureStartByDayFromInputs(
            goPlusStart.value
          ),
          goPlusStart.value
        );
      // 旧形式との互換のため共通設定は月曜の値と同期する
      newSettings.goPlusMeasureStartTime =
        newSettings.goPlusMeasureStartByDay[0];
    }

    if (goPlusEnd) {
      newSettings.goPlusMeasureEndByDay =
        normalizeTimeByDay(
          readGoPlusMeasureEndByDayFromInputs(
            goPlusEnd.value
          ),
          goPlusEnd.value,
          "07:30"
        );
      // 旧形式との互換のため共通設定は月曜の夜分の値と同期する
      newSettings.goPlusMeasureEndTime =
        newSettings.goPlusMeasureEndByDay[0];
    }

    const goPlusFriendship = document.getElementById(
      "goPlusFriendshipLevel"
    );
    if (goPlusFriendship) {
      const level = Math.floor(
        Number(goPlusFriendship.value)
      );
      if (
        newSettings.goPlusEnabled &&
        (goPlusFriendship.value === "" ||
          !Number.isFinite(level) ||
          level < 0 ||
          level > 20)
      ) {
        alert(
          "ナイトキャップピカチュウのなつき度は" +
          "0〜20の整数で入力してください。"
        );
        return;
      }
      newSettings.goPlusFriendshipLevel =
        Number.isFinite(level) && level >= 0 && level <= 20
          ? level
          : (sleepSettings.goPlusFriendshipLevel ?? 20);
    }

    const keysToCheck =
      newSettings.sleepMode === "all"
        ? ["sleepAll"]
        : SLEEP_DAYS.map(day => `sleep${day.key}`);

    for (const key of keysToCheck) {
      const bedtime = key === "sleepAll"
        ? newSettings.sleepAllBedtime
        : newSettings[`${key}Bedtime`];

      const wakeTime = key === "sleepAll"
        ? newSettings.sleepAllWakeTime
        : newSettings[`${key}WakeTime`];

      const duration = calculateSleepDuration(bedtime, wakeTime);

      if (duration === null || duration <= 0 || duration > 1440) {
        alert("就寝時刻と起床時刻を正しく入力してください。");
        return;
      }
    }

    if (newSettings.goPlusEnabled) {
      const startByDay = normalizeMeasureStartByDay(
        newSettings.goPlusMeasureStartByDay,
        newSettings.goPlusMeasureStartTime
      );
      const endByDay = normalizeTimeByDay(
        newSettings.goPlusMeasureEndByDay,
        newSettings.goPlusMeasureEndTime,
        "07:30"
      );
      const invalidDay = startByDay.findIndex(
        (startTime, day) => {
          const duration = calculateSleepDuration(
            startTime,
            endByDay[day]
          );
          return (
            duration === null ||
            duration <= 0 ||
            duration > 1440
          );
        }
      );

      if (invalidDay >= 0) {
        alert(
          `Pokémon GO Plus+の${SLEEP_DAYS[invalidDay].label}の` +
          "計測開始・終了時刻を確認してください。"
        );
        return;
      }
    }

    if (newSettings.splitSleepEnabled) {
      const bedtimeByDay = normalizeTimeByDay(
        newSettings.splitSleepBedtimeByDay,
        newSettings.splitSleepBedtime,
        "14:00"
      );
      const wakeTimeByDay = normalizeTimeByDay(
        newSettings.splitSleepWakeTimeByDay,
        newSettings.splitSleepWakeTime,
        "15:30"
      );
      const invalidDay = bedtimeByDay.findIndex(
        (bedtime, day) => {
          const duration = calculateSleepDuration(
            bedtime,
            wakeTimeByDay[day]
          );
          return (
            duration === null ||
            duration <= 0 ||
            duration > 1440
          );
        }
      );

      if (invalidDay >= 0) {
        alert(
          `分割睡眠の${SLEEP_DAYS[invalidDay].label}の` +
          "就寝時刻と起床時刻を確認してください。"
        );
        return;
      }
    }

    const previousSettings = sleepSettings;
    sleepSettings = newSettings;

    if (!saveSleepSettings()) {
      sleepSettings = previousSettings;
      return;
    }

    status.textContent = "睡眠設定を保存しました！";
    alert("睡眠設定を保存しました！");
  });
}


/* =========================================
   42. タップ頻度の表示切り替え
========================================= */

function updateTapModeDisplay() {
  const allMode = document.getElementById("tapModeAll");
  const individualMode = document.getElementById("tapModeIndividual");

  const allSettings = document.getElementById("tapAllSettings");
  const individualSettings = document.getElementById("tapIndividualSettings");

  if (!allMode || !individualMode || !allSettings || !individualSettings) {
    return;
  }

  const isAllMode = allMode.checked;

  allSettings.hidden = !isAllMode;
  individualSettings.hidden = isAllMode;
}


/* =========================================
   43. タップ頻度の設定を画面に反映
========================================= */

function renderTapSettings() {
  const tapAll = document.getElementById("tapAll");

  if (tapAll) {
    tapAll.value = basicSettings.tapAll || "30";
  }

  TAP_KEYS.forEach(key => {
    const select = document.getElementById(key);

    if (select) {
      select.value = basicSettings[key] || "30";
    }
  });

  const allMode = document.getElementById("tapModeAll");
  const individualMode = document.getElementById("tapModeIndividual");

  if (allMode && individualMode) {
    allMode.checked = basicSettings.tapMode !== "individual";
    individualMode.checked = basicSettings.tapMode === "individual";
  }

  updateTapModeDisplay();
}


/* =========================================
   44. 基本設定を画面に反映
========================================= */

function renderBasicSettings() {
  const form = document.getElementById("basicSettingsForm");

  if (!form) return;

  Object.entries(basicSettings).forEach(([key, value]) => {
    const input = document.getElementById(key);

    if (
      input &&
      key !== "tapMode" &&
      !TAP_KEYS.includes(key) &&
      key !== "tapAll"
    ) {
      if (input.type === "checkbox") {
        input.checked = Boolean(value);
      } else {
        input.value = value ?? "";
      }
    }
  });

  renderTapSettings();
}


/* =========================================
   45. タップ頻度の切り替え操作
========================================= */

function setupTapMode() {
  const allMode = document.getElementById("tapModeAll");
  const individualMode = document.getElementById("tapModeIndividual");

  if (!allMode || !individualMode) return;

  allMode.addEventListener("change", () => {
    if (allMode.checked) updateTapModeDisplay();
  });

  individualMode.addEventListener("change", () => {
    if (individualMode.checked) updateTapModeDisplay();
  });
}


/* =========================================
   46. 基本設定の入力処理
========================================= */

function setupBasicSettings() {
  const form = document.getElementById("basicSettingsForm");
  const status = document.getElementById("basicSettingsStatus");

  if (!form || !status) return;

  renderBasicSettings();

  form.addEventListener("submit", event => {
    event.preventDefault();

    const fieldNames = [
      "potCapacity",
      "researchRank",
      "playStyle",
      "weeklyGoal",
      "startDay",
      "startTime",
      "startEnergy",
      "endDay",
      "endTime",
      "genkiSleepScore",
      "genkiHealerCount",
      "genkiHealerAmount"
    ];

    const newSettings = {};

    fieldNames.forEach(key => {
      const input = document.getElementById(key);

      if (input) {
        newSettings[key] = input.value;
      }
    });

    [
      "goodCampTicket",
      "genkiAlwaysFull",
      "genkiCookingRecovery"
    ].forEach(key => {
      const input = document.getElementById(key);
      newSettings[key] = input ? input.checked : false;
    });

    const allMode = document.getElementById("tapModeAll");

    newSettings.tapMode =
      allMode && allMode.checked ? "all" : "individual";

    const tapAll = document.getElementById("tapAll");

    newSettings.tapAll = tapAll ? tapAll.value : "30";

    TAP_KEYS.forEach(key => {
      const input = document.getElementById(key);

      if (input) {
        newSettings[key] = input.value;
      }
    });

    if (newSettings.tapMode === "all") {
      TAP_KEYS.forEach(key => {
        newSettings[key] = newSettings.tapAll;
      });
    }

    if (
      newSettings.potCapacity !== "" &&
      (
        !Number.isInteger(Number(newSettings.potCapacity)) ||
        Number(newSettings.potCapacity) < 1
      )
    ) {
      alert("鍋容量は1以上の整数で入力してください。");
      return;
    }

    if (
      newSettings.researchRank !== "" &&
      (
        !Number.isInteger(Number(newSettings.researchRank)) ||
        Number(newSettings.researchRank) < 1
      )
    ) {
      alert("リサーチランクは1以上の整数で入力してください。");
      return;
    }

    const tapKeysToCheck =
      newSettings.tapMode === "all" ? ["tapAll"] : TAP_KEYS;

    for (const key of tapKeysToCheck) {
      const number = Number(newSettings[key]);

      const isValid =
        number === 1 ||
        (
          Number.isInteger(number) &&
          number >= 30 &&
          number <= 1440 &&
          number % 30 === 0
        );

      if (!isValid) {
        alert("タップ頻度を正しく選択してください。");

        const target = document.getElementById(key);

        if (target) target.focus();

        return;
      }
    }

    if (
      newSettings.genkiSleepScore !== "" &&
      (
        !Number.isFinite(Number(newSettings.genkiSleepScore)) ||
        Number(newSettings.genkiSleepScore) < 0 ||
        Number(newSettings.genkiSleepScore) > 100
      )
    ) {
      alert("睡眠スコアは0～100で入力してください。");
      return;
    }

    for (const key of ["genkiHealerCount", "genkiHealerAmount"]) {
      if (
        !Number.isFinite(Number(newSettings[key])) ||
        Number(newSettings[key]) < 0
      ) {
        alert("げんき設定は0以上で入力してください。");
        return;
      }
    }

    if (
      !Number.isFinite(Number(newSettings.startEnergy)) ||
      Number(newSettings.startEnergy) < 0
    ) {
      alert("開始時エナジーは0以上で入力してください。");
      return;
    }

    const dayOrder = {
      "1": 0, "2": 1, "3": 2, "4": 3,
      "5": 4, "6": 5, "0": 6
    };

    const startDay = dayOrder[newSettings.startDay];
    const endDay = dayOrder[newSettings.endDay];

    const startMinutes =
      Number(newSettings.startTime.split(":")[0]) * 60 +
      Number(newSettings.startTime.split(":")[1]);

    const endMinutes =
      Number(newSettings.endTime.split(":")[0]) * 60 +
      Number(newSettings.endTime.split(":")[1]);

    const startPosition = startDay * 1440 + startMinutes;

    let endPosition = endDay * 1440 + endMinutes;

    if (endPosition <= startPosition) {
      endPosition += 7 * 1440;
    }

    if (endPosition - startPosition > 7 * 1440) {
      alert("計算期間を確認してください。");
      return;
    }

    const previousSettings = basicSettings;

    // おこう設定は結果画面で編集するため、基本設定の保存で消さない
    basicSettings = { ...previousSettings, ...newSettings };

    if (!saveBasicSettings()) {
      basicSettings = previousSettings;
      return;
    }

    status.textContent = "基本設定を保存しました！";
    alert("基本設定を保存しました！");
  });
}


/* =========================================
   47. CSVの文字列を解析
========================================= */

function parseCSV(text) {
  const rows = [];

  let row = [];
  let field = "";
  let insideQuotes = false;

  text = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        field += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }

    } else if (char === "," && !insideQuotes) {
      row.push(field);
      field = "";

    } else if (
      (char === "\n" || char === "\r") &&
      !insideQuotes
    ) {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }

      row.push(field);
      rows.push(row);

      row = [];
      field = "";

    } else {
      field += char;
    }
  }

  row.push(field);

  if (row.some(value => value.trim() !== "")) {
    rows.push(row);
  }

  return rows;
}


/* =========================================
   48. CSVの真偽値を変換
========================================= */

function parseBoolean(value) {
  const normalized = String(value || "").trim().toLowerCase();

  return [
    "true", "1", "yes", "はい", "○", "〇", "あり"
  ].includes(normalized);
}


/* =========================================
   49. CSVの1行をポケモンデータに変換
========================================= */

function convertCSVRow(row) {
  return {
    nickname: row[0] || "",
    name: row[1] || "",
    level: Number(row[2]),
    skillLevel: Number(row[3]),
    ingredient1: row[4] || "",
    ingredient2: row[5] || "",
    ingredient3: row[6] || "",
    mainSkill: row[7] || "",
    nature: row[8] || "",
    whiteMint: parseBoolean(row[9]),
    subskill10: row[10] || "",
    subskill25: row[11] || "",
    subskill50: row[12] || "",
    subskill70: row[13] || "",
    subskill80: row[14] || "",
    sleepTime: Number(row[15]) || 0,
    shiny: parseBoolean(row[16]),
    favorite: parseBoolean(row[17])
  };
}


/* =========================================
   50. CSVデータの検証
========================================= */

function validateCSVRow(row, rowNumber) {
  if (row.length < 18) {
    throw new Error(`${rowNumber}行目：項目数が18列未満です。`);
  }

  if (!row[1] || row[1].trim() === "") {
    throw new Error(`${rowNumber}行目：ポケモン名が入力されていません。`);
  }

  const level = Number(row[2]);
  const skillLevel = Number(row[3]);
  const sleepTime = Number(row[15] || 0);

  if (!Number.isInteger(level) || level < 1 || level > 100) {
    throw new Error(`${rowNumber}行目：レベルは1～100で入力してください。`);
  }

  if (!Number.isInteger(skillLevel) || skillLevel < 1 || skillLevel > 8) {
    throw new Error(`${rowNumber}行目：スキルレベルは1～8で入力してください。`);
  }

  if (!Number.isFinite(sleepTime) || sleepTime < 0) {
    throw new Error(`${rowNumber}行目：一緒に眠った時間が正しくありません。`);
  }
}


/* =========================================
   51. CSVプレビュー表を作成
========================================= */

function renderCSVPreview(pokemonList) {
  const previewList = document.getElementById("csvPreviewList");

  if (!previewList) return;

  previewList.replaceChildren();

  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  CSV_HEADERS.forEach(header => {
    const th = document.createElement("th");
    th.textContent = header;
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  pokemonList.forEach(pokemon => {
    const row = document.createElement("tr");

    const values = [
      pokemon.nickname,
      pokemon.name,
      pokemon.level,
      pokemon.skillLevel,
      pokemon.ingredient1,
      pokemon.ingredient2,
      pokemon.ingredient3,
      pokemon.mainSkill,
      pokemon.nature,
      pokemon.whiteMint ? "あり" : "",
      pokemon.subskill10,
      pokemon.subskill25,
      pokemon.subskill50,
      pokemon.subskill70,
      pokemon.subskill80,
      pokemon.sleepTime,
      pokemon.shiny ? "はい" : "",
      pokemon.favorite ? "はい" : ""
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value ?? "";
      row.appendChild(td);
    });

    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  previewList.appendChild(table);
}


/* =========================================
   52. CSVファイルの読み込み
========================================= */

function setupCSVImport() {
  const csvFile = document.getElementById("csvFile");
  const csvStatus = document.getElementById("csvStatus");
  const csvPreview = document.getElementById("csvPreview");
  const csvSummary = document.getElementById("csvSummary");
  const csvConfirm = document.getElementById("csvImportConfirm");
  const csvCancel = document.getElementById("csvImportCancel");

  if (
    !csvFile || !csvStatus || !csvPreview ||
    !csvSummary || !csvConfirm || !csvCancel
  ) {
    return;
  }

  csvFile.addEventListener("change", async () => {
    csvPendingPokemon = [];
    csvPreview.hidden = true;

    const file = csvFile.files[0];

    if (!file) {
      csvStatus.textContent = "CSVファイルを選択してください。";
      return;
    }

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length < 2) {
        throw new Error("CSVにデータがありません。");
      }

      const header = rows[0].map(value => value.trim());

      if (!CSV_HEADERS.every((value, index) => header[index] === value)) {
        throw new Error("CSVの項目名が指定された形式と一致しません。");
      }

      const dataRows = rows.slice(1).filter(
        row => row.some(value => value.trim() !== "")
      );

      const converted = [];

      dataRows.forEach((row, index) => {
        while (
          row.length > 18 &&
          row[row.length - 1].trim() === ""
        ) {
          row.pop();
        }

        validateCSVRow(row, index + 2);
        converted.push(convertCSVRow(row));
      });

      if (converted.length === 0) {
        throw new Error("登録できるポケモンがありません。");
      }

      csvPendingPokemon = converted;

      renderCSVPreview(csvPendingPokemon);

      csvSummary.textContent =
        `${csvPendingPokemon.length}匹のポケモンを読み込みました。`;

      csvStatus.textContent =
        "内容を確認してから置き換えを実行してください。";

      csvPreview.hidden = false;

    } catch (error) {
      csvPendingPokemon = [];
      csvPreview.hidden = true;
      csvStatus.textContent = error.message;

      console.error("CSV読み込みエラー:", error);
    }
  });

  csvConfirm.addEventListener("click", () => {
    if (csvPendingPokemon.length === 0) {
      alert("置き換えるデータがありません。");
      return;
    }

    const confirmed = confirm(
      `${csvPendingPokemon.length}匹のデータで、現在のポケモンボックスを置き換えますか？`
    );

    if (!confirmed) return;

    // 置き換え前の状態を自動保存しておく
    createAutoBackup("CSVインポート前");

    const previousData = pokemonBox;

    pokemonBox = csvPendingPokemon.map(
      pokemon => ({ ...pokemon })
    );

    if (!savePokemonBox()) {
      pokemonBox = previousData;
      return;
    }

    csvPendingPokemon = [];
    csvFile.value = "";
    csvPreview.hidden = true;

    csvStatus.textContent = "ポケモンボックスを置き換えました。";

    renderPokemonList();
      updateHomeStatus();

    alert("CSVデータの置き換えが完了しました！");
  });

  csvCancel.addEventListener("click", () => {
    csvPendingPokemon = [];
    csvFile.value = "";
    csvPreview.hidden = true;

    csvStatus.textContent =
      "インポートをキャンセルしました。既存データは変更されていません。";
  });
}


// 種族マスターデータ（2026-12-16確認）
// 出典: nitoyon/pokesleep-tool の pokemon.json（食材・スキル確率等は有志推定値を含む）
// 形式: [名前, タイプ, とくい, 基準おてつだい時間(秒), 食材確率%, スキル確率%, 最大所持数,
//        メインスキル(英名キー), 食材1[キー,Lv1個数,Lv30個数,Lv60個数], 食材2[キー,Lv30,Lv60],
//        食材3[キー,Lv60], 残り進化回数, (幻のポケモンのみ全食材候補)]
const POKEMON_MASTER_DATA = [
  ["フシギダネ","くさ","ingredient",4400,25.7,1.9,11,"Ingredient Magnet S",["honey",2,5,7],["tomato",4,7],["potato",6],2],
  ["フシギソウ","くさ","ingredient",3300,25.5,1.9,14,"Ingredient Magnet S",["honey",2,5,7],["tomato",4,7],["potato",6],1],
  ["フシギバナ","くさ","ingredient",2800,26.6,2.1,17,"Ingredient Magnet S",["honey",2,5,7],["tomato",4,7],["potato",6],0],
  ["ヒトカゲ","ほのお","ingredient",3500,20.1,1.1,12,"Ingredient Magnet S",["beanSausage",2,5,7],["ginger",4,7],["herb",6],2],
  ["リザード","ほのお","ingredient",3000,22.7,1.6,15,"Ingredient Magnet S",["beanSausage",2,5,7],["ginger",4,7],["herb",6],1],
  ["リザードン","ほのお","ingredient",2400,22.4,1.6,19,"Ingredient Magnet S",["beanSausage",2,5,7],["ginger",4,7],["herb",6],0],
  ["ゼニガメ","みず","ingredient",4500,27.1,2,10,"Ingredient Magnet S",["milk",2,5,7],["cacao",3,5],["beanSausage",7],2],
  ["カメール","みず","ingredient",3400,27.1,2,14,"Ingredient Magnet S",["milk",2,5,7],["cacao",3,5],["beanSausage",7],1],
  ["カメックス","みず","ingredient",2800,27.5,2.1,17,"Ingredient Magnet S",["milk",2,5,7],["cacao",3,5],["beanSausage",7],0],
  ["キャタピー","むし","berry",4400,17.9,0.8,11,"Ingredient Magnet S",["honey",1,2,4],["tomato",2,3],["soybeans",4],2],
  ["トランセル","むし","berry",4200,20.8,1.8,13,"Ingredient Magnet S",["honey",1,2,4],["tomato",2,3],["soybeans",4],1],
  ["バタフリー","むし","berry",2500,19.7,1.4,21,"Ingredient Magnet S",["honey",1,2,4],["tomato",2,3],["soybeans",4],0],
  ["コラッタ","ノーマル","berry",4900,23.7,3,10,"Charge Energy S",["apple",1,2,4],["soybeans",2,3],["beanSausage",3],1],
  ["ラッタ","ノーマル","berry",2950,23.7,3,16,"Charge Energy S",["apple",1,2,4],["soybeans",2,3],["beanSausage",3],0],
  ["アーボ","どく","berry",5000,23.5,3.3,10,"Charge Energy S",["beanSausage",1,2,4],["egg",2,3],["herb",3],1],
  ["アーボック","どく","berry",3400,26.4,5.7,14,"Charge Energy S",["beanSausage",1,2,4],["egg",2,3],["herb",3],0],
  ["ピカチュウ","でんき","berry",2700,20.7,2.1,17,"Charge Strength S",["apple",1,2,4],["ginger",2,3],["egg",3],1],
  ["ピカチュウ (ホリデー)","でんき","skill",2500,13.1,4.2,20,"Dream Shard Magnet S",["apple",1,2,4],["ginger",2,3],["egg",3],0],
  ["ピカチュウ (ハロウィン)","でんき","berry",2500,21.8,2.8,18,"Charge Strength S (Random)",["apple",1,2,4],["ginger",2,3],["egg",3],0],
  ["ピカチュウ (キャプテン)","でんき","berry",2500,17.5,1.8,21,"Ingredient Magnet S",["apple",1,2,4],["ginger",2,3],["egg",3],0],
  ["ライチュウ","でんき","berry",2200,22.4,3.2,21,"Charge Strength S",["apple",1,2,4],["ginger",2,3],["egg",3],0],
  ["サンド","じめん","skill",5300,10.0,4.6,11,"Ingredient Draw S",["pumpkin",1,2,4],["corn",4,6],["potato",7],1],
  ["サンドパン","じめん","skill",2800,10.8,4.3,17,"Ingredient Draw S",["pumpkin",1,2,4],["corn",4,6],["potato",7],0],
  ["ピッピ","フェアリー","berry",4000,16.8,3.6,16,"Metronome",["apple",1,2,4],["honey",2,3],["soybeans",3],1],
  ["ピクシー","フェアリー","berry",2800,16.8,4,24,"Metronome",["apple",1,2,4],["honey",2,3],["soybeans",3],0],
  ["ロコン","ほのお","berry",4700,16.8,3.2,13,"Energizing Cheer S",["soybeans",1,2,4],["corn",2,3],["potato",3],1],
  ["ロコン (アローラ)","こおり","berry",5600,23,2.8,10,"Extra Helpful S",["soybeans",1,2,4],["corn",2,3],["potato",3],1],
  ["キュウコン","ほのお","berry",2600,16.4,2.9,23,"Energizing Cheer S",["soybeans",1,2,4],["corn",2,3],["potato",3],0],
  ["キュウコン (アローラ)","こおり","berry",2900,23.2,2.8,20,"Extra Helpful S",["soybeans",1,2,4],["corn",2,3],["potato",3],0],
  ["プリン","フェアリー","skill",3900,18.2,4.3,9,"Energy for Everyone S",["honey",1,2,4],["oil",2,3],["cacao",2],1],
  ["プクリン","フェアリー","skill",2750,19.1,4,22,"Energy for Everyone S",["honey",1,2,4],["oil",2,3],["cacao",2],0],
  ["ディグダ","じめん","ingredient",4300,19.2,2.1,10,"Charge Strength S",["tomato",2,5,7],["leek",3,4],["soybeans",8],1],
  ["ダグトリオ","じめん","ingredient",2650,19,2,16,"Charge Strength S",["tomato",2,5,7],["leek",3,4],["soybeans",8],0],
  ["ニャース","ノーマル","skill",4400,16.3,4.2,9,"Dream Shard Magnet S",["milk",1,2,4],["beanSausage",2,3],null,1],
  ["ペルシアン","ノーマル","skill",2800,16.9,4.4,12,"Dream Shard Magnet S",["milk",1,2,4],["beanSausage",2,3],null,0],
  ["コダック","みず","skill",5400,13.6,12.6,8,"Charge Strength S (Random)",["cacao",1,2,4],["apple",4,6],["beanSausage",5],1],
  ["ゴルダック","みず","skill",3400,16.2,12.5,14,"Charge Strength S (Random)",["cacao",1,2,4],["apple",4,6],["beanSausage",5],0],
  ["マンキー","かくとう","berry",4200,19.7,2.2,12,"Charge Strength S (Random)",["beanSausage",1,2,4],["mushroom",1,2],["honey",4],1],
  ["オコリザル","かくとう","berry",2800,20,2.4,17,"Charge Strength S (Random)",["beanSausage",1,2,4],["mushroom",1,2],["honey",4],0],
  ["ガーディ","ほのお","skill",4300,13.8,5,8,"Extra Helpful S",["herb",1,2,4],["beanSausage",3,5],["milk",5],1],
  ["ガーディ (ヒスイ)","いわ","skill",4400,14.1,4.9,9,"Skillful Help S",["herb",1,2,4],["mushroom",2,3],["ginger",4],1],
  ["ウインディ","ほのお","skill",2500,13.6,4.9,16,"Extra Helpful S",["herb",1,2,4],["beanSausage",3,5],["milk",5],0],
  ["ウインディ (ヒスイ)","いわ","skill",2600,13.9,5.1,17,"Skillful Help S",["herb",1,2,4],["mushroom",2,3],["ginger",4],0],
  ["マダツボミ","くさ","ingredient",5200,23.3,3.9,8,"Charge Energy S",["tomato",2,5,7],["potato",4,6],["leek",4],2],
  ["ウツドン","くさ","ingredient",3800,23.5,4,12,"Charge Energy S",["tomato",2,5,7],["potato",4,6],["leek",4],1],
  ["ウツボット","くさ","ingredient",2800,23.3,3.9,17,"Charge Energy S",["tomato",2,5,7],["potato",4,6],["leek",4],0],
  ["イシツブテ","いわ","ingredient",5700,28.1,5.2,9,"Charge Strength S (Random)",["soybeans",2,5,7],["potato",4,6],["mushroom",4],2],
  ["ゴローン","いわ","ingredient",4000,27.2,4.8,12,"Charge Strength S (Random)",["soybeans",2,5,7],["potato",4,6],["mushroom",4],1],
  ["ゴローニャ","いわ","ingredient",3100,28,5.2,16,"Charge Strength S (Random)",["soybeans",2,5,7],["potato",4,6],["mushroom",4],0],
  ["ヤドン","みず","skill",5700,15.1,7.8,9,"Energizing Cheer S",["cacao",1,2,4],["tail",1,2],["tomato",5],1],
  ["ヤドラン","みず","skill",3800,19.7,8,16,"Energizing Cheer S",["cacao",1,2,4],["tail",1,2],["tomato",5],0],
  ["コイル","はがね","skill",5800,18.2,6.4,8,"Cooking Power-Up S",["oil",1,2,4],["herb",2,3],null,2],
  ["レアコイル","はがね","skill",4000,18.2,6.3,11,"Cooking Power-Up S",["oil",1,2,4],["herb",2,3],null,1],
  ["カモネギ","ひこう","ingredient",3000,16,4.3,18,"Charge Strength S",["leek",2,5,7],["beanSausage",8,13],["ginger",12],0],
  ["ドードー","ひこう","berry",3800,18.4,2,13,"Charge Energy S",["soybeans",1,2,4],["cacao",1,2],["beanSausage",3],1],
  ["ドードリオ","ひこう","berry",2300,18.4,2,21,"Charge Energy S",["soybeans",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["ゴース","ゴースト","ingredient",3800,14.4,1.5,10,"Charge Strength S (Random)",["herb",2,5,7],["mushroom",4,6],["oil",8],2],
  ["ゴースト","ゴースト","ingredient",3000,15.7,2.2,14,"Charge Strength S (Random)",["herb",2,5,7],["mushroom",4,6],["oil",8],1],
  ["ゲンガー","ゴースト","ingredient",2200,16.6,2.4,18,"Charge Strength S (Random)",["herb",2,5,7],["mushroom",4,6],["oil",8],0],
  ["イワーク","いわ","berry",3100,13.2,2.3,22,"Ingredient Magnet S",["tomato",1,2,4],["beanSausage",2,4],["potato",3],1],
  ["カラカラ","じめん","berry",4800,22.3,4.4,10,"Charge Energy S",["ginger",1,2,4],["cacao",2,3],null,1],
  ["ガラガラ","じめん","berry",3300,22.5,4.5,15,"Charge Energy S",["ginger",1,2,4],["cacao",2,3],null,0],
  ["ラッキー","ノーマル","ingredient",3300,23.6,2.3,15,"Energy for Everyone S",["egg",2,5,7],["potato",4,7],["honey",8],1],
  ["ガルーラ","ノーマル","ingredient",2650,22.2,3.2,21,"Ingredient Magnet S",["ginger",2,5,7],["potato",4,6],["soybeans",8],0],
  ["バリヤード","エスパー","ingredient",2800,21.6,3.9,17,"Skill Copy (Mimic)",["tomato",2,5,7],["potato",4,6],["leek",4],0],
  ["カイロス","むし","ingredient",2400,21.6,3.1,24,"Charge Strength M",["honey",2,5,7],["apple",5,8],["beanSausage",7],0],
  ["メタモン","ノーマル","ingredient",3500,20.1,3.6,17,"Skill Copy (Transform)",["oil",2,5,7],["leek",3,5],["tail",3],0],
  ["イーブイ","ノーマル","skill",3700,19.2,5.5,12,"Ingredient Magnet S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],1],
  ["イーブイ (ハロウィン)","ノーマル","skill",3200,12,4.6,18,"Ingredient Magnet S",["pumpkin",1,2,4],["cacao",4,6],["milk",9],0],
  ["イーブイ (ホリデー)","ノーマル","berry",3100,15.6,3.2,20,"Dream Shard Magnet S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["シャワーズ","みず","skill",3100,21.2,6.1,13,"Ingredient Magnet S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["サンダース","でんき","skill",2200,15.1,3.9,17,"Extra Helpful S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["ブースター","ほのお","skill",2700,18.5,5.2,14,"Cooking Power-Up S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["ミニリュウ","ドラゴン","ingredient",5000,25,2,9,"Charge Energy S",["herb",2,5,7],["corn",4,7],["oil",8],2],
  ["ハクリュー","ドラゴン","ingredient",3800,26.2,2.5,12,"Charge Energy S",["herb",2,5,7],["corn",4,7],["oil",8],1],
  ["カイリュー","ドラゴン","ingredient",2600,26.4,2.6,20,"Charge Energy S",["herb",2,5,7],["corn",4,7],["oil",8],0],
  ["ミュウツー","エスパー","skill",2300,16,2.9,24,"Berry Zone (Psystrike)",["soybeans",1,2,4],["corn",2,3],["potato",3],0],
  ["ミュウ","エスパー","allround",2900,20,4,26,"Versatile",["egg",2,0,0],["herb",4,0],["unknown",0],0,[["leek",2,3,4],["egg",2,4,6],["herb",2,4,5],["beanSausage",2,4,7],["oil",2,4,6],["tail",0,0,2],["soybeans",2,5,7],["avocado",2,3,4]]],
  ["チコリータ","くさ","berry",4400,16.9,3.9,12,"Charge Strength S (Random)",["cacao",1,2,4],["honey",3,5],["leek",3],2],
  ["ベイリーフ","くさ","berry",3300,16.8,3.8,17,"Charge Strength S (Random)",["cacao",1,2,4],["honey",3,5],["leek",3],1],
  ["メガニウム","くさ","berry",2800,17.5,4.6,20,"Charge Strength S (Random)",["cacao",1,2,4],["honey",3,5],["leek",3],0],
  ["ヒノアラシ","ほのお","berry",3500,18.6,2.1,14,"Charge Strength S (Random)",["ginger",1,2,4],["herb",2,3],["oil",3],2],
  ["マグマラシ","ほのお","berry",3000,21.1,4.1,18,"Charge Strength S (Random)",["ginger",1,2,4],["herb",2,3],["oil",3],1],
  ["バクフーン","ほのお","berry",2400,20.8,3.9,23,"Charge Strength S (Random)",["ginger",1,2,4],["herb",2,3],["oil",3],0],
  ["ワニノコ","みず","berry",4500,25.3,5.2,11,"Charge Strength S (Random)",["beanSausage",1,2,4],["oil",2,3],null,2],
  ["アリゲイツ","みず","berry",3400,25.3,5.2,15,"Charge Strength S (Random)",["beanSausage",1,2,4],["oil",2,3],null,1],
  ["オーダイル","みず","berry",2800,25.7,5.5,19,"Charge Strength S (Random)",["beanSausage",1,2,4],["oil",2,3],null,0],
  ["ピチュー","でんき","berry",4300,21,2.3,10,"Charge Strength S",["apple",1,2,4],["ginger",2,3],["egg",3],2],
  ["ピィ","フェアリー","berry",5600,16.4,3.4,10,"Metronome",["apple",1,2,4],["honey",2,3],["soybeans",3],2],
  ["ププリン","フェアリー","skill",5200,17,3.8,8,"Energy for Everyone S",["honey",1,2,4],["oil",2,3],["cacao",2],2],
  ["トゲピー","フェアリー","skill",4800,15.1,4.9,8,"Metronome",["egg",1,2,4],["ginger",2,4],["cacao",3],2],
  ["トゲチック","フェアリー","skill",3800,16.3,5.6,10,"Metronome",["egg",1,2,4],["ginger",2,4],["cacao",3],1],
  ["ネイティ","エスパー","berry",4500,18.5,1.6,11,"Ingredient Magnet S",["egg",1,2,4],["cacao",2,3],["apple",5],1],
  ["ネイティオ","エスパー","berry",2500,19.1,2.5,19,"Ingredient Magnet S",["egg",1,2,4],["cacao",2,3],["apple",5],0],
  ["メリープ","でんき","skill",4600,12.8,4.7,9,"Charge Strength M",["herb",1,2,4],["egg",3,4],null,2],
  ["モココ","でんき","skill",3300,12.7,4.6,11,"Charge Strength M",["herb",1,2,4],["egg",3,4],null,1],
  ["デンリュウ","でんき","skill",2500,13,4.7,15,"Charge Strength M",["herb",1,2,4],["egg",3,4],null,0],
  ["ウソッキー","いわ","skill",4000,21.7,7.2,16,"Charge Strength M",["tomato",1,2,4],["soybeans",2,4],["mushroom",2],0],
  ["ウパー","みず","ingredient",5900,20.1,3.8,10,"Charge Energy S",["mushroom",2,5,7],["potato",6,10],["beanSausage",12],1],
  ["ウパー (パルデア)","どく","ingredient",6400,20.9,5.6,9,"Charge Energy S",["cacao",2,5,7],["coffee",4,7],["potato",9],1],
  ["ヌオー","みず","ingredient",3400,19,3.2,16,"Charge Energy S",["mushroom",2,5,7],["potato",6,10],["beanSausage",12],0],
  ["エーフィ","エスパー","skill",2400,16.4,4.4,16,"Charge Strength M",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["ブラッキー","あく","skill",3200,21.9,10.1,14,"Charge Energy S (Moonlight)",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["ヤミカラス","あく","skill",3600,14.1,6.2,13,"Ingredient Draw S (Super Luck)",["coffee",1,2,4],["soybeans",3,6],["herb",4],1],
  ["ヤドキング","みず","skill",3400,16.6,8.7,17,"Energizing Cheer S",["cacao",1,2,4],["tail",1,2],["tomato",5],0],
  ["ムウマ","ゴースト","skill",2800,15,4.7,13,"Cooking Power-Up S",["potato",1,2,4],["coffee",2,3],["tomato",4],1],
  ["ソーナンス","エスパー","skill",3500,21.1,8.2,16,"Energizing Cheer S",["apple",1,2,4],["mushroom",1,2],["oil",3],0],
  ["ハガネール","はがね","berry",3000,15.4,3.2,25,"Ingredient Magnet S",["tomato",1,2,4],["beanSausage",2,4],["potato",3],0],
  ["ツボツボ","むし","skill",3600,20.5,5.9,16,"Energy for Everyone S (Berry Juice)",["oil",1,2,4],["coffee",2,3],["honey",4],0],
  ["ヘラクロス","むし","skill",2300,15.8,4.7,20,"Cooking Assist S (Bulk Up)",["honey",1,2,4],["mushroom",1,2],["beanSausage",4],0],
  ["ニューラ","あく","berry",3200,25.5,1.9,17,"Tasty Chance S",["beanSausage",1,2,4],["egg",2,3],["soybeans",4],1],
  ["デリバード","ひこう","ingredient",2500,18.8,3,20,"Ingredient Magnet S (Present)",["egg",2,5,7],["apple",6,9],["cacao",5],0],
  ["デルビル","あく","berry",4900,20.1,3.7,10,"Charge Strength M",["herb",1,2,4],["ginger",3,4],["leek",3],1],
  ["ヘルガー","あく","berry",3300,20.3,4,16,"Charge Strength M",["herb",1,2,4],["ginger",3,4],["leek",3],0],
  ["ハピナス","ノーマル","ingredient",3100,23.8,2.3,21,"Energy for Everyone S",["egg",2,5,7],["potato",4,7],["honey",8],0],
  ["ライコウ","でんき","skill",2100,19.2,1.9,22,"Helper Boost",["beanSausage",1,2,4],["herb",2,3],["leek",2],0],
  ["エンテイ","ほのお","skill",2400,18.7,2.3,19,"Helper Boost",["oil",1,2,4],["tomato",2,4],["mushroom",3],0],
  ["スイクン","みず","skill",2700,27.7,2.6,17,"Helper Boost",["apple",1,2,4],["oil",2,3],["corn",2],0],
  ["ヨーギラス","いわ","ingredient",4800,23.8,4.1,9,"Charge Energy S",["ginger",2,5,7],["soybeans",5,8],["beanSausage",8],2],
  ["サナギラス","いわ","ingredient",3600,24.7,4.5,13,"Charge Energy S",["ginger",2,5,7],["soybeans",5,8],["beanSausage",8],1],
  ["バンギラス","あく","ingredient",2700,26.6,5.2,19,"Charge Energy S",["ginger",2,5,7],["soybeans",5,8],["beanSausage",8],0],
  ["キモリ","くさ","skill",4500,17.2,3.5,8,"Berry Burst",["egg",1,2,4],["coffee",2,3],["leek",2],2],
  ["ジュプトル","くさ","skill",3300,15,3.5,11,"Berry Burst",["egg",1,2,4],["coffee",2,3],["leek",2],1],
  ["ジュカイン","くさ","skill",2300,10.7,3,17,"Berry Burst",["egg",1,2,4],["coffee",2,3],["leek",2],0],
  ["アチャモ","ほのお","berry",4300,16,4.4,12,"Charge Energy S",["mushroom",1,2,4],["soybeans",4,6],["oil",5],2],
  ["ワカシャモ","かくとう","berry",3400,17,5.2,16,"Charge Energy S",["mushroom",1,2,4],["soybeans",4,6],["oil",5],1],
  ["バシャーモ","かくとう","berry",2600,15.3,4.9,22,"Charge Energy S",["mushroom",1,2,4],["soybeans",4,6],["oil",5],0],
  ["ミズゴロウ","みず","berry",4700,19.2,2.4,11,"Tasty Chance S",["corn",1,2,4],["milk",3,5],["mushroom",3],2],
  ["ヌマクロー","じめん","berry",3500,16.8,2.8,16,"Tasty Chance S",["corn",1,2,4],["milk",3,5],["mushroom",3],1],
  ["ラグラージ","じめん","berry",2800,14.6,3.4,20,"Tasty Chance S",["corn",1,2,4],["milk",3,5],["mushroom",3],0],
  ["ラルトス","エスパー","skill",4800,14.5,4.3,9,"Energy for Everyone S",["apple",1,2,4],["corn",1,2],["leek",2],2],
  ["キルリア","エスパー","skill",3500,14.6,4.3,13,"Energy for Everyone S",["apple",1,2,4],["corn",1,2],["leek",2],1],
  ["サーナイト","エスパー","skill",2400,14.4,4.2,18,"Energy for Everyone S",["apple",1,2,4],["corn",1,2],["leek",2],0],
  ["ナマケロ","ノーマル","berry",4900,21.6,1.9,7,"Ingredient Magnet S",["tomato",1,2,4],["honey",2,4],["apple",4],2],
  ["ヤルキモノ","ノーマル","berry",3200,20.4,1.5,9,"Ingredient Magnet S",["tomato",1,2,4],["honey",2,4],["apple",4],1],
  ["ケッキング","ノーマル","berry",3600,33.9,6.7,16,"Ingredient Magnet S",["tomato",1,2,4],["honey",2,4],["apple",4],0],
  ["ヤミラミ","あく","skill",3600,18.8,6.8,16,"Dream Shard Magnet S (Random)",["oil",1,2,4],["mushroom",2,3],["cacao",3],0],
  ["クチート","はがね","ingredient",3200,20.4,3.8,17,"Ingredient Draw S (Hyper Cutter)",["oil",2,5,7],["corn",4,6],["tomato",8],0],
  ["ココドラ","はがね","ingredient",5700,27.3,4.6,10,"Charge Energy S",["beanSausage",2,5,7],["coffee",3,5],["soybeans",7],2],
  ["コドラ","はがね","ingredient",4200,27.7,4.8,13,"Charge Energy S",["beanSausage",2,5,7],["coffee",3,5],["soybeans",7],1],
  ["ボスゴドラ","はがね","ingredient",3000,28.5,5.2,18,"Charge Energy S",["beanSausage",2,5,7],["coffee",3,5],["soybeans",7],0],
  ["プラスル","でんき","skill",2400,10.3,4.9,16,"Ingredient Magnet S (Plus)",["coffee",1,2,4],["leek",2,3],["milk",6],0],
  ["マイナン","でんき","skill",2400,17.4,4.9,16,"Cooking Power-Up S (Minus)",["honey",1,2,4],["egg",2,3],["milk",4],0],
  ["ゴクリン","どく","skill",5900,21.4,6.3,8,"Dream Shard Magnet S (Random)",["soybeans",1,2,4],["mushroom",1,2],["honey",4],1],
  ["マルノーム","どく","skill",3500,21,7,19,"Dream Shard Magnet S (Random)",["soybeans",1,2,4],["mushroom",1,2],["honey",4],0],
  ["ナックラー","じめん","ingredient",5000,15.2,3.1,8,"Charge Strength S",["avocado",2,5,7],["herb",6,9],["soybeans",12],2],
  ["ビブラーバ","じめん","ingredient",3700,15.5,3.4,12,"Charge Strength S",["avocado",2,5,7],["herb",6,9],["soybeans",12],1],
  ["フライゴン","じめん","ingredient",2700,17.2,3.9,17,"Charge Strength S",["avocado",2,5,7],["herb",6,9],["soybeans",12],0],
  ["チルット","ひこう","berry",4200,17.7,3.2,12,"Charge Energy S",["egg",1,2,4],["soybeans",3,4],["apple",5],1],
  ["チルタリス","ドラゴン","berry",3500,25.8,6.1,14,"Charge Energy S",["egg",1,2,4],["soybeans",3,4],["apple",5],0],
  ["カゲボウズ","ゴースト","berry",3900,17.1,2.6,11,"Charge Strength S (Random)",["oil",1,2,4],["ginger",2,4],["mushroom",3],1],
  ["ジュペッタ","ゴースト","berry",2600,17.9,3.3,19,"Charge Strength S (Random)",["oil",1,2,4],["ginger",2,4],["mushroom",3],0],
  ["アブソル","あく","ingredient",2950,17.8,3.8,21,"Charge Strength M",["cacao",2,5,7],["apple",8,12],["mushroom",7],0],
  ["ソーナノ","エスパー","skill",5800,21.3,6.9,7,"Energizing Cheer S",["apple",1,2,4],["mushroom",1,2],["oil",3],1],
  ["タマザラシ","こおり","berry",5600,22.4,2.3,9,"Ingredient Magnet S",["oil",1,2,4],["beanSausage",3,4],["ginger",4],2],
  ["タマザラシ (ホリデー)","こおり","skill",3300,21.4,5,20,"Tasty Chance S",["oil",1,2,4],["beanSausage",3,4],["ginger",4],0],
  ["トドグラー","こおり","berry",4000,22.1,2.1,13,"Ingredient Magnet S",["oil",1,2,4],["beanSausage",3,4],["ginger",4],1],
  ["トドゼルガ","こおり","berry",3000,22.3,2.2,18,"Ingredient Magnet S",["oil",1,2,4],["beanSausage",3,4],["ginger",4],0],
  ["タツベイ","ドラゴン","berry",5300,20.9,2.7,9,"Cooking Power-Up S",["potato",1,2,4],["ginger",3,4],["beanSausage",4],2],
  ["コモルー","ドラゴン","berry",3800,20.6,2.7,14,"Cooking Power-Up S",["potato",1,2,4],["ginger",3,4],["beanSausage",4],1],
  ["ボーマンダ","ドラゴン","berry",2800,21.7,3.4,22,"Cooking Power-Up S",["potato",1,2,4],["ginger",3,4],["beanSausage",4],0],
  ["ラティアス","ドラゴン","skill",2800,11.4,4.9,19,"Energizing Cheer S (Heal Pulse)",["tomato",1,2,4],["pumpkin",1,2],["mushroom",2],0],
  ["ラティオス","ドラゴン","skill",2800,19.8,3,19,"Berry Burst (Draco Meteor)",["tomato",1,2,4],["egg",2,3],["milk",4],0],
  ["ナエトル","くさ","skill",4500,13.2,4.1,12,"Energy for Everyone S",["mushroom",1,2,4],["potato",3,5],["ginger",6],2],
  ["ハヤシガメ","くさ","skill",3700,15,4.6,14,"Energy for Everyone S",["mushroom",1,2,4],["potato",3,5],["ginger",6],1],
  ["ドダイトス","じめん","skill",2900,15.6,4.8,17,"Energy for Everyone S",["mushroom",1,2,4],["potato",3,5],["ginger",6],0],
  ["ヒコザル","ほのお","skill",4100,11.4,3.3,10,"Berry Burst",["herb",1,2,4],["ginger",3,4],["coffee",3],2],
  ["モウカザル","かくとう","skill",3100,11.4,3.3,14,"Berry Burst",["herb",1,2,4],["ginger",3,4],["coffee",3],1],
  ["ゴウカザル","かくとう","skill",2400,10.6,3.3,18,"Berry Burst",["herb",1,2,4],["ginger",3,4],["coffee",3],0],
  ["ポッチャマ","みず","berry",4500,15.9,2.6,11,"Extra Helpful S",["egg",1,2,4],["leek",1,2],["honey",4],2],
  ["ポッタイシ","みず","berry",3700,16.3,3.5,15,"Extra Helpful S",["egg",1,2,4],["leek",1,2],["honey",4],1],
  ["エンペルト","はがね","berry",3200,16.8,3.8,18,"Extra Helpful S",["egg",1,2,4],["leek",1,2],["honey",4],0],
  ["コリンク","でんき","ingredient",4400,18.1,1.8,11,"Cooking Power-Up S",["tomato",2,5,7],["oil",4,7],["coffee",5],2],
  ["ルクシオ","でんき","ingredient",3200,18.2,1.8,16,"Cooking Power-Up S",["tomato",2,5,7],["oil",4,7],["coffee",5],1],
  ["レントラー","でんき","ingredient",2400,20,2.3,21,"Cooking Power-Up S",["tomato",2,5,7],["oil",4,7],["coffee",5],0],
  ["フワンテ","ゴースト","skill",4800,13.7,7.1,9,"Charge Strength S (Stockpile)",["corn",1,2,4],["oil",3,4],["potato",4],1],
  ["フワライド","ゴースト","skill",2500,12.8,6.3,17,"Charge Strength S (Stockpile)",["corn",1,2,4],["oil",3,4],["potato",4],0],
  ["ムウマージ","ゴースト","skill",2400,14.2,3.6,17,"Cooking Advance S (Mystical Fire)",["potato",1,2,4],["coffee",2,3],["tomato",4],0],
  ["ドンカラス","あく","skill",3200,14.3,6.7,18,"Ingredient Draw S (Super Luck)",["coffee",1,2,4],["soybeans",3,6],["herb",4],0],
  ["ウソハチ","いわ","skill",6300,18.9,6.1,8,"Charge Strength M",["tomato",1,2,4],["soybeans",2,4],["mushroom",2],1],
  ["マネネ","エスパー","ingredient",4300,20.1,3.2,10,"Skill Copy (Mimic)",["tomato",2,5,7],["potato",4,6],["leek",4],1],
  ["ピンプク","ノーマル","ingredient",5400,21,1.3,7,"Energy for Everyone S",["egg",2,5,7],["potato",4,7],["honey",8],2],
  ["ミカルゲ","あく","ingredient",3500,19.8,3.6,27,"Extra Helpful S",["mushroom",2,5,7],["pumpkin",3,5],["leek",6],0],
  ["リオル","かくとう","skill",4200,12.6,3.8,9,"Dream Shard Magnet S",["oil",1,2,4],["potato",2,4],["egg",4],1],
  ["ルカリオ","かくとう","skill",2600,15,5.1,14,"Dream Shard Magnet S (Aura Sphere)",["oil",1,2,4],["potato",2,4],["egg",4],0],
  ["グレッグル","どく","ingredient",5600,22.8,4.2,10,"Charge Strength S",["oil",2,5,7],["beanSausage",5,8],null,1],
  ["ドクロッグ","どく","ingredient",3400,22.9,4.3,14,"Charge Strength S",["oil",2,5,7],["beanSausage",5,8],null,0],
  ["ユキカブリ","こおり","ingredient",5600,25.1,4.4,10,"Charge Strength S (Random)",["tomato",2,5,7],["egg",4,7],["mushroom",5],1],
  ["ユキノオー","こおり","ingredient",3000,25,4.4,21,"Charge Strength S (Random)",["tomato",2,5,7],["egg",4,7],["mushroom",5],0],
  ["マニューラ","あく","berry",2700,25.1,1.8,21,"Tasty Chance S",["beanSausage",1,2,4],["egg",2,3],["soybeans",4],0],
  ["ジバコイル","はがね","skill",3100,17.9,6.2,13,"Cooking Power-Up S",["oil",1,2,4],["herb",2,3],null,0],
  ["トゲキッス","フェアリー","skill",2600,15.8,5.3,16,"Metronome",["egg",1,2,4],["ginger",2,4],["cacao",3],0],
  ["リーフィア","くさ","skill",3000,20.5,6.9,13,"Energizing Cheer S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["グレイシア","こおり","skill",3200,21.9,6.3,12,"Cooking Power-Up S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["エルレイド","かくとう","skill",2400,14.7,5.4,19,"Extra Helpful S",["apple",1,2,4],["corn",1,2],["leek",2],0],
  ["クレセリア","エスパー","skill",2300,23.9,4.1,22,"Energy for Everyone S (Lunar Blessing)",["ginger",1,2,4],["cacao",2,3],["tomato",4],0],
  ["ダークライ","あく","allround",2900,19.2,2.3,28,"Charge Strength M (Bad Dreams)",["beanSausage",2,0,0],["unknown",0,0],["unknown",0],0,[["apple",2,5,7],["herb",2,3,5],["beanSausage",2,4,6],["milk",2,4,6],["honey",2,4,6],["soybeans",2,4,6],["corn",2,3,4],["coffee",2,3,4]]],
  ["ムンナ","エスパー","berry",5700,19.7,4.3,12,"Dream Shard Magnet S (Random)",["milk",1,2,4],["honey",2,3],["coffee",2],1],
  ["ムシャーナ","エスパー","berry",2800,18.8,4.1,24,"Dream Shard Magnet S (Random)",["milk",1,2,4],["honey",2,3],["coffee",2],0],
  ["モンメン","フェアリー","ingredient",4600,20,3.5,10,"Charge Energy S",["nut",2,5,7],["avocado",3,5],["tomato",7],1],
  ["エルフーン","フェアリー","ingredient",2400,19.9,3.8,17,"Charge Energy S",["nut",2,5,7],["avocado",3,5],["tomato",7],0],
  ["イシズマイ","むし","skill",4300,17.5,5.4,8,"Ingredient Draw S",["avocado",1,2,4],["potato",3,5],["oil",5],1],
  ["イワパレス","むし","skill",3200,23.9,6.4,17,"Ingredient Draw S",["avocado",1,2,4],["potato",3,5],["oil",5],0],
  ["タマゲタケ","どく","ingredient",5700,17.4,3.5,12,"Charge Strength S",["mushroom",2,5,7],["egg",7,10],["tomato",11],1],
  ["モロバレル","どく","ingredient",3500,20.4,4.7,14,"Charge Strength S",["mushroom",2,5,7],["egg",7,10],["tomato",11],0],
  ["ワシボン","ひこう","skill",3800,12.5,3.1,10,"Berry Burst",["beanSausage",1,2,4],["corn",2,3],["coffee",2],1],
  ["ウォーグル","ひこう","skill",2400,12.1,3.5,18,"Berry Burst",["beanSausage",1,2,4],["corn",2,3],["coffee",2],0],
  ["チゴラス","いわ","berry",5200,20.3,2.4,11,"Cooking Power-Up S",["beanSausage",1,2,4],["apple",3,4],["potato",3],1],
  ["ガチゴラス","いわ","berry",2800,17.8,2.9,23,"Cooking Power-Up S",["beanSausage",1,2,4],["apple",3,4],["potato",3],0],
  ["ニンフィア","フェアリー","skill",2600,17.8,4,15,"Energy for Everyone S",["milk",1,2,4],["cacao",1,2],["beanSausage",3],0],
  ["ルチャブル","ひこう","skill",2400,19.2,5.2,21,"Ingredient Draw S",["herb",1,2,4],["ginger",3,4],["beanSausage",5],0],
  ["デデンネ","でんき","skill",2500,17.7,4.5,19,"Tasty Chance S",["apple",1,2,4],["cacao",1,2],["corn",2],0],
  ["バケッチャ (こだましゅ)","ゴースト","ingredient",5300,12,4.9,7,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],1],
  ["バケッチャ (ちゅうだましゅ)","ゴースト","ingredient",5400,12,4.9,11,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],1],
  ["バケッチャ (おおだましゅ)","ゴースト","ingredient",5500,12,4.9,15,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],1],
  ["バケッチャ (ギガだましゅ)","ゴースト","ingredient",5600,12,4.9,21,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],1],
  ["パンプジン (こだましゅ)","ゴースト","ingredient",3100,13,4.9,10,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],0],
  ["パンプジン (ちゅうだましゅ)","ゴースト","ingredient",3200,13,4.9,14,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],0],
  ["パンプジン (おおだましゅ)","ゴースト","ingredient",3300,13,4.9,19,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],0],
  ["パンプジン (ギガだましゅ)","ゴースト","ingredient",3400,13,4.9,25,"Charge Strength S",["pumpkin",2,5,7],["soybeans",11,18],["potato",15],0],
  ["オンバット","ドラゴン","skill",5100,19.8,4.8,7,"Charge Strength M",["apple",1,2,4],["leek",1,2],["beanSausage",3],1],
  ["オンバーン","ドラゴン","skill",2700,19.5,4.8,18,"Charge Strength M",["apple",1,2,4],["leek",1,2],["beanSausage",3],0],
  ["アゴジムシ","むし","ingredient",4600,15.5,2.9,11,"Charge Strength S",["coffee",2,5,7],["mushroom",4,7],["honey",11],2],
  ["デンヂムシ","むし","ingredient",3300,15.4,2.8,15,"Charge Strength S",["coffee",2,5,7],["mushroom",4,7],["honey",11],1],
  ["クワガノン","むし","ingredient",2800,19.4,5.1,19,"Charge Strength S",["coffee",2,5,7],["mushroom",4,7],["honey",11],0],
  ["アブリー","フェアリー","ingredient",4500,19.9,1.9,9,"Ingredient Draw S",["honey",2,5,7],["oil",4,6],["corn",5],1],
  ["アブリボン","フェアリー","ingredient",2300,19.4,2.5,19,"Ingredient Draw S",["honey",2,5,7],["oil",4,6],["corn",5],0],
  ["ヌイコグマ","かくとう","ingredient",4100,22.5,1.1,13,"Charge Strength S (Random)",["corn",2,5,7],["beanSausage",6,10],["egg",9],1],
  ["キテルグマ","かくとう","ingredient",2800,22.9,1.3,20,"Charge Strength S (Random)",["corn",2,5,7],["beanSausage",6,10],["egg",9],0],
  ["キュワワー","フェアリー","ingredient",2500,16.7,3.5,20,"Energizing Cheer S",["corn",2,5,7],["ginger",6,9],["cacao",7],0],
  ["トゲデマル","はがね","skill",2700,16.9,5.5,18,"Energizing Cheer S (Nuzzle)",["milk",1,2,4],["avocado",1,2],["cacao",2],0],
  ["ミミッキュ","ゴースト","skill",2500,15.3,3.5,19,"Berry Burst (Disguise)",["apple",1,2,4],["coffee",1,2],["mushroom",2],0],
  ["ジジーロン","ドラゴン","ingredient",3500,29.4,4.6,25,"Tasty Chance S",["soybeans",2,5,7],["avocado",3,4],["beanSausage",7],0],
  ["ウッウ","ひこう","ingredient",2700,16.5,3.9,19,"Tasty Chance S",["oil",2,5,7],["potato",4,7],["egg",8],0],
  ["エレズン","どく","skill",5600,20.9,4.8,6,"Ingredient Magnet S",["milk",1,2,4],["apple",2,4],["leek",2],1],
  ["ストリンダー (ハイ)","どく","skill",3100,23.9,6.4,18,"Ingredient Magnet S (Plus)",["milk",1,2,4],["apple",2,4],["leek",2],0],
  ["ストリンダー (ロー)","どく","skill",3100,23.9,6.4,18,"Cooking Power-Up S (Minus)",["milk",1,2,4],["apple",2,4],["leek",2],0],
  ["ニャオハ","くさ","ingredient",4600,20.8,2.3,10,"Cooking Power-Up S",["potato",2,5,7],["milk",6,9],["ginger",8],2],
  ["ニャローテ","くさ","ingredient",3500,20.9,2.3,14,"Cooking Power-Up S",["potato",2,5,7],["milk",6,9],["ginger",8],1],
  ["マスカーニャ","あく","ingredient",2600,19,2.2,18,"Cooking Power-Up S",["potato",2,5,7],["milk",6,9],["ginger",8],0],
  ["ホゲータ","ほのお","ingredient",4200,25.4,5.3,11,"Charge Energy S",["apple",2,5,7],["beanSausage",4,6],["herb",5],2],
  ["アチゲータ","ほのお","ingredient",3100,24.7,5,16,"Charge Energy S",["apple",2,5,7],["beanSausage",4,6],["herb",5],1],
  ["ラウドボーン","ゴースト","ingredient",2700,26.8,6.2,19,"Charge Energy S",["apple",2,5,7],["beanSausage",4,6],["herb",5],0],
  ["クワッス","みず","ingredient",4800,26.1,2.8,10,"Charge Strength M",["soybeans",2,5,7],["leek",2,4],["oil",6],2],
  ["ウェルカモ","みず","ingredient",3600,25.9,2.7,14,"Charge Strength M",["soybeans",2,5,7],["leek",2,4],["oil",6],1],
  ["ウェーニバル","かくとう","ingredient",2600,23.2,2.4,19,"Charge Strength M",["soybeans",2,5,7],["leek",2,4],["oil",6],0],
  ["パモ","でんき","skill",4600,11.1,3.6,9,"Energy for Everyone S",["cacao",1,2,4],["milk",3,6],["egg",5],2],
  ["パモット","でんき","skill",3300,10.9,3.6,12,"Energy for Everyone S",["cacao",1,2,4],["milk",3,6],["egg",5],1],
  ["パーモット","でんき","skill",2400,14.1,3.9,18,"Energy for Everyone S",["cacao",1,2,4],["milk",3,6],["egg",5],0],
  ["カヌチャン","フェアリー","berry",4500,20.2,1.6,12,"Charge Strength M",["tomato",1,2,4],["cacao",2,3],["potato",3],2],
  ["ナカヌチャン","フェアリー","berry",3300,18.6,1.8,16,"Charge Strength M",["tomato",1,2,4],["cacao",2,3],["potato",3],1],
  ["デカヌチャン","フェアリー","berry",2400,18.5,2,20,"Charge Strength M",["tomato",1,2,4],["cacao",2,3],["potato",3],0],
  ["アルクジラ","こおり","ingredient",5100,22.3,4.2,12,"Charge Energy S",["potato",2,5,7],["beanSausage",5,9],["pumpkin",4],1],
  ["ハルクジラ","こおり","ingredient",2800,20.9,4.2,25,"Charge Energy S",["potato",2,5,7],["beanSausage",5,9],["pumpkin",4],0],
  ["ドオー","どく","ingredient",3500,20.8,5.5,20,"Charge Energy S",["cacao",2,5,7],["coffee",4,7],["potato",9],0],
  // ユキハミ・モスノウ・リオル (ホリデー)（2026-12-21出現開始。
  // nitoyon/pokesleep-tool pokemon.json 同日確認値。確率は有志推定値。
  // リオル (ホリデー) の最大所持数はnitoyon側が0（未入力）のため、
  // 同日の性能評価記事の18を使用）
  ["ユキハミ","こおり","skill",5800,15.4,4.6,8,"Energy for Everyone S",["coffee",1,2,4],["nut",3,5],["honey",5],1],
  ["モスノウ","こおり","skill",3100,17.6,5.1,16,"Energy for Everyone S",["coffee",1,2,4],["nut",3,5],["honey",5],0],
  ["リオル (ホリデー)","かくとう","skill",2900,25.8,4.5,18,"Skillful Help S",["nut",1,2,4],["potato",2,3],["egg",4],0],
];


/* =========================================
   52.5 単体評価（期待値/日）の計算
   前提:
   - 睡眠設定の平均睡眠時間から起床時げんきを求め、
     げんきは10分で1減少するものとして1日分を積分する
   - 所持上限によるあふれ、ヒーラーや料理によるげんき回復、
     チーム全体にかかるボーナス（自分の分を除く）は未反映
   - スキルレベルはサブスキル「スキルレベルアップ」分を
     含む表示値として扱い、加算しない（nitoyon形式CSV・
     ゲーム内表示とも表示値。2026-12-19にソースで確認）
========================================= */

// タイプ→きのみ名と基礎エナジー
const BERRY_BY_TYPE = {
  "ノーマル": { name: "キーのみ", baseEnergy: 28 },
  "ほのお": { name: "ヒメリのみ", baseEnergy: 27 },
  "みず": { name: "オレンのみ", baseEnergy: 31 },
  "でんき": { name: "ウブのみ", baseEnergy: 25 },
  "くさ": { name: "ドリのみ", baseEnergy: 30 },
  "こおり": { name: "チーゴのみ", baseEnergy: 32 },
  "かくとう": { name: "クラボのみ", baseEnergy: 27 },
  "どく": { name: "カゴのみ", baseEnergy: 32 },
  "じめん": { name: "フィラのみ", baseEnergy: 29 },
  "ひこう": { name: "シーヤのみ", baseEnergy: 24 },
  "エスパー": { name: "マゴのみ", baseEnergy: 26 },
  "むし": { name: "ラムのみ", baseEnergy: 24 },
  "いわ": { name: "オボンのみ", baseEnergy: 30 },
  "ゴースト": { name: "ブリーのみ", baseEnergy: 26 },
  "ドラゴン": { name: "ヤチェのみ", baseEnergy: 35 },
  "あく": { name: "ウイのみ", baseEnergy: 31 },
  "はがね": { name: "ベリブのみ", baseEnergy: 33 },
  "フェアリー": { name: "モモンのみ", baseEnergy: 26 }
};

// せいかくの補正（まっしろミント使用時は無補正）
// speed: おてつだい時間倍率 / ingredient・skill: 確率倍率 / energy: げんき回復倍率
const NATURE_EFFECTS = {
  "てれや": {}, "がんばりや": {}, "すなお": {},
  "きまぐれ": {}, "まじめ": {},
  "ずぶとい": { energy: 1.2, speed: 1.075 },
  "わんぱく": { energy: 1.2, ingredient: 0.8 },
  "のうてんき": { energy: 1.2, skill: 0.8 },
  "のんき": { energy: 1.2 },
  "おくびょう": { speed: 1.075 },
  "せっかち": { energy: 0.88 },
  "ようき": { ingredient: 0.8 },
  "むじゃき": { skill: 0.8 },
  "さみしがり": { speed: 0.9, energy: 0.88 },
  "いじっぱり": { speed: 0.9, ingredient: 0.8 },
  "やんちゃ": { speed: 0.9, skill: 0.8 },
  "ゆうかん": { speed: 0.9 },
  "おだやか": { skill: 1.2, speed: 1.075 },
  "おとなしい": { skill: 1.2, energy: 0.88 },
  "しんちょう": { skill: 1.2, ingredient: 0.8 },
  "なまいき": { skill: 1.2 },
  "ひかえめ": { ingredient: 1.2, speed: 1.075 },
  "おっとり": { ingredient: 1.2, energy: 0.88 },
  "うっかりや": { ingredient: 1.2, skill: 0.8 },
  "れいせい": { ingredient: 1.2 }
};

// サブスキルの補正（数値は段階。S=1、M=2として数える）
const SUBSKILL_EFFECTS = {
  "きのみの数S": { berryCount: 1 },
  "おてつだいボーナス": { helpingBonus: 1 },
  "おてつだいスピードS": { helpingSpeed: 1 },
  "おてつだいスピードM": { helpingSpeed: 2 },
  "食材確率アップS": { ingredientFinder: 1 },
  "食材確率アップM": { ingredientFinder: 2 },
  "スキル確率アップS": { skillTrigger: 1 },
  "スキル確率アップM": { skillTrigger: 2 },
  "スキルレベルアップS": { skillLevelUp: 1 },
  "スキルレベルアップM": { skillLevelUp: 2 },
  "最大所持数アップS": { inventory: 6 },
  "最大所持数アップM": { inventory: 12 },
  "最大所持数アップL": { inventory: 18 },
  "げんき回復ボーナス": {},
  "ゆめのかけらボーナス": {},
  "リサーチEXPボーナス": {},
  "睡眠EXPボーナス": {}
};

// メインスキルの効果量（スキルレベル1〜の順）
// kind: energy=直接エナジー / ingredient=食材個数 / genki=げんき回復量
//       shards=ゆめのかけら / pot=鍋容量 / chance=料理チャンス% /
//       help=おてつだい回数 / other=数値換算なし
const MAIN_SKILL_EFFECTS = {
  "Charge Strength S": { kind: "energy", values: [400, 569, 785, 1083, 1496, 2066, 3212] },
  "Charge Strength S (Random)": { kind: "energy", values: [500, 711.5, 981.5, 1354, 1870, 2582.5, 4015] },
  "Charge Strength S (Stockpile)": { kind: "energy", values: [644.3, 915.95, 1263.97, 1745.19, 2408.59, 3327.75, 4834.38] },
  "Charge Strength M": { kind: "energy", values: [880, 1251, 1726, 2383, 3290, 4546, 6858] },
  "Charge Strength M (Bad Dreams)": { kind: "energy", values: [2640, 3753, 5178, 7149, 9870, 13638, 18515] },
  "Berry Zone (Psystrike)": { kind: "energy", values: [1408, 2002, 2762, 3813, 5264, 7274] },
  "Berry Burst": { kind: "berryBurst", values: [11, 14, 21, 24, 27, 30], subValues: [1, 2, 2, 3, 4, 5] },
  "Berry Burst (Disguise)": { kind: "berryBurst", values: [8, 10, 15, 17, 19, 21], subValues: [1, 2, 2, 3, 4, 5] },
  "Berry Burst (Draco Meteor)": { kind: "berryBurst", values: [18, 30, 37, 45, 49, 55], subValues: [1, 1, 2, 3, 4, 4] },
  "Ingredient Magnet S": { kind: "ingredient", values: [6, 8, 11, 14, 17, 21, 24] },
  // プラス：ランダム食材N個。自分以外にプラス／マイナス持ちが
  // 同チームにいる場合のみ、追加で1枠目の食材をM個得る
  // （Mは1枠目の食材で異なり、モーモーミルクは
  // [6,7,9,10,12,13,14]、めざましコーヒーは[6,7,8,9,10,11,12]。
  // 単体では通常の食材ゲットSより効果量が低い）
  // 出典: 攻略・検証Wiki「メインスキル/食材ゲット/プラス」
  // および nitoyon/pokesleep-tool MainSkill.ts getSkillSubValue
  // （2026-12-19確認）。追加分は skillSubValue に入れる
  "Ingredient Magnet S (Plus)": { kind: "ingredient", values: [5, 7, 9, 11, 13, 16, 18] },
  "Ingredient Magnet S (Present)": { kind: "ingredient", values: [4, 6, 8, 10, 12, 15, 17] },
  "Ingredient Draw S": { kind: "ingredient", values: [5, 6, 8, 11, 13, 16, 18] },
  "Ingredient Draw S (Super Luck)": { kind: "ingredient", values: [5, 6, 8, 11, 13, 16, 18] },
  "Ingredient Draw S (Hyper Cutter)": { kind: "ingredient", values: [5, 6, 8, 11, 13, 16, 18] },
  // ビルドアップ（料理アシストS）／マジカルフレイム（料理アドバンスS）は
  // 主効果に加えて料理の大成功確率が上がる複合スキル。副効果は
  // skillSubValue に入れる（Lv1〜7で+1/+2/+2/+3/+3/+4/+5%）
  // 出典: 攻略・検証Wiki「メインスキル/料理チャンス」・ゲームエイト
  // 「スキル一覧」（2026-12-20確認）。大成功確率の蓄積上限は+70%で、
  // 上限到達時も主効果（食材／鍋拡張）は発動する
  "Cooking Assist S (Bulk Up)": { kind: "ingredient", values: [6, 8, 11, 14, 17, 21, 24], subValues: [1, 2, 2, 3, 3, 4, 5] },
  "Cooking Advance S (Mystical Fire)": { kind: "pot", values: [7, 10, 12, 17, 22, 27, 31], subValues: [1, 2, 2, 3, 3, 4, 5] },
  "Cooking Power-Up S": { kind: "pot", values: [7, 10, 12, 17, 22, 27, 31] },
  // マイナス：鍋容量+N（通常の料理パワーアップSより小さい）。
  // 自分以外にプラス／マイナス持ちが同チームにいる場合のみ、
  // 追加でランダムなチーム1匹のげんきをM回復する
  // （M=[8,10,13,17,23,30,35]、skillSubValue に入れる）
  // 出典: 攻略・検証Wiki「マイナス」・ゲームエイト
  // 「スキル一覧」および nitoyon MainSkill.ts（2026-12-19確認）
  "Cooking Power-Up S (Minus)": { kind: "pot", values: [5, 7, 9, 12, 16, 20, 24] },
  "Charge Energy S": { kind: "genki", values: [12, 16, 21, 27, 34, 43] },
  "Charge Energy S (Moonlight)": { kind: "genki", values: [12, 16, 21, 27, 34, 43] },
  "Energizing Cheer S": { kind: "genki", values: [12, 15, 20, 25, 33, 44] },
  "Energizing Cheer S (Nuzzle)": { kind: "genki", values: [9, 12, 16, 20, 27, 35] },
  "Energizing Cheer S (Heal Pulse)": { kind: "genki", values: [6, 8, 10, 13, 17, 22] },
  "Energy for Everyone S": { kind: "genkiAll", values: [5, 7, 9, 11, 15, 18] },
  "Energy for Everyone S (Berry Juice)": { kind: "genkiAll", values: [5, 7, 9, 11, 15, 18] },
  "Energy for Everyone S (Lunar Blessing)": { kind: "genkiAll", values: [3, 4, 5, 7, 9, 11] },
  "Dream Shard Magnet S": { kind: "shards", values: [240, 340, 480, 670, 920, 1260, 1800, 2500] },
  "Dream Shard Magnet S (Random)": { kind: "shards", values: [300, 425, 600, 837.5, 1150, 1575, 2250, 2875] },
  "Dream Shard Magnet S (Aura Sphere)": { kind: "shards", values: [240, 340, 480, 670, 920, 1260, 1800, 2500] },
  "Tasty Chance S": { kind: "chance", values: [4, 5, 6, 7, 8, 10] },
  // おてつだいサポートS／カバーS：ランダムなチーム1匹（自分含む）の
  // おてつだいがN回分すぐに完了する。ブーストで完了したおてつだいでは
  // メインスキルは発動しない
  // 出典: 攻略・検証Wiki「メインスキル/おてつだいサポート」
  // （2026-12-19確認）
  "Extra Helpful S": { kind: "help", values: [6, 7, 8, 9, 10, 11, 12] },
  // おてつだいブースト：チーム全員のおてつだいがN回分すぐに完了する。
  // Nはスキルレベルと、チーム内の発動者と同タイプの「異なる種類」の
  // 数で決まる（HELPER_BOOST_HELPS）。valuesは同タイプ1種時の基礎値。
  // ブーストで完了したおてつだいではメインスキルは発動しない
  // 出典: 攻略・検証Wiki「メインスキル/おてつだいブースト」
  // （2026-12-19確認）
  "Helper Boost": { kind: "help", values: [2, 3, 3, 4, 4, 5] },
  "Skillful Help S": { kind: "help", values: [3, 3, 4, 4, 5, 6, 7] },
  "Metronome": { kind: "other", values: [] },
  "Skill Copy (Mimic)": { kind: "other", values: [] },
  "Skill Copy (Transform)": { kind: "other", values: [] },
  "Versatile": { kind: "other", values: [] }
};

// おてつだいブーストの効果量（チーム全員のおてつだい回数/匹）。
// 行＝スキルレベル1〜6、列＝同タイプの異なる種類数1〜5
// 出典: 攻略・検証Wiki「メインスキル/おてつだいブースト」
// （2026-12-19確認。Lv6・5種で11回分/匹＝合計55回分）
const HELPER_BOOST_HELPS = [
  [2, 2, 3, 4, 6],
  [3, 3, 4, 5, 7],
  [3, 3, 5, 6, 8],
  [4, 4, 6, 7, 9],
  [4, 5, 7, 8, 10],
  [5, 6, 8, 9, 11]
];

function helperBoostHelps(skillLevel, speciesCount) {
  const row = HELPER_BOOST_HELPS[
    Math.min(6, Math.max(1, skillLevel || 1)) - 1
  ];
  return row[Math.min(5, Math.max(1, speciesCount || 1)) - 1];
}

// おてつだい系スキル1回あたりの「完了するおてつだい回数」の合計と
// 対象（全員／ランダム1匹）を、実際の編成から求める。
// teamEvaluations は編成メンバーの評価配列（発動者含む）
function helpSkillEffect(ev, teamEvaluations) {
  if (ev.mainSkill === "Helper Boost") {
    const species = new Set(
      teamEvaluations
        .filter(other => other && other.type === ev.type)
        .map(other => other.speciesName)
    );
    const perMember = helperBoostHelps(
      ev.effectiveSkillLevel,
      species.size
    );
    return {
      perMember,
      totalHelps: perMember * teamEvaluations.length,
      allMembers: true,
      speciesCount: species.size
    };
  }
  return {
    perMember: ev.skillValuePerActivation,
    totalHelps: ev.skillValuePerActivation,
    allMembers: false,
    speciesCount: null
  };
}

// ポケモン名の表記ゆれを吸収する（空白・全角括弧）
function normalizePokemonName(name) {
  return String(name || "")
    .replace(/[\s　]/g, "")
    .replace(/（/g, "(")
    .replace(/）/g, ")");
}

// 進化回数（最大所持数は進化1回につき+5）
// 出典: nitoyon/pokesleep-tool src/data/pokemon.json（2026-12-17確認）
const EVOLUTION_COUNT_BY_NAME = {
  "アチゲータ": 1, "アブソル": -1, "アブリボン": 1, "アリゲイツ": 1,
  "アーボック": 1, "イワパレス": 1, "イーブイ (ハロウィン)": -1, "イーブイ (ホリデー)": -1,
  "ウインディ": 1, "ウインディ (ヒスイ)": 1, "ウェルカモ": 1, "ウェーニバル": 2,
  "ウォーグル": 1, "ウソッキー": 1, "ウッウ": -1, "ウツドン": 1,
  "ウツボット": 2, "エルフーン": 1, "エルレイド": 2, "エンテイ": -1,
  "エンペルト": 2, "エーフィ": 1, "オコリザル": 1, "オンバーン": 1,
  "オーダイル": 2, "カイリュー": 2, "カイロス": -1, "カメックス": 2,
  "カメール": 1, "カモネギ": -1, "ガチゴラス": 1, "ガラガラ": 1,
  "ガルーラ": -1, "キテルグマ": 1, "キュウコン": 1, "キュウコン (アローラ)": 1,
  "キュワワー": -1, "キルリア": 1, "クチート": -1, "クレセリア": -1,
  "クワガノン": 2, "グレイシア": 1, "ケッキング": 2, "ゲンガー": 2,
  "コドラ": 1, "コモルー": 1, "ゴウカザル": 2, "ゴルダック": 1,
  "ゴローニャ": 2, "ゴローン": 1, "ゴースト": 1, "サナギラス": 1,
  "サンダース": 1, "サンドパン": 1, "サーナイト": 2, "シャワーズ": 1,
  "ジジーロン": -1, "ジバコイル": 2, "ジュカイン": 2, "ジュプトル": 1,
  "ジュペッタ": 1, "スイクン": -1, "ストリンダー (ハイ)": 1, "ストリンダー (ロー)": 1,
  "ソーナンス": 1, "タマザラシ (ホリデー)": -1, "ダグトリオ": 1, "ダークライ": -1,
  "チルタリス": 1, "ツボツボ": -1, "デカヌチャン": 2, "デデンネ": -1,
  "デリバード": -1, "デンヂムシ": 1, "デンリュウ": 2, "トゲキッス": 2,
  "トゲチック": 1, "トゲデマル": -1, "トドグラー": 1, "トドゼルガ": 2,
  "トランセル": 1, "ドオー": 1, "ドクロッグ": 1, "ドダイトス": 2,
  "ドンカラス": 1, "ドードリオ": 1, "ナカヌチャン": 1, "ニャローテ": 1,
  "ニンフィア": 1, "ヌオー": 1, "ヌマクロー": 1, "ネイティオ": 1,
  "ハガネール": 1, "ハクリュー": 1, "ハピナス": 2, "ハヤシガメ": 1,
  "ハルクジラ": 1, "バクフーン": 2, "バシャーモ": 2, "バタフリー": 2,
  "バリヤード": 1, "バンギラス": 2, "パモット": 1, "パンプジン (おおだましゅ)": 1,
  "パンプジン (こだましゅ)": 1, "パンプジン (ちゅうだましゅ)": 1, "パンプジン (ギガだましゅ)": 1, "パーモット": 2,
  "ビブラーバ": 1, "ピカチュウ": 1, "ピカチュウ (キャプテン)": -1, "ピカチュウ (ハロウィン)": -1,
  "ピカチュウ (ホリデー)": -1, "ピクシー": 2, "ピッピ": 1, "フシギソウ": 1,
  "フシギバナ": 2, "フライゴン": 2, "フワライド": 1, "ブラッキー": 1,
  "ブースター": 1, "プクリン": 2, "プラスル": -1, "プリン": 1,
  "ヘラクロス": -1, "ヘルガー": 1, "ベイリーフ": 1, "ペルシアン": 1,
  "ボスゴドラ": 2, "ボーマンダ": 2, "ポッタイシ": 1, "マイナン": -1,
  "マグマラシ": 1, "マスカーニャ": 2, "マニューラ": 1, "マルノーム": 1,
  "ミカルゲ": -1, "ミミッキュ": -1, "ミュウ": -1, "ミュウツー": -1,
  "ムウマージ": 1, "ムシャーナ": 1, "メガニウム": 2, "メタモン": -1,
  "モウカザル": 1, "モココ": 1, "モスノウ": 1, "モロバレル": 1,
  "ヤドキング": 1, "ヤドラン": 1, "ヤミラミ": -1, "ヤルキモノ": 1,
  "ユキノオー": 1, "ライコウ": -1, "ライチュウ": 2, "ラウドボーン": 2,
  "ラグラージ": 2, "ラッキー": 1, "ラッタ": 1, "ラティアス": -1,
  "ラティオス": -1, "リオル (ホリデー)": -1, "リザード": 1, "リザードン": 2,
  "リーフィア": 1, "ルカリオ": 1, "ルクシオ": 1, "ルチャブル": -1,
  "レアコイル": 1, "レントラー": 2, "ワカシャモ": 1
};

// ポケモンのおこう用：種族ごとの寝顔報酬の平均
// [リサーチEXP平均, ゆめのかけら平均]
// 出典: ポケモンスリープ攻略・検証Wiki「寝顔図鑑/寝顔の一覧」
// （ver.3.8.3、2026-12-19確認）の寝顔ごとの報酬を単純平均。
// 出現する寝顔のレア度はねむけパワー等で変わるため、
// 出現確率で加重しない単純平均は近似。ユキハミ・モスノウ・
// リオル (ホリデー) はSerebiiの寝顔報酬（2026-12-21確認）
// を同じ単純平均で追加。データが無い種族
// （ウインディ (ヒスイ)・ムウマ・ムウマージ・モンメン・
// エルフーン等）は従来の平均SPO近似にフォールバックする。
const POKEMON_INCENSE_REWARDS = { "アゴジムシ": [1306, 2075], "アチゲータ": [2496, 2340], "アチャモ": [1296.75, 2031.5], "アブソル": [1327.75, 2790.75], "アブリボン": [3259.25, 6435.75], "アブリー": [1190, 2348.75], "アリゲイツ": [826.25, 1480], "アルクジラ": [1729, 1359], "アーボ": [198, 507], "アーボック": [678.25, 1745.25], "イシズマイ": [1225.25, 1946.25], "イシツブテ": [198, 507], "イワパレス": [7403.25, 11590.75], "イワーク": [861.33, 2566.33], "イーブイ": [364.5, 653], "イーブイ (ハロウィン)": [127.5, 375.5], "イーブイ (ホリデー)": [127.5, 375.5], "ウインディ": [2660.5, 4765.25], "ウェルカモ": [2115.75, 3021], "ウェーニバル": [5624, 8029], "ウォーグル": [4211, 4520.5], "ウソッキー": [393, 703.75], "ウソハチ": [241, 430.5], "ウッウ": [2338.5, 4915.5], "ウツドン": [581.25, 1040.5], "ウツボット": [1817, 3254.5], "ウパー": [1277.25, 1168.75], "ウパー (パルデア)": [1504.75, 1183.25], "エルレイド": [3672.25, 9461.5], "エレズン": [1150, 1827.25], "エンテイ": [5628.67, 15005.33], "エンペルト": [7198, 10275.75], "エーフィ": [1862.25, 4797.25], "オコリザル": [760.5, 1597.75], "オンバット": [1325.25, 2105.75], "オンバーン": [3631.75, 5769], "オーダイル": [2403.5, 4304.75], "カイリュー": [6042.25, 10821.75], "カイロス": [1184, 3048.25], "カゲボウズ": [158.67, 332], "カヌチャン": [1330.25, 1899.75], "カメックス": [2211.5, 4648.75], "カメール": [760.5, 1597.75], "カモネギ": [5286.75, 8277.5], "カラカラ": [286, 512.25], "ガチゴラス": [4782.67, 7597.33], "ガラガラ": [669, 1405.5], "ガルーラ": [2025.25, 2179], "ガーディ": [310.5, 555.5], "キテルグマ": [2110, 2269.75], "キモリ": [1156.25, 2283], "キャタピー": [300, 325], "キュウコン": [1721, 3617], "キュウコン (アローラ)": [7327.75, 10302.5], "キュワワー": [1660, 4950.5], "キルリア": [1304.25, 2741], "クチート": [4712.25, 9306], "クレセリア": [6759, 15456.33], "クワガノン": [8058.5, 12800.25], "クワッス": [1262.5, 1803.75], "グレイシア": [1862.25, 4797.25], "グレッグル": [286, 512.25], "ケッキング": [4117, 4427], "ゲンガー": [1803.75, 5379.5], "コイル": [120, 352.67], "ココドラ": [1452.75, 2308.5], "コダック": [241, 430.5], "コドラ": [2204.25, 3452], "コモルー": [2988.5, 4747.5], "コラッタ": [181.5, 536.5], "コリンク": [1306, 2075], "ゴウカザル": [7247, 10188.25], "ゴクリン": [327.5, 354.75], "ゴルダック": [826.25, 1480], "ゴローニャ": [2403.5, 4304.75], "ゴローン": [535, 1123.25], "ゴース": [130.33, 383.33], "ゴースト": [303.67, 901.33], "サナギラス": [937.25, 1679], "サンダース": [1862.25, 4797.25], "サンド": [1388.5, 2206], "サンドパン": [3742.5, 5944.75], "サーナイト": [2550.5, 6571.25], "シャワーズ": [2837.25, 3051.75], "ジジーロン": [5867.5, 9321], "ジバコイル": [1559.33, 4017], "ジュカイン": [5929, 11708], "ジュプトル": [1902.25, 3755.5], "ジュペッタ": [1046.75, 2199.75], "スイクン": [5628.67, 15005.33], "ストリンダー (ハイ)": [6426.5, 9035.25], "ストリンダー (ロー)": [6426.5, 9035.25], "ゼニガメ": [336, 704.75], "ソーナノ": [300, 325], "ソーナンス": [490.25, 529.5], "タツベイ": [1453, 2275.25], "タマゲタケ": [1781.75, 1629.25], "タマザラシ": [356.75, 385.75], "タマザラシ (ホリデー)": [127.5, 375.5], "ダグトリオ": [411.33, 1224], "ダークライ": [3731.67, 8927], "チコリータ": [336, 704.75], "チゴラス": [1388.5, 2206], "チルタリス": [995, 1781.75], "チルット": [242, 507.75], "ツボツボ": [4787.75, 11136.25], "ディグダ": [109.67, 321.67], "デカヌチャン": [5067.33, 7234.33], "デデンネ": [2078.75, 3723.25], "デリバード": [1964.5, 4129.25], "デルビル": [285.75, 599.25], "デンヂムシ": [3036.75, 4755.25], "デンリュウ": [1817, 3254.5], "トゲキッス": [2816.75, 5045.25], "トゲチック": [573.5, 1204.25], "トゲデマル": [5771.5, 9036], "トゲピー": [336, 704.75], "トドグラー": [1032, 1112], "トドゼルガ": [2143.25, 2670], "トランセル": [490.25, 529.5], "ドオー": [3939.5, 3091.5], "ドクロッグ": [826.25, 1480], "ドダイトス": [5608.67, 6671], "ドンカラス": [8734.75, 8183], "ドードリオ": [477, 1226.5], "ドードー": [181.5, 536.5], "ナエトル": [1432.75, 2047], "ナカヌチャン": [3031, 4328.25], "ナックラー": [1306, 2075], "ナマケロ": [356.75, 385.75], "ニャオハ": [1133.25, 2034.75], "ニャローテ": [2129.75, 2995.5], "ニャース": [285.75, 599.25], "ニューラ": [2364.75, 4669.5], "ニンフィア": [2451.75, 3741.75], "ヌイコグマ": [903.5, 1126.75], "ヌオー": [3231.75, 2952.25], "ヌマクロー": [2119.25, 3366.75], "ネイティ": [1190, 2348.75], "ネイティオ": [3593.25, 5626.25], "ハガネール": [3023.33, 6355], "ハクリュー": [1304.25, 2741], "ハピナス": [8419, 7685.25], "ハヤシガメ": [2534.25, 3015], "ハルクジラ": [5879.33, 4611.67], "バクフーン": [2211.5, 4648.75], "バシャーモ": [6606.75, 10494], "バタフリー": [1817, 3254.5], "バリヤード": [620.5, 1848.5], "バンギラス": [5010.5, 8974], "パモ": [1303.5, 1552.25], "パモット": [2298.5, 3282.75], "パーモット": [7547.5, 10611.5], "ヒコザル": [1442.75, 2029.5], "ヒトカゲ": [299.75, 769.5], "ヒノアラシ": [299.75, 769.5], "ビブラーバ": [3403.25, 5328.75], "ピィ": [455, 491.5], "ピカチュウ": [233.5, 692.75], "ピカチュウ (キャプテン)": [67, 195], "ピカチュウ (ハロウィン)": [46.5, 134.5], "ピカチュウ (ホリデー)": [46.5, 134.5], "ピクシー": [2835.5, 3531.5], "ピチュー": [181.5, 536.5], "ピッピ": [577.5, 623.5], "ピンプク": [1436.5, 1314.25], "フシギソウ": [760.5, 1597.75], "フシギダネ": [336, 704.75], "フシギバナ": [2403.5, 4304.75], "フライゴン": [8275.5, 13145.5], "フワライド": [6244.33, 5701.33], "フワンテ": [1620.67, 1482], "ブラッキー": [2451.75, 3741.75], "ブースター": [1862.25, 4797.25], "プクリン": [1420.5, 1529.75], "ププリン": [300, 325], "プラスル": [3912.5, 5501.25], "プリン": [421.75, 455.75], "ヘラクロス": [1443, 2584.5], "ヘルガー": [863, 1812.75], "ベイリーフ": [760.5, 1597.75], "ペルシアン": [760.5, 1597.75], "ホゲータ": [1577, 1240], "ボスゴドラ": [6307, 12454.75], "ボーマンダ": [10191.25, 16188.5], "ポッタイシ": [2346.5, 3351], "ポッチャマ": [1432.75, 2047], "マイナン": [3912.5, 5501.25], "マグマラシ": [760.5, 1597.75], "マスカーニャ": [5662, 7960.25], "マダツボミ": [263, 470.75], "マニューラ": [7098.25, 11114], "マネネ": [233.5, 692.75], "マルノーム": [1032, 1112], "マンキー": [235.25, 603], "ミカルゲ": [4705.75, 10945], "ミズゴロウ": [1288.25, 2047.25], "ミニリュウ": [729.5, 1532.75], "ミミッキュ": [4047, 9412.5], "ミュウ": [4877.67, 7748.33], "ミュウツー": [10881, 23682.4], "ムシャーナ": [4681.33, 4275], "ムンナ": [549.33, 504.33], "メガニウム": [2403.5, 4304.75], "メタモン": [2765.5, 4714.92], "メリープ": [283.5, 354.25], "モウカザル": [2346.5, 3351], "モココ": [627.5, 958], "モロバレル": [4847.75, 4426.75], "ヤドキング": [2873, 4384.5], "ヤドラン": [892, 1362.25], "ヤドン": [356.75, 385.75], "ヤミカラス": [2785.25, 3916.5], "ヤミラミ": [990.25, 2549.25], "ヤルキモノ": [837.25, 1278.25], "ユキカブリ": [364.5, 653], "ユキノオー": [1155.33, 1763.67], "ヨーギラス": [427.25, 765.5], "ライコウ": [4407.33, 15504], "ライチュウ": [1491, 3839.25], "ラウドボーン": [6635.25, 6216.75], "ラグラージ": [7135, 9548.25], "ラッキー": [5290.5, 4830.75], "ラッタ": [477, 1226.5], "ラティアス": [9422.5, 20562.5], "ラティオス": [9422.5, 20562.5], "ラルトス": [631, 1325.25], "リオル": [285.75, 599.25], "リザード": [760.5, 1597.75], "リザードン": [2211.5, 4648.75], "リーフィア": [1862.25, 4797.25], "ルカリオ": [1862.25, 4797.25], "ルクシオ": [3185, 5059.5], "ルチャブル": [6699.5, 10642.5], "レアコイル": [411.33, 1224], "レントラー": [6714.25, 10665.25], "ロコン": [582, 1496.5], "ロコン (アローラ)": [756, 1356.5], "ワカシャモ": [2133.5, 3341.25], "ワシボン": [1563.25, 1680], "ワニノコ": [364.5, 653], "ガーディ (ヒスイ)": [107, 140], "バケッチャ (こだましゅ)": [1290.75, 2317.25], "パンプジン (こだましゅ)": [4769.25, 10159.25], "バケッチャ (ちゅうだましゅ)": [1290.75, 2317.25], "パンプジン (ちゅうだましゅ)": [4769.25, 10159.25], "バケッチャ (おおだましゅ)": [1290.75, 2317.25], "パンプジン (おおだましゅ)": [4769.25, 10159.25], "バケッチャ (ギガだましゅ)": [1290.75, 2317.25], "パンプジン (ギガだましゅ)": [4769.25, 10159.25], "ユキハミ": [1777.75, 2824.25], "モスノウ": [7789.25, 12195], "リオル (ホリデー)": [137.5, 405] };

const POKEMON_MASTER_BY_NAME = (() => {
  const map = new Map();

  POKEMON_MASTER_DATA.forEach(row => {
    map.set(normalizePokemonName(row[0]), {
      name: row[0],
      type: row[1],
      specialty: row[2],
      frequency: row[3],
      ingredientRate: row[4],
      skillRate: row[5],
      carryLimit: row[6],
      mainSkill: row[7],
      ing1: row[8],
      ing2: row[9],
      ing3: row[10],
      evolutionLeft: row[11],
      evolutionCount: EVOLUTION_COUNT_BY_NAME[row[0]] || 0,
      mythIngredients: row[12] || null
    });
  });

  return map;
})();

// 睡眠設定から1日の平均睡眠時間（分）を求める
function getAverageSleepMinutes() {
  const dayKeys = [
    "Monday", "Tuesday", "Wednesday", "Thursday",
    "Friday", "Saturday", "Sunday"
  ];

  let total = 0;
  let count = 0;

  if (sleepSettings.sleepMode === "individual") {
    dayKeys.forEach(day => {
      const minutes = calculateSleepDuration(
        sleepSettings[`sleep${day}Bedtime`],
        sleepSettings[`sleep${day}WakeTime`]
      );

      if (minutes) {
        total += minutes;
        count++;
      }
    });
  } else {
    const minutes = calculateSleepDuration(
      sleepSettings.sleepAllBedtime,
      sleepSettings.sleepAllWakeTime
    );

    if (minutes) {
      total = minutes;
      count = 1;
    }
  }

  let average = count > 0 ? total / count : 510;

  if (sleepSettings.splitSleepEnabled) {
    // 単体評価・げんき近似用に曜日平均を加算する
    average += getSplitSleepMinutes();
  }

  return Math.min(average, 1439);
}

// げんきによるおてつだい時間の短縮倍率
function getGenkiTimeFactor(genki) {
  if (genki > 80) return 0.45;
  if (genki > 60) return 0.52;
  if (genki > 40) return 0.58;
  if (genki > 1) return 0.66;
  return 1;
}

// その曜日の夜の1回目の睡眠時間（分）。
// Pokémon GO Plus+使用時は曜日別の計測開始〜計測終了、
// 未使用時は実際の就寝〜起床
function getMainSleepMinutes(dayIndex) {
  const dayKeys = [
    "Monday", "Tuesday", "Wednesday", "Thursday",
    "Friday", "Saturday", "Sunday"
  ];
  const dayKey = dayKeys[((dayIndex % 7) + 7) % 7];
  if (sleepSettings.goPlusEnabled) {
    const minutes = calculateSleepDuration(
      getGoPlusMeasureStartTime(dayIndex),
      getGoPlusMeasureEndTime(dayIndex)
    );
    if (minutes) return minutes;
  }
  return calculateSleepDuration(
    sleepSettings[`sleep${dayKey}Bedtime`] ||
      sleepSettings.sleepAllBedtime,
    sleepSettings[`sleep${dayKey}WakeTime`] ||
      sleepSettings.sleepAllWakeTime
  ) || 510;
}

// 分割睡眠2回目（その曜日の昼間）の睡眠時間（分）。
// 無効なら0。曜日を指定しない場合は曜日平均
// （単体評価・げんき近似用）
function getSplitSleepMinutes(dayIndex) {
  if (!sleepSettings.splitSleepEnabled) return 0;
  if (dayIndex === undefined || dayIndex === null) {
    let total = 0;
    for (let day = 0; day < 7; day++) {
      total += getSplitSleepMinutes(day);
    }
    return total / 7;
  }
  return calculateSleepDuration(
    getSplitSleepBedtime(dayIndex),
    getSplitSleepWakeTime(dayIndex)
  ) || 0;
}

// 睡眠スコア（0〜100、丸めなし）。1回目はその曜日の夜、
// 2回目はその曜日の昼間で、前夜の1回目の残り点数が上限
function getSleepScoreForSession(dayIndex, session) {
  if (session === "split") {
    const splitMinutes = getSplitSleepMinutes(dayIndex);
    if (!splitMinutes) return 0;
    const firstScore = getSleepScoreForSession(
      dayIndex - 1,
      "main"
    );
    return Math.min(
      (splitMinutes / 510) * 100,
      Math.max(0, 100 - firstScore)
    );
  }
  return Math.min(
    100,
    (getMainSleepMinutes(dayIndex) / 510) * 100
  );
}

// 睡眠スコア計算に使う計測時間（分）を取得する。
// 単体評価・げんき近似用に、1回目は曜日平均、分割睡眠の
// 2回目は実際の睡眠時間で計測する前提で加算する
function getMeasurementMinutes() {
  if (sleepSettings.goPlusEnabled) {
    let total = 0;
    for (let day = 0; day < 7; day++) {
      total += getMainSleepMinutes(day);
    }
    total = total / 7 + getSplitSleepMinutes();
    return Math.min(total, 1439);
  }

  return getAverageSleepMinutes();
}


// 料理によるげんき回復量（げんきが少ないほど多い）
function getCookingGenkiRecovery(genki) {
  if (genki > 80) return 1;
  if (genki > 70) return 2;
  if (genki > 60) return 3;
  if (genki > 50) return 4;
  if (genki > 40) return 5;
  if (genki > 30) return 6;
  if (genki > 20) return 7;
  if (genki > 10) return 8;
  return 9;
}

// 基本設定から曜日ごとのタップ間隔（分）を取得する
function getTapIntervals() {
  if (basicSettings.tapMode === "individual") {
    return TAP_KEYS.map(key => Number(basicSettings[key]) || 30);
  }

  const interval = Number(basicSettings.tapAll) || 30;
  return [interval, interval, interval, interval, interval, interval, interval];
}

// げんき推移と所持上限を考慮して1日あたりのおてつだいをシミュレーションする
// 2週間分を1分刻みで回し、後半1週間の平均を返す
function simulateHelpsPerDay(options) {
  const {
    frequency,
    energyRecoveryFactor,
    itemsPerHelp,
    carryLimit,
    ownGenkiPerDay,
    wakeMax,
    cookingEnergyBonus = 0
  } = options;

  const alwaysFull = Boolean(basicSettings.genkiAlwaysFull);
  const cookingRecovery = basicSettings.genkiCookingRecovery !== false;
  const healerCount = Math.max(
    0,
    Math.round(
      options.healerCount !== undefined
        ? Number(options.healerCount) || 0
        : Number(basicSettings.genkiHealerCount) || 0
    )
  );
  const healerAmount = Math.max(
    0,
    options.healerAmount !== undefined
      ? Number(options.healerAmount) || 0
      : Number(basicSettings.genkiHealerAmount) || 0
  );

  // 睡眠スコアは計測時間から、タップできない時間は
  // 毎日の睡眠時間（実際の睡眠時間）から求める
  const actualSleepMinutes = getAverageSleepMinutes();
  let sleepScore;

  if (
    basicSettings.genkiSleepScore !== "" &&
    basicSettings.genkiSleepScore !== undefined &&
    basicSettings.genkiSleepScore !== null
  ) {
    sleepScore = Math.min(
      100,
      Math.max(0, Number(basicSettings.genkiSleepScore) || 0)
    );
  } else {
    sleepScore = Math.min(
      getMeasurementMinutes() / 510 * 100,
      100
    );
  }

  const awakeMinutes = Math.max(60, 1440 - actualSleepMinutes);
  const sleepRecovery = Math.min(
    wakeMax,
    Math.round(sleepScore) * energyRecoveryFactor
  );

  // 他のポケモンのげんきオールは起きている時間に均等配置する
  const healerEventMinutes = new Set();

  for (let i = 0; i < healerCount; i++) {
    healerEventMinutes.add(
      Math.floor((i + 1) * awakeMinutes / (healerCount + 1) / 10) * 10
    );
  }

  // 自分のスキルによる回復は起きている時間に均等に配分する
  const ownGenkiPerMinute = awakeMinutes > 0
    ? ownGenkiPerDay / awakeMinutes
    : 0;

  const tapIntervals = getTapIntervals();

  let genki = wakeMax;
  let inventory = 0;
  let totalHelps = 0;
  let totalNormalHelps = 0;
  let totalSnackingHelps = 0;
  // いつのまに育成のうちメインスキル抽選が行われる分。
  // 所持数が最大になったあとの4回分のおてつだいまでは抽選が
  // 行われ、それ以降は行われない
  // 出典: 攻略・検証Wiki「メインスキル/メインスキル発生確率」
  // （2026-12-20確認）
  let totalSnackingLotteryHelps = 0;
  let snackingStreak = 0;
  let totalWakeGenki = 0;

  for (let day = 0; day < 14; day++) {
    const tapInterval = tapIntervals[day % 7];

    // 起床（回収してげんき回復）
    if (day > 0) {
      genki = Math.min(wakeMax, genki + sleepRecovery);
    }

    inventory = 0;
    snackingStreak = 0;

    if (day >= 7) totalWakeGenki += genki;

    for (let minute = 0; minute < 1440; minute++) {
      const isAwake = minute < awakeMinutes;

      if (alwaysFull) {
        genki = 100;
      } else if (isAwake) {
        // 料理（起床から2時間・6時間・12時間後を想定）
        if (
          cookingRecovery &&
          (minute === 120 || minute === 360 || minute === 720)
        ) {
          genki = Math.min(
            150,
            genki +
              getCookingGenkiRecovery(genki) +
              cookingEnergyBonus
          );
        }

        // 他のポケモンのげんきオール
        if (healerEventMinutes.has(minute)) {
          genki = Math.min(
            150,
            genki + healerAmount * energyRecoveryFactor
          );
        }

        // 自分のスキルによる回復
        if (ownGenkiPerMinute > 0) {
          genki = Math.min(150, genki + ownGenkiPerMinute);
        }
      }

      // タップ回収（起きている間だけ）
      if (isAwake && minute > 0 && minute % tapInterval === 0) {
        inventory = 0;
        snackingStreak = 0;
      }

      const helpsThisMinute =
        60 / (frequency * getGenkiTimeFactor(genki));

      // 所持上限までは通常おてつだい、超えた分はいつのまに育成
      let normalHelps = helpsThisMinute;

      if (itemsPerHelp > 0 && inventory >= carryLimit) {
        normalHelps = 0;
      } else if (
        itemsPerHelp > 0 &&
        inventory + helpsThisMinute * itemsPerHelp > carryLimit
      ) {
        normalHelps = Math.max(
          0,
          (carryLimit - inventory) / itemsPerHelp
        );
      }

      const snackingHelps = helpsThisMinute - normalHelps;
      if (normalHelps > 0) snackingStreak = 0;
      const snackingLotteryHelps = Math.min(
        snackingHelps,
        Math.max(0, 4 - snackingStreak)
      );
      snackingStreak += snackingHelps;
      inventory = Math.min(
        carryLimit,
        inventory + normalHelps * itemsPerHelp
      );

      if (day >= 7) {
        totalHelps += helpsThisMinute;
        totalNormalHelps += normalHelps;
        totalSnackingHelps += snackingHelps;
        totalSnackingLotteryHelps += snackingLotteryHelps;
      }

      if (!alwaysFull) {
        genki = Math.max(0, genki - 0.1);
      }
    }
  }

  return {
    helpsPerDay: totalHelps / 7,
    normalHelpsPerDay: totalNormalHelps / 7,
    snackingHelpsPerDay: totalSnackingHelps / 7,
    snackingLotteryHelpsPerDay: totalSnackingLotteryHelps / 7,
    wakeGenki: totalWakeGenki / 7
  };
}


// 適用中イベントの好物きのみ固定（固定されるきのみ名の配列。
// 先頭がメイン固定。残りの枠はフィールド設定のきのみで補う）
// 出典: Bulbapedia「List of events in Pokémon Sleep」・公式告知
// （2026-12-19確認）。原則「固定1種＋残り2種ランダム」で、
// ランダム分はユーザーがフィールド設定に入力した値を使う
function getEventFixedBerries() {
  const event = getSelectedEvent();
  const fixed = event && Array.isArray(event.fixedBerries)
    ? event.fixedBerries
    : [];
  return fixed.filter(berry => BERRY_LIST.includes(berry));
}

// イベントの好物きのみ固定を反映した実効きのみ（3枠）。
// 固定がない場合はnull（従来のフィールド判定を使う）。
// ユーザーのフィールド設定自体は変更しない
function getEffectiveFieldBerries() {
  const fixed = getEventFixedBerries();
  if (fixed.length === 0) return null;

  const fieldId = fieldSettings.selectedField || "greengrass";
  const base = FIXED_FIELD_BERRIES[fieldId] ||
    getFieldData(fieldId).berries;
  const rest = base.filter(
    berry => berry && !fixed.includes(berry)
  );
  return [...fixed, ...rest, "", "", ""].slice(0, 3);
}

// 適用中イベントの料理カテゴリ固定を反映した実効カテゴリ
// （"curry" / "salad" / "dessert" / "any"）。
// 固定がない場合は料理・食材設定のカテゴリを使う
function getEffectiveCookingCategory() {
  const event = getSelectedEvent();
  if (
    event &&
    ["curry", "salad", "dessert", "any"].includes(
      event.fixedCategory
    )
  ) {
    return event.fixedCategory;
  }
  return cookingSettings.category || "curry";
}

const COOKING_CATEGORY_LABELS = {
  curry: "カレー・シチュー",
  salad: "サラダ",
  dessert: "デザート・ドリンク",
  any: "なんでも"
};

// 現在のフィールドで好物きのみかどうかを判定する
function isFavoriteBerry(berryName) {
  const effectiveBerries = getEffectiveFieldBerries();
  if (effectiveBerries) {
    return effectiveBerries.includes(berryName);
  }

  const fieldId = fieldSettings.selectedField || "greengrass";
  const data = getFieldData(fieldId);

  if (FIXED_FIELD_BERRIES[fieldId]) {
    return FIXED_FIELD_BERRIES[fieldId].includes(berryName);
  }

  const mode = fieldId === "greengrass"
    ? data.greengrassBerryMode
    : data.exBerryMode;

  if (mode === "allMatch") return true;
  if (mode === "allMismatch") return false;

  return data.berries.includes(berryName);
}

// 適用中イベントの対象ボーナス（対象外ならnull）
function getEventTargetBonuses(master) {
  const event = getSelectedEvent();

  if (!event) return null;

  const matches =
    event.targetType === "all" ||
    (event.targetType === "type" &&
      (Array.isArray(event.targetValue)
        ? event.targetValue.includes(master.type)
        : event.targetValue === master.type)) ||
    (event.targetType === "specialty" &&
      event.targetValue === master.specialty);

  if (!matches) return null;

  const bonuses = event.targetBonuses || {};
  const number = key => {
    const value = Number(bonuses[key]);
    return Number.isFinite(value) ? value : 0;
  };

  const inventoryValue = number("inventory");

  return {
    berry: number("berry"),
    ingredient: number("ingredient"),
    skillChance: number("skillChance") || 1,
    skillLevel: number("skillLevel"),
    // 最大所持数は「×1.5」の倍率と加算が混在する
    inventoryAdd: inventoryValue === 1.5 ? 0 : inventoryValue,
    inventoryMultiplier: inventoryValue === 1.5 ? 1.5 : 1
  };
}

// 適用中イベントの全体ボーナスを取得する
function getEventAllBonuses() {
  const event = getSelectedEvent();
  const bonuses = event ? (event.allBonuses || {}) : {};
  const number = (key, fallback) => {
    const value = Number(bonuses[key]);
    return Number.isFinite(value) && value !== 0 ? value : fallback;
  };

  // 曜日ごとに倍率が変わるイベント用（月〜日の順）。
  // 例: ホリデー2026は金曜（12/25）と日曜（12/27）の夜だけ×3
  const byDay = Array.isArray(bonuses.researchDreamShardsByDay)
    ? bonuses.researchDreamShardsByDay.map(value =>
        Number(value)
      )
    : null;
  const researchDreamShardsByDay =
    byDay &&
    byDay.length === 7 &&
    byDay.every(value => Number.isFinite(value) && value > 0)
      ? byDay
      : null;

  return {
    inventory: number("inventory", 0),
    dreamShards: number("dreamShards", 1),
    researchDreamShards: number("researchDreamShards", 1),
    researchDreamShardsByDay,
    ingredientGet: number("ingredientGet", 1),
    ingredientSelect: number("ingredientSelect", 1),
    skillIngredient: number("skillIngredient", 1),
    berryBurst: number("berryBurst", 1),
    cooking: number("cooking", 1),
    cookingEnergy: number("cookingEnergy", 0),
    potCapacity: number("potCapacity", 1)
  };
}

// その夜（dayIndex: 月=0〜日=6）の睡眠リサーチかけら倍率。
// 曜日別倍率を持つイベントではそちらを優先する
function researchDreamShardMultiplier(allBonuses, dayIndex) {
  const byDay = allBonuses
    ? allBonuses.researchDreamShardsByDay
    : null;
  if (Array.isArray(byDay) && byDay[dayIndex] > 0) {
    return byDay[dayIndex];
  }
  return allBonuses ? allBonuses.researchDreamShards : 1;
}

// EXフィールドの効果を取得する（EXでない場合はnull）
function getExEffects(berryName) {
  const fieldId = fieldSettings.selectedField || "greengrass";

  if (fieldId !== "greengrassEX" && fieldId !== "cyanEX") {
    return null;
  }

  const data = getFieldData(fieldId);
  const isCyan = fieldId === "cyanEX";

  let isMain = false;
  let isFavorite = false;

  const effectiveBerries = getEffectiveFieldBerries();
  if (effectiveBerries) {
    // イベントの好物きのみ固定が優先（先頭がメイン固定）
    isMain = effectiveBerries[0] === berryName;
    isFavorite = effectiveBerries.includes(berryName);
  } else if (data.exBerryMode === "allMatch") {
    // 全一致はメインきのみ一致として扱う
    isMain = true;
    isFavorite = true;
  } else if (data.exBerryMode === "allMismatch") {
    isMain = false;
    isFavorite = false;
  } else {
    isMain = data.berries[0] === berryName;
    isFavorite = data.berries.includes(berryName);
  }

  const effects = {
    isMain,
    isFavorite,
    frequencyFactor: 1,
    skillLevelBonus: 0,
    carryBonus: 0,
    berryMultiplier: isFavorite ? 2 : 1,
    ingredientBonus: 0,
    skillChanceMultiplier: 1
  };

  if (isMain) {
    effects.frequencyFactor = isCyan ? 0.8 : 0.9;
    effects.skillLevelBonus = 1;

    if (isCyan) {
      effects.carryBonus = 5;
    }
  } else if (!isFavorite) {
    effects.frequencyFactor = isCyan ? 1.35 : 1.15;
  }

  // 週替わりのEXフィールド効果（好物きのみのポケモンのみ）
  if (isFavorite) {
    if (data.exBonus === "berry") {
      effects.berryMultiplier = 2.4;
    } else if (data.exBonus === "ingredient") {
      // 食材とくいは50%で更に+1個（期待値+1.5個）
      effects.ingredientBonus = null; // とくいで決まるため後で確定
    } else if (data.exBonus === "skill") {
      effects.skillChanceMultiplier = 1.25;
    }
  }

  effects.exBonus = data.exBonus;
  return effects;
}


// 食材スロット（名前→個数）を現在のレベルで解決する
function resolveIngredientSlots(pokemon, master) {
  const ingredientNameByKey = {};
  INGREDIENT_LIST.forEach(item => {
    ingredientNameByKey[item.key] = item.name;
  });

  const keyByName = {};
  INGREDIENT_LIST.forEach(item => {
    keyByName[item.name] = item.key;
  });

  const slots = [];
  let estimated = false;

  const pick = (savedName, candidates, fallback) => {
    const key = keyByName[String(savedName || "").trim()];
    const found = candidates.find(candidate => candidate[0] === key);

    if (found) return found;

    estimated = true;
    return fallback;
  };

  if (master.mythIngredients) {
    // 幻のポケモンは全食材から選択できる
    const candidates1 = master.mythIngredients.map(
      item => [item[0], item[1]]
    );
    const candidates2 = master.mythIngredients.map(
      item => [item[0], item[2]]
    );
    const candidates3 = master.mythIngredients.map(
      item => [item[0], item[3]]
    );

    slots.push(pick(pokemon.ingredient1, candidates1, candidates1[0]));

    if (pokemon.level >= 30) {
      slots.push(pick(pokemon.ingredient2, candidates2, candidates2[0]));
    }

    if (pokemon.level >= 60) {
      slots.push(pick(pokemon.ingredient3, candidates3, candidates3[0]));
    }
  } else {
    slots.push([master.ing1[0], master.ing1[1]]);

    if (pokemon.level >= 30) {
      const candidates = [[master.ing1[0], master.ing1[2]]];

      if (master.ing2) {
        candidates.push([master.ing2[0], master.ing2[1]]);
      }

      slots.push(pick(
        pokemon.ingredient2,
        candidates,
        candidates[candidates.length - 1]
      ));
    }

    if (pokemon.level >= 60) {
      const candidates = [[master.ing1[0], master.ing1[3]]];

      if (master.ing2) {
        candidates.push([master.ing2[0], master.ing2[2]]);
      }

      if (master.ing3) {
        candidates.push([master.ing3[0], master.ing3[1]]);
      }

      slots.push(pick(
        pokemon.ingredient3,
        candidates,
        candidates[candidates.length - 1]
      ));
    }
  }

  return {
    estimated,
    slots: slots.map(([key, count]) => ({
      key,
      name: ingredientNameByKey[key] || key,
      count
    }))
  };
}

// ポケモン1匹の単体評価（期待値/日）を計算する
// 種族データが無い場合はnullを返す
// 単体評価のキャッシュ（設定・個体・チーム文脈が同じなら再利用）。
// ローテーション計算で同じ評価を何度も行うため高速化する
const evaluatePokemonCache = new Map();

function evaluatePokemon(pokemon, teamContext) {
  const roundedContext = teamContext
    ? {
        helpingBonusTotal: teamContext.helpingBonusTotal,
        genkiRecoveryBonus: Boolean(
          teamContext.genkiRecoveryBonus
        ),
        plusMinusPartner: Boolean(
          teamContext.plusMinusPartner
        ),
        healerCount: Math.round(
          (Number(teamContext.healerCount) || 0) * 10
        ) / 10,
        healerAmount: Math.round(
          (Number(teamContext.healerAmount) || 0) * 10
        ) / 10
      }
    : null;
  const cacheKey = JSON.stringify([
    pokemon,
    roundedContext,
    basicSettings,
    fieldSettings,
    eventSettings,
    sleepSettings
  ]);
  if (evaluatePokemonCache.has(cacheKey)) {
    return evaluatePokemonCache.get(cacheKey);
  }
  const result = evaluatePokemonUncached(
    pokemon,
    roundedContext
  );
  if (evaluatePokemonCache.size > 5000) {
    evaluatePokemonCache.clear();
  }
  evaluatePokemonCache.set(cacheKey, result);
  return result;
}

function evaluatePokemonUncached(pokemon, teamContext) {
  const master = POKEMON_MASTER_BY_NAME.get(
    normalizePokemonName(pokemon.name)
  );

  if (!master || !master.frequency) return null;

  const warnings = [];

  // せいかく（まっしろミント使用時は無補正）
  let nature = {};

  if (!pokemon.whiteMint && pokemon.nature) {
    if (NATURE_EFFECTS[pokemon.nature]) {
      nature = NATURE_EFFECTS[pokemon.nature];
    } else {
      warnings.push(`せいかく「${pokemon.nature}」は未対応のため無補正で計算`);
    }
  }

  // 解放済みサブスキルの合計
  const subskillTotals = {
    berryCount: 0,
    helpingBonus: 0,
    helpingSpeed: 0,
    ingredientFinder: 0,
    skillTrigger: 0,
    skillLevelUp: 0,
    inventory: 0
  };

  const subskillSlots = [
    [10, pokemon.subskill10],
    [25, pokemon.subskill25],
    [50, pokemon.subskill50],
    [70, pokemon.subskill70],
    [80, pokemon.subskill80]
  ];

  subskillSlots.forEach(([unlockLevel, subskillName]) => {
    if (pokemon.level < unlockLevel || !subskillName) return;

    const effect = SUBSKILL_EFFECTS[subskillName];

    if (!effect) {
      warnings.push(`サブスキル「${subskillName}」は未対応のため無補正で計算`);
      return;
    }

    Object.keys(subskillTotals).forEach(key => {
      subskillTotals[key] += effect[key] || 0;
    });
  });

  const eventBonuses = getEventTargetBonuses(master);

  // おやすみリボン（一緒に眠った時間による速度補正）
  let ribbonFactor = 1;
  const sleepHours = Number(pokemon.sleepTime) || 0;
  const ribbonTier =
    sleepHours >= 2000 ? 4 :
    sleepHours >= 1000 ? 3 :
    sleepHours >= 500 ? 2 :
    sleepHours >= 200 ? 1 : 0;

  if (master.evolutionLeft === 2) {
    if (ribbonTier >= 4) ribbonFactor = 0.75;
    else if (ribbonTier >= 2) ribbonFactor = 0.89;
  } else if (master.evolutionLeft === 1) {
    if (ribbonTier >= 4) ribbonFactor = 0.88;
    else if (ribbonTier >= 2) ribbonFactor = 0.95;
  }

  // 基準おてつだい時間（げんき補正前）
  // 単体評価ではおてつだいボーナスは自分にのみ適用する。
  // チーム計算では編成全体のおてつだいボーナス数を適用する
  const helpingBonusCount = teamContext
    ? teamContext.helpingBonusTotal
    : subskillTotals.helpingBonus;
  const speedFactor = Math.min(
    subskillTotals.helpingSpeed * 0.07 +
      helpingBonusCount * 0.05,
    0.35
  );

  let frequency = master.frequency * (
    Math.floor(
      ((501 - pokemon.level) / 500) *
      (nature.speed || 1) *
      ribbonFactor *
      (1 - speedFactor) * 10000
    ) / 10000
  );

  const goodCampTicket = Boolean(basicSettings.goodCampTicket);

  if (goodCampTicket) {
    frequency /= 1.2;
  }

  // 食材確率ときのみ確率
  const ingredientRate = Math.min(
    master.ingredientRate / 100 *
    (nature.ingredient || 1) *
    (1 + subskillTotals.ingredientFinder * 0.18),
    1
  );
  const berryRate = 1 - ingredientRate;

  // きのみ
  const berry = BERRY_BY_TYPE[master.type];
  const berryCountBase =
    (master.specialty === "berry" ||
     master.specialty === "allround" ? 2 : 1) +
    subskillTotals.berryCount;
  const berryCount =
    berryCountBase +
    (eventBonuses ? eventBonuses.berry : 0);

  const fieldId = fieldSettings.selectedField || "greengrass";
  const fieldBonus = Number(getFieldData(fieldId).bonus) || 0;

  // EXフィールド効果
  const exEffects = getExEffects(berry.name);

  if (exEffects) {
    frequency *= exEffects.frequencyFactor;

    if (exEffects.ingredientBonus === null) {
      exEffects.ingredientBonus =
        master.specialty === "ingredient" ? 1.5 : 1;
    }
  }

  const favorite = exEffects
    ? exEffects.isFavorite
    : isFavoriteBerry(berry.name);
  const berryMultiplier = exEffects
    ? exEffects.berryMultiplier
    : (favorite ? 2 : 1);

  const berryEnergyEach = Math.ceil(
    Math.ceil(
      Math.max(
        berry.baseEnergy + pokemon.level - 1,
        Math.round(berry.baseEnergy * 1.025 ** (pokemon.level - 1))
      ) * (1 + fieldBonus / 100)
    ) * berryMultiplier
  );

  // 食材（スロットは均等に選ばれる前提）
  const resolved = resolveIngredientSlots(pokemon, master);

  if (resolved.estimated) {
    warnings.push("食材構成が種族データと一致しないため、既定の構成で推定");
  }

  const ingredientBonusCount =
    (eventBonuses ? eventBonuses.ingredient : 0) +
    (exEffects ? exEffects.ingredientBonus : 0);

  // メインスキル（天井補正込みの発動率）
  const baseSkillRate =
    master.skillRate / 100 *
    (nature.skill || 1) *
    (1 + subskillTotals.skillTrigger * 0.18) *
    (eventBonuses ? eventBonuses.skillChance : 1) *
    (exEffects ? exEffects.skillChanceMultiplier : 1);

  const pityCount =
    master.specialty === "skill" || master.specialty === "allround"
      ? Math.ceil(142000 / master.frequency)
      : 78;

  const skillRate = baseSkillRate > 0
    ? baseSkillRate /
      (1 - (1 - baseSkillRate) ** (pityCount + 1))
    : 0;

  const effect = MAIN_SKILL_EFFECTS[master.mainSkill] ||
    { kind: "other", values: [] };

  const effectiveSkillLevel = Math.max(
    1,
    Math.min(
      effect.values.length || 1,
      // ボックスのスキルレベルはサブスキル「スキルレベルアップ」分を
      // 含む表示値（nitoyon形式CSV・ゲーム内表示とも）。
      // 根拠: nitoyon/pokesleep-tool PokemonIv.ts はサブスキル変更時に
      // skillLevel 自体を増減させ、PokemonStrength.getSkillLevel() は
      // イベント/EX分のみ加算する（2026-12-19確認）
      (Number(pokemon.skillLevel) || 1) +
      (eventBonuses ? eventBonuses.skillLevel : 0) +
      (exEffects ? exEffects.skillLevelBonus : 0)
    )
  );

  const allBonuses = getEventAllBonuses();

  // イベント全体ボーナスによるスキル効果量の倍率
  let skillValueMultiplier = 1;

  if (effect.kind === "shards") {
    skillValueMultiplier *= allBonuses.dreamShards;
  }

  if (effect.kind === "ingredient") {
    skillValueMultiplier *= allBonuses.skillIngredient;

    if (master.mainSkill.startsWith("Ingredient Magnet")) {
      skillValueMultiplier *= allBonuses.ingredientGet;
    }

    if (master.mainSkill.startsWith("Ingredient Draw")) {
      skillValueMultiplier *= allBonuses.ingredientSelect;
    }
  }

  const skillValue =
    (effect.values[effectiveSkillLevel - 1] || 0) *
    skillValueMultiplier;
  let skillSubValue = effect.subValues
    ? effect.subValues[effectiveSkillLevel - 1] || 0
    : 0;

  // プラス／マイナスの追加効果量（条件成立時のみ発動）。
  // 単体評価では条件なし（追加効果は数えない）として表示する
  const isPlusMinus =
    master.mainSkill === "Ingredient Magnet S (Plus)" ||
    master.mainSkill === "Cooking Power-Up S (Minus)";
  const plusMinusPartnerActive = Boolean(
    isPlusMinus &&
      teamContext &&
      teamContext.plusMinusPartner
  );
  const firstIngredientKey =
    resolved.slots.length > 0 ? resolved.slots[0].key : null;
  if (master.mainSkill === "Ingredient Magnet S (Plus)") {
    // 追加食材数は1枠目の食材の基礎エナジーで異なる
    // （モーモーミルク／めざましコーヒーの2種のみ実在）
    const plusExtraTable =
      firstIngredientKey === "milk"
        ? [6, 7, 9, 10, 12, 13, 14]
        : [6, 7, 8, 9, 10, 11, 12];
    skillSubValue =
      (plusExtraTable[effectiveSkillLevel - 1] || 0) *
      skillValueMultiplier;
  } else if (
    master.mainSkill === "Cooking Power-Up S (Minus)"
  ) {
    skillSubValue =
      [8, 10, 13, 17, 23, 30, 35][effectiveSkillLevel - 1] || 0;
  }

  // 自分のスキルによるげんき回復量（1回あたり、自分への期待値）
  let ownGenkiPerActivation = 0;

  if (effect.kind === "genkiAll") {
    ownGenkiPerActivation = skillValue;
  } else if (
    master.mainSkill === "Charge Energy S" ||
    master.mainSkill === "Charge Energy S (Moonlight)" ||
    master.mainSkill === "Energizing Cheer S (Nuzzle)"
  ) {
    ownGenkiPerActivation = skillValue;
  } else if (effect.kind === "genki") {
    // げんきエールはランダムな1匹が対象のため、自分に当たる分だけ数える
    ownGenkiPerActivation = skillValue / 5;
  }
  if (
    master.mainSkill === "Cooking Power-Up S (Minus)" &&
    plusMinusPartnerActive
  ) {
    // マイナスの追加げんき回復はランダムな1匹が対象のため
    // 自分に当たる分（1/5）だけ数える
    ownGenkiPerActivation = skillSubValue / 5;
  }

  // 最大所持数（サブスキル・イベント・いいキャンプチケット）
  const ribbonCarryLimit = [0, 1, 3, 6, 8][ribbonTier] || 0;
  const carryLimit = Math.ceil(
    (master.carryLimit +
      5 * Math.max(0, master.evolutionCount || 0) +
      ribbonCarryLimit +
      subskillTotals.inventory +
      (eventBonuses ? eventBonuses.inventoryAdd : 0) +
      allBonuses.inventory +
      (exEffects ? exEffects.carryBonus : 0)) *
    (eventBonuses ? eventBonuses.inventoryMultiplier : 1) *
    (goodCampTicket ? 1.2 : 1)
  );

  // 1回のおてつだいで増える所持数の期待値
  const averageIngredientCount =
    resolved.slots.reduce(
      (sum, slot) => sum + slot.count + ingredientBonusCount,
      0
    ) / resolved.slots.length;

  const itemsPerHelp =
    berryRate * berryCount +
    ingredientRate * averageIngredientCount;

  // げんき回復ボーナス持ちは起床時げんきの上限が105になる
  const countUnlockedSubskill = name =>
    subskillSlots.filter(
      ([unlockLevel, subskillName]) =>
        pokemon.level >= unlockLevel && subskillName === name
    ).length;
  // ゆめのかけらボーナス：リサーチのかけら+6%/個（重複可）
  // リサーチEXPボーナス：リサーチEXP+9%/個（重複可）
  // 出典: ゲームエイト「サブスキル一覧」2026-12-19確認
  const dreamShardBonusCount =
    countUnlockedSubskill("ゆめのかけらボーナス");
  const researchExpBonusCount =
    countUnlockedSubskill("リサーチEXPボーナス");
  const hasRecoveryBonus = subskillSlots.some(
    ([unlockLevel, subskillName]) =>
      pokemon.level >= unlockLevel &&
      subskillName === "げんき回復ボーナス"
  );

  // 自分のスキル発動回数とげんき推移は互いに影響するため繰り返して収束させる
  let simulation = null;
  let skillActivationsPerDay = 0;

  for (let iteration = 0; iteration < 3; iteration++) {
    simulation = simulateHelpsPerDay({
      frequency,
      energyRecoveryFactor: nature.energy || 1,
      itemsPerHelp,
      carryLimit,
      ownGenkiPerDay:
        skillActivationsPerDay *
        ownGenkiPerActivation *
        (nature.energy || 1),
      wakeMax:
        hasRecoveryBonus ||
        (teamContext && teamContext.genkiRecoveryBonus)
          ? 105
          : 100,
      cookingEnergyBonus: allBonuses.cookingEnergy,
      healerCount: teamContext ? teamContext.healerCount : undefined,
      healerAmount: teamContext ? teamContext.healerAmount : undefined
    });

    // いつのまに育成開始直後4回分はスキル抽選が行われる
    skillActivationsPerDay =
      (simulation.normalHelpsPerDay +
        (simulation.snackingLotteryHelpsPerDay || 0)) *
      skillRate;
  }

  const helpsPerDay = simulation.helpsPerDay;
  const normalHelpsPerDay = simulation.normalHelpsPerDay;
  const snackingHelpsPerDay = simulation.snackingHelpsPerDay;

  // きのみエナジー（いつのまに育成分はきのみのみ）
  const berryEnergyPerDay =
    (normalHelpsPerDay * berryRate * berryCount +
      snackingHelpsPerDay * berryCountBase) *
    berryEnergyEach;

  const ingredientsPerDay = {};
  let ingredientEnergyPerDay = 0;

  resolved.slots.forEach(slot => {
    const perDay =
      normalHelpsPerDay * ingredientRate / resolved.slots.length *
      (slot.count + ingredientBonusCount);

    ingredientsPerDay[slot.name] =
      (ingredientsPerDay[slot.name] || 0) + perDay;

    const ingredient = INGREDIENT_LIST.find(
      item => item.key === slot.key
    );

    if (ingredient) {
      ingredientEnergyPerDay += perDay * ingredient.baseEnergy;
    }
  });


  // スキルによる直接エナジー（換算できるものだけ）
  let skillEnergyPerDay = 0;

  if (effect.kind === "energy") {
    skillEnergyPerDay =
      skillActivationsPerDay *
      Math.ceil(skillValue * (1 + fieldBonus / 100));
  } else if (effect.kind === "berryBurst") {
    // 自分＋チームメンバー分のきのみを自分のきのみ単価で換算
    skillEnergyPerDay =
      skillActivationsPerDay *
      (skillValue + skillSubValue * 4) *
      berryEnergyEach *
      allBonuses.berryBurst;
  }

  return {
    master,
    warnings,
    frequency,
    helpsPerDay,
    berryName: berry.name,
    berryCount,
    berryEnergyEach,
    favoriteBerry: favorite,
    berryEnergyPerDay,
    ingredientRate,
    ingredientsPerDay,
    ingredientEnergyPerDay,
    skillRate,
    skillActivationsPerDay,
    effectiveSkillLevel,
    skillKind: effect.kind,
    skillValuePerActivation: skillValue,
    skillEnergyPerDay,
    directEnergyPerDay: berryEnergyPerDay + skillEnergyPerDay,
    carryLimit,
    itemsPerHelp,
    normalHelpsPerDay,
    snackingHelpsPerDay,
    snackingLotteryHelpsPerDay:
      simulation.snackingLotteryHelpsPerDay || 0,
    wakeGenki: simulation.wakeGenki,
    goodCampTicket,
    // 常にいつのまに育成だった場合のきのみエナジー/日
    alwaysSnackingEnergyPerDay:
      helpsPerDay * berryCountBase * berryEnergyEach,
    // 現在の前提でいつのまに育成になっている分のきのみエナジー/日
    snackingEnergyPerDay:
      snackingHelpsPerDay * berryCountBase * berryEnergyEach,
    isBerrySpecialty: master.specialty === "berry",
    // おてつだいブーストの種類ボーナス判定・ストック上限用
    type: master.type,
    speciesName: master.name,
    specialty: master.specialty,
    helpingBonus: subskillTotals.helpingBonus,
    // 確率試行（モンテカルロ）用パラメータ
    mainSkill: master.mainSkill,
    baseSkillRate,
    pityCount,
    berryCountBase,
    ingredientBonusCount,
    ingredientSlots: resolved.slots,
    energyRecoveryFactor: nature.energy || 1,
    hasRecoveryBonus,
    dreamShardBonusCount,
    researchExpBonusCount,
    skillSubValue,
    isPlusMinus,
    plusMinusPartnerActive,
    firstIngredientKey,
    exEffects: exEffects
      ? {
          isMain: exEffects.isMain,
          isFavorite: exEffects.isFavorite,
          exBonus: exEffects.exBonus
        }
      : null
  };
}



/* =========================================
   52.5 週間シミュレーション（最小版）
   手動で選んだ5匹を1週間固定で回し、
   きのみ＋料理＋スキルの合計エナジーを期待値で計算する
========================================= */

// レシピレベルボーナス（%）。出典: ポケモンスリープ攻略・検証Wiki「料理」
// （2026-12-17確認、Lv70で258%）
const RECIPE_LEVEL_BONUS = [
  0, 2, 4, 6, 8, 9, 11, 13, 16, 18,
  19, 21, 23, 24, 26, 28, 30, 31, 33, 35,
  37, 40, 42, 45, 47, 50, 52, 55, 58, 61,
  64, 67, 70, 74, 77, 81, 84, 88, 92, 96,
  100, 104, 108, 113, 117, 122, 127, 132, 137, 142,
  148, 153, 159, 165, 171, 177, 183, 190, 197, 203,
  209, 215, 221, 227, 234, 239, 243, 248, 252, 258
];

// INGREDIENT_LISTは後方で定義されるため、初回使用時に構築する
let ingredientKeyByNameCache = null;
function ingredientKeyByName(name) {
  if (!ingredientKeyByNameCache) {
    ingredientKeyByNameCache = new Map(
      INGREDIENT_LIST.map(item => [item.name, item.key])
    );
  }
  return ingredientKeyByNameCache.get(name);
}

// チーム文脈（おてつだいボーナス・げんき回復ボーナス・他個体のヒーラー）を
// 反映して5匹を評価する。ヒーラーの発動回数は互いに影響するため繰り返す
function evaluateTeam(teamIndices) {
  let evaluations = teamIndices.map(index =>
    evaluatePokemon(pokemonBox[index])
  );

  for (let iteration = 0; iteration < 2; iteration++) {
    const helpingBonusTotal = evaluations.reduce(
      (sum, ev) => sum + (ev ? ev.helpingBonus : 0),
      0
    );
    const genkiRecoveryBonus = evaluations.some(
      ev => ev && ev.hasRecoveryBonus
    );

    evaluations = teamIndices.map((index, position) => {
      // 自分以外のヒーラーによる回復（げんきオールは全員、
      // げんきエールはランダム対象のため1/5を期待値とする）
      let healerCount = 0;
      let healerTotal = 0;

      evaluations.forEach((ev, otherPosition) => {
        if (!ev || otherPosition === position) return;

        if (
          ev.mainSkill === "Cooking Power-Up S (Minus)" &&
          evaluations.some(
            (other, otherPos) =>
              other &&
              otherPos !== otherPosition &&
              other.isPlusMinus
          )
        ) {
          // マイナスの追加げんき回復（ランダム1匹対象のため
          // 各メンバーへの期待値は1/5）
          healerCount += ev.skillActivationsPerDay;
          healerTotal +=
            ev.skillActivationsPerDay *
            ev.skillSubValue / 5;
        }
        if (ev.skillKind === "genkiAll") {
          healerCount += ev.skillActivationsPerDay;
          healerTotal +=
            ev.skillActivationsPerDay * ev.skillValuePerActivation;
        } else if (ev.skillKind === "genki") {
          healerCount += ev.skillActivationsPerDay;
          healerTotal +=
            ev.skillActivationsPerDay *
            ev.skillValuePerActivation / 5;
        }
      });

      return evaluatePokemon(pokemonBox[index], {
        helpingBonusTotal,
        genkiRecoveryBonus,
        plusMinusPartner: evaluations.some(
          (ev, otherPosition) =>
            ev &&
            otherPosition !== position &&
            ev.isPlusMinus
        ),
        healerCount,
        healerAmount: healerCount > 0 ? healerTotal / healerCount : 0
      });
    });
  }

  return evaluations;
}

// 時刻文字列を分に変換する
function clockToMinutes(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value || "");
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function minutesToClock(minutes) {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour = String(Math.floor(normalized / 60)).padStart(2, "0");
  const minute = String(normalized % 60).padStart(2, "0");
  return `${hour}:${minute}`;
}

// 食事時刻を起きている時間帯へ寄せる。
// 起床より前の朝食時刻（例：朝食6:30・起床7:00）を翌日扱いに
// すると食事自体が消えてしまうため、その場合は起床時に作る。
// 就寝より後の食事時刻は就寝前に作る。深夜0時台の食事で
// 就寝が深夜1時等なら、翌日分として起きている間に収まる
function normalizeMealPoint(minutes, wake, bedtime) {
  if (minutes === null || minutes === undefined) return null;
  let point = minutes;
  if (point < wake && point + 1440 <= bedtime) {
    point += 1440;
  }
  return Math.min(bedtime, Math.max(wake, point));
}

// 1日の編成変更可能タイミングを求める。
// 緩め：起床時・朝食後・昼食後・夕食後・就寝前の5回。
// 最高効率：タップ頻度の間隔ごと＋食事時間（起きている間のみ）
function getSwapSchedule(dayIndex = 0) {
  const dayKeys = [
    "Monday", "Tuesday", "Wednesday", "Thursday",
    "Friday", "Saturday", "Sunday"
  ];
  const dayKey = dayKeys[dayIndex] || "Monday";
  // 編成変更の基準は実際の起床・就寝時刻。
  // GO Plus+の計測開始・終了時刻は睡眠スコア計算用で、ここでは使わない
  const wake = clockToMinutes(
    sleepSettings[`sleep${dayKey}WakeTime`]
  ) ?? 450;
  const bedtimeRaw = clockToMinutes(
    sleepSettings[`sleep${dayKey}Bedtime`]
  ) ?? 1380;
  const bedtime = bedtimeRaw <= wake ? bedtimeRaw + 1440 : bedtimeRaw;
  const mealTimes = getMealTimesForDay(dayIndex);
  const meals = [
    ["朝食後", mealTimes.breakfast],
    ["昼食後", mealTimes.lunch],
    ["夕食後", mealTimes.dinner]
  ]
    .map(([label, value]) => ({ label, minutes: clockToMinutes(value) }))
    .filter(item => item.minutes !== null)
    .map(item => ({
      label: item.label,
      minutes: normalizeMealPoint(item.minutes, wake, bedtime)
    }))
    // 起床時・就寝前に寄せた食事は、その時刻の編成決定と
    // 重なるため食事後の決定ポイントとしては追加しない
    .filter(item => item.minutes > wake && item.minutes < bedtime)
    .sort((a, b) => a.minutes - b.minutes);

  if (basicSettings.playStyle === "relaxed") {
    return [
      { label: "起床時", minutes: wake },
      ...meals,
      { label: "就寝前", minutes: bedtime }
    ];
  }

  const interval = getTapIntervals()[dayIndex] || 30;
  const points = new Map();
  points.set(wake, { label: "起床時", minutes: wake });
  for (let t = wake + interval; t < bedtime; t += interval) {
    points.set(t, { label: "タップ時", minutes: t });
  }
  meals.forEach(item => points.set(item.minutes, item));
  points.set(bedtime, { label: "就寝前", minutes: bedtime });
  return [...points.values()].sort((a, b) => a.minutes - b.minutes);
}

// 1食分の料理を選んで作る。作るのは候補に登録した料理だけで、
// 候補が作れない場合は料理せず食材を貯める。
// 鍋の残り容量（隙間）は、今週の料理カテゴリで候補登録した
// 料理では使用しない食材のうち、おいしいシッポ以外を
// 基礎エナジーが高い順に埋める（2026-12-20 ユーザー指定）。
// 候補料理で使う食材は隙間埋めに使わず温存する。
// おいしいシッポは月曜朝食と、日曜で大成功確率80%以上の
// 食事でのみ隙間埋めに使う。基礎エナジーが全食材で最も
// 高い（342）ため、使える食事ではエナジー順で先頭になる。
// options: { dayIndex, mealIndexToday, tastyChancePercent }
function cookOneMeal(
  stock,
  potCapacity,
  tastyMultiplier,
  fieldBonus,
  options = {}
) {
  const category = getEffectiveCookingCategory();
  const categoryKeys =
    category === "any"
      ? ["curry", "salad", "dessert"]
      : [category];
  const candidates = categoryKeys.flatMap(key =>
    ((cookingSettings.recipes &&
      cookingSettings.recipes[key]) || []).map(candidate => ({
      ...candidate,
      category: key
    }))
  );
  const allBonuses = getEventAllBonuses();
  const energyFactor =
    (1 + fieldBonus / 100) * allBonuses.cooking * tastyMultiplier;

  // 候補登録した料理で使用する食材の集合。これらは隙間埋めに
  // 使わず温存する（カテゴリ「なんでも」の場合は3カテゴリ分の
  // 候補料理すべてが対象）
  const candidateIngredientKeys = new Set();
  candidates.forEach(candidate => {
    const recipe = (
      RECIPE_DATA[candidate.category || category] || []
    ).find(item => item.name === candidate.name);
    if (!recipe) return;
    Object.keys(recipe.ingredients).forEach(key => {
      candidateIngredientKeys.add(key);
    });
  });

  // おいしいシッポを隙間埋めに使えるのは月曜朝食と、
  // 日曜で大成功確率80%以上の食事だけ（2026-12-20指定）。
  // 候補料理の必要食材として使う分は通常の料理消費であり、
  // ここでの制限は隙間埋め分のみに掛かる
  const allowTailFiller =
    (options.dayIndex === 0 && options.mealIndexToday === 0) ||
    (options.dayIndex === 6 &&
      (options.tastyChancePercent || 0) >= 80);

  function fillExtra(remainingStock, slots) {
    let energy = 0;
    const used = {};
    let left = slots;

    // 隙間は、候補料理では使用しない食材のうち
    // おいしいシッポ以外を基礎エナジーが高い順に埋める。
    // シッポは使える食事でのみ対象に含め、基礎エナジーが
    // 最も高いため自然に先頭になる。対象食材で埋め切れない
    // 分は空けたままにし、候補料理の食材では埋めない
    const ordered = INGREDIENT_LIST.filter(item => {
      if (item.key === "tail") return allowTailFiller;
      return !candidateIngredientKeys.has(item.key);
    }).sort((a, b) => b.baseEnergy - a.baseEnergy);

    for (const item of ordered) {
      if (left <= 0) break;
      const available = Math.max(
        0,
        remainingStock[item.key] || 0
      );
      const take = Math.min(available, left);
      if (take > 0) {
        used[item.key] = take;
        energy += take * item.baseEnergy;
        left -= take;
      }
    }

    return { energy, used };
  }

  let best = null;

  candidates.forEach(candidate => {
    const recipe = (
      RECIPE_DATA[candidate.category || category] || []
    ).find(item => item.name === candidate.name);
    if (!recipe) return;

    const needs = recipe.ingredients;
    const totalNeeds = Object.values(needs)
      .reduce((sum, count) => sum + count, 0);

    if (totalNeeds > potCapacity) return;

    const feasible = Object.entries(needs).every(
      ([key, count]) => (stock[key] || 0) >= count
    );
    if (!feasible) return;

    const remaining = { ...stock };
    Object.entries(needs).forEach(([key, count]) => {
      remaining[key] -= count;
    });

    const extra = fillExtra(
      remaining,
      potCapacity - totalNeeds
    );
    const levelBonus =
      RECIPE_LEVEL_BONUS[
        Math.min(70, Math.max(1, candidate.level || 1)) - 1
      ] || 0;
    const energy =
      (recipe.initialEnergy * (1 + levelBonus / 100) +
        extra.energy) *
      energyFactor;

    if (!best || energy > best.energy) {
      best = {
        name: recipe.name,
        energy,
        used: { ...needs },
        extraUsed: extra.used,
        totalIngredients:
          totalNeeds +
          Object.values(extra.used).reduce(
            (sum, count) => sum + count,
            0
          )
      };
    }
  });

  // 候補料理が作れない場合は料理せず、食材を貯める
  if (!best) return null;

  [best.used, best.extraUsed].forEach(used => {
    Object.entries(used).forEach(([key, count]) => {
      stock[key] = Math.max(0, (stock[key] || 0) - count);
    });
  });

  return best;
}


/* =========================================
   53. ポケモン一覧の表示
========================================= */

// ボックスの検索・絞り込み・並び替え設定
const BOX_VIEW_STORAGE_KEY = "pokemonSleepBoxViewSettings";
let boxViewSettings = {
  search: "", filter: "all", ingredientFilter: "all", sort: "registered"
};

function loadBoxViewSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(BOX_VIEW_STORAGE_KEY) || "null"
    );

    if (saved && typeof saved === "object") {
      boxViewSettings = {
        search: String(saved.search || ""),
        filter: String(saved.filter || "all"),
        ingredientFilter: String(saved.ingredientFilter || "all"),
        sort: String(saved.sort || "registered")
      };
    }
  } catch (error) {
    boxViewSettings = {
      search: "", filter: "all", ingredientFilter: "all", sort: "registered"
    };
  }
}

function saveBoxViewSettings() {
  try {
    localStorage.setItem(
      BOX_VIEW_STORAGE_KEY,
      JSON.stringify(boxViewSettings)
    );
  } catch (error) {
    // 保存できなくても表示は続ける
  }
}

function setupBoxControls() {
  loadBoxViewSettings();

  const search = document.getElementById("pokemonSearch");
  const filter = document.getElementById("pokemonFilter");
  const sort = document.getElementById("pokemonSort");

  if (search) {
    search.value = boxViewSettings.search;
    search.addEventListener("input", () => {
      boxViewSettings.search = search.value;
      saveBoxViewSettings();
      renderPokemonList();
    });
  }

  if (filter) {
    filter.value = boxViewSettings.filter;
    if (!filter.value) filter.value = "all";
    boxViewSettings.filter = filter.value;
    filter.addEventListener("change", () => {
      boxViewSettings.filter = filter.value;
      saveBoxViewSettings();
      renderPokemonList();
    });
  }

  const ingredientFilter =
    document.getElementById("pokemonIngredientFilter");

  if (ingredientFilter) {
    INGREDIENT_LIST.forEach(item => {
      const option = document.createElement("option");
      option.value = item.name;
      option.textContent = item.name;
      ingredientFilter.appendChild(option);
    });

    ingredientFilter.value = boxViewSettings.ingredientFilter;
    if (!ingredientFilter.value) ingredientFilter.value = "all";
    boxViewSettings.ingredientFilter = ingredientFilter.value;
    ingredientFilter.addEventListener("change", () => {
      boxViewSettings.ingredientFilter = ingredientFilter.value;
      saveBoxViewSettings();
      renderPokemonList();
    });
  }

  if (sort) {
    sort.value = boxViewSettings.sort;
    if (!sort.value) sort.value = "registered";
    boxViewSettings.sort = sort.value;
    sort.addEventListener("change", () => {
      boxViewSettings.sort = sort.value;
      saveBoxViewSettings();
      renderPokemonList();
    });
  }
}

// 検索語に一致するか（ニックネーム・種族名・タイプ・スキル・食材・せいかく・サブスキル）
function matchesBoxSearch(pokemon, evaluation, keyword) {
  if (!keyword) return true;

  const master = evaluation ? evaluation.master : null;
  const haystack = [
    pokemon.nickname,
    pokemon.name,
    master ? master.type : "",
    pokemon.mainSkill,
    pokemon.ingredient1,
    pokemon.ingredient2,
    pokemon.ingredient3,
    pokemon.nature,
    pokemon.subskill10,
    pokemon.subskill25,
    pokemon.subskill50,
    pokemon.subskill70,
    pokemon.subskill80
  ].join(" ").toLowerCase();

  return keyword
    .toLowerCase()
    .split(/[\s&＆]+/)
    .filter(Boolean)
    .every(word => haystack.includes(word));
}

function matchesBoxFilter(pokemon, evaluation, filter) {
  if (filter === "all") return true;
  if (filter === "favorite") return Boolean(pokemon.favorite);
  if (filter === "shiny") return Boolean(pokemon.shiny);
  return Boolean(
    evaluation && evaluation.master.specialty === filter
  );
}

function matchesBoxIngredientFilter(pokemon, ingredientFilter) {
  if (!ingredientFilter || ingredientFilter === "all") return true;
  return [
    pokemon.ingredient1,
    pokemon.ingredient2,
    pokemon.ingredient3
  ].includes(ingredientFilter);
}

function sortBoxEntries(entries, sort) {
  const value = entry => {
    const ev = entry.evaluation;
    switch (sort) {
      case "energy":
        return ev ? ev.directEnergyPerDay : -1;
      case "snacking":
        return ev ? ev.alwaysSnackingEnergyPerDay : -1;
      case "ingredients":
        return ev
          ? Object.values(ev.ingredientsPerDay)
              .reduce((sum, count) => sum + count, 0)
          : -1;
      case "skill":
        return ev ? ev.skillActivationsPerDay : -1;
      case "level":
        return Number(entry.pokemon.level) || 0;
      default:
        return 0;
    }
  };

  if (sort === "name") {
    entries.sort((a, b) =>
      String(a.pokemon.nickname || a.pokemon.name)
        .localeCompare(
          String(b.pokemon.nickname || b.pokemon.name),
          "ja"
        ) || a.index - b.index
    );
  } else if (sort !== "registered") {
    entries.sort((a, b) =>
      value(b) - value(a) || a.index - b.index
    );
  }

  return entries;
}


function renderPokemonList() {
  const pokemonList = document.getElementById("pokemonList");
  const pokemonCount = document.getElementById("pokemonCount");

  if (!pokemonList || !pokemonCount) return;

  pokemonList.replaceChildren();

  if (pokemonBox.length === 0) {
    pokemonCount.textContent = "登録数：0匹";
    const message = document.createElement("p");
    message.className = "note";
    message.textContent = "まだポケモンが登録されていません。";
    pokemonList.appendChild(message);
    return;
  }

  const entries = pokemonBox
    .map((pokemon, index) => ({
      pokemon,
      index,
      evaluation: evaluatePokemon(pokemon)
    }))
    .filter(entry =>
      matchesBoxSearch(
        entry.pokemon,
        entry.evaluation,
        boxViewSettings.search.trim()
      ) &&
      matchesBoxFilter(
        entry.pokemon,
        entry.evaluation,
        boxViewSettings.filter
      ) &&
      matchesBoxIngredientFilter(
        entry.pokemon,
        boxViewSettings.ingredientFilter
      )
    );

  sortBoxEntries(entries, boxViewSettings.sort);

  pokemonCount.textContent =
    entries.length === pokemonBox.length
      ? `登録数：${pokemonBox.length}匹`
      : `表示：${entries.length}匹 / 登録数：${pokemonBox.length}匹`;

  if (entries.length === 0) {
    const message = document.createElement("p");
    message.className = "note";
    message.textContent =
      "条件に合うポケモンがいません。検索・絞り込みを変更してください。";
    pokemonList.appendChild(message);
    return;
  }

  entries.forEach(({ pokemon, index, evaluation }) => {

    const article = document.createElement("article");
    article.className = "pokemon-card";

    // 詳細ボタン（…）
    const detailButton = document.createElement("button");
    detailButton.type = "button";
    detailButton.className = "pokemon-detail-button";
    detailButton.textContent = "…";
    detailButton.setAttribute(
      "aria-label",
      `${pokemon.nickname || pokemon.name}の詳細を見る`
    );

    detailButton.addEventListener("click", () => {
      openPokemonDetail(index);
    });

    // ニックネーム（無ければポケモン名）
    const title = document.createElement("h3");
    title.className = "pokemon-card-name";
    title.textContent = pokemon.nickname || pokemon.name;
    title.title = pokemon.nickname
      ? `${pokemon.nickname}（${pokemon.name}）`
      : pokemon.name;

    // レベルと食材配列（AAAなど）
    const summary = document.createElement("p");
    summary.className = "pokemon-card-summary";
    summary.textContent =
      `Lv${pokemon.level} / ${getIngredientPattern(pokemon, evaluation)}`;

    // 1日あたりの直接エナジー
    const energy = document.createElement("p");
    energy.className = "pokemon-card-energy";
    energy.textContent = evaluation
      ? `${Math.round(evaluation.directEnergyPerDay)
          .toLocaleString("ja-JP")}/日`
      : "計算不可";

    article.append(detailButton, title, summary, energy);
    pokemonList.appendChild(article);
  });
}


// 食材配列をAAA・ABBなどの記号で表す
// 未解放スロットは「-」にする（例: Lv30ならAB-）
function getIngredientPattern(pokemon, evaluation) {
  const master = evaluation
    ? evaluation.master
    : POKEMON_MASTER_BY_NAME.get(
        normalizePokemonName(pokemon.name)
      );

  // 種族データが無い場合は食材名の一致で判定する
  if (!master) {
    const names = [
      pokemon.ingredient1,
      pokemon.ingredient2,
      pokemon.ingredient3
    ];
    const letters = ["A", "B", "C"];
    const seen = new Map();
    let pattern = "";

    names.forEach((name, slotIndex) => {
      const unlockLevel = [1, 30, 60][slotIndex];

      if (pokemon.level < unlockLevel || !name) {
        pattern += "-";
        return;
      }

      if (!seen.has(name)) {
        seen.set(name, letters[seen.size] || "C");
      }

      pattern += seen.get(name);
    });

    return pattern;
  }

  const resolved = resolveIngredientSlots(pokemon, master);
  const slotKeys = resolved.slots.map(slot => slot.key);

  // 幻のポケモンは食材名の一致で判定する
  if (master.mythIngredients) {
    const letters = ["A", "B", "C"];
    const seen = new Map();
    let pattern = "";

    for (let slotIndex = 0; slotIndex < 3; slotIndex++) {
      if (slotIndex >= slotKeys.length) {
        pattern += "-";
        continue;
      }

      const key = slotKeys[slotIndex];

      if (!seen.has(key)) {
        seen.set(key, letters[seen.size] || "C");
      }

      pattern += seen.get(key);
    }

    return pattern;
  }

  const candidates = [
    master.ing1 ? master.ing1[0] : null,
    master.ing2 ? master.ing2[0] : null,
    master.ing3 ? master.ing3[0] : null
  ];
  const letters = ["A", "B", "C"];
  let pattern = "";

  for (let slotIndex = 0; slotIndex < 3; slotIndex++) {
    if (slotIndex >= slotKeys.length) {
      pattern += "-";
      continue;
    }

    const candidateIndex = candidates.indexOf(slotKeys[slotIndex]);
    pattern += candidateIndex >= 0
      ? letters[candidateIndex]
      : letters[slotIndex];
  }

  return pattern;
}


// ポケモン詳細モーダルを開く
function openPokemonDetail(index) {
  const pokemon = pokemonBox[index];
  const modal = document.getElementById("pokemonDetailModal");
  const content = document.getElementById("pokemonDetailContent");

  if (!pokemon || !modal || !content) return;

  const evaluation = evaluatePokemon(pokemon);
  content.replaceChildren();

  const addLine = (text, className) => {
    const paragraph = document.createElement("p");

    if (className) paragraph.className = className;
    paragraph.textContent = text;
    content.appendChild(paragraph);
    return paragraph;
  };

  const title = document.createElement("h3");
  title.textContent = pokemon.nickname
    ? `${pokemon.nickname}（${pokemon.name}）`
    : pokemon.name;
  content.appendChild(title);

  addLine(`レベル：${pokemon.level}`);
  addLine(
    `メインスキル：${pokemon.mainSkill || "未設定"} / ` +
    `スキルレベル：${pokemon.skillLevel ?? "未設定"}` +
    (evaluation &&
     evaluation.effectiveSkillLevel !== pokemon.skillLevel
      ? `（補正後Lv${evaluation.effectiveSkillLevel}）`
      : "")
  );
  addLine(
    `食材：${[
      pokemon.ingredient1,
      pokemon.ingredient2,
      pokemon.ingredient3
    ].filter(Boolean).join(" / ") || "未設定"}` +
    `（${getIngredientPattern(pokemon, evaluation)}）`
  );

  const detailParts = [
    `せいかく：${pokemon.nature || "未設定"}`
  ];

  if (pokemon.favorite) detailParts.push("お気に入り");
  if (pokemon.shiny) detailParts.push("色違い");
  if (pokemon.whiteMint) {
    detailParts.push("まっしろミント使用済み");
  }

  addLine(detailParts.join(" / "));

  const subskillHeading = document.createElement("p");
  subskillHeading.textContent = "サブスキル：";
  subskillHeading.style.fontWeight = "bold";
  content.appendChild(subskillHeading);

  const subskillList = document.createElement("ul");
  subskillList.style.margin = "5px 0 12px";
  subskillList.style.paddingLeft = "22px";

  [
    ["Lv10", pokemon.subskill10],
    ["Lv25", pokemon.subskill25],
    ["Lv50", pokemon.subskill50],
    ["Lv70", pokemon.subskill70],
    ["Lv80", pokemon.subskill80]
  ].forEach(([levelLabel, skillName]) => {
    const item = document.createElement("li");
    item.textContent =
      `${levelLabel}：${skillName || "未解放・未設定"}`;
    subskillList.appendChild(item);
  });

  content.appendChild(subskillList);

  // 単体評価の詳細
  const evaluationElement = document.createElement("div");
  evaluationElement.className = "pokemon-evaluation";

  const addEvaluationLine = text => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    evaluationElement.appendChild(paragraph);
  };

  if (!evaluation) {
    addEvaluationLine(
      "単体評価：種族データが未登録のため計算できません"
    );
  } else {
    const formatEnergy = value =>
      Math.round(value).toLocaleString("ja-JP");

    addEvaluationLine(
      `単体評価（期待値/日）：直接エナジー ` +
      formatEnergy(evaluation.directEnergyPerDay)
    );
    addEvaluationLine(
      `おてつだい ${evaluation.helpsPerDay.toFixed(1)}回` +
      `（通常 ${evaluation.normalHelpsPerDay.toFixed(1)}回 / ` +
      `いつのまに育成 ${evaluation.snackingHelpsPerDay.toFixed(1)}回）/ ` +
      `基準おてつだい時間 ${Math.round(evaluation.frequency)}秒`
    );
    if (evaluation.isBerrySpecialty) {
      addEvaluationLine(
        `いつのまに育成換算：常時なら ` +
        `${formatEnergy(evaluation.alwaysSnackingEnergyPerDay)}/日` +
        `（現在の前提では ${formatEnergy(evaluation.snackingEnergyPerDay)}/日分）`
      );
    }

    if (evaluation.exEffects) {
      const exLabel = evaluation.exEffects.isMain
        ? "メインきのみ"
        : evaluation.exEffects.isFavorite
          ? "サブきのみ"
          : "好物きのみ以外";
      const exBonusLabel = {
        berry: "きのみエナジー2.4倍",
        ingredient: "食材+1個",
        skill: "スキル確率1.25倍"
      }[evaluation.exEffects.exBonus] || "";

      addEvaluationLine(
        `EXフィールド：${exLabel}` +
        (evaluation.exEffects.isFavorite && exBonusLabel
          ? ` / ${exBonusLabel}`
          : "")
      );
    }

    addEvaluationLine(
      `起床時げんき ${Math.round(evaluation.wakeGenki)}` +
      (evaluation.goodCampTicket
        ? " / いいキャンプチケット適用中"
        : "")
    );
    addEvaluationLine(
      `きのみ ${evaluation.berryName}×${evaluation.berryCount}個` +
      `（1個${formatEnergy(evaluation.berryEnergyEach)}` +
      `${evaluation.favoriteBerry ? "・好物" : ""}）` +
      ` → ${formatEnergy(evaluation.berryEnergyPerDay)}`
    );

    const ingredientText = Object.entries(
      evaluation.ingredientsPerDay
    )
      .map(([name, count]) => `${name} ${count.toFixed(1)}個`)
      .join(" / ");

    addEvaluationLine(
      `食材確率 ${(evaluation.ingredientRate * 100).toFixed(1)}% / ` +
      `${ingredientText}` +
      `（基礎エナジー換算 ${formatEnergy(evaluation.ingredientEnergyPerDay)}）`
    );

    let skillText =
      `スキル発動率 ${(evaluation.skillRate * 100).toFixed(2)}% / ` +
      `${evaluation.skillActivationsPerDay.toFixed(2)}回発動`;

    const skillPerDay =
      evaluation.skillActivationsPerDay *
      evaluation.skillValuePerActivation;

    if (evaluation.skillKind === "energy" ||
        evaluation.skillKind === "berryBurst") {
      skillText +=
        ` → エナジー ${formatEnergy(evaluation.skillEnergyPerDay)}`;
    } else if (evaluation.skillKind === "ingredient") {
      skillText += ` → 食材 ${skillPerDay.toFixed(1)}個`;
    } else if (evaluation.skillKind === "genki") {
      skillText += ` → げんき回復 ${skillPerDay.toFixed(1)}`;
    } else if (evaluation.skillKind === "genkiAll") {
      skillText += ` → 全員げんき回復 ${skillPerDay.toFixed(1)}`;
    } else if (evaluation.skillKind === "shards") {
      skillText += ` → ゆめのかけら ${formatEnergy(skillPerDay)}`;
    } else if (evaluation.skillKind === "pot") {
      skillText += ` → 鍋容量 +${skillPerDay.toFixed(1)}`;
    } else if (evaluation.skillKind === "chance") {
      skillText += ` → 料理チャンス +${skillPerDay.toFixed(1)}%`;
    } else if (evaluation.skillKind === "help") {
      if (evaluation.mainSkill === "Helper Boost") {
        const maxPerMember = helperBoostHelps(
          evaluation.effectiveSkillLevel,
          5
        );
        skillText +=
          ` → チーム全員のおてつだい ` +
          `${evaluation.skillValuePerActivation.toFixed(0)}回分/匹` +
          `（同タイプ1種時。同タイプの種類数が増えると` +
          `最大${maxPerMember}回分/匹。編成に応じて計算）`;
      } else {
        skillText +=
          ` → ランダムな1匹のおてつだい ${skillPerDay.toFixed(1)}回分`;
      }
    }

    if (
      evaluation.mainSkill === "Cooking Assist S (Bulk Up)" ||
      evaluation.mainSkill ===
        "Cooking Advance S (Mystical Fire)"
    ) {
      skillText +=
        `（追加で料理の大成功確率 ` +
        `+${evaluation.skillSubValue.toFixed(0)}%/回）`;
    }
    if (evaluation.isPlusMinus) {
      skillText +=
        evaluation.mainSkill ===
        "Ingredient Magnet S (Plus)"
          ? `（単体値。プラス／マイナス持ちと同チームなら` +
            `追加で1枠目の食材 ${evaluation.skillSubValue.toFixed(1)}個/回）`
          : `（単体値。プラス／マイナス持ちと同チームなら` +
            `追加でランダム1匹のげんき ${evaluation.skillSubValue.toFixed(1)}回復/回）`;
    }
    addEvaluationLine(skillText);
    addEvaluationLine(`最大所持数：${evaluation.carryLimit}`);

    evaluation.warnings.forEach(warning => {
      addEvaluationLine(`※${warning}`);
    });
  }

  content.appendChild(evaluationElement);

  // 編集・削除
  const actions = document.createElement("div");
  actions.className = "pokemon-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.textContent = "編集する";

  editButton.addEventListener("click", () => {
    closePokemonDetail();
    startEditPokemon(index);
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.textContent = "削除する";

  deleteButton.addEventListener("click", () => {
    const confirmed = confirm(
      `${pokemon.name}をポケモンボックスから削除しますか？`
    );

    if (!confirmed) return;

    // 位置がずれるため、編集中なら解除する
    if (editingPokemonIndex !== null) {
      resetPokemonForm();
      setPokemonFormStatus("");
    }

    const previousData = pokemonBox;

    pokemonBox = pokemonBox.filter(
      (_, pokemonIndex) => pokemonIndex !== index
    );

    if (!savePokemonBox()) {
      pokemonBox = previousData;
      return;
    }

    closePokemonDetail();
    renderPokemonList();
      updateHomeStatus();
  });

  // にとよんツール等との照合用に、個体・内訳・計算前提をまとめてコピーする
  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.textContent = "照合用にコピー";

  copyButton.addEventListener("click", async () => {
    const fieldId = fieldSettings.selectedField || "greengrass";
    const fieldData = getFieldData(fieldId);
    const event = getSelectedEvent();
    const lines = [
      "【照合用】単体評価",
      content.innerText
        .replace(/\s*照合用にコピー\s*編集する\s*削除する\s*$/, "")
        .trim(),
      "",
      "【計算前提】",
      `フィールド：${fieldId} / フィールドボーナス：${fieldData.bonus || 0}% / 好物きのみ：${fieldData.berries.filter(Boolean).join("・") || "未設定"}`,
      `タップ間隔（分）：${getTapIntervals().join("/")}`,
      `平均睡眠時間：${Math.round(getAverageSleepMinutes())}分 / 睡眠スコア計算用計測時間：${Math.round(getMeasurementMinutes())}分`,
      `げんき設定：常時100=${basicSettings.genkiAlwaysFull ? "オン" : "オフ"} / 睡眠スコア指定=${basicSettings.genkiSleepScore === "" || basicSettings.genkiSleepScore == null ? "なし" : basicSettings.genkiSleepScore} / 他のげんきオール=${basicSettings.genkiHealerCount || 0}回×${basicSettings.genkiHealerAmount || 0} / 料理回復=${basicSettings.genkiCookingRecovery === false ? "なし" : "あり"}`,
      `いいキャンプチケット：${basicSettings.goodCampTicket ? "使用" : "不使用"}`,
      `適用中イベント：${event ? (event.name || "名称未設定") : "なし"}`,
      `一緒に眠った時間：${pokemon.sleepTime ?? "未設定"}`
    ];
    const text = lines.join("\n");

    try {
      await navigator.clipboard.writeText(text);
      copyButton.textContent = "コピーしました";
    } catch (error) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      copyButton.textContent = copied
        ? "コピーしました"
        : "コピーできませんでした";
    }

    setTimeout(() => {
      copyButton.textContent = "照合用にコピー";
    }, 2000);
  });

  actions.append(copyButton, editButton, deleteButton);
  content.appendChild(actions);

  modal.hidden = false;
}


function closePokemonDetail() {
  const modal = document.getElementById("pokemonDetailModal");

  if (modal) modal.hidden = true;
}


// 詳細モーダルの閉じる操作を設定する
function setupPokemonDetailModal() {
  const modal = document.getElementById("pokemonDetailModal");
  const closeButton =
    document.getElementById("pokemonDetailClose");

  if (!modal) return;

  if (closeButton) {
    closeButton.addEventListener("click", closePokemonDetail);
  }

  // 背景（モーダル自体）をタップしたら閉じる
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      closePokemonDetail();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) {
      closePokemonDetail();
    }
  });
}


// 編集中のポケモンの位置（新規登録の場合はnull）
let editingPokemonIndex = null;

function setPokemonFormStatus(message) {
  const status = document.getElementById("pokemonFormStatus");

  if (status) {
    status.textContent = message;
  }
}

// フォームを新規登録の状態に戻す
function resetPokemonForm() {
  const form = document.getElementById("pokemonForm");
  const title = document.getElementById("pokemonFormTitle");
  const submitButton =
    document.getElementById("pokemonSubmitButton");
  const cancelButton =
    document.getElementById("pokemonEditCancel");

  editingPokemonIndex = null;

  if (form) form.reset();

  const levelInput = document.getElementById("pokemonLevel");
  const skillLevelInput = document.getElementById("skillLevel");
  const sleepTimeInput = document.getElementById("sleepTime");

  if (levelInput) levelInput.value = 1;
  if (skillLevelInput) skillLevelInput.value = 1;
  if (sleepTimeInput) sleepTimeInput.value = 0;

  if (title) title.textContent = "ポケモンを登録";
  if (submitButton) {
    submitButton.textContent = "ポケモンを登録する";
  }
  if (cancelButton) cancelButton.hidden = true;
}

// 一覧のポケモンをフォームへ読み込んで編集する
function startEditPokemon(index) {
  const pokemon = pokemonBox[index];

  if (!pokemon) return;

  editingPokemonIndex = index;

  const setValue = (id, value) => {
    const input = document.getElementById(id);
    if (input) input.value = value ?? "";
  };

  const setChecked = (id, value) => {
    const input = document.getElementById(id);
    if (input) input.checked = Boolean(value);
  };

  setValue("pokemonName", pokemon.name);
  setValue("nickname", pokemon.nickname);
  setValue("pokemonLevel", pokemon.level);
  setValue("nature", pokemon.nature);
  setValue("ingredient1", pokemon.ingredient1);
  setValue("ingredient2", pokemon.ingredient2);
  setValue("ingredient3", pokemon.ingredient3);
  setValue("mainSkill", pokemon.mainSkill);
  setValue("skillLevel", pokemon.skillLevel);
  setValue("subskill10", pokemon.subskill10);
  setValue("subskill25", pokemon.subskill25);
  setValue("subskill50", pokemon.subskill50);
  setValue("subskill70", pokemon.subskill70);
  setValue("subskill80", pokemon.subskill80);
  setValue("sleepTime", pokemon.sleepTime ?? 0);
  setChecked("whiteMint", pokemon.whiteMint);
  setChecked("shiny", pokemon.shiny);
  setChecked("favorite", pokemon.favorite);

  const title = document.getElementById("pokemonFormTitle");
  const submitButton =
    document.getElementById("pokemonSubmitButton");
  const cancelButton =
    document.getElementById("pokemonEditCancel");
  const form = document.getElementById("pokemonForm");

  if (title) title.textContent = "ポケモンを編集";
  if (submitButton) {
    submitButton.textContent = "変更を保存する";
  }
  if (cancelButton) cancelButton.hidden = false;

  setPokemonFormStatus(
    `「${pokemon.nickname || pokemon.name}」を編集中です。`
  );

  if (form && typeof form.scrollIntoView === "function") {
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}


/* =========================================
   54. ポケモンの手動登録・編集
========================================= */


// メインスキルの日本語名（種族マスターの英名キー→ゲーム内表記）
// ボックスの保存形式（CSVと同じ日本語名）に合わせる
const MAIN_SKILL_NAME_JA = {
  "Berry Burst": "きのみバースト",
  "Berry Burst (Disguise)": "ばけのかわ (きのみバースト)",
  "Berry Burst (Draco Meteor)": "りゅうせいぐん (きのみバースト)",
  "Berry Zone (Psystrike)": "サイコブレイク (きのみゾーン)",
  "Charge Energy S": "げんきチャージS",
  "Charge Energy S (Moonlight)": "つきのひかり (げんきチャージS)",
  "Charge Strength M": "エナジーチャージM",
  "Charge Strength M (Bad Dreams)": "ナイトメア (エナジーチャージM)",
  "Charge Strength S": "エナジーチャージS",
  "Charge Strength S (Random)": "エナジーチャージS (ランダム)",
  "Charge Strength S (Stockpile)": "たくわえる (エナジーチャージS)",
  "Cooking Advance S (Mystical Fire)": "マジカルフレイム (料理アドバンスS)",
  "Cooking Assist S (Bulk Up)": "ビルドアップ (料理アシストS)",
  "Cooking Power-Up S": "料理パワーアップS",
  "Cooking Power-Up S (Minus)": "マイナス (料理パワーアップS)",
  "Dream Shard Magnet S": "ゆめのかけらゲットS",
  "Dream Shard Magnet S (Aura Sphere)": "はどうだん (ゆめのかけらゲットS)",
  "Dream Shard Magnet S (Random)": "ゆめのかけらゲットS (ランダム)",
  "Energizing Cheer S": "げんきエールS",
  "Energizing Cheer S (Heal Pulse)": "いやしのはどう (げんきエールS)",
  "Energizing Cheer S (Nuzzle)": "ほっぺすりすり (げんきエールS)",
  "Energy for Everyone S": "げんきオールS",
  "Energy for Everyone S (Berry Juice)": "きのみジュース (げんきオールS)",
  "Energy for Everyone S (Lunar Blessing)": "みかづきのいのり (げんきオールS)",
  "Extra Helpful S": "おてつだいサポートS",
  "Helper Boost": "おてつだいブースト",
  "Ingredient Draw S": "食材セレクトS",
  "Ingredient Draw S (Hyper Cutter)": "かいりきバサミ (食材セレクトS)",
  "Ingredient Draw S (Super Luck)": "きょううん (食材セレクトS)",
  "Ingredient Magnet S": "食材ゲットS",
  "Ingredient Magnet S (Plus)": "プラス (食材ゲットS)",
  "Ingredient Magnet S (Present)": "プレゼント (食材ゲットS)",
  "Metronome": "ゆびをふる",
  "Skill Copy (Mimic)": "ものまね (スキルコピー)",
  "Skill Copy (Transform)": "へんしん (スキルコピー)",
  "Skillful Help S": "おてつだいカバーS",
  "Tasty Chance S": "料理チャンスS",
  "Versatile": "へんげんじざい"
};

// 検索用の正規化：半角カタカナ・全角英数（NFKC）、
// ひらがな→カタカナ、空白・括弧の揺れを吸収
function normalizeSearchText(text) {
  return String(text || "")
    .normalize("NFKC")
    .replace(/[\u3041-\u3096]/g, ch =>
      String.fromCharCode(ch.charCodeAt(0) + 0x60))
    .replace(/[\s　]/g, "")
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .toLowerCase();
}

// 種族を選んだとき、食材（ABC配列）とメインスキルを自動入力する
function fillPokemonFormFromMaster(name) {
  const master = POKEMON_MASTER_BY_NAME.get(
    normalizePokemonName(name)
  );
  if (!master) return;
  const ingredientName = key => {
    const item = INGREDIENT_LIST.find(entry => entry.key === key);
    return item ? item.name : "";
  };
  const setValue = (id, value) => {
    const input = document.getElementById(id);
    if (input && value) input.value = value;
  };
  if (master.mythIngredients) {
    // 幻のポケモンは全食材から選べるため、既定の候補だけ入れる
    const keys = master.mythIngredients.map(item => item[0]);
    setValue("ingredient1", ingredientName(keys[0]));
    setValue("ingredient2", ingredientName(keys[1] || keys[0]));
    setValue("ingredient3", ingredientName(keys[2] || keys[0]));
  } else {
    const ing1 = ingredientName(master.ing1 && master.ing1[0]);
    const ing2 = master.ing2
      ? ingredientName(master.ing2[0]) : ing1;
    const ing3 = master.ing3
      ? ingredientName(master.ing3[0]) : ing2;
    setValue("ingredient1", ing1);
    setValue("ingredient2", ing2);
    setValue("ingredient3", ing3);
  }
  setValue(
    "mainSkill",
    MAIN_SKILL_NAME_JA[master.mainSkill] || master.mainSkill
  );
}

// ポケモン名の検索付き選択（ポケモンのおこうと同じ方式：
// 入力で候補を絞り込み、タップで選択）。手入力も従来通り可能
function setupPokemonNameSearch() {
  const input = document.getElementById("pokemonName");
  const suggestions =
    document.getElementById("pokemonNameSuggestions");
  if (!input || !suggestions) return;
  const names = POKEMON_MASTER_DATA.map(row => row[0]);

  function renderSuggestions() {
    const query = normalizeSearchText(input.value);
    suggestions.replaceChildren();
    if (!query) {
      suggestions.hidden = true;
      return;
    }
    const matches = names
      .filter(name =>
        normalizeSearchText(name).includes(query))
      .sort((a, b) => {
        const aHead = normalizeSearchText(a).startsWith(query);
        const bHead = normalizeSearchText(b).startsWith(query);
        return (bHead ? 1 : 0) - (aHead ? 1 : 0);
      })
      .slice(0, 20);
    if (matches.length === 0) {
      suggestions.hidden = true;
      return;
    }
    matches.forEach(name => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "pokemon-incense-suggestion";
      item.textContent = name;
      item.addEventListener("click", () => {
        input.value = name;
        suggestions.hidden = true;
        fillPokemonFormFromMaster(name);
      });
      suggestions.appendChild(item);
    });
    suggestions.hidden = false;
  }

  input.addEventListener("input", renderSuggestions);
  input.addEventListener("focus", renderSuggestions);
  input.addEventListener("blur", () => {
    setTimeout(() => {
      suggestions.hidden = true;
    }, 200);
  });
  // 手入力で正確な種族名が入った場合も、空欄の食材・スキルだけ補う
  input.addEventListener("change", () => {
    const name = input.value.trim();
    const master = POKEMON_MASTER_BY_NAME.get(
      normalizePokemonName(name)
    );
    if (!master) return;
    const empty = id => {
      const el = document.getElementById(id);
      return el && !el.value.trim();
    };
    if (
      empty("ingredient1") && empty("ingredient2") &&
      empty("ingredient3") && empty("mainSkill")
    ) {
      fillPokemonFormFromMaster(name);
    }
  });
}

function setupManualRegistration() {
  const form = document.getElementById("pokemonForm");

  if (!form) return;

  setupPokemonNameSearch();

  form.addEventListener("submit", event => {
    event.preventDefault();

    const pokemon = {
      nickname: document.getElementById("nickname").value.trim(),
      name: document.getElementById("pokemonName").value.trim(),

      level: Number(document.getElementById("pokemonLevel").value),
      skillLevel: Number(document.getElementById("skillLevel").value),

      ingredient1: document.getElementById("ingredient1").value.trim(),
      ingredient2: document.getElementById("ingredient2").value.trim(),
      ingredient3: document.getElementById("ingredient3").value.trim(),

      mainSkill: document.getElementById("mainSkill").value.trim(),
      nature: document.getElementById("nature").value.trim(),

      whiteMint: document.getElementById("whiteMint").checked,

      subskill10: document.getElementById("subskill10").value.trim(),
      subskill25: document.getElementById("subskill25").value.trim(),
      subskill50: document.getElementById("subskill50").value.trim(),
      subskill70: document.getElementById("subskill70").value.trim(),
      subskill80: document.getElementById("subskill80").value.trim(),

      sleepTime: Number(document.getElementById("sleepTime").value),
      shiny: document.getElementById("shiny").checked,
      favorite: document.getElementById("favorite").checked
    };

    if (
      !pokemon.name ||
      !Number.isInteger(pokemon.level) ||
      pokemon.level < 1 ||
      pokemon.level > 100 ||
      !Number.isInteger(pokemon.skillLevel) ||
      pokemon.skillLevel < 1 ||
      pokemon.skillLevel > 8 ||
      !Number.isFinite(pokemon.sleepTime) ||
      pokemon.sleepTime < 0
    ) {
      alert("入力内容を確認してください。");
      return;
    }

    const isEditing = editingPokemonIndex !== null;
    const previousPokemon = isEditing
      ? pokemonBox[editingPokemonIndex]
      : null;

    if (isEditing) {
      // フォームに無い項目が将来増えても消えないよう引き継ぐ
      pokemonBox[editingPokemonIndex] = {
        ...previousPokemon,
        ...pokemon
      };
    } else {
      pokemonBox.push(pokemon);
    }

    if (!savePokemonBox()) {
      if (isEditing) {
        pokemonBox[editingPokemonIndex] = previousPokemon;
      } else {
        pokemonBox.pop();
      }
      return;
    }

    resetPokemonForm();
    renderPokemonList();
      updateHomeStatus();

    const message = isEditing
      ? "ポケモンの変更を保存しました！"
      : "ポケモンを登録しました！";

    setPokemonFormStatus(message);
    alert(message);
  });

  const cancelButton =
    document.getElementById("pokemonEditCancel");

  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      resetPokemonForm();
      setPokemonFormStatus("編集をキャンセルしました。");
    });
  }
}


/* =========================================
   55. ホーム画面の登録状況
========================================= */

function updateHomeStatus() {
  const status = document.getElementById("homePokemonStatus");

  if (!status) return;

  status.textContent =
    `ポケモンデータ：${pokemonBox.length}匹登録済み`;
}


/* =========================================
   56. ページ切り替え
========================================= */

function setupPageNavigation() {
  const pages = document.querySelectorAll(".page");
  const navItems = document.querySelectorAll(".nav-item");
  const pageButtons = document.querySelectorAll("[data-page]");

  function showPage(pageId) {
    pages.forEach(page => {
      page.classList.toggle("active", page.id === pageId);
    });

    const settingsPages = [
      "basicSettings",
      "sleepSettings",
      "fieldEventSettings",
      "cookingSettings"
    ];

    const activeNavPage = settingsPages.includes(pageId)
      ? "settings"
      : pageId;

    navItems.forEach(item => {
      item.classList.toggle(
        "active",
        item.dataset.page === activeNavPage
      );
    });

    window.scrollTo(0, 0);
  }

  pageButtons.forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });
}


/* =========================================
   57. テーマ切り替え
========================================= */

function setupTheme() {
  const themeToggle = document.getElementById("themeToggle");

  if (!themeToggle) return;

  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

  if (savedTheme === "dark") {
    document.documentElement.dataset.theme = "dark";
    themeToggle.textContent = "☀";
  } else {
    document.documentElement.dataset.theme = "light";
    themeToggle.textContent = "☾";
  }

  themeToggle.addEventListener("click", () => {
    const isDark =
      document.documentElement.dataset.theme === "dark";

    const nextTheme = isDark ? "light" : "dark";

    document.documentElement.dataset.theme = nextTheme;

    themeToggle.textContent =
      nextTheme === "dark" ? "☀" : "☾";

    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  });
}


/* =========================================
   58. 料理・食材設定の定数・初期値
========================================= */

// 食材20種類（keyはHTMLの入力欄ID ingredientStock_<key> と対応）
// 基礎エナジーはHTML側の表示と一致させること
const INGREDIENT_LIST = [
  { key: "apple",       name: "とくせんリンゴ",     baseEnergy: 90 },
  { key: "milk",        name: "モーモーミルク",     baseEnergy: 98 },
  { key: "soybeans",    name: "ワカクサ大豆",       baseEnergy: 100 },
  { key: "honey",       name: "あまいミツ",         baseEnergy: 101 },
  { key: "beanSausage", name: "マメミート",         baseEnergy: 103 },
  { key: "ginger",      name: "あったかジンジャー", baseEnergy: 109 },
  { key: "tomato",      name: "あんみんトマト",     baseEnergy: 110 },
  { key: "nut",         name: "ひとくちナッツ",     baseEnergy: 112 },
  { key: "egg",         name: "とくせんエッグ",     baseEnergy: 115 },
  { key: "oil",         name: "ピュアなオイル",     baseEnergy: 121 },
  { key: "potato",      name: "ほっこりポテト",     baseEnergy: 124 },
  { key: "herb",        name: "げきからハーブ",     baseEnergy: 130 },
  { key: "corn",        name: "ワカクサコーン",     baseEnergy: 140 },
  { key: "cacao",       name: "リラックスカカオ",   baseEnergy: 151 },
  { key: "coffee",      name: "めざましコーヒー",   baseEnergy: 153 },
  { key: "avocado",     name: "つやつやアボカド",   baseEnergy: 162 },
  { key: "mushroom",    name: "あじわいキノコ",     baseEnergy: 167 },
  { key: "leek",        name: "ふといながねぎ",     baseEnergy: 185 },
  { key: "pumpkin",     name: "ずっしりカボチャ",   baseEnergy: 250 },
  { key: "tail",        name: "おいしいシッポ",     baseEnergy: 342 }
];

// レシピデータ（全81種。2026-12-19に複数情報源で照合済み）
// 出典：ゲームエイト「料理レシピ一覧」
// https://game8.jp/pokemonsleep/542649
// ポケモンスリープ攻略・検証Wiki「料理」
// https://wikiwiki.jp/poke_sleep/%E6%96%99%E7%90%86
// Neroli's Lab「Recipes」https://nerolislab.com/recipes
// 料理名・必要食材と個数は全81種が情報源と一致。
// ゲームエイトのボーナス表記（6%/11%/17%）と初期エナジー2種
// （はなふぶきミモザサラダ・はりきりプロテインスムージー）は
// 旧仕様の値のため、検証Wiki・Neroli's Labの現行値に修正した
// （食材数ボーナス 18.72%/18.77%/20.51% 等）。
// ingredientsのキーはINGREDIENT_LISTのkeyと対応する
// initialEnergyはレシピレベル1・レシピボーナス込みの初期エナジー
// bonusは食材数ボーナス倍率（現行の計算では未使用・表示/将来用）
// ごちゃまぜ系（レシピにない組み合わせ）は候補に含めない
const RECIPE_DATA = {
  curry: [
    { name: "とびはねるカレーうどん", bonus: 1.78, initialEnergy: 25539, ingredients: { beanSausage: 20, herb: 22, ginger: 39, mushroom: 31 } },
    { name: "しんりょくアボカドグラタン", bonus: 1.78, initialEnergy: 24802, ingredients: { milk: 41, potato: 20, oil: 32, avocado: 22 } },
    { name: "いあいぎりすき焼きカレー", bonus: 1.61, initialEnergy: 20655, ingredients: { beanSausage: 26, leek: 27, egg: 22, honey: 26 } },
    { name: "めざめるパワーシチュー", bonus: 1.61, initialEnergy: 19061, ingredients: { soybeans: 28, tomato: 25, mushroom: 23, coffee: 16 } },
    { name: "なりきりバケッチャシチュー", bonus: 1.48, initialEnergy: 15621, ingredients: { beanSausage: 16, potato: 18, mushroom: 25, pumpkin: 10 } },
    { name: "れんごくコーンキーマカレー", bonus: 1.48, initialEnergy: 13690, ingredients: { beanSausage: 24, herb: 27, ginger: 12, corn: 14 } },
    { name: "ワカクサカレーパン", bonus: 1.48, initialEnergy: 10945, ingredients: { soybeans: 8, oil: 15, herb: 20, ginger: 20 } },
    { name: "ニンジャカレー", bonus: 1.48, initialEnergy: 9445, ingredients: { soybeans: 24, beanSausage: 9, leek: 12, mushroom: 5 } },
    { name: "ぜったいねむりバターカレー", bonus: 1.35, initialEnergy: 9010, ingredients: { cacao: 12, milk: 10, potato: 18, tomato: 15 } },
    { name: "タネばくだんナンカレー", bonus: 1.25, initialEnergy: 7950, ingredients: { corn: 12, pumpkin: 12, nut: 15 } },
    { name: "あぶりテールカレー", bonus: 1.25, initialEnergy: 7483, ingredients: { herb: 25, tail: 8 } },
    { name: "からくちネギもりカレー", bonus: 1.25, initialEnergy: 5900, ingredients: { leek: 14, herb: 8, ginger: 10 } },
    { name: "ピヨピヨパンチ辛口カレー", bonus: 1.35, initialEnergy: 5702, ingredients: { herb: 11, honey: 11, coffee: 11 } },
    { name: "じゅうなんコーンシチュー", bonus: 1.25, initialEnergy: 4670, ingredients: { milk: 8, potato: 8, corn: 14 } },
    { name: "おやこあいカレー", bonus: 1.25, initialEnergy: 4523, ingredients: { potato: 4, apple: 11, egg: 8, honey: 12 } },
    { name: "キノコのほうしカレー", bonus: 1.2051, initialEnergy: 4162, ingredients: { potato: 9, mushroom: 14 } },
    { name: "ビルドアップマメカレー", bonus: 1.2051, initialEnergy: 3372, ingredients: { soybeans: 12, beanSausage: 6, egg: 4, herb: 4 } },
    { name: "ほっこりホワイトシチュー", bonus: 1.2051, initialEnergy: 3181, ingredients: { milk: 10, potato: 8, mushroom: 4 } },
    { name: "とけるオムカレー", bonus: 1.1877, initialEnergy: 2150, ingredients: { egg: 10, tomato: 6 } },
    { name: "サンパワートマトカレー", bonus: 1.1877, initialEnergy: 2078, ingredients: { herb: 5, tomato: 10 } },
    { name: "ひでりカツレツカレー", bonus: 1.1877, initialEnergy: 1942, ingredients: { beanSausage: 10, oil: 5 } },
    { name: "満腹チーズバーグカレー", bonus: 1.1877, initialEnergy: 1910, ingredients: { milk: 8, beanSausage: 8 } },
    { name: "マメバーグカレー", bonus: 1.1872, initialEnergy: 856, ingredients: { beanSausage: 7 } },
    { name: "ベイビィハニーカレー", bonus: 1.1872, initialEnergy: 839, ingredients: { honey: 7 } },
    { name: "たんじゅんホワイトシチュー", bonus: 1.1872, initialEnergy: 814, ingredients: { milk: 7 } },
    { name: "とくせんリンゴカレー", bonus: 1.1872, initialEnergy: 748, ingredients: { apple: 7 } }
  ],
  salad: [
    { name: "くさむすびサラダラップ", bonus: 1.82, initialEnergy: 26350, ingredients: { tomato: 33, ginger: 36, avocado: 22, nut: 30 } },
    { name: "ごろごろねっとうサラダ", bonus: 1.61, initialEnergy: 25356, ingredients: { potato: 30, mushroom: 27, corn: 18, pumpkin: 20 } },
    { name: "じならしワカモレチップス", bonus: 1.78, initialEnergy: 25162, ingredients: { soybeans: 22, herb: 30, corn: 25, avocado: 28 } },
    { name: "まけんきコーヒーサラダ", bonus: 1.61, initialEnergy: 20218, ingredients: { beanSausage: 28, potato: 22, oil: 22, coffee: 28 } },
    { name: "りんごさんヨーグルトサラダ", bonus: 1.78, initialEnergy: 19293, ingredients: { milk: 18, apple: 28, egg: 35, tomato: 23 } },
    { name: "はなふぶきミモザサラダ", bonus: 1.48, initialEnergy: 11881, ingredients: { beanSausage: 12, potato: 15, oil: 17, egg: 25 } },
    { name: "ニンジャサラダ", bonus: 1.48, initialEnergy: 11659, ingredients: { soybeans: 19, leek: 15, ginger: 11, mushroom: 12 } },
    { name: "ワカクササラダ", bonus: 1.48, initialEnergy: 11393, ingredients: { potato: 9, oil: 22, tomato: 14, corn: 17 } },
    { name: "クロスチョップドサラダ", bonus: 1.35, initialEnergy: 8755, ingredients: { beanSausage: 15, egg: 20, tomato: 10, corn: 11 } },
    { name: "ヤドンテールのペッパーサラダ", bonus: 1.25, initialEnergy: 8169, ingredients: { oil: 15, herb: 10, tail: 10 } },
    { name: "めいそうスイートサラダ", bonus: 1.48, initialEnergy: 7675, ingredients: { apple: 21, honey: 16, corn: 12 } },
    { name: "くだけるアボカドサラダ", bonus: 1.35, initialEnergy: 7125, ingredients: { soybeans: 18, oil: 10, avocado: 14 } },
    { name: "キノコのほうしサラダ", bonus: 1.25, initialEnergy: 5859, ingredients: { oil: 8, tomato: 8, mushroom: 17 } },
    { name: "オーバーヒートサラダ", bonus: 1.25, initialEnergy: 5225, ingredients: { herb: 17, tomato: 8, ginger: 10 } },
    { name: "くいしんぼうポテトサラダ", bonus: 1.25, initialEnergy: 5040, ingredients: { beanSausage: 7, potato: 14, apple: 6, egg: 9 } },
    { name: "ムラっけチョコミートサラダ", bonus: 1.2051, initialEnergy: 3665, ingredients: { cacao: 14, beanSausage: 9 } },
    { name: "うるおいとうふサラダ", bonus: 1.25, initialEnergy: 3113, ingredients: { soybeans: 15, tomato: 9 } },
    { name: "ばかぢからワイルドサラダ", bonus: 1.2051, initialEnergy: 3046, ingredients: { beanSausage: 9, potato: 3, egg: 5, ginger: 6 } },
    { name: "モーモーカプレーゼ", bonus: 1.2051, initialEnergy: 2942, ingredients: { milk: 12, oil: 5, tomato: 6 } },
    { name: "めんえきねぎサラダ", bonus: 1.1877, initialEnergy: 2845, ingredients: { leek: 10, ginger: 5 } },
    { name: "みだれづきコーンサラダ", bonus: 1.25, initialEnergy: 2785, ingredients: { oil: 8, corn: 9 } },
    { name: "メロメロりんごのチーズサラダ", bonus: 1.2051, initialEnergy: 2655, ingredients: { milk: 5, oil: 3, apple: 15 } },
    { name: "ねっぷうとうふサラダ", bonus: 1.1877, initialEnergy: 2114, ingredients: { soybeans: 10, herb: 6 } },
    { name: "ゆきかきシーザーサラダ", bonus: 1.1877, initialEnergy: 1898, ingredients: { milk: 10, beanSausage: 6 } },
    { name: "あんみんトマトサラダ", bonus: 1.1872, initialEnergy: 1045, ingredients: { tomato: 8 } },
    { name: "マメハムサラダ", bonus: 1.1872, initialEnergy: 978, ingredients: { beanSausage: 8 } },
    { name: "とくせんリンゴサラダ", bonus: 1.1872, initialEnergy: 855, ingredients: { apple: 8 } }
  ],
  dessert: [
    { name: "みつあつめチョコワッフル", bonus: 1.78, initialEnergy: 25484, ingredients: { cacao: 21, oil: 28, honey: 38, corn: 28 } },
    { name: "ドキドキこわいかおパンケーキ", bonus: 1.78, initialEnergy: 24354, ingredients: { egg: 24, tomato: 29, honey: 32, pumpkin: 18 } },
    { name: "ドオーのエクレア", bonus: 1.61, initialEnergy: 20885, ingredients: { cacao: 30, milk: 26, honey: 22, coffee: 24 } },
    { name: "おいしいシッポロールケーキ", bonus: 1.61, initialEnergy: 19846, ingredients: { soybeans: 22, egg: 33, tail: 10, nut: 26 } },
    { name: "スパークスパイスコーラ", bonus: 1.61, initialEnergy: 17494, ingredients: { leek: 20, apple: 35, ginger: 20, coffee: 12 } },
    { name: "フラワーギフトマカロン", bonus: 1.48, initialEnergy: 13834, ingredients: { cacao: 25, milk: 10, egg: 25, honey: 17 } },
    { name: "おちゃかいコーンスコーン", bonus: 1.48, initialEnergy: 10925, ingredients: { milk: 9, apple: 20, ginger: 20, corn: 18 } },
    { name: "グラスミキサースムージー", bonus: 1.35, initialEnergy: 8165, ingredients: { milk: 14, tomato: 16, avocado: 18 } },
    { name: "プリンのプリンアラモード", bonus: 1.35, initialEnergy: 7594, ingredients: { milk: 10, apple: 10, egg: 15, honey: 20 } },
    { name: "かたやぶりコーンティラミス", bonus: 1.35, initialEnergy: 7125, ingredients: { milk: 12, corn: 14, coffee: 14 } },
    { name: "はやおきコーヒーゼリー", bonus: 1.35, initialEnergy: 6793, ingredients: { milk: 14, honey: 12, coffee: 16 } },
    { name: "だいばくはつポップコーン", bonus: 1.35, initialEnergy: 6048, ingredients: { milk: 7, oil: 14, corn: 15 } },
    { name: "ちからもちソイドーナッツ", bonus: 1.35, initialEnergy: 5547, ingredients: { soybeans: 16, cacao: 7, oil: 12 } },
    { name: "ネロリのデトックスティー", bonus: 1.25, initialEnergy: 5065, ingredients: { apple: 15, ginger: 11, mushroom: 9 } },
    { name: "ふくつのジンジャークッキー", bonus: 1.25, initialEnergy: 4921, ingredients: { cacao: 5, egg: 4, honey: 14, ginger: 12 } },
    { name: "あくまのキッスフルーツオレ", bonus: 1.25, initialEnergy: 4734, ingredients: { cacao: 8, milk: 9, apple: 11, honey: 7 } },
    { name: "あまいかおりチョコケーキ", bonus: 1.2051, initialEnergy: 3378, ingredients: { cacao: 8, milk: 7, honey: 9 } },
    { name: "はなびらのまいチョコタルト", bonus: 1.25, initialEnergy: 3314, ingredients: { cacao: 11, apple: 11 } },
    { name: "はりきりプロテインスムージー", bonus: 1.2051, initialEnergy: 3263, ingredients: { soybeans: 15, cacao: 8 } },
    { name: "おおきいマラサダ", bonus: 1.2051, initialEnergy: 3015, ingredients: { milk: 7, oil: 10, honey: 6 } },
    { name: "マイペースやさいジュース", bonus: 1.1877, initialEnergy: 1924, ingredients: { apple: 7, tomato: 9 } },
    { name: "かるわざソイケーキ", bonus: 1.1877, initialEnergy: 1924, ingredients: { soybeans: 7, egg: 8 } },
    { name: "ひのこのジンジャーティー", bonus: 1.1877, initialEnergy: 1913, ingredients: { apple: 7, ginger: 9 } },
    { name: "じゅくせいスイートポテト", bonus: 1.1877, initialEnergy: 1907, ingredients: { milk: 5, potato: 9 } },
    { name: "ねがいごとアップルパイ", bonus: 1.1877, initialEnergy: 1748, ingredients: { milk: 4, apple: 12 } },
    { name: "クラフトサイコソーダ", bonus: 1.1872, initialEnergy: 1079, ingredients: { honey: 9 } },
    { name: "とくせんリンゴジュース", bonus: 1.1872, initialEnergy: 855, ingredients: { apple: 8 } },
    { name: "モーモーホットミルク", bonus: 1.1872, initialEnergy: 814, ingredients: { milk: 7 } }
  ]
};

const RECIPE_CATEGORY_LABELS = {
  curry: "カレー・シチュー",
  salad: "サラダ",
  dessert: "デザート・ドリンク"
};

const RECIPE_LIST_ELEMENT_IDS = {
  curry: "cookingCurryRecipeList",
  salad: "cookingSaladRecipeList",
  dessert: "cookingDessertRecipeList"
};

const MAX_RECIPE_CANDIDATES = 10;
const MAX_RECIPE_LEVEL = 70;

const COOKING_CATEGORIES = ["curry", "salad", "dessert", "any"];

function createDefaultCookingSettings() {
  const ingredientStock = {};

  INGREDIENT_LIST.forEach(ingredient => {
    ingredientStock[ingredient.key] = 0;
  });

  return {
    category: "curry",
    // 食事時間（全曜日共通の旧設定。曜日別が無い旧データの
    // 移行元として残し、保存時は月曜の値と同期する）
    mealTimes: {
      breakfast: "08:00",
      lunch: "13:00",
      dinner: "19:00"
    },
    // 食事時間の曜日別設定（月〜日。空の場合は共通設定を
    // 全曜日に引き継ぐ）
    mealTimesByDay: [],
    initialPotExpansion: "",
    initialTastyChance: "70",
    ingredientStock,
    ingredientBagCapacity: "",

    // レシピ候補（カテゴリ別・最大10件）
    // レシピデータ登録後に { name, level } の形で保存する
    recipes: {
      curry: [],
      salad: [],
      dessert: []
    }
  };
}

// 0以上の整数に整える（不正な値は0）
function normalizeStockValue(value) {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    return 0;
  }

  return Math.floor(number);
}

// 食材バッグ容量を整える（未入力は空文字、不正な値は空文字）
function normalizeBagCapacity(value) {
  if (value === "" || value === null || value === undefined) {
    return "";
  }

  const number = Number(value);

  if (!Number.isFinite(number) || number < 1) {
    return "";
  }

  return String(Math.floor(number));
}


/* =========================================
   59. 料理・食材設定の読み込み
========================================= */

function loadCookingSettings() {
  const defaults = createDefaultCookingSettings();

  try {
    const savedData = localStorage.getItem(COOKING_SETTINGS_STORAGE_KEY);

    if (!savedData) {
      cookingSettings = defaults;
      return;
    }

    const parsedData = JSON.parse(savedData);
    const savedStock = parsedData.ingredientStock || {};
    const ingredientStock = {};

    INGREDIENT_LIST.forEach(ingredient => {
      ingredientStock[ingredient.key] =
        normalizeStockValue(savedStock[ingredient.key]);
    });

    const savedRecipes = parsedData.recipes || {};

    const savedMealTimes = parsedData.mealTimes || {};
    const normalizeMealTime = (value, fallback) =>
      /^\d{2}:\d{2}$/.test(value || "") ? value : fallback;

    cookingSettings = {
      category: COOKING_CATEGORIES.includes(parsedData.category)
        ? parsedData.category
        : defaults.category,
      mealTimes: {
        breakfast: normalizeMealTime(
          savedMealTimes.breakfast,
          defaults.mealTimes.breakfast
        ),
        lunch: normalizeMealTime(
          savedMealTimes.lunch,
          defaults.mealTimes.lunch
        ),
        dinner: normalizeMealTime(
          savedMealTimes.dinner,
          defaults.mealTimes.dinner
        )
      },
      // 曜日別が無い旧データは共通設定を全曜日に引き継ぐ
      mealTimesByDay: normalizeMealTimesByDay(
        parsedData.mealTimesByDay,
        {
          breakfast: normalizeMealTime(
            savedMealTimes.breakfast,
            defaults.mealTimes.breakfast
          ),
          lunch: normalizeMealTime(
            savedMealTimes.lunch,
            defaults.mealTimes.lunch
          ),
          dinner: normalizeMealTime(
            savedMealTimes.dinner,
            defaults.mealTimes.dinner
          )
        }
      ),
      initialPotExpansion:
        parsedData.initialPotExpansion === "" ||
        parsedData.initialPotExpansion === undefined
          ? ""
          : String(
              Math.max(0, Math.floor(Number(parsedData.initialPotExpansion) || 0))
            ),
      initialTastyChance: String(
        Math.min(
          70,
          Math.max(
            0,
            Math.floor(
              Number(
                parsedData.initialTastyChance === undefined
                  ? 70
                  : parsedData.initialTastyChance
              ) || 0
            )
          )
        )
      ),
      ingredientStock,
      ingredientBagCapacity:
        normalizeBagCapacity(parsedData.ingredientBagCapacity),
      recipes: {
        curry: normalizeRecipeCandidates("curry", savedRecipes.curry),
        salad: normalizeRecipeCandidates("salad", savedRecipes.salad),
        dessert: normalizeRecipeCandidates(
          "dessert",
          savedRecipes.dessert
        )
      }
    };

  } catch (error) {
    console.error("料理・食材設定の読み込みに失敗しました。", error);
    cookingSettings = defaults;
  }
}


/* =========================================
   60. 料理・食材設定の保存
========================================= */

function saveCookingSettings() {
  try {
    localStorage.setItem(
      COOKING_SETTINGS_STORAGE_KEY,
      JSON.stringify(cookingSettings)
    );

    return true;

  } catch (error) {
    console.error("料理・食材設定の保存に失敗しました。", error);

    const status = document.getElementById("cookingSettingsStatus");

    if (status) {
      status.textContent = "料理・食材設定を保存できませんでした。";
    }

    return false;
  }
}


/* =========================================
   61. 料理・食材設定の表示
========================================= */

function getIngredientStockTotal() {
  return INGREDIENT_LIST.reduce(
    (total, ingredient) =>
      total + normalizeStockValue(
        cookingSettings.ingredientStock[ingredient.key]
      ),
    0
  );
}

function updateCookingStatus(message) {
  const status = document.getElementById("cookingSettingsStatus");

  if (status && message) {
    status.textContent = message;
  }

  const stockStatus = document.getElementById("ingredientStockStatus");

  if (!stockStatus) return;

  const total = getIngredientStockTotal();
  const bagCapacity = cookingSettings.ingredientBagCapacity;

  if (bagCapacity !== "" && total > Number(bagCapacity)) {
    stockStatus.textContent =
      `食材在庫の合計（${total}個）が` +
      `食材バッグ容量（${bagCapacity}個）を超えています。`;
  } else {
    stockStatus.textContent = `食材在庫：合計${total}個`;
  }
}

// 曜日別の食事時間の入力欄を作成する（朝食・昼食・夕食）
function createMealTimesByDayInputs() {
  const container = document.getElementById("mealTimesByDay");
  if (!container || container.childElementCount > 0) return;
  const mealLabels = {
    breakfast: "朝",
    lunch: "昼",
    dinner: "夜"
  };
  SLEEP_DAYS.forEach((day, dayIndex) => {
    const row = document.createElement("div");
    row.className = "time-by-day-row";
    const label = document.createElement("label");
    label.textContent = day.label.replace("曜日", "");
    label.htmlFor =
      `mealTime${day.key}Breakfast`;
    row.appendChild(label);
    MEAL_TIME_KEYS.forEach(key => {
      const mealLabel = document.createElement("span");
      mealLabel.textContent = mealLabels[key];
      const input = document.createElement("input");
      input.type = "time";
      input.id =
        `mealTime${day.key}` +
        key[0].toUpperCase() + key.slice(1);
      input.dataset.dayIndex = String(dayIndex);
      input.dataset.mealKey = key;
      input.title =
        `${day.label}の${mealLabels[key]}食の時間`;
      row.append(mealLabel, input);
    });
    container.appendChild(row);
  });
}

function renderCookingSettings() {
  const categorySelect = document.getElementById("cookingCategory");

  if (categorySelect) {
    categorySelect.value = cookingSettings.category;
  }

  INGREDIENT_LIST.forEach(ingredient => {
    const input = document.getElementById(
      `ingredientStock_${ingredient.key}`
    );

    if (input) {
      input.value = cookingSettings.ingredientStock[ingredient.key];
    }
  });

  createMealTimesByDayInputs();
  const mealTimesByDay = normalizeMealTimesByDay(
    cookingSettings.mealTimesByDay,
    cookingSettings.mealTimes
  );
  cookingSettings.mealTimesByDay = mealTimesByDay;
  // 旧形式との互換のため共通設定は月曜の値と同期する
  cookingSettings.mealTimes = { ...mealTimesByDay[0] };
  [
    ["mealTimeBreakfast", "breakfast"],
    ["mealTimeLunch", "lunch"],
    ["mealTimeDinner", "dinner"]
  ].forEach(([elementId, key]) => {
    const input = document.getElementById(elementId);
    if (input) {
      // 一括欄は月曜の値を出す
      input.value = mealTimesByDay[0][key];
    }
  });
  SLEEP_DAYS.forEach((day, dayIndex) => {
    MEAL_TIME_KEYS.forEach(key => {
      const input = document.getElementById(
        `mealTime${day.key}` +
          key[0].toUpperCase() + key.slice(1)
      );
      if (input) {
        input.value = mealTimesByDay[dayIndex][key];
      }
    });
  });

  const initialPotInput =
    document.getElementById("initialPotExpansion");
  if (initialPotInput) {
    initialPotInput.value = cookingSettings.initialPotExpansion ?? "";
  }
  const initialChanceInput =
    document.getElementById("initialTastyChance");
  if (initialChanceInput) {
    initialChanceInput.value =
      cookingSettings.initialTastyChance ?? "70";
  }

  const bagCapacityInput =
    document.getElementById("ingredientBagCapacity");

  if (bagCapacityInput) {
    bagCapacityInput.value = cookingSettings.ingredientBagCapacity;
  }

  renderAllRecipeCandidates();

  updateCookingStatus(
    "設定を読み込みました。変更すると自動保存されます。"
  );
}


// レシピレベルを1〜70の整数に整える
function normalizeRecipeLevel(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 1;
  }

  return Math.min(
    MAX_RECIPE_LEVEL,
    Math.max(1, Math.floor(number))
  );
}

// 保存されたレシピ候補を整える
// （存在しないレシピ・重複を除き、最大10件まで）
function normalizeRecipeCandidates(category, savedCandidates) {
  if (!Array.isArray(savedCandidates)) {
    return [];
  }

  const validNames = new Set(
    RECIPE_DATA[category].map(recipe => recipe.name)
  );
  const seenNames = new Set();
  const candidates = [];

  savedCandidates.forEach(candidate => {
    if (
      !candidate ||
      !validNames.has(candidate.name) ||
      seenNames.has(candidate.name) ||
      candidates.length >= MAX_RECIPE_CANDIDATES
    ) {
      return;
    }

    seenNames.add(candidate.name);
    candidates.push({
      name: candidate.name,
      level: normalizeRecipeLevel(candidate.level)
    });
  });

  return candidates;
}

function getRecipeData(category, name) {
  return RECIPE_DATA[category].find(
    recipe => recipe.name === name
  );
}

function formatRecipeIngredients(recipe) {
  const ingredientNames = {};

  INGREDIENT_LIST.forEach(ingredient => {
    ingredientNames[ingredient.key] = ingredient.name;
  });

  return Object.entries(recipe.ingredients)
    .map(([key, count]) => `${ingredientNames[key]}×${count}`)
    .join("、");
}

function getRecipeIngredientTotal(recipe) {
  return Object.values(recipe.ingredients)
    .reduce((total, count) => total + count, 0);
}

// カテゴリごとのレシピ候補欄を生成する
function renderRecipeCandidates(category) {
  const container = document.getElementById(
    RECIPE_LIST_ELEMENT_IDS[category]
  );

  if (!container) return;

  container.replaceChildren();

  const candidates = cookingSettings.recipes[category];
  const selectedNames = new Set(
    candidates.map(candidate => candidate.name)
  );

  const countText = document.createElement("p");
  countText.className = "note";
  countText.textContent =
    `登録中：${candidates.length} / ${MAX_RECIPE_CANDIDATES}件`;
  container.appendChild(countText);

  candidates.forEach((candidate, index) => {
    const recipe = getRecipeData(category, candidate.name);

    const row = document.createElement("div");
    row.className = "recipe-candidate-row";

    // レシピ名の選択欄（初期エナジーの高い順）
    const select = document.createElement("select");
    select.setAttribute(
      "aria-label",
      `${RECIPE_CATEGORY_LABELS[category]}のレシピ候補${index + 1}`
    );

    RECIPE_DATA[category].forEach(recipeData => {
      const option = document.createElement("option");
      option.value = recipeData.name;
      option.textContent = recipeData.name;

      // 同じカテゴリで選択済みのレシピは選べないようにする
      option.disabled =
        recipeData.name !== candidate.name &&
        selectedNames.has(recipeData.name);

      select.appendChild(option);
    });

    select.value = candidate.name;

    select.addEventListener("change", () => {
      candidate.name = select.value;

      if (saveCookingSettings()) {
        updateCookingStatus("レシピ候補を保存しました。");
      }

      renderRecipeCandidates(category);
    });

    // レシピレベルの入力欄
    const levelLabel = document.createElement("label");
    levelLabel.className = "recipe-level-label";
    levelLabel.textContent = "Lv";

    const levelInput = document.createElement("input");
    levelInput.type = "number";
    levelInput.min = "1";
    levelInput.max = String(MAX_RECIPE_LEVEL);
    levelInput.step = "1";
    levelInput.inputMode = "numeric";
    levelInput.value = candidate.level;
    levelInput.setAttribute(
      "aria-label",
      `${candidate.name}のレシピレベル`
    );

    levelInput.addEventListener("input", () => {
      if (levelInput.value === "") return;

      const number = Number(levelInput.value);

      if (!Number.isFinite(number)) return;

      candidate.level = normalizeRecipeLevel(number);

      if (saveCookingSettings()) {
        updateCookingStatus("レシピレベルを保存しました。");
      }
    });

    levelInput.addEventListener("change", () => {
      candidate.level = normalizeRecipeLevel(levelInput.value);
      levelInput.value = candidate.level;

      if (saveCookingSettings()) {
        updateCookingStatus("レシピレベルを保存しました。");
      }
    });

    levelLabel.appendChild(levelInput);

    // 削除ボタン
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "recipe-delete-button";
    deleteButton.textContent = "削除";
    deleteButton.setAttribute(
      "aria-label",
      `${candidate.name}を候補から削除`
    );

    deleteButton.addEventListener("click", () => {
      cookingSettings.recipes[category].splice(index, 1);

      if (saveCookingSettings()) {
        updateCookingStatus("レシピ候補を削除しました。");
      }

      renderRecipeCandidates(category);
    });

    row.appendChild(select);
    row.appendChild(levelLabel);
    row.appendChild(deleteButton);
    container.appendChild(row);

    // 必要食材と初期エナジーの表示
    if (recipe) {
      const detail = document.createElement("p");
      detail.className = "note recipe-candidate-detail";
      detail.textContent =
        `必要食材：合計${getRecipeIngredientTotal(recipe)}個` +
        `（${formatRecipeIngredients(recipe)}）` +
        ` / 初期エナジー：${recipe.initialEnergy.toLocaleString()}`;
      container.appendChild(detail);
    }
  });

  // 候補の追加ボタン（最大10件まで）
  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.className = "secondary-button recipe-add-button";
  addButton.textContent = "＋ レシピ候補を追加";
  addButton.disabled =
    candidates.length >= MAX_RECIPE_CANDIDATES;

  addButton.addEventListener("click", () => {
    const nextRecipe = RECIPE_DATA[category].find(
      recipeData => !selectedNames.has(recipeData.name)
    );

    if (!nextRecipe) return;

    candidates.push({ name: nextRecipe.name, level: 1 });

    if (saveCookingSettings()) {
      updateCookingStatus("レシピ候補を追加しました。");
    }

    renderRecipeCandidates(category);
  });

  container.appendChild(addButton);
}

function renderAllRecipeCandidates() {
  Object.keys(RECIPE_DATA).forEach(category => {
    renderRecipeCandidates(category);
  });
}


/* =========================================
   62. 料理・食材設定の操作
========================================= */

function setupCookingSettings() {
  renderCookingSettings();

  // 料理カテゴリの変更
  const categorySelect = document.getElementById("cookingCategory");

  if (categorySelect) {
    categorySelect.addEventListener("change", () => {
      cookingSettings.category =
        COOKING_CATEGORIES.includes(categorySelect.value)
          ? categorySelect.value
          : "curry";

      if (saveCookingSettings()) {
        updateCookingStatus("料理カテゴリを保存しました。");
      }
    });
  }

  // 食事時間の変更（自動保存）。
  // 一括欄を変更すると全曜日のその食事に反映し、
  // 曜日別欄はその曜日だけを変更する
  function ensureMealTimesByDay() {
    cookingSettings.mealTimesByDay =
      normalizeMealTimesByDay(
        cookingSettings.mealTimesByDay,
        cookingSettings.mealTimes
      );
    return cookingSettings.mealTimesByDay;
  }
  function syncCommonMealTimes() {
    cookingSettings.mealTimes = {
      ...ensureMealTimesByDay()[0]
    };
  }
  [
    ["mealTimeBreakfast", "breakfast"],
    ["mealTimeLunch", "lunch"],
    ["mealTimeDinner", "dinner"]
  ].forEach(([elementId, key]) => {
    const input = document.getElementById(elementId);
    if (!input) return;
    input.addEventListener("change", () => {
      if (!/^\d{2}:\d{2}$/.test(input.value)) return;
      const byDay = ensureMealTimesByDay();
      byDay.forEach(entry => {
        entry[key] = input.value;
      });
      syncCommonMealTimes();
      SLEEP_DAYS.forEach(day => {
        const dayInput = document.getElementById(
          `mealTime${day.key}` +
            key[0].toUpperCase() + key.slice(1)
        );
        if (dayInput) dayInput.value = input.value;
      });
      if (saveCookingSettings()) {
        updateCookingStatus("食事時間を保存しました。");
      }
    });
  });
  SLEEP_DAYS.forEach((day, dayIndex) => {
    MEAL_TIME_KEYS.forEach(key => {
      const input = document.getElementById(
        `mealTime${day.key}` +
          key[0].toUpperCase() + key.slice(1)
      );
      if (!input) return;
      input.addEventListener("change", () => {
        if (!/^\d{2}:\d{2}$/.test(input.value)) return;
        ensureMealTimesByDay()[dayIndex][key] =
          input.value;
        syncCommonMealTimes();
        if (dayIndex === 0) {
          const bulkInput = document.getElementById(
            "mealTime" +
              key[0].toUpperCase() + key.slice(1)
          );
          if (bulkInput) bulkInput.value = input.value;
        }
        if (saveCookingSettings()) {
          updateCookingStatus("食事時間を保存しました。");
        }
      });
    });
  });

  // 開始時点の鍋拡張・料理チャンス（自動保存）
  [
    ["initialPotExpansion", "initialPotExpansion"],
    ["initialTastyChance", "initialTastyChance"]
  ].forEach(([elementId, key]) => {
    const input = document.getElementById(elementId);
    if (!input) return;
    input.addEventListener("change", () => {
      cookingSettings[key] = input.value;
      if (saveCookingSettings()) {
        updateCookingStatus("開始時点の設定を保存しました。");
      }
    });
  });

  // 食材在庫の入力（入力のたびに自動保存）
  INGREDIENT_LIST.forEach(ingredient => {
    const input = document.getElementById(
      `ingredientStock_${ingredient.key}`
    );

    if (!input) return;

    input.inputMode = "numeric";

    input.addEventListener("input", () => {
      // 空欄の間は0として保存し、入力欄は書き換えない
      // （消してから入力し直せるようにするため）
      if (input.value === "") {
        cookingSettings.ingredientStock[ingredient.key] = 0;
      } else {
        const number = Number(input.value);

        if (!Number.isFinite(number) || number < 0) return;

        cookingSettings.ingredientStock[ingredient.key] =
          Math.floor(number);
      }

      if (saveCookingSettings()) {
        updateCookingStatus("食材在庫を保存しました。");
      }
    });

    // 入力を終えたら表示を整数に整える
    input.addEventListener("change", () => {
      const value = normalizeStockValue(input.value);

      cookingSettings.ingredientStock[ingredient.key] = value;
      input.value = value;

      if (saveCookingSettings()) {
        updateCookingStatus("食材在庫を保存しました。");
      }
    });
  });

  // 食材在庫の一括クリア
  const clearButton = document.getElementById("ingredientStockClear");

  if (clearButton) {
    clearButton.addEventListener("click", () => {
      if (getIngredientStockTotal() === 0) {
        updateCookingStatus("食材在庫はすでにすべて0です。");
        return;
      }

      const confirmed = confirm(
        "食材在庫をすべて0にしますか？"
      );

      if (!confirmed) return;

      INGREDIENT_LIST.forEach(ingredient => {
        cookingSettings.ingredientStock[ingredient.key] = 0;
      });

      if (saveCookingSettings()) {
        renderCookingSettings();
        updateCookingStatus("食材在庫をすべて0にしました。");
      }
    });
  }

  // 食材バッグ容量の入力
  const bagCapacityInput =
    document.getElementById("ingredientBagCapacity");

  if (bagCapacityInput) {
    bagCapacityInput.inputMode = "numeric";

    bagCapacityInput.addEventListener("input", () => {
      if (bagCapacityInput.value === "") {
        cookingSettings.ingredientBagCapacity = "";
      } else {
        const number = Number(bagCapacityInput.value);

        if (!Number.isFinite(number) || number < 1) return;

        cookingSettings.ingredientBagCapacity =
          String(Math.floor(number));
      }

      if (saveCookingSettings()) {
        updateCookingStatus("食材バッグ容量を保存しました。");
      }
    });

    bagCapacityInput.addEventListener("change", () => {
      const value = normalizeBagCapacity(bagCapacityInput.value);

      cookingSettings.ingredientBagCapacity = value;
      bagCapacityInput.value = value;

      if (saveCookingSettings()) {
        updateCookingStatus("食材バッグ容量を保存しました。");
      }
    });
  }

  // スクリーンショットから食材在庫を読み取る
  setupIngredientBagScreenshot();
}

/* =========================================
   62.5 食材バッグのスクリーンショット読み取り（OCR）
   - OCRエンジン：Tesseract.js（Apache License 2.0）
     https://github.com/naptha/tesseract.js
     ライブラリと言語データ（jpn / eng）は初回のみ
     CDN（cdn.jsdelivr.net）からダウンロードする。
   - 画像は端末内（ブラウザ内）で処理し、外部へ送信しない。
   - 公式画像・ロゴ等の素材は使用しない。
========================================= */

const TESSERACT_CDN_URL =
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

let tesseractLoadPromise = null;
let bagOcrWorkerPromise = null;

// OCR結果の表記ゆれを吸収する（空白・記号除去、小書き仮名の統一など）
function normalizeOcrText(text) {
  const smallKana = {
    "ァ": "ア", "ィ": "イ", "ゥ": "ウ", "ェ": "エ", "ォ": "オ",
    "ッ": "ツ", "ャ": "ヤ", "ュ": "ユ", "ョ": "ヨ", "ヮ": "ワ",
    "ぁ": "あ", "ぃ": "い", "ぅ": "う", "ぇ": "え", "ぉ": "お",
    "っ": "つ", "ゃ": "や", "ゅ": "ゆ", "ょ": "よ", "ゎ": "わ"
  };

  return String(text || "")
    .replace(/[０-９]/g, ch =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[Ａ-Ｚａ-ｚ]/g, ch =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .split("")
    .map(ch => smallKana[ch] || ch)
    .join("")
    .replace(/[\s　_・.,、。:：;；|｜/／\\()（）[\]【】「」『』<>＜＞"'`~^=+*※#@!！?？-]/g, "");
}

function ocrEditDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }

  return dp[a.length][b.length];
}

// OCRの単語列（text と bbox）から食材名と個数を対応付ける
// 戻り値：{ stock: {食材key: 個数}, capacity: バッグ容量 or null }
function parseIngredientBagOcr(words, fullText) {
  const stock = {};
  let capacity = null;

  const capacityMatch = String(fullText || "").match(
    /(\d{2,4})\s*[/／]\s*(\d{2,4})/
  );
  if (capacityMatch) {
    const cap = Number(capacityMatch[2]);
    if (cap >= 100 && cap <= 9999) capacity = cap;
  }

  const usableWords = (words || []).filter(
    word => word && word.text && word.bbox
  );
  if (usableWords.length === 0) return { stock, capacity };

  // 個数バッジ（xNN形式）を抽出する。「x」と数字が分かれた場合も拾う
  const countBadges = [];
  const sortedByPos = [...usableWords].sort(
    (a, b) => a.bbox.y0 - b.bbox.y0 || a.bbox.x0 - b.bbox.x0
  );

  sortedByPos.forEach((word, index) => {
    const text = normalizeOcrText(word.text);
    const match = text.match(/^[xX×](\d{1,4})$/);
    if (match) {
      countBadges.push({
        count: Number(match[1]),
        bbox: word.bbox,
        used: false
      });
      return;
    }
    if (/^[xX×]$/.test(text)) {
      const next = sortedByPos[index + 1];
      if (next) {
        const nextText = normalizeOcrText(next.text);
        const sameLine =
          Math.abs(next.bbox.y0 - word.bbox.y0) <
          Math.max(10, (word.bbox.y1 - word.bbox.y0) * 0.8);
        if (/^\d{1,4}$/.test(nextText) && sameLine) {
          countBadges.push({
            count: Number(nextText),
            bbox: {
              x0: word.bbox.x0,
              y0: Math.min(word.bbox.y0, next.bbox.y0),
              x1: next.bbox.x1,
              y1: Math.max(word.bbox.y1, next.bbox.y1)
            },
            used: false
          });
        }
      }
    }
  });

  // 単語を行にまとめ、1文字ごとのおおよその位置を作る
  const lines = [];
  [...usableWords]
    .sort((a, b) =>
      (a.bbox.y0 + a.bbox.y1) / 2 - (b.bbox.y0 + b.bbox.y1) / 2)
    .forEach(word => {
      const centerY = (word.bbox.y0 + word.bbox.y1) / 2;
      const height = Math.max(1, word.bbox.y1 - word.bbox.y0);
      let line = lines.find(
        item => Math.abs(item.centerY - centerY) < height * 0.7
      );
      if (!line) {
        line = { centerY, words: [] };
        lines.push(line);
      }
      line.words.push(word);
    });

  const lineChars = lines.map(line => {
    const chars = [];
    [...line.words]
      .sort((a, b) => a.bbox.x0 - b.bbox.x0)
      .forEach(word => {
        const text = normalizeOcrText(word.text);
        if (!text) return;
        const width = Math.max(1, word.bbox.x1 - word.bbox.x0);
        [...text].forEach((ch, i) => {
          chars.push({
            ch,
            x0: word.bbox.x0 + (width * i) / text.length,
            x1: word.bbox.x0 + (width * (i + 1)) / text.length,
            y0: word.bbox.y0,
            y1: word.bbox.y1
          });
        });
      });
    return chars;
  });

  // 食材名をあいまい照合する（編集距離1まで）
  const nameMatches = [];
  INGREDIENT_LIST.forEach(ingredient => {
    const target = normalizeOcrText(ingredient.name);
    let best = null;

    lineChars.forEach(chars => {
      const lineText = chars.map(item => item.ch).join("");
      for (
        let length = Math.max(3, target.length - 1);
        length <= target.length + 1;
        length++
      ) {
        for (let start = 0; start + length <= lineText.length; start++) {
          const windowText = lineText.slice(start, start + length);
          const distance = ocrEditDistance(windowText, target);
          if (distance > 1) continue;
          if (!best || distance < best.distance) {
            const span = chars.slice(start, start + length);
            best = {
              key: ingredient.key,
              distance,
              bbox: {
                x0: Math.min(...span.map(item => item.x0)),
                y0: Math.min(...span.map(item => item.y0)),
                x1: Math.max(...span.map(item => item.x1)),
                y1: Math.max(...span.map(item => item.y1))
              }
            };
          }
        }
      }
    });

    if (best) nameMatches.push(best);
  });

  // 同じ場所を複数の食材が取り合ったら、距離が小さい方を残す
  nameMatches.sort((a, b) => a.distance - b.distance);
  const accepted = [];
  nameMatches.forEach(match => {
    const overlaps = accepted.some(other => {
      const xOverlap =
        Math.min(match.bbox.x1, other.bbox.x1) -
        Math.max(match.bbox.x0, other.bbox.x0);
      const yOverlap =
        Math.min(match.bbox.y1, other.bbox.y1) -
        Math.max(match.bbox.y0, other.bbox.y0);
      return xOverlap > 0 && yOverlap > 0;
    });
    if (!overlaps) accepted.push(match);
  });

  // 食材名の少し上にある個数バッジを対応付ける
  const assignments = [];
  accepted.forEach(match => {
    const nameWidth = match.bbox.x1 - match.bbox.x0;
    const nameHeight = Math.max(1, match.bbox.y1 - match.bbox.y0);
    const nameCenterX = (match.bbox.x0 + match.bbox.x1) / 2;

    countBadges.forEach(badge => {
      const badgeCenterX = (badge.bbox.x0 + badge.bbox.x1) / 2;
      const gap = match.bbox.y0 - badge.bbox.y1;
      const horizontalOk =
        badgeCenterX >= match.bbox.x0 - nameWidth * 0.4 &&
        badgeCenterX <= match.bbox.x1 + nameWidth * 0.4;
      // バッジは食材名の上にある（少しの重なりは許容）
      const verticalOk =
        gap > -nameHeight * 0.6 && gap < nameHeight * 5;

      if (horizontalOk && verticalOk) {
        assignments.push({
          key: match.key,
          badge,
          score:
            Math.abs(gap) + Math.abs(badgeCenterX - nameCenterX)
        });
      }
    });
  });

  assignments
    .sort((a, b) => a.score - b.score)
    .forEach(assignment => {
      if (assignment.badge.used) return;
      if (stock[assignment.key] !== undefined) return;
      assignment.badge.used = true;
      stock[assignment.key] = assignment.badge.count;
    });

  return { stock, capacity };
}

// Tesseract.jsをCDNから遅延読み込みする
function loadTesseractLibrary() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractLoadPromise) return tesseractLoadPromise;

  tesseractLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TESSERACT_CDN_URL;
    script.async = true;
    const timer = setTimeout(() => {
      tesseractLoadPromise = null;
      reject(new Error(
        "読み取り用ライブラリのダウンロードが" +
        "タイムアウトしました。ネット接続を確認してください。"
      ));
    }, 30000);
    script.onload = () => {
      clearTimeout(timer);
      if (window.Tesseract) {
        resolve(window.Tesseract);
      } else {
        tesseractLoadPromise = null;
        reject(new Error("Tesseract.jsを読み込めませんでした。"));
      }
    };
    script.onerror = () => {
      clearTimeout(timer);
      tesseractLoadPromise = null;
      reject(new Error(
        "読み取り用ライブラリをダウンロードできませんでした。" +
        "ネット接続を確認してください。"
      ));
    };
    document.head.appendChild(script);
  });

  return tesseractLoadPromise;
}

function getBagOcrWorker(onProgress) {
  if (!bagOcrWorkerPromise) {
    bagOcrWorkerPromise = loadTesseractLibrary()
      .then(Tesseract =>
        Tesseract.createWorker(["jpn", "eng"], 1, {
          logger: message => {
            if (onProgress) onProgress(message);
          }
        })
      )
      .catch(error => {
        bagOcrWorkerPromise = null;
        throw error;
      });
  }
  return bagOcrWorkerPromise;
}

function extractOcrWords(data) {
  if (!data) return [];
  if (Array.isArray(data.words) && data.words.length > 0) {
    return data.words;
  }
  const words = [];
  (data.blocks || []).forEach(block =>
    (block.paragraphs || []).forEach(paragraph =>
      (paragraph.lines || []).forEach(line =>
        (line.words || []).forEach(word => words.push(word))
      )
    )
  );
  return words;
}

function setupIngredientBagScreenshot() {
  const fileInput = document.getElementById(
    "ingredientBagScreenshot"
  );
  const readButton = document.getElementById(
    "ingredientBagScreenshotRead"
  );
  const zeroMissingInput = document.getElementById(
    "ingredientBagScreenshotZeroMissing"
  );
  const status = document.getElementById(
    "ingredientBagScreenshotStatus"
  );

  if (!fileInput || !readButton || !status) return;

  readButton.addEventListener("click", async () => {
    const files = [...(fileInput.files || [])];

    if (files.length === 0) {
      status.textContent =
        "先にバッグ画面のスクリーンショットを選んでください。";
      return;
    }

    readButton.disabled = true;
    status.textContent =
      "読み取りの準備をしています…" +
      "（初回はライブラリと言語データのダウンロードに" +
      "時間がかかります。画像は端末内で処理されます）";

    try {
      const worker = await getBagOcrWorker(message => {
        if (message.status === "recognizing text") {
          status.textContent =
            `スクリーンショットを読み取っています… ` +
            `${Math.round((message.progress || 0) * 100)}%`;
        }
      });

      // 複数枚の場合は順に読み取り、同じ食材は後の画像を優先する
      const mergedStock = {};
      let mergedCapacity = null;

      for (let i = 0; i < files.length; i++) {
        status.textContent =
          `スクリーンショットを読み取っています… ` +
          `（${i + 1}/${files.length}枚目）`;
        const { data } = await worker.recognize(
          files[i],
          {},
          { blocks: true }
        );
        const parsed = parseIngredientBagOcr(
          extractOcrWords(data),
          data.text
        );
        Object.assign(mergedStock, parsed.stock);
        if (parsed.capacity !== null) {
          mergedCapacity = parsed.capacity;
        }
      }

      const detected = INGREDIENT_LIST.filter(
        ingredient => mergedStock[ingredient.key] !== undefined
      );

      if (detected.length === 0) {
        status.textContent =
          "食材を読み取れませんでした。" +
          "「バッグ - 食材」画面のスクリーンショットか、" +
          "食材名と個数が写っているか確認してください。" +
          "在庫は変更していません。";
        return;
      }

      detected.forEach(ingredient => {
        cookingSettings.ingredientStock[ingredient.key] =
          mergedStock[ingredient.key];
      });

      const missing = INGREDIENT_LIST.filter(
        ingredient => mergedStock[ingredient.key] === undefined
      );

      if (zeroMissingInput && zeroMissingInput.checked) {
        missing.forEach(ingredient => {
          cookingSettings.ingredientStock[ingredient.key] = 0;
        });
      }

      if (mergedCapacity !== null) {
        cookingSettings.ingredientBagCapacity =
          String(mergedCapacity);
      }

      if (saveCookingSettings()) {
        renderCookingSettings();
        const detectedText = detected
          .map(ingredient =>
            `${ingredient.name} ${mergedStock[ingredient.key]}個`)
          .join("、");
        const missingText = missing.length > 0
          ? `読み取れなかった食材（${missing
              .map(ingredient => ingredient.name)
              .join("、")}）は` +
            (zeroMissingInput && zeroMissingInput.checked
              ? "0にしました。"
              : "今の値を保持しています。")
          : "";
        const capacityText = mergedCapacity !== null
          ? `食材バッグ容量は${mergedCapacity}個に更新しました。`
          : "";
        status.textContent =
          `読み取りました：${detectedText}。` +
          missingText +
          capacityText +
          "違うところがあれば入力欄で手入力で直してください。";
        updateCookingStatus(
          "スクリーンショットから食材在庫を読み取りました。"
        );
      }
    } catch (error) {
      console.error("スクリーンショットの読み取りに失敗しました。", error);
      status.textContent =
        "読み取りに失敗しました。" +
        (error && error.message ? error.message : "") +
        "ネット接続を確認するか、手入力で入力してください。" +
        "在庫は変更していません。";
    } finally {
      readButton.disabled = false;
    }
  });
}


/* =========================================
   63. イベント設定の定数・読み込み・保存
========================================= */

// ポケモンのタイプ18種類
const POKEMON_TYPES = [
  "ノーマル", "ほのお", "みず", "でんき", "くさ", "こおり",
  "かくとう", "どく", "じめん", "ひこう", "エスパー", "むし",
  "いわ", "ゴースト", "ドラゴン", "あく", "はがね", "フェアリー"
];

// とくいなもの
const POKEMON_SPECIALTIES = [
  { value: "berry", label: "きのみタイプ" },
  { value: "ingredient", label: "食材タイプ" },
  { value: "skill", label: "スキルタイプ" },
  { value: "allround", label: "オールタイプ" }
];

// ボーナス項目の定義
// elementIdはHTMLの選択欄ID、defaultValueは「なし」の値
const EVENT_TARGET_BONUS_FIELDS = [
  { key: "berry", elementId: "eventTargetBerry", label: "きのみ", defaultValue: "0", format: value => `+${value}` },
  { key: "ingredient", elementId: "eventTargetIngredient", label: "食材", defaultValue: "0", format: value => `+${value}` },
  { key: "skillChance", elementId: "eventTargetSkillChance", label: "スキル確率", defaultValue: "1", format: value => `×${value}` },
  { key: "skillLevel", elementId: "eventTargetSkillLevel", label: "スキルレベル", defaultValue: "0", format: value => `+${value}` },
  // 最大所持数は「+8」などの加算と「×1.5」の倍率が混在するため文字列のまま保持する
  { key: "inventory", elementId: "eventTargetInventory", label: "最大所持数", defaultValue: "0", format: value => value === "1.5" ? "×1.5" : `+${value}` }
];

const EVENT_ALL_BONUS_FIELDS = [
  { key: "inventory", elementId: "eventAllInventory", label: "最大所持数（全体）", defaultValue: "0", format: value => `+${value}` },
  { key: "dreamShards", elementId: "eventDreamShards", label: "メインスキルのゆめのかけら量", defaultValue: "1", format: value => `×${value}` },
  { key: "ingredientGet", elementId: "eventIngredientGet", label: "食材ゲットS", defaultValue: "1", format: value => `×${value}` },
  { key: "ingredientSelect", elementId: "eventIngredientSelect", label: "食材セレクトS", defaultValue: "1", format: value => `×${value}` },
  { key: "skillIngredient", elementId: "eventSkillIngredient", label: "メインスキルの食材量", defaultValue: "1", format: value => `×${value}` },
  { key: "berryBurst", elementId: "eventBerryBurst", label: "きのみバースト", defaultValue: "1", format: value => `×${value}` },
  { key: "cooking", elementId: "eventCooking", label: "料理", defaultValue: "1", format: value => `×${value}` },
  { key: "cookingEnergy", elementId: "eventCookingEnergy", label: "料理で回復するげんき", defaultValue: "0", format: value => `+${value}` },
  { key: "potCapacity", elementId: "eventPotCapacity", label: "鍋容量", defaultValue: "1", format: value => `×${value}` }
];

// 公式イベントのプリセット（開催の新しい順。いちばん上が最新）
// 出典: Bulbapedia「List of events in Pokémon Sleep」（2026-12-18確認）
// グッドスリープデー／新月デーは除く。出現率・アメ・EXP等の
// 計算に写せないボーナスは含めず、noteに記す。2週間イベントで
// 週ごとにボーナスが違うものは1週目・2週目を分けて登録する。
// fixedBerries（好物きのみ固定）とfixedCategory（料理カテゴリ固定）は
// Bulbapedia・公式告知で確認（2026-12-19）。好物きのみ固定は
// 原則「固定1種＋残り2種ランダム」で、ランダム分はフィールド設定の
// 値を使う。ホリデー2025は2種固定、三犬リサーチ2025は3種固定
// （EXのメインは3種からランダムのため先頭をメインとする近似）
// ニューイヤー2027は公式告知で確認（2026-12-20）
const EVENT_PRESETS = [
  { id: "preset-newyear-2027-w2", name: "ニューイヤー2027（2週目）", period: "2027/1/4〜1/10", targetType: "all", allBonuses: {cooking: "1.25", researchDreamShards: "1.5"}, note: "全フィールド。出現率・イベント交換所・アメウッウロボ等は未反映" },
  { id: "preset-newyear-2027-w1", name: "ニューイヤー2027（1週目）", period: "2026/12/28〜2027/1/3", targetType: "all", targetBonuses: {skillChance: "1.25", skillLevel: "1"}, note: "全フィールド。1/1ねむけパワー×3・睡眠EXP×2、1/2〜1/3ねむけパワー×1.5・睡眠EXP×1.5、アメ獲得量×1.5、出現率・イベント交換所等は未反映" },
  { id: "preset-holiday-2026", name: "ホリデー2026：ダブルゆめのかけらリサーチ", period: "2026/12/21〜12/27", targetType: "type", targetValue: "こおり", targetBonuses: {ingredient: "1", skillChance: "1.25", skillLevel: "3"}, allBonuses: {dreamShards: "2", researchDreamShards: "2", researchDreamShardsByDay: [2, 2, 2, 2, 3, 2, 3]}, note: "ワカクサ本島／EX。好物きのみはチーゴのみ固定＋残り2種ランダム（EXでメイン固定かは公式明記なしのためメイン固定と推定）。リサーチのかけらは金曜（12/25）と日曜（12/27）の夜のみ×3、他の夜は×2。出現率・色違い・アメブースト等は未反映" , fixedBerries: ["チーゴのみ"] },
  { id: "preset-super-skill-4", name: "連発！スキルウィーク vol.4", period: "2026/12/7〜12/13", targetType: "specialty", targetValue: "skill", targetBonuses: {skillChance: "1.5", skillLevel: "3"} },
  { id: "preset-dream-shard-3", name: "ゆめのかけらGETウィーク vol.3", period: "2026/11/23〜11/29", targetType: "all", targetBonuses: {skillChance: "1.25"}, allBonuses: {dreamShards: "1.5", researchDreamShards: "1.5"} },
  { id: "preset-banquet-1", name: "なんでも！ごちそうウィーク vol.1", period: "2026/11/16〜11/22", targetType: "specialty", targetValue: "ingredient", targetBonuses: {ingredient: "1", inventory: "10"}, note: "料理カテゴリは「なんでも！」固定。ひとくちナッツ追加分・ナッツ料理×1.5・鍋容量+30は未反映" , fixedCategory: "any" },
  { id: "preset-meal-prep-1", name: "事前準備ウィーク vol.1", period: "2026/11/9〜11/15", targetType: "all", allBonuses: {cooking: "1.25"} },
  { id: "preset-halloween-2026", name: "ハロウィン2026：ダブルアメリサーチ", period: "2026/10/26〜11/1", targetType: "type", targetValue: "ゴースト", targetBonuses: {ingredient: "1", skillChance: "1.25", skillLevel: "3"} , fixedBerries: ["クラボのみ"] },
  { id: "preset-growth-6", name: "ポケモン育成ウィーク vol.6", period: "2026/10/12〜10/18", targetType: "all", note: "睡眠EXP・アメのボーナスのみで計算対象外" },
  { id: "preset-cooking-3", name: "てんこもり！料理ウィーク vol.3", period: "2026/10/5〜10/11", targetType: "specialty", targetValue: "ingredient", targetBonuses: {ingredient: "1"}, allBonuses: {potCapacity: "2", cookingEnergy: "5", cooking: "1.25", skillIngredient: "1.5"} },
  { id: "preset-mewtwo-w2", name: "未踏領域リサーチ！ミュウツーを追え（2週目）", period: "2026/9/21〜9/27", targetType: "type", targetValue: "エスパー", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "5"}, allBonuses: {inventory: "15"} , fixedBerries: ["マゴのみ"] },
  { id: "preset-mewtwo-w1", name: "未踏領域リサーチ！ミュウツーを追え（1週目）", period: "2026/9/14〜9/20", targetType: "type", targetValue: "エスパー", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "2"}, allBonuses: {inventory: "8"} , fixedBerries: ["マゴのみ"] },
  { id: "preset-mew-mini", name: "ミュウのミラクルスナップミッション・ミニ", period: "2026/8/31〜9/6", targetType: "all", note: "スナップ関連ボーナスのみで計算対象外" },
  { id: "preset-collab-2026", name: "ポケモンアニメコラボウィーク", period: "2026/8/17〜8/23", targetType: "all", targetBonuses: {skillChance: "1.25"}, allBonuses: {cooking: "1.25"} },
  { id: "preset-summer-2026", name: "サマーフェスティバル2026", period: "2026/8/10〜8/16", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはカレー・シチュー固定" , fixedCategory: "curry" },
  { id: "preset-anniv3-w2", name: "3周年フェスティバル（2週目）", period: "2026/7/20〜7/26", targetType: "all", allBonuses: {cooking: "1.5"} },
  { id: "preset-anniv3-w1", name: "3周年フェスティバル（1週目）", period: "2026/7/13〜7/19", targetType: "all", targetBonuses: {skillChance: "1.5"} },
  { id: "preset-anniv3-prelude", name: "3周年キャンペーン", period: "2026/7/6〜7/12", targetType: "all", note: "睡眠リサーチのゆめのかけら・リサーチEXPのみで計算対象外" },
  { id: "preset-latios-w2", name: "ラティオスとこころのしずく（2週目）", period: "2026/6/15〜6/21", targetType: "type", targetValue: "ドラゴン", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "5"} , fixedBerries: ["ヤチェのみ"] },
  { id: "preset-latios-w1", name: "ラティオスとこころのしずく（1週目）", period: "2026/6/8〜6/14", targetType: "type", targetValue: "ドラゴン", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "2"} , fixedBerries: ["ヤチェのみ"] },
  { id: "preset-dragon-spotlight-1", name: "ポケモンピックアップウィーク（ドラゴン）vol.1", period: "2026/5/25〜5/31", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-berries-2", name: "山盛り！きのみウィーク vol.2", period: "2026/5/11〜5/17", targetType: "specialty", targetValue: "berry", targetBonuses: {berry: "1", inventory: "1.5"}, allBonuses: {berryBurst: "1.4"} },
  { id: "preset-spring-2026", name: "スプリングフェスティバル2026", period: "2026/4/27〜5/3", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはサラダ固定" , fixedCategory: "salad" },
  { id: "preset-latias-w2", name: "ラティアスリサーチ（2週目）", period: "2026/4/13〜4/19", targetType: "specialty", targetValue: "skill", targetBonuses: {ingredient: "1", berry: "1", skillChance: "1.25", skillLevel: "5", inventory: "15"} },
  { id: "preset-latias-w1", name: "ラティアスリサーチ（1週目）", period: "2026/4/6〜4/12", targetType: "specialty", targetValue: "skill", targetBonuses: {ingredient: "1", skillChance: "1.25", skillLevel: "2", inventory: "8"} },
  { id: "preset-skills-spotlight-1", name: "ポケモンピックアップウィーク（スキル）vol.1", period: "2026/3/23〜3/29", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-dream-shard-2", name: "ゆめのかけらGETウィーク vol.2", period: "2026/3/16〜3/22", targetType: "all", targetBonuses: {skillChance: "1.25"}, allBonuses: {dreamShards: "1.5", researchDreamShards: "1.5"} },
  { id: "preset-pokemon-day-1", name: "Pokémon Day記念キャンペーン vol.1", period: "2026/3/2〜3/8", targetType: "all", targetBonuses: {skillChance: "1.25", skillLevel: "1"}, allBonuses: {cooking: "1.25"} },
  { id: "preset-mew-snapshot", name: "ミュウのミラクルスナップミッション", period: "2026/2/27〜3/29", targetType: "all", note: "スナップ関連ボーナスのみで計算対象外" },
  { id: "preset-valentine-2026", name: "バレンタイン2026", period: "2026/2/9〜2/15", targetType: "all", allBonuses: {cooking: "1.5", skillIngredient: "1.25"}, note: "料理カテゴリはデザート・ドリンク固定" , fixedCategory: "dessert" },
  { id: "preset-super-skill-3", name: "連発！スキルウィーク vol.3", period: "2026/1/19〜1/25", targetType: "specialty", targetValue: "skill", targetBonuses: {skillChance: "1.5", skillLevel: "3"} },
  { id: "preset-newyear-2026-w2", name: "ニューイヤー2026（2週目）", period: "2026/1/5〜1/11", targetType: "all", allBonuses: {cooking: "1.25"} },
  { id: "preset-newyear-2026-w1", name: "ニューイヤー2026（1週目）", period: "2025/12/29〜2026/1/4", targetType: "all", targetBonuses: {skillChance: "1.25", skillLevel: "1"} },
  { id: "preset-holiday-2025", name: "ホリデー2025：ダブルゆめのかけらリサーチ", period: "2025/12/22〜12/28", targetType: "type", targetValue: ["こおり", "はがね"], targetBonuses: {ingredient: "1", skillChance: "1.25", skillLevel: "3"}, allBonuses: {dreamShards: "2", researchDreamShards: "2"} , fixedBerries: ["チーゴのみ", "ベリブのみ"] },
  { id: "preset-cooking-2", name: "てんこもり！料理ウィーク vol.2", period: "2025/12/1〜12/7", targetType: "specialty", targetValue: "ingredient", targetBonuses: {ingredient: "1"}, allBonuses: {potCapacity: "2", cookingEnergy: "5", ingredientGet: "1.5", ingredientSelect: "1.5", cooking: "1.25"} },
  { id: "preset-amber-debut", name: "アンバー渓谷登場キャンペーン", period: "2025/11/10〜11/23", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-halloween-2025", name: "ハロウィン2025：ダブルアメリサーチ", period: "2025/10/27〜11/2", targetType: "type", targetValue: "ゴースト", targetBonuses: {ingredient: "1", skillChance: "1.25", skillLevel: "3"} , fixedBerries: ["クラボのみ"] },
  { id: "preset-discovery-2", name: "寝顔発見ウィーク vol.2", period: "2025/10/4〜10/12", targetType: "all", allBonuses: {cooking: "1.25"} },
  { id: "preset-berries-1", name: "山盛り！きのみウィーク vol.1", period: "2025/9/29〜10/5", targetType: "specialty", targetValue: "berry", targetBonuses: {berry: "1"}, allBonuses: {berryBurst: "1.4"} },
  { id: "preset-legendary-2025-w2", name: "ライコウ・エンテイ・スイクンリサーチ（2週目）", period: "2025/9/15〜9/21", targetType: "type", targetValue: ["でんき", "ほのお", "みず"], targetBonuses: {skillChance: "1.25", skillLevel: "5"}, allBonuses: {cooking: "1.1"} , fixedBerries: ["ウブのみ", "ヒメリのみ", "オレンのみ"] },
  { id: "preset-legendary-2025-w1", name: "ライコウ・エンテイ・スイクンリサーチ（1週目）", period: "2025/9/8〜9/14", targetType: "type", targetValue: ["でんき", "ほのお", "みず"], targetBonuses: {skillChance: "1.25", skillLevel: "3"}, allBonuses: {cooking: "1.1"} , fixedBerries: ["ウブのみ", "ヒメリのみ", "オレンのみ"] },
  { id: "preset-triple-type", name: "トリプルタイプウィーク", period: "2025/8/25〜8/31", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-super-skill-2", name: "連発！スキルウィーク vol.2", period: "2025/8/11〜8/17", targetType: "specialty", targetValue: "skill", targetBonuses: {skillChance: "1.5", skillLevel: "3"} },
  { id: "preset-anniv2-w2", name: "2周年フェスティバル（2週目）", period: "2025/7/21〜7/27", targetType: "all", allBonuses: {cooking: "1.5"} },
  { id: "preset-anniv2-w1", name: "2周年フェスティバル（1週目）", period: "2025/7/14〜7/20", targetType: "all", targetBonuses: {skillChance: "1.5"} },
  { id: "preset-anniv2-prelude", name: "2周年キャンペーン", period: "2025/7/7〜7/13", targetType: "all", allBonuses: {potCapacity: "1.5"} },
  { id: "preset-summer-2025", name: "サマーフェスティバル2025", period: "2025/6/23〜6/29", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはカレー・シチュー固定" , fixedCategory: "curry" },
  { id: "preset-cooking-1", name: "てんこもり！料理ウィーク vol.1", period: "2025/6/9〜6/15", targetType: "specialty", targetValue: "ingredient", targetBonuses: {ingredient: "1"}, allBonuses: {potCapacity: "1.6", cookingEnergy: "5", ingredientGet: "1.5", ingredientSelect: "1.5", cooking: "1.5"} },
  { id: "preset-growth-5", name: "ポケモン育成ウィーク vol.5", period: "2025/5/19〜5/25", targetType: "all", note: "睡眠EXP・アメのボーナスのみで計算対象外" },
  { id: "preset-spring-2025", name: "スプリングフェスティバル2025", period: "2025/5/5〜5/11", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはサラダ固定" , fixedCategory: "salad" },
  { id: "preset-dream-shard-1", name: "ゆめのかけらGETウィーク vol.1", period: "2025/4/21〜4/27", targetType: "all", targetBonuses: {skillChance: "1.25"}, allBonuses: {dreamShards: "1.5", researchDreamShards: "1.5"} },
  { id: "preset-cresselia-w2", name: "クレセリアvsダークライ（2週目）", period: "2025/4/7〜4/13", targetType: "type", targetValue: "エスパー", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "3"} , fixedBerries: ["マゴのみ"] },
  { id: "preset-cresselia-w1", name: "クレセリアvsダークライ（1週目）", period: "2025/3/31〜4/6", targetType: "type", targetValue: "エスパー", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "1"} , fixedBerries: ["マゴのみ"] },
  { id: "preset-psychic-week", name: "エスパータイプウィーク", period: "2025/3/17〜3/23", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-growth-4", name: "ポケモン育成ウィーク vol.4", period: "2025/2/24〜3/2", targetType: "all", note: "睡眠EXP・アメのボーナスのみで計算対象外" },
  { id: "preset-valentine-2025", name: "バレンタイン2025", period: "2025/2/10〜2/16", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはデザート・ドリンク固定" , fixedCategory: "dessert" },
  { id: "preset-super-skill-1", name: "連発！スキルウィーク vol.1", period: "2025/1/20〜1/26", targetType: "specialty", targetValue: "skill", targetBonuses: {skillChance: "1.5", skillLevel: "3"} },
  { id: "preset-newyear-2025-w2", name: "ニューイヤー2025（2週目）", period: "2025/1/6〜1/12", targetType: "all", allBonuses: {cooking: "1.25"} },
  { id: "preset-newyear-2025-w1", name: "ニューイヤー2025（1週目）", period: "2024/12/30〜2025/1/5", targetType: "all", targetBonuses: {skillChance: "1.25", skillLevel: "1"} },
  { id: "preset-holiday-2024", name: "ホリデー2024：ダブルゆめのかけらリサーチ", period: "2024/12/23〜12/29", targetType: "type", targetValue: "こおり", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "1"}, allBonuses: {dreamShards: "2", researchDreamShards: "2"} , fixedBerries: ["チーゴのみ"] },
  { id: "preset-growth-3", name: "ポケモン育成ウィーク vol.3", period: "2024/12/9〜12/15", targetType: "all", note: "睡眠EXP・アメのボーナスのみで計算対象外" },
  { id: "preset-eevee-2024", name: "イーブイウィーク2024", period: "2024/11/18〜11/24", targetType: "all", targetBonuses: {skillChance: "1.5"} },
  { id: "preset-halloween-2024", name: "ハロウィン2024：ダブルアメリサーチ", period: "2024/10/28〜11/3", targetType: "type", targetValue: "ゴースト", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "1"} , fixedBerries: ["クラボのみ"] },
  { id: "preset-old-gold-debut", name: "ゴールド旧発電所登場キャンペーン", period: "2024/10/7〜10/20", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-discovery-1", name: "寝顔発見ウィーク", period: "2024/9/23〜9/29", targetType: "all", allBonuses: {cooking: "1.25"} },
  { id: "preset-suicune-w2", name: "スイクンリサーチ（2週目）", period: "2024/9/9〜9/15", targetType: "type", targetValue: "みず", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "3"} , fixedBerries: ["オレンのみ"] },
  { id: "preset-suicune-w1", name: "スイクンリサーチ（1週目）", period: "2024/9/2〜9/8", targetType: "type", targetValue: "みず", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "1"} , fixedBerries: ["オレンのみ"] },
  { id: "preset-water-week", name: "みずタイプウィーク", period: "2024/8/19〜8/25", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-growth-2", name: "ポケモン育成ウィーク vol.2", period: "2024/8/5〜8/11", targetType: "all", note: "睡眠EXP・アメのボーナスのみで計算対象外" },
  { id: "preset-anniv1-w2", name: "1周年フェスティバル（2週目）", period: "2024/7/22〜7/28", targetType: "all", allBonuses: {cooking: "1.5"} },
  { id: "preset-anniv1-w1", name: "1周年フェスティバル（1週目）", period: "2024/7/15〜7/21", targetType: "all", targetBonuses: {skillChance: "1.5"} },
  { id: "preset-anniv1-gift", name: "1周年記念ギフトウィーク", period: "2024/7/8〜7/14", targetType: "all", note: "睡眠ポイント配布のみで計算対象外" },
  { id: "preset-growth-1", name: "ポケモン育成ウィーク vol.1", period: "2024/7/1〜7/7", targetType: "all", note: "睡眠EXP・アメのボーナスのみで計算対象外" },
  { id: "preset-summer-2024", name: "サマーフェスティバル2024", period: "2024/6/17〜6/23", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはカレー・シチュー固定" , fixedCategory: "curry" },
  { id: "preset-entei-w2", name: "エンテイリサーチ（2週目）", period: "2024/5/27〜6/2", targetType: "type", targetValue: "ほのお", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "3"} , fixedBerries: ["ヒメリのみ"] },
  { id: "preset-entei-w1", name: "エンテイリサーチ（1週目）", period: "2024/5/20〜5/26", targetType: "type", targetValue: "ほのお", targetBonuses: {ingredient: "1", skillChance: "1.5", skillLevel: "1"} , fixedBerries: ["ヒメリのみ"] },
  { id: "preset-fire-week", name: "ほのおタイプウィーク", period: "2024/5/6〜5/12", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-flower-2024", name: "フラワーフェスティバル2024", period: "2024/4/22〜4/28", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはサラダ固定" , fixedCategory: "salad" },
  { id: "preset-raikou-2024", name: "ライコウリサーチ", period: "2024/3/25〜4/7", targetType: "type", targetValue: "でんき", targetBonuses: {ingredient: "1", skillChance: "1.5"} , fixedBerries: ["ウブのみ"] },
  { id: "preset-electric-week", name: "でんきタイプウィーク", period: "2024/3/11〜3/17", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-valentine-2024", name: "バレンタイン2024", period: "2024/2/12〜2/18", targetType: "all", allBonuses: {cooking: "1.5"}, note: "料理カテゴリはデザート・ドリンク固定" , fixedCategory: "dessert" },
  { id: "preset-lapis-debut", name: "ラピスラズリ湖畔登場キャンペーン", period: "2024/1/29〜2/11", targetType: "all", note: "出現率アップのみで計算対象外" },
  { id: "preset-newyear-2024", name: "ニューイヤー2024", period: "2024/1/1〜1/7", targetType: "all", note: "睡眠EXP・睡眠ポイントのみで計算対象外" },
  { id: "preset-holiday-2023", name: "ホリデー2023：ダブルゆめのかけらリサーチ", period: "2023/12/18〜12/24", targetType: "all", allBonuses: {dreamShards: "2", researchDreamShards: "2"} , fixedBerries: ["チーゴのみ"] },
  { id: "preset-eevee-2023", name: "イーブイウィーク2023", period: "2023/11/20〜11/26", targetType: "all", targetBonuses: {skillChance: "1.5"} },
  { id: "preset-halloween-2023", name: "ハロウィン2023：ダブルアメリサーチ", period: "2023/10/30〜11/5", targetType: "all", note: "アメ・出現率のボーナスのみで計算対象外" },
].map(preset => ({
  targetValue: "",
  ...preset,
  targetBonuses: {
    ...createDefaultEventBonuses(EVENT_TARGET_BONUS_FIELDS),
    ...(preset.targetBonuses || {})
  },
  allBonuses: {
    ...createDefaultEventBonuses(EVENT_ALL_BONUS_FIELDS),
    ...(preset.allBonuses || {})
  }
}));

function findEventPreset(id) {
  return EVENT_PRESETS.find(preset => preset.id === id) || null;
}

function createDefaultEventBonuses(fields) {
  const bonuses = {};

  fields.forEach(field => {
    bonuses[field.key] = field.defaultValue;
  });

  return bonuses;
}

function createDefaultEventSettings() {
  return {
    // 適用中のイベントID（"none"はイベントなし）
    selectedEventId: "none",
    customEvents: []
  };
}

// 保存されたカスタムイベント1件を整える（不正な場合はnull）
function normalizeCustomEvent(savedEvent) {
  if (
    !savedEvent ||
    typeof savedEvent.id !== "string" ||
    savedEvent.id === "" ||
    typeof savedEvent.name !== "string" ||
    savedEvent.name.trim() === ""
  ) {
    return null;
  }

  const targetType = ["all", "type", "specialty"]
    .includes(savedEvent.targetType)
    ? savedEvent.targetType
    : "all";

  let targetValue = "";

  if (targetType === "type" &&
      POKEMON_TYPES.includes(savedEvent.targetValue)) {
    targetValue = savedEvent.targetValue;
  } else if (targetType === "specialty" &&
      POKEMON_SPECIALTIES.some(
        specialty => specialty.value === savedEvent.targetValue
      )) {
    targetValue = savedEvent.targetValue;
  }

  // 対象条件に値が必要なのに無い場合は不正データとして扱う
  if (targetType !== "all" && targetValue === "") {
    return null;
  }

  const normalizeBonuses = (fields, savedBonuses) => {
    const bonuses = createDefaultEventBonuses(fields);

    fields.forEach(field => {
      const savedValue = savedBonuses
        ? String(savedBonuses[field.key] ?? "")
        : "";

      // 選択肢として存在する値だけを受け付ける
      const select = document.getElementById(field.elementId);
      const validValues = select
        ? Array.from(select.options).map(option => option.value)
        : [];

      if (validValues.includes(savedValue)) {
        bonuses[field.key] = savedValue;
      }
    });

    return bonuses;
  };

  return {
    id: savedEvent.id,
    name: savedEvent.name.trim(),
    targetType,
    targetValue,
    targetBonuses: normalizeBonuses(
      EVENT_TARGET_BONUS_FIELDS,
      savedEvent.targetBonuses
    ),
    allBonuses: normalizeBonuses(
      EVENT_ALL_BONUS_FIELDS,
      savedEvent.allBonuses
    ),
    fixedBerries: Array.isArray(savedEvent.fixedBerries)
      ? savedEvent.fixedBerries
          .filter(berry => BERRY_LIST.includes(berry))
          .slice(0, 3)
      : [],
    fixedCategory: ["curry", "salad", "dessert", "any"]
      .includes(savedEvent.fixedCategory)
      ? savedEvent.fixedCategory
      : ""
  };
}

function loadEventSettings() {
  const defaults = createDefaultEventSettings();

  try {
    const savedData = localStorage.getItem(EVENT_SETTINGS_STORAGE_KEY);

    if (!savedData) {
      eventSettings = defaults;
      return;
    }

    const parsedData = JSON.parse(savedData);
    const savedEvents = Array.isArray(parsedData.customEvents)
      ? parsedData.customEvents
      : [];

    const customEvents = savedEvents
      .map(normalizeCustomEvent)
      .filter(event => event !== null);

    const selectedEventId =
      parsedData.selectedEventId === "none" ||
      findEventPreset(parsedData.selectedEventId) ||
      customEvents.some(
        event => event.id === parsedData.selectedEventId
      )
        ? parsedData.selectedEventId
        : "none";

    eventSettings = { selectedEventId, customEvents };

  } catch (error) {
    console.error("イベント設定の読み込みに失敗しました。", error);
    eventSettings = defaults;
  }
}

function saveEventSettings() {
  try {
    localStorage.setItem(
      EVENT_SETTINGS_STORAGE_KEY,
      JSON.stringify(eventSettings)
    );

    return true;

  } catch (error) {
    console.error("イベント設定の保存に失敗しました。", error);
    updateEventStatus("イベント設定を保存できませんでした。");
    return false;
  }
}

// 適用中のイベントを取得する（イベントなしの場合はnull）
// 計算処理からはこの関数で参照する
function getSelectedEvent() {
  if (eventSettings.selectedEventId === "none") {
    return null;
  }

  return (
    findEventPreset(eventSettings.selectedEventId) ||
    eventSettings.customEvents.find(
      event => event.id === eventSettings.selectedEventId
    ) ||
    null
  );
}


/* =========================================
   64. イベント内容の要約表示
========================================= */

function getEventTargetLabel(event) {
  if (event.targetType === "type") {
    const types = Array.isArray(event.targetValue)
      ? event.targetValue
      : [event.targetValue];
    return types.map(type => `${type}タイプ`).join("・");
  }

  if (event.targetType === "specialty") {
    const specialty = POKEMON_SPECIALTIES.find(
      item => item.value === event.targetValue
    );

    return specialty ? specialty.label : "";
  }

  return "すべて";
}

function summarizeEventBonuses(fields, bonuses) {
  return fields
    .filter(field => bonuses[field.key] !== field.defaultValue)
    .map(field =>
      `${field.label}${field.format(bonuses[field.key])}`
    );
}

function summarizeCustomEvent(event) {
  const parts = [
    `対象：${getEventTargetLabel(event)}`,
    ...summarizeEventBonuses(
      EVENT_TARGET_BONUS_FIELDS,
      event.targetBonuses
    ),
    ...summarizeEventBonuses(
      EVENT_ALL_BONUS_FIELDS,
      event.allBonuses
    )
  ];

  if (Array.isArray(event.fixedBerries) &&
      event.fixedBerries.length > 0) {
    parts.push(
      `好物きのみ固定：${event.fixedBerries.join("・")}` +
      (event.fixedBerries.length < 3
        ? "（残りはフィールド設定の値）"
        : "")
    );
  }
  if (event.fixedCategory) {
    parts.push(
      "料理カテゴリ固定：" +
      (COOKING_CATEGORY_LABELS[event.fixedCategory] ||
        event.fixedCategory)
    );
  }
  if (event.period) parts.unshift(`期間：${event.period}`);
  if (event.note) parts.push(event.note);

  return parts.join(" / ");
}

function updateEventStatus(message) {
  const status = document.getElementById(
    "fieldEventSettingsStatus"
  );

  if (status && message) {
    status.textContent = message;
  }
}


/* =========================================
   65. イベント選択・一覧の表示
========================================= */

function renderEventSelect() {
  const select = document.getElementById("eventSelect");
  const description = document.getElementById("eventDescription");

  if (select) {
    select.replaceChildren();

    // 「イベントなし」がいちばん上
    const noneOption = document.createElement("option");
    noneOption.value = "none";
    noneOption.textContent = "イベントなし";
    select.appendChild(noneOption);

    // プリセットは開催の新しい順（いちばん上が最新）
    const presetGroup = document.createElement("optgroup");
    presetGroup.label = "公式イベント（新しい順）";

    EVENT_PRESETS.forEach(preset => {
      const option = document.createElement("option");
      option.value = preset.id;
      option.textContent = `${preset.name}（${preset.period}）`;
      presetGroup.appendChild(option);
    });

    select.appendChild(presetGroup);

    if (eventSettings.customEvents.length > 0) {
      const customGroup = document.createElement("optgroup");
      customGroup.label = "カスタムイベント";

      eventSettings.customEvents.forEach(event => {
        const option = document.createElement("option");
        option.value = event.id;
        option.textContent = event.name;
        customGroup.appendChild(option);
      });

      select.appendChild(customGroup);
    }

    select.value = eventSettings.selectedEventId;
  }

  if (description) {
    const selectedEvent = getSelectedEvent();

    description.textContent = selectedEvent
      ? `「${selectedEvent.name}」を適用中です。` +
        summarizeCustomEvent(selectedEvent)
      : "イベントを選択すると、設定されているボーナスが適用されます。";
  }
}

function renderCustomEventList() {
  const container = document.getElementById("customEventList");

  if (!container) return;

  container.replaceChildren();

  if (eventSettings.customEvents.length === 0) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent =
      "カスタムイベントはまだ登録されていません。";
    container.appendChild(note);
    return;
  }

  eventSettings.customEvents.forEach(event => {
    const isSelected =
      event.id === eventSettings.selectedEventId;

    const card = document.createElement("div");
    card.className = "custom-event-card";

    const title = document.createElement("p");
    title.className = "custom-event-title";
    title.textContent = isSelected
      ? `${event.name}（適用中）`
      : event.name;
    card.appendChild(title);

    const summary = document.createElement("p");
    summary.className = "note";
    summary.textContent = summarizeCustomEvent(event);
    card.appendChild(summary);

    const actions = document.createElement("div");
    actions.className = "custom-event-actions";

    if (!isSelected) {
      const applyButton = document.createElement("button");
      applyButton.type = "button";
      applyButton.className = "secondary-button";
      applyButton.textContent = "適用する";

      applyButton.addEventListener("click", () => {
        eventSettings.selectedEventId = event.id;

        if (saveEventSettings()) {
          updateEventStatus(
            `「${event.name}」を適用しました。`
          );
        }

        renderEventSelect();
        renderCustomEventList();
      });

      actions.appendChild(applyButton);
    }

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "secondary-button";
    editButton.textContent = "編集";

    editButton.addEventListener("click", () => {
      openCustomEventEditor(event);
    });

    actions.appendChild(editButton);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "secondary-button";
    deleteButton.textContent = "削除";

    deleteButton.addEventListener("click", () => {
      const confirmed = confirm(
        `カスタムイベント「${event.name}」を削除しますか？`
      );

      if (!confirmed) return;

      eventSettings.customEvents =
        eventSettings.customEvents.filter(
          item => item.id !== event.id
        );

      if (eventSettings.selectedEventId === event.id) {
        eventSettings.selectedEventId = "none";
      }

      if (editingCustomEventId === event.id) {
        closeCustomEventEditor();
      }

      if (saveEventSettings()) {
        updateEventStatus(
          `「${event.name}」を削除しました。`
        );
      }

      renderEventSelect();
      renderCustomEventList();
    });

    actions.appendChild(deleteButton);
    card.appendChild(actions);
    container.appendChild(card);
  });
}


/* =========================================
   66. カスタムイベント編集画面
========================================= */

// 編集中のイベントID（新規登録の場合はnull）
let editingCustomEventId = null;

function updateEventTargetValueOptions() {
  const targetTypeSelect =
    document.getElementById("eventTargetType");
  const detail = document.getElementById("eventTargetDetail");
  const valueSelect = document.getElementById("eventTargetValue");

  if (!targetTypeSelect || !detail || !valueSelect) return;

  const targetType = targetTypeSelect.value;

  detail.hidden = targetType === "all";

  const previousValue = valueSelect.value;

  valueSelect.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "選択してください";
  valueSelect.appendChild(placeholder);

  if (targetType === "type") {
    POKEMON_TYPES.forEach(type => {
      const option = document.createElement("option");
      option.value = type;
      option.textContent = `${type}タイプ`;
      valueSelect.appendChild(option);
    });
  } else if (targetType === "specialty") {
    POKEMON_SPECIALTIES.forEach(specialty => {
      const option = document.createElement("option");
      option.value = specialty.value;
      option.textContent = specialty.label;
      valueSelect.appendChild(option);
    });
  }

  // 選択肢の中に前の値があれば維持する
  const values = Array.from(valueSelect.options)
    .map(option => option.value);

  valueSelect.value = values.includes(previousValue)
    ? previousValue
    : "";
}

function setEventBonusSelectValues(fields, bonuses) {
  fields.forEach(field => {
    const select = document.getElementById(field.elementId);

    if (select) {
      select.value = bonuses[field.key];
    }
  });
}

function getEventBonusSelectValues(fields) {
  const bonuses = {};

  fields.forEach(field => {
    const select = document.getElementById(field.elementId);
    bonuses[field.key] = select
      ? select.value
      : field.defaultValue;
  });

  return bonuses;
}

// eventを渡すと編集、渡さないと新規登録
function openCustomEventEditor(event) {
  const editor = document.getElementById("customEventEditor");
  const nameInput = document.getElementById("customEventName");
  const targetTypeSelect =
    document.getElementById("eventTargetType");
  const valueSelect = document.getElementById("eventTargetValue");

  if (!editor || !nameInput || !targetTypeSelect) return;

  editingCustomEventId = event ? event.id : null;

  nameInput.value = event ? event.name : "";
  targetTypeSelect.value = event ? event.targetType : "all";

  updateEventTargetValueOptions();

  if (valueSelect) {
    valueSelect.value = event ? event.targetValue : "";
  }

  setEventBonusSelectValues(
    EVENT_TARGET_BONUS_FIELDS,
    event
      ? event.targetBonuses
      : createDefaultEventBonuses(EVENT_TARGET_BONUS_FIELDS)
  );

  setEventBonusSelectValues(
    EVENT_ALL_BONUS_FIELDS,
    event
      ? event.allBonuses
      : createDefaultEventBonuses(EVENT_ALL_BONUS_FIELDS)
  );

  const fixedBerrySelect =
    document.getElementById("eventFixedBerry");
  if (fixedBerrySelect) {
    fixedBerrySelect.value =
      event && Array.isArray(event.fixedBerries) &&
      event.fixedBerries.length > 0
        ? event.fixedBerries[0]
        : "";
  }
  const fixedCategorySelect =
    document.getElementById("eventFixedCategory");
  if (fixedCategorySelect) {
    fixedCategorySelect.value =
      event ? (event.fixedCategory || "") : "";
  }

  editor.hidden = false;

  if (typeof editor.scrollIntoView === "function") {
    editor.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function closeCustomEventEditor() {
  const editor = document.getElementById("customEventEditor");

  if (editor) {
    editor.hidden = true;
  }

  editingCustomEventId = null;
}

function saveCustomEventFromEditor() {
  const nameInput = document.getElementById("customEventName");
  const targetTypeSelect =
    document.getElementById("eventTargetType");
  const valueSelect = document.getElementById("eventTargetValue");

  if (!nameInput || !targetTypeSelect) return;

  const name = nameInput.value.trim();
  const targetType = targetTypeSelect.value;
  const targetValue = targetType === "all"
    ? ""
    : (valueSelect ? valueSelect.value : "");

  if (name === "") {
    alert("イベント名を入力してください。");
    nameInput.focus();
    return;
  }

  if (targetType !== "all" && targetValue === "") {
    alert("対象のタイプ・とくいなものを選択してください。");
    if (valueSelect) valueSelect.focus();
    return;
  }

  const duplicate = eventSettings.customEvents.some(
    event =>
      event.name === name &&
      event.id !== editingCustomEventId
  );

  if (duplicate) {
    alert("同じ名前のカスタムイベントがすでに登録されています。");
    nameInput.focus();
    return;
  }

  const eventData = {
    id: editingCustomEventId ||
      `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    targetType,
    targetValue,
    targetBonuses: getEventBonusSelectValues(
      EVENT_TARGET_BONUS_FIELDS
    ),
    allBonuses: getEventBonusSelectValues(
      EVENT_ALL_BONUS_FIELDS
    ),
    fixedBerries: (() => {
      const select =
        document.getElementById("eventFixedBerry");
      return select && select.value ? [select.value] : [];
    })(),
    fixedCategory: (() => {
      const select =
        document.getElementById("eventFixedCategory");
      return select ? select.value : "";
    })()
  };

  if (editingCustomEventId) {
    const index = eventSettings.customEvents.findIndex(
      event => event.id === editingCustomEventId
    );

    if (index >= 0) {
      eventSettings.customEvents[index] = eventData;
    } else {
      eventSettings.customEvents.push(eventData);
    }
  } else {
    eventSettings.customEvents.push(eventData);
  }

  if (!saveEventSettings()) return;

  closeCustomEventEditor();
  renderEventSelect();
  renderCustomEventList();
  updateEventStatus(`「${name}」を保存しました。`);
}


/* =========================================
   67. イベント設定の操作
========================================= */

function setupEventSettings() {
  // 好物きのみ固定の選択肢（きのみ全18種）
  const fixedBerrySelect =
    document.getElementById("eventFixedBerry");
  if (fixedBerrySelect &&
      fixedBerrySelect.options.length <= 1) {
    BERRY_LIST.forEach(berry => {
      const option = document.createElement("option");
      option.value = berry;
      option.textContent = berry;
      fixedBerrySelect.appendChild(option);
    });
  }

  renderEventSelect();
  renderCustomEventList();

  const eventSelect = document.getElementById("eventSelect");

  if (eventSelect) {
    eventSelect.addEventListener("change", () => {
      eventSettings.selectedEventId = eventSelect.value;

      if (saveEventSettings()) {
        const selectedEvent = getSelectedEvent();

        updateEventStatus(
          selectedEvent
            ? `「${selectedEvent.name}」を適用しました。`
            : "イベントなしに設定しました。"
        );
      }

      renderEventSelect();
      renderCustomEventList();
    });
  }

  const createButton =
    document.getElementById("customEventCreate");

  if (createButton) {
    createButton.addEventListener("click", () => {
      openCustomEventEditor(null);
    });
  }

  const targetTypeSelect =
    document.getElementById("eventTargetType");

  if (targetTypeSelect) {
    targetTypeSelect.addEventListener("change", () => {
      updateEventTargetValueOptions();
    });
  }

  const saveButton = document.getElementById("customEventSave");

  if (saveButton) {
    saveButton.addEventListener("click", () => {
      saveCustomEventFromEditor();
    });
  }

  const cancelButton =
    document.getElementById("customEventCancel");

  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      closeCustomEventEditor();
    });
  }
}


/* =========================================
   68. バックアップの対象・収集・検証
========================================= */

const BACKUP_FORMAT_VERSION = 1;
const AUTO_BACKUP_STORAGE_KEY = "pokemonSleepAutoBackups";
const MAX_AUTO_BACKUPS = 5;
const AUTO_BACKUP_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

// バックアップ対象の保存キーと表示名
const BACKUP_TARGETS = [
  { key: BOX_STORAGE_KEY, label: "ポケモンボックス" },
  { key: BASIC_SETTINGS_STORAGE_KEY, label: "基本設定" },
  { key: SLEEP_SETTINGS_STORAGE_KEY, label: "睡眠設定" },
  { key: FIELD_SETTINGS_STORAGE_KEY, label: "フィールド設定" },
  { key: COOKING_SETTINGS_STORAGE_KEY, label: "料理・食材設定" },
  { key: EVENT_SETTINGS_STORAGE_KEY, label: "イベント設定" },
  { key: "pokemonSleepSavedResults", label: "保存済み結果" },
  { key: THEME_STORAGE_KEY, label: "テーマ" }
];

// 現在の保存データをすべて集める
function collectBackupData() {
  const data = {};

  BACKUP_TARGETS.forEach(target => {
    const rawValue = localStorage.getItem(target.key);

    if (rawValue === null) return;

    try {
      data[target.key] = JSON.parse(rawValue);
    } catch (error) {
      // テーマなど、JSONでない値は文字列のまま保持する
      data[target.key] = rawValue;
    }
  });

  return data;
}

function createBackupObject() {
  return {
    app: "pokemonSleepOptimizer",
    version: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    data: collectBackupData()
  };
}

// バックアップファイルの内容を検証する
// 問題があればエラーメッセージを投げる
function validateBackupObject(backup) {
  if (!backup || typeof backup !== "object") {
    throw new Error("バックアップファイルの形式が正しくありません。");
  }

  if (backup.app !== "pokemonSleepOptimizer") {
    throw new Error(
      "このファイルはポケスリ週間最適編成ツールの" +
      "バックアップではありません。"
    );
  }

  if (
    typeof backup.version !== "number" ||
    backup.version > BACKUP_FORMAT_VERSION
  ) {
    throw new Error(
      "このバックアップは新しい形式のため、" +
      "現在のツールでは復元できません。"
    );
  }

  if (!backup.data || typeof backup.data !== "object") {
    throw new Error("バックアップにデータが含まれていません。");
  }

  const includedTargets = BACKUP_TARGETS.filter(
    target =>
      Object.prototype.hasOwnProperty.call(backup.data, target.key)
  );

  if (includedTargets.length === 0) {
    throw new Error("バックアップに復元できるデータがありません。");
  }

  return includedTargets;
}

function formatBackupDateTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "日時不明";
  }

  return date.toLocaleString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function summarizeBackup(backup) {
  const includedTargets = validateBackupObject(backup);
  const missingTargets = BACKUP_TARGETS.filter(
    target => !includedTargets.includes(target)
  );

  const boxData = backup.data[BOX_STORAGE_KEY];
  const pokemonCount = Array.isArray(boxData)
    ? boxData.length
    : 0;

  let summary =
    `書き出し日時：${formatBackupDateTime(backup.exportedAt)}` +
    ` / ポケモン：${pokemonCount}匹` +
    ` / 含まれるデータ：${includedTargets
      .map(target => target.label)
      .join("、")}`;

  if (missingTargets.length > 0) {
    summary +=
      `。含まれていないデータ（${missingTargets
        .map(target => target.label)
        .join("、")}）は初期化されます`;
  }

  return summary;
}


/* =========================================
   69. バックアップの書き出し・復元
========================================= */

function updateBackupStatus(message) {
  const status = document.getElementById("backupStatus");

  if (status && message) {
    status.textContent = message;
  }
}

function exportBackupFile() {
  const backup = createBackupObject();
  const text = JSON.stringify(backup, null, 2);

  const now = new Date();
  const pad = value => String(value).padStart(2, "0");
  const fileName =
    `pokesleep-backup-${now.getFullYear()}${pad(now.getMonth() + 1)}` +
    `${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;

  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  updateBackupStatus(
    `バックアップファイル（${fileName}）を書き出しました。`
  );
}

// テーマ表示を保存データに合わせる
function applyThemeFromStorage() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const themeToggle = document.getElementById("themeToggle");

  if (savedTheme === "dark") {
    document.documentElement.dataset.theme = "dark";
    if (themeToggle) themeToggle.textContent = "☀";
  } else {
    document.documentElement.dataset.theme = "light";
    if (themeToggle) themeToggle.textContent = "☾";
  }
}

// すべての設定を読み直して画面へ反映する
function reloadAllSettings() {
  loadPokemonBox();
  loadBasicSettings();
  loadSleepSettings();
  loadFieldSettings();
  loadCookingSettings();
  loadEventSettings();

  renderBasicSettings();
  renderSleepSettings();
  renderFieldSettings();
  renderCookingSettings();
  renderEventSelect();
  renderCustomEventList();
  renderPokemonList();
  updateHomeStatus();
  applyThemeFromStorage();
  if (typeof renderSavedResults === "function") {
    renderSavedResults();
  }
}

// バックアップデータを保存領域へ書き込む
// バックアップに含まれない対象は初期化（削除）する
function applyBackupData(data) {
  BACKUP_TARGETS.forEach(target => {
    if (Object.prototype.hasOwnProperty.call(data, target.key)) {
      const value = data[target.key];

      localStorage.setItem(
        target.key,
        typeof value === "string"
          ? value
          : JSON.stringify(value)
      );
    } else {
      localStorage.removeItem(target.key);
    }
  });

  reloadAllSettings();
}

// 復元待ちのバックアップ
let pendingBackup = null;


/* =========================================
   70. 自動バックアップ（端末内・最大5世代）
========================================= */

function loadAutoBackups() {
  try {
    const savedData = localStorage.getItem(AUTO_BACKUP_STORAGE_KEY);

    if (!savedData) return [];

    const parsedData = JSON.parse(savedData);

    if (!Array.isArray(parsedData)) return [];

    return parsedData.filter(
      backup =>
        backup &&
        typeof backup.createdAt === "string" &&
        backup.data &&
        typeof backup.data === "object"
    ).slice(0, MAX_AUTO_BACKUPS);

  } catch (error) {
    console.error("自動バックアップの読み込みに失敗しました。", error);
    return [];
  }
}

function saveAutoBackups(autoBackups) {
  try {
    localStorage.setItem(
      AUTO_BACKUP_STORAGE_KEY,
      JSON.stringify(autoBackups.slice(0, MAX_AUTO_BACKUPS))
    );

    return true;

  } catch (error) {
    console.error("自動バックアップの保存に失敗しました。", error);
    return false;
  }
}

// 現在の状態を自動バックアップへ保存する
function createAutoBackup(reason) {
  const data = collectBackupData();

  // 保存データが何も無いときは作らない
  if (Object.keys(data).length === 0) {
    return false;
  }

  const autoBackups = loadAutoBackups();

  autoBackups.unshift({
    createdAt: new Date().toISOString(),
    reason,
    data
  });

  const saved = saveAutoBackups(autoBackups);

  if (saved) {
    renderAutoBackupList();
  }

  return saved;
}

// 約1週間ごとに自動バックアップを作る
function maybeCreatePeriodicAutoBackup() {
  const autoBackups = loadAutoBackups();
  const latest = autoBackups[0];

  if (!latest) {
    createAutoBackup("定期");
    return;
  }

  const elapsed =
    Date.now() - new Date(latest.createdAt).getTime();

  if (elapsed >= AUTO_BACKUP_INTERVAL_MS) {
    createAutoBackup("定期");
  }
}

function renderAutoBackupList() {
  const container = document.getElementById("autoBackupList");

  if (!container) return;

  container.replaceChildren();

  const autoBackups = loadAutoBackups();

  if (autoBackups.length === 0) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = "自動バックアップはまだありません。";
    container.appendChild(note);
    return;
  }

  autoBackups.forEach((backup, index) => {
    const card = document.createElement("div");
    card.className = "auto-backup-card";

    const boxData = backup.data[BOX_STORAGE_KEY];
    const pokemonCount = Array.isArray(boxData)
      ? boxData.length
      : 0;

    const title = document.createElement("p");
    title.className = "auto-backup-title";
    title.textContent =
      `${formatBackupDateTime(backup.createdAt)}` +
      `（${backup.reason || "自動"}）`;
    card.appendChild(title);

    const summary = document.createElement("p");
    summary.className = "note";
    summary.textContent = `ポケモン：${pokemonCount}匹`;
    card.appendChild(summary);

    const actions = document.createElement("div");
    actions.className = "backup-actions";

    const restoreButton = document.createElement("button");
    restoreButton.type = "button";
    restoreButton.className = "secondary-button";
    restoreButton.textContent = "この時点に戻す";

    restoreButton.addEventListener("click", () => {
      const confirmed = confirm(
        `${formatBackupDateTime(backup.createdAt)}の` +
        "自動バックアップに戻しますか？\n" +
        "現在のデータは復元前に自動保存されます。"
      );

      if (!confirmed) return;

      // 現在の状態を守ってから復元する
      if (!createAutoBackup("復元前")) {
        alert(
          "現在のデータを自動保存できなかったため、" +
          "復元を中止しました。"
        );
        return;
      }

      // 復元前バックアップで世代がずれるため、
      // 対象データそのものを保持してから適用する
      applyBackupData(backup.data);
      updateBackupStatus("自動バックアップから復元しました。");
      renderAutoBackupList();
    });

    actions.appendChild(restoreButton);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "secondary-button";
    deleteButton.textContent = "削除";

    deleteButton.addEventListener("click", () => {
      const confirmed = confirm(
        "この自動バックアップを削除しますか？"
      );

      if (!confirmed) return;

      const currentBackups = loadAutoBackups();
      currentBackups.splice(index, 1);
      saveAutoBackups(currentBackups);
      renderAutoBackupList();
      updateBackupStatus("自動バックアップを削除しました。");
    });

    actions.appendChild(deleteButton);
    card.appendChild(actions);
    container.appendChild(card);
  });
}


/* =========================================
   71. バックアップ画面の操作
========================================= */

function setupBackup() {
  renderAutoBackupList();

  const exportButton = document.getElementById("backupExport");

  if (exportButton) {
    exportButton.addEventListener("click", () => {
      exportBackupFile();
    });
  }

  const backupFile = document.getElementById("backupFile");
  const preview = document.getElementById("backupPreview");
  const summary = document.getElementById("backupSummary");
  const confirmButton =
    document.getElementById("backupRestoreConfirm");
  const cancelButton =
    document.getElementById("backupRestoreCancel");

  if (!backupFile || !preview || !summary ||
      !confirmButton || !cancelButton) {
    return;
  }

  backupFile.addEventListener("change", async () => {
    pendingBackup = null;
    preview.hidden = true;

    const file = backupFile.files[0];

    if (!file) return;

    try {
      const text = await file.text();
      const backup = JSON.parse(text);

      summary.textContent = summarizeBackup(backup);
      pendingBackup = backup;
      preview.hidden = false;

      updateBackupStatus(
        "内容を確認してから復元を実行してください。"
      );

    } catch (error) {
      pendingBackup = null;
      preview.hidden = true;

      updateBackupStatus(
        error instanceof SyntaxError
          ? "JSONファイルとして読み込めませんでした。"
          : error.message
      );

      console.error("バックアップ読み込みエラー:", error);
    }
  });

  confirmButton.addEventListener("click", () => {
    if (!pendingBackup) return;

    const confirmed = confirm(
      "現在のデータを、バックアップの内容で置き換えますか？\n" +
      "現在のデータは復元前に自動保存されます。"
    );

    if (!confirmed) return;

    // 現在の状態を守ってから復元する
    if (!createAutoBackup("復元前")) {
      alert(
        "現在のデータを自動保存できなかったため、" +
        "復元を中止しました。"
      );
      return;
    }

    applyBackupData(pendingBackup.data);

    pendingBackup = null;
    backupFile.value = "";
    preview.hidden = true;

    updateBackupStatus("バックアップから復元しました。");
    renderAutoBackupList();
  });

  cancelButton.addEventListener("click", () => {
    pendingBackup = null;
    backupFile.value = "";
    preview.hidden = true;

    updateBackupStatus(
      "復元をキャンセルしました。既存データは変更されていません。"
    );
  });
}


function formatEnergy(value) {
  return Math.round(value).toLocaleString("ja-JP");
}

/* =========================================
   52.6 ローテーション計算
   ボックス全体から、編成変更タイミングごとに
   その区間で一番得な5匹を選び直して1週間回す
========================================= */

// ローテーション計算本体
// evaluationMode: "balance"（料理3回分を確保し残りはきのみ・役割）/
// "current"（きのみ軸寄り）/ "ingredient"（食材軸）

// ナイトキャップピカチュウ（GO Plus+連携時の6枠目）
// なつき度ごとの性能表：[おてつだい時間(秒), きのみ個数,
// 食材個数リスト（リンゴ/カカオ/ミツの順）]
// 出典：ポケモンスリープ攻略・検証Wiki「PokémonGOPlus+」
// https://wikiwiki.jp/poke_sleep/Pok%C3%A9monGOPlus%2B
// （2026-12-19確認。おてつだい時間・きのみ/食材個数・
// 最大所持数は同Wikiの表と一致）
// 最大所持数は 8 + floor((なつき度-1)/2)（なつき度20で17個）。
// 食材確率は%を明記した確定データが見つからないため、
// 検証Wikiのなつき度20の1日期待値（とくせんリンゴ約12個・
// リラックスカカオ約5個・あまいミツ約3個/日）から逆算した
// スロットごとの確率を使う（2026-12-19確認）。
// なつき度20はおてつだい3540秒間隔で1日86400/3540回、
// 各食材2個ずつのため、確率は
// リンゴ 12÷(86400/3540×2)≒24.6%・
// カカオ 5÷(86400/3540×2)≒10.2%・
// ミツ 3÷(86400/3540×2)≒6.1% になる。
// 3枠目（ミツ）解放時に1・2枠目の入手確率が下がらないことは
// 公式アップデート説明で明記されており（検証Wiki同ページ）、
// 解放済みスロットの確率はなつき度によらず一定とみなす近似。
// きのみ確率は 1 - 解放済みスロットの食材確率の合計。
// 旧近似（スロットごとに16%均等、
// reimer0204/pokesle-simulator の計算式）では各食材とも
// 約7.8個/日となり検証Wiki期待値と食い違っていたため置き換えた。
// おてつだい回数は 86400秒÷おてつだい時間 で、げんきでは
// 加速しない。おてつだいボーナス・いいキャンプチケット・
// EXモードの時間補正も受けない（検証Wiki）。好物きのみの
// 2倍は受ける。いつのまに育成は行わず、最大所持数で止まる
// （確率試行で反映。期待値版は所持上限を見込まない近似）。
// タイプ・とくい・メイン/サブスキル・せいかくは持たないため、
// イベントのタイプ対象ボーナスは反映しない。きのみはウブのみ
// （でんき）で、フィールドボーナス・好物判定は通常通り。
const NIGHTCAP_PIKACHU_TABLE = [
  [4800, 1, []], [4680, 1, []], [4560, 1, [1]], [4440, 1, [1]],
  [4380, 1, [1]], [4320, 1, [1]], [4260, 1, [1]], [4200, 1, [1]],
  [4140, 1, [1, 1]], [4080, 1, [1, 1]], [4020, 2, [1, 1]],
  [3960, 2, [1, 1]], [3900, 2, [2, 1]], [3840, 2, [2, 1]],
  [3780, 2, [2, 1]], [3720, 2, [2, 1]], [3660, 2, [2, 2]],
  [3600, 2, [2, 2]], [3570, 2, [2, 2, 2]], [3540, 2, [2, 2, 2]]
];
const NIGHTCAP_INGREDIENT_KEYS = ["apple", "cacao", "honey"];
// スロットごとの食材確率（上記コメントの逆算値）。
// なつき度20の1日期待値 12 / 5 / 3個に一致する
const NIGHTCAP_INGREDIENT_RATES = [
  12 / ((86400 / 3540) * 2),
  5 / ((86400 / 3540) * 2),
  3 / ((86400 / 3540) * 2)
];

function getNightCapPikachu() {
  if (!sleepSettings.goPlusEnabled) return null;
  const level = Math.min(
    20,
    Math.max(
      0,
      Math.floor(Number(sleepSettings.goPlusFriendshipLevel) || 0)
    )
  );
  if (level <= 0) return null;
  const [baseFrequency, berryCount, foodCounts] =
    NIGHTCAP_PIKACHU_TABLE[level - 1];
  const berry = BERRY_BY_TYPE["でんき"];
  const fieldId = fieldSettings.selectedField || "greengrass";
  const fieldBonus = Number(getFieldData(fieldId).bonus) || 0;
  const exEffects = getExEffects(berry.name);
  const favorite = exEffects
    ? exEffects.isFavorite
    : isFavoriteBerry(berry.name);
  // EXの週替わり効果（2.4倍等）は受けず、好物なら2倍のみ
  const berryMultiplier = favorite ? 2 : 1;
  const berryEnergyEach = Math.ceil(
    Math.ceil(
      Math.max(
        berry.baseEnergy + level - 1,
        Math.round(berry.baseEnergy * 1.025 ** (level - 1))
      ) * (1 + fieldBonus / 100)
    ) * berryMultiplier
  );
  return {
    level,
    // EXモードのおてつだい時間補正は受けない
    frequency: baseFrequency,
    berryCount,
    berryCountBase: berryCount,
    berryEnergyEach,
    ingredientRate: foodCounts.reduce(
      (sum, _count, i) => sum + NIGHTCAP_INGREDIENT_RATES[i],
      0
    ),
    ingredientSlots: foodCounts.map((count, i) => ({
      key: NIGHTCAP_INGREDIENT_KEYS[i],
      count,
      rate: NIGHTCAP_INGREDIENT_RATES[i]
    })),
    ingredientBonusCount: 0,
    carryLimit: 8 + Math.floor((level - 1) / 2),
    baseSkillRate: 0,
    pityCount: Infinity,
    skillKind: "other",
    skillValuePerActivation: 0,
    energyRecoveryFactor: 1,
    hasRecoveryBonus: false
  };
}

// 食材系スキルで入手し得る食材キー。
// 食材セレクト系（Ingredient Draw）は自分が集める食材の種類のみ、
// それ以外（食材ゲット系等）は全20種
function ingredientSkillKeys(ev) {
  if (
    ev.mainSkill &&
    ev.mainSkill.startsWith("Ingredient Draw") &&
    ev.ingredientSlots &&
    ev.ingredientSlots.length > 0
  ) {
    return [...new Set(ev.ingredientSlots.map(slot => slot.key))];
  }
  return INGREDIENT_LIST.map(entry => entry.key);
}

function simulateRotation(candidateIndices, options = {}) {
  // 先読み・戦略計画の適用でパラメータを書き換えるため、
  // 呼び出し側のオブジェクトを汚さないよう複製する
  options = { ...options };
  // 確率試行（モンテカルロ）: options.monteCarlo=true のとき、
  // おてつだい1回ごとにきのみ/食材・スキル発動・大成功などを抽選する。
  // 編成選定ロジックは期待値版と共通で、状態に応じて毎回選び直す。
  // 先読み（options.beamSearch）は期待値版でのみ行い、
  // 確率試行は先読みで決めた戦略パラメータ計画
  // （options.paramPlan）を使って編成を選ぶ
  const monteCarlo = Boolean(options.monteCarlo);
  const rng =
    typeof options.rng === "function" ? options.rng : Math.random;
  const evaluationMode = [
    "balance",
    "ingredient",
    "current"
  ].includes(options.evaluationMode)
    ? options.evaluationMode
    : "balance";
  // 目的：エナジー優先（従来）／ゆめのかけら優先
  const objective =
    (options.objective || basicSettings.weeklyGoal) ===
    "dreamShards"
      ? "dreamShards"
      : "energy";
  const incenseByDay = normalizeIncenseByDay(
    options.incenseByDay || basicSettings.incenseByDay
  );
  const goodSleepDayByDay = normalizeGoodSleepDayByDay(
    options.goodSleepDayByDay ||
      basicSettings.goodSleepDayByDay
  );
  const pokemonIncenseByDay =
    normalizePokemonIncenseByDay(
      options.pokemonIncenseByDay ||
        basicSettings.pokemonIncenseByDay
    );
  // 分割睡眠2回目（昼間）のおこう。1回目とは別枠で、
  // 分割睡眠ONのときだけリサーチに使う
  const splitIncenseByDay = normalizeIncenseByDay(
    options.splitIncenseByDay ||
      basicSettings.splitIncenseByDay
  );
  const splitPokemonIncenseByDay =
    normalizePokemonIncenseByDay(
      options.splitPokemonIncenseByDay ||
        basicSettings.splitPokemonIncenseByDay
    );
  // 特別ピックアップ出現の指定（その曜日の夜の1回目）
  const specialPickupByDay = normalizeSpecialPickupByDay(
    options.specialPickupByDay ||
      basicSettings.specialPickupByDay
  );
  // 分割睡眠2回目（昼間）の特別ピックアップ出現の指定。
  // 実仕様では1回目のみだが、ユーザーの希望で2回目にも
  // 指定でき、指定時は2回目リサーチに反映する
  const splitSpecialPickupByDay =
    normalizeSpecialPickupByDay(
      options.splitSpecialPickupByDay ||
        basicSettings.splitSpecialPickupByDay
    );
  const fieldId = fieldSettings.selectedField || "greengrass";
  const fieldBonus = Number(getFieldData(fieldId).bonus) || 0;
  const allBonuses = getEventAllBonuses();
  const goodCampTicket = Boolean(basicSettings.goodCampTicket);
  const basePotCapacity = Number(basicSettings.potCapacity) || 21;
  const bagCapacity =
    Number(cookingSettings.ingredientBagCapacity) || Infinity;
  const category = getEffectiveCookingCategory();
  const rotationCategoryKeys =
    category === "any"
      ? ["curry", "salad", "dessert"]
      : [category];
  const candidateRecipes = rotationCategoryKeys
    .flatMap(key =>
      ((cookingSettings.recipes &&
        cookingSettings.recipes[key]) || []).map(candidate => ({
        ...candidate,
        category: key
      }))
    )
    .map(candidate => {
      const recipe = (RECIPE_DATA[candidate.category] || []).find(
        item => item.name === candidate.name
      );
      return recipe
        ? { ...recipe, level: candidate.level || 1 }
        : null;
    })
    .filter(Boolean);
  const candidateIngredientKeys = new Set();
  candidateRecipes.forEach(recipe => {
    Object.keys(recipe.ingredients).forEach(key =>
      candidateIngredientKeys.add(key)
    );
  });
  // 狙う料理は固定せず、その時点の在庫で作りやすい候補から選ぶ
  let targetRecipe = null;
  let targetNeeds = {};
  let targetTotal = 0;
  let targetMealEnergy = 0;
  function updateTargetRecipe() {
    let best = null;
    let bestScore = -Infinity;
    candidateRecipes.forEach(recipe => {
      const needs = recipe.ingredients;
      const total = Object.values(needs)
        .reduce((sum, count) => sum + count, 0);
      const feasibility = Math.min(
        1,
        ...Object.entries(needs).map(
          ([key, count]) => (stock[key] || 0) / count
        )
      );
      const levelBonus =
        RECIPE_LEVEL_BONUS[
          Math.min(70, Math.max(1, recipe.level || 1)) - 1
        ] || 0;
      const mealEnergy =
        recipe.initialEnergy *
        (1 + levelBonus / 100) *
        (1 + fieldBonus / 100) *
        allBonuses.cooking;
      const mealsInStock = Math.min(
        ...Object.entries(needs).map(
          ([key, count]) => (stock[key] || 0) / count
        )
      );
      const score =
        mealEnergy *
        (0.2 + 0.8 * Math.min(1, mealsInStock / 3));
      if (score > bestScore) {
        bestScore = score;
        best = { recipe, needs, total, mealEnergy };
      }
    });
    if (best) {
      targetRecipe = best.recipe;
      targetNeeds = best.needs;
      targetTotal = best.total;
      targetMealEnergy = best.mealEnergy;
    }
  }

  // 候補全員の単体評価を先に計算する（ボックス全体でも速いようキャッシュ）
  const cacheKeyBase = JSON.stringify([
    basicSettings,
    fieldSettings,
    eventSettings,
    sleepSettings
  ]);
  if (!simulateRotation.evaluationCache) {
    simulateRotation.evaluationCache = new Map();
  }
  const plainEvaluated = candidateIndices
    .map(index => {
      const cacheKey =
        cacheKeyBase + "|plain|" +
        JSON.stringify(pokemonBox[index]);
      if (!simulateRotation.evaluationCache.has(cacheKey)) {
        simulateRotation.evaluationCache.set(
          cacheKey,
          evaluatePokemon(pokemonBox[index])
        );
      }
      return {
        index,
        pokemon: pokemonBox[index],
        evaluation:
          simulateRotation.evaluationCache.get(cacheKey)
      };
    })
    .filter(item => item.evaluation);
  // ヒーラー常駐前提で全員を再評価する（げんき維持分を生産に反映）
  const bestHealer = plainEvaluated
    .filter(
      item => item.evaluation.skillKind === "genkiAll"
    )
    .sort(
      (a, b) =>
        b.evaluation.skillActivationsPerDay *
          b.evaluation.skillValuePerActivation -
        a.evaluation.skillActivationsPerDay *
          a.evaluation.skillValuePerActivation
    )[0];
  const healerContext = bestHealer
    ? {
        healerCount: Math.round(
          bestHealer.evaluation.skillActivationsPerDay
        ),
        healerAmount:
          bestHealer.evaluation.skillValuePerActivation,
        helpingBonusTotal: 1,
        genkiRecoveryBonus: false
      }
    : null;
  const evaluated = candidateIndices
    .map(index => {
      const cacheKey =
        cacheKeyBase +
        JSON.stringify(healerContext) +
        JSON.stringify(pokemonBox[index]);
      if (!simulateRotation.evaluationCache.has(cacheKey)) {
        simulateRotation.evaluationCache.set(
          cacheKey,
          healerContext
            ? evaluatePokemon(
                pokemonBox[index],
                healerContext
              )
            : evaluatePokemon(pokemonBox[index])
        );
      }
      return {
        index,
        pokemon: pokemonBox[index],
        evaluation:
          simulateRotation.evaluationCache.get(cacheKey)
      };
    })
    .filter(item => item.evaluation);

  const stock = {};
  INGREDIENT_LIST.forEach(item => {
    stock[item.key] =
      Number(
        cookingSettings.ingredientStock &&
          cookingSettings.ingredientStock[item.key]
      ) || 0;
  });

  let berryEnergy = 0;
  // ゆめのかけら（スキル分／睡眠リサーチ分）とリサーチEXP
  let skillShards = 0;
  let researchShards = 0;
  let researchExp = 0;
  // リサーチランク上限到達時のEXP→かけら変換分（researchShardsに含む）
  let researchExpConvertedShards = 0;
  const researchRankCapReached =
    Number(basicSettings.researchRank) >= RESEARCH_RANK_CAP;
  const researchByDay = [];
  // 分割睡眠の11匹目以降半減用に、前夜1回目リサーチの
  // 出現数（通常＋ポケモンのおこう＋いいキャンプチケット）を
  // 保持する。計算期間外の前夜分は不明として扱う
  let previousMainResearch = null;
  // 計測開始時点の累計エナジー（その夜のリサーチ用）
  let measureStartEnergy = null;
  let currentDayIndex = 0;
  let currentBeforeSleep = false;
  const nightCap = getNightCapPikachu();
  let nightCapBerryEnergy = 0;
  const nightCapIngredients = {};
  let skillEnergy = 0;
  let cookingEnergy = 0;
  // 計算期間（基本設定の開始曜日・開始時刻〜終了曜日・終了時刻）。
  // 時刻は月曜0:00を0とする絶対分で扱い、終了が開始以前なら
  // 翌週の同じ曜日・時刻として扱う（最大1週間）。
  // 初期設定の月曜4:00〜翌週月曜3:00は、週境界（翌週月曜4:00）
  // までの1週間を表す従来条件として扱い、月曜開始の従来結果を
  // 変えない。それ以外の期間は入力通りに切り取る
  const periodDayOrder = {
    "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "0": 6
  };
  const periodStartWeekday =
    periodDayOrder[String(basicSettings.startDay)] ?? 0;
  const periodEndWeekday =
    periodDayOrder[String(basicSettings.endDay)] ?? 0;
  const periodStartMinute =
    clockToMinutes(basicSettings.startTime) ?? 240;
  const periodEndMinute =
    clockToMinutes(basicSettings.endTime) ?? 180;
  const periodStartAbs =
    periodStartWeekday * 1440 + periodStartMinute;
  let periodEndAbsInput =
    periodEndWeekday * 1440 + periodEndMinute;
  if (periodEndAbsInput <= periodStartAbs) {
    periodEndAbsInput += 7 * 1440;
  }
  const periodDurationMinutes = Math.min(
    7 * 1440,
    periodEndAbsInput - periodStartAbs
  );
  const isLegacyFullWeek =
    periodStartAbs === 240 && periodDurationMinutes === 10020;
  const periodEndAbs = isLegacyFullWeek
    ? periodStartAbs + 7 * 1440
    : periodStartAbs + periodDurationMinutes;
  const initialEnergy = Math.max(
    0,
    Number(basicSettings.startEnergy) || 0
  );
  const periodDayNames = ["月", "火", "水", "木", "金", "土", "日"];
  const period = {
    startDay: periodDayNames[periodStartWeekday],
    startTime: minutesToClock(periodStartMinute),
    endDay: periodDayNames[periodEndWeekday],
    endTime: minutesToClock(periodEndMinute),
    startEnergy: initialEnergy,
    durationMinutes: periodDurationMinutes,
    startAbs: periodStartAbs,
    endAbs: periodEndAbs,
    legacyFullWeek: isLegacyFullWeek,
    days: []
  };
  for (
    let offset = Math.floor(periodStartAbs / 1440);
    offset <= Math.floor((periodEndAbs - 1) / 1440);
    offset++
  ) {
    const weekday = ((offset % 7) + 7) % 7;
    period.days.push({
      dayOffset: offset,
      day: periodDayNames[weekday],
      label:
        (offset >= 7 ? "翌" : "") + periodDayNames[weekday]
    });
  }
  function cumulativeEnergy() {
    return initialEnergy + berryEnergy + skillEnergy + cookingEnergy;
  }
  let potExpansion = 0;
  let tastyChance = 0;
  // 開始時点の鍋拡張・料理チャンスは料理設定の入力値を使う。
  // 鍋拡張が空欄の場合は月曜朝分まで拡張済みとして扱う
  updateTargetRecipe();
  potExpansion =
    cookingSettings.initialPotExpansion === "" ||
    cookingSettings.initialPotExpansion === undefined
      ? Math.max(
          0,
          targetTotal / (goodCampTicket ? 1.5 : 1) -
            Math.ceil(
              basePotCapacity * allBonuses.potCapacity
            )
        )
      : Math.max(
          0,
          Math.min(
            200,
            Math.floor(Number(cookingSettings.initialPotExpansion) || 0)
          )
        );
  tastyChance = Math.min(
    70,
    Math.max(
      0,
      Math.floor(
        Number(
          cookingSettings.initialTastyChance === undefined
            ? 70
            : cookingSettings.initialTastyChance
        ) || 0
      )
    )
  );
  let genki = 100;
  // 大成功／失敗の分岐編成ルール用の状態（ひろもりさんの立ち回り）。
  // lastMealBranch: 直前の食事の結果。確率試行では実際の大成功判定、
  // 期待値版では大成功確率を持つ。mealsTodayCount はその日の食事回数で、
  // 分岐は食事後の区間にだけ適用する（起床〜朝食前には適用しない）
  let lastMealBranch = null;
  let mealsTodayCount = 0;
  // 直前の食事以降の料理チャンス発動回数（期待値版は分数）。
  // 計3回発動したら料理チャンス枠を下げて食材とくいへ交代する
  let chanceActivationsSinceMeal = 0;
  // スキルストック（実仕様。攻略・検証Wiki「メインスキル」
  // 2026-12-19確認、ひろもりさんの実プレイ確認済み）：
  // - スキル抽選は編成中のおてつだいでだけ進む。ボックスに
  //   いる間は溜まらない（交代直後の上乗せは無い）
  // - 発動可能状態はスキル／オールとくい2回分、それ以外
  //   1回分までストックでき、タップで発動する
  // - チームを1匹でも変更すると全員の発動可能状態が
  //   キャンセルされる。ただし天井カウンタ（連続不発の進み）は
  //   本人の再編成でも他メンバーの入替でもリセットされない
  //   （攻略・検証Wiki「検証/編成入れ替えによるスキル天井
  //   リセット」2026-12-20確認）。そのため
  //   「スキル発動の確認→編成変更」の順で回収するのが実際の流れ
  // - 鍋拡張・料理チャンスは必要分に達したらタップせず温存し、
  //   次の食事で使う。温存した状態では編成変更しないのが
  //   実際の流れ（温存状態→料理作成→スキル確認→編成変更
  //   するかどうか、2026-12-19確認）。そのため温存中は編成を
  //   固定し、料理作成後に確認（鍋拡張の余剰は次食へ持ち越し、
  //   料理チャンスは上限70%まで回収し超過分は確認で消える）
  //   してからでないと交代できない
  // モデル化：区間中に生成された発動はタップ間隔・区間末に
  // 回収する（鍋拡張・料理チャンスの余剰は温存）。ストック上限に
  // 達している間の抽選は無駄になるため、タップ間隔あたりの
  // 発動期待値は上限で頭打ちになる。編成変更でキャンセル
  // されるのは発動可能ストックのみで、天井カウンタは残る
  let previousTeamIndices = new Set();
  // index -> 前回発動（または編成変更リセット）からの
  // 通常おてつだい回数の期待値（天井までの進み）
  const skillProgressHelps = new Map();
  // index -> { count, ev } タップせず温存中の発動可能ストック
  // （期待値版は分数。鍋拡張・料理チャンスの余剰分だけ残る）
  const skillReadyStock = new Map();

  // 温存中（鍋拡張・料理チャンスの余剰ストック）かどうか。
  // 期待値版は分数のため0.5回分以上を温存中とみなす
  // （それ未満は料理後の確認でまとめて解消される）
  function preservedStockCount(index) {
    if (monteCarlo) {
      const state = mcStates.get(index);
      if (!state || !state.stockReady) return 0;
      const ev = state.evaluation;
      return ev &&
        (ev.skillKind === "pot" || ev.skillKind === "chance")
        ? state.stockReady
        : 0;
    }
    const entry = skillReadyStock.get(index);
    return entry ? entry.count : 0;
  }
  function hasPreservedStock() {
    if (!team) return false;
    const threshold = monteCarlo ? 1 : 0.5;
    return team.some(
      item => preservedStockCount(item.index) >= threshold
    );
  }

  function skillStockCap(ev) {
    return ev.specialty === "skill" || ev.specialty === "allround"
      ? 2
      : 1;
  }

  // 区間中に生成されるスキル発動の期待回数。
  // タップ間隔ごとに回収する前提で、間隔あたりの発動は
  // ストック上限で頭打ちになる（ポアソン近似で
  // E[min(N,上限)] を計算）。睡眠中はタップできないため
  // 区間全体で上限まで。 天井（pity）到達分は確定発動として
  // 下限に反映する。progressHelps は天井までの進み
  function expectedSkillActivations(
    ev,
    normalHelps,
    minutes,
    awake,
    day,
    progressHelps
  ) {
    const rate = ev.baseSkillRate || 0;
    if (rate <= 0 || normalHelps <= 0 || minutes <= 0) return 0;
    const cap = skillStockCap(ev);
    const tapInterval = getTapIntervals()[day] || 30;
    const intervals = awake
      ? Math.max(1, Math.ceil(minutes / tapInterval))
      : 1;
    const helpsPerInterval = normalHelps / intervals;
    const lambda = helpsPerInterval * rate;
    const perInterval =
      cap >= 2
        ? 1 - Math.exp(-lambda) +
          (1 - Math.exp(-lambda) * (1 + lambda))
        : 1 - Math.exp(-lambda);
    let expected = perInterval * intervals;
    // 天井による確定発動の下限
    const pity = ev.pityCount || Infinity;
    if (Number.isFinite(pity) && pity > 0) {
      const totalProgress = (progressHelps || 0) + normalHelps;
      if (totalProgress >= pity) {
        const guaranteed =
          1 + Math.floor((totalProgress - pity) / pity);
        expected = Math.max(expected, guaranteed);
      }
    }
    return Math.min(expected, cap * intervals, normalHelps);
  }

  // 区間スコア用の発動期待値（編成選定・入替候補の順位付け）。
  // いつのまに育成開始直後4回分の抽選も含める
  function segmentSkillActivations(item, minutes) {
    const ev = item.evaluation;
    return expectedSkillActivations(
      ev,
      ((ev.normalHelpsPerDay +
        (ev.snackingLotteryHelpsPerDay || 0)) *
        minutes) /
        1440,
      minutes,
      !currentBeforeSleep,
      currentDayIndex,
      skillProgressHelps.get(item.index) || 0
    );
  }

  // 温存中ストック＋区間生成分のうち、今タップして回収する分と
  // 温存を続ける分を分ける。鍋拡張は次の食事で必要な分まで、
  // 料理チャンスは蓄積上限70%まで回収し、余剰は温存する
  function recoverableActivations(ev, readyTotal) {
    if (readyTotal <= 0) return { recover: 0, preserve: 0 };
    const cap = skillStockCap(ev);
    let recover = readyTotal;
    if (ev.skillKind === "pot" && ev.skillValuePerActivation > 0) {
      recover = Math.min(
        readyTotal,
        potNeedExpansion() / ev.skillValuePerActivation
      );
    } else if (
      ev.skillKind === "chance" &&
      ev.skillValuePerActivation > 0
    ) {
      recover = Math.min(
        readyTotal,
        Math.max(0, 70 - tastyChance) /
          ev.skillValuePerActivation
      );
    }
    recover = Math.max(0, recover);
    return {
      recover,
      preserve: Math.min(cap, readyTotal - recover)
    };
  }

  // 区間の絶対時刻（週開始からの分）
  function segmentAbsStart(segCtx) {
    if (segCtx && Number.isFinite(segCtx.absStart)) {
      return segCtx.absStart;
    }
    const offset =
      segCtx && segCtx.dayOffset !== undefined
        ? segCtx.dayOffset
        : (segCtx && segCtx.day) || 0;
    return offset * 1440 + ((segCtx && segCtx.start) || 0);
  }
  // 鍋容量の実仕様：
  // {(基本容量×イベントボーナス×日曜2倍)＋料理パワーアップ増加分}
  // ×いいキャンプチケット1.5倍。イベント／日曜の計算後と
  // キャンプ計算後はその都度小数点以下を切り上げる。
  // スキル増加分は日曜2倍の対象外だがキャンプ1.5倍の対象。
  // 出典: 攻略・検証Wiki「なべ」「メインスキル/料理パワーアップ」
  // （2026-12-20確認）
  function potCapacityFor(dayIndex, expansion) {
    const base = Math.ceil(
      basePotCapacity *
        allBonuses.potCapacity *
        (dayIndex === 6 ? 2 : 1)
    );
    return Math.ceil(
      (base + Math.max(0, expansion || 0)) *
        (goodCampTicket ? 1.5 : 1)
    );
  }
  // 次の食事で狙う料理が入るために追加で必要な鍋拡張量。
  // 日曜は基本容量が2倍になるため必要量が減る。現在の
  // 拡張分を差し引いた残りを返す。必要分に達したら鍋拡張
  // 要員をタップせず次食分に温存する（過剰発動させない）
  function potNeedExpansion(dayIndex) {
    const day =
      dayIndex === undefined ? currentDayIndex : dayIndex;
    const base = Math.ceil(
      basePotCapacity *
        allBonuses.potCapacity *
        (day === 6 ? 2 : 1)
    );
    return Math.max(
      0,
      targetTotal / (goodCampTicket ? 1.5 : 1) -
        base -
        potExpansion
    );
  }
  // 確率試行時の個体ごとの状態（げんき・所持数・スキル天井カウンタ等）
  const mcStates = new Map();
  let mcPreviousTeam = new Set();
  const mcStats = { helps: 0, normalHelps: 0, snackingHelps: 0, skillActivations: 0, genkiSum: 0, genkiSamples: 0, ingredients: {} };
  function mcState(item) {
    if (!mcStates.has(item.index)) {
      mcStates.set(item.index, {
        genki: 100,
        carry: 0,
        // スキル抽選の天井カウンタと発動可能ストック。
        // 編成変更でキャンセルされるのは発動可能ストックのみで、
        // 天井カウンタはリセットされない（温存中は変更しない）
        pity: 0,
        stockReady: 0,
        snackingStreak: 0,
        nextHelpIn: null,
        evaluation: item.evaluation
      });
    }
    const state = mcStates.get(item.index);
    state.evaluation = item.evaluation;
    return state;
  }
  const meals = [];
  const schedule = [];
  const dayNames = ["月", "火", "水", "木", "金", "土", "日"];
  // 現在のステップの絶対時刻（スキル発動履歴・推移グラフ用）
  let currentSimulationAbs = periodStartAbs;
  const energyTimeline = [
    {
      label: `${period.startDay} ${period.startTime} 開始`,
      total: initialEnergy,
      abs: periodStartAbs,
      dayOffset: Math.floor(periodStartAbs / 1440),
      day: period.startDay
    }
  ];
  // ゆめのかけら累計（スキル分＋リサーチ分）の推移
  const shardTimeline = [
    {
      label: `${period.startDay} ${period.startTime} 開始`,
      total: 0,
      abs: periodStartAbs,
      dayOffset: Math.floor(periodStartAbs / 1440),
      day: period.startDay
    }
  ];
  // スキル発動履歴（確率試行のみ。期待値版は分数のため対象外）
  const skillHistory = [];
  function weekdayFromAbs(abs) {
    return ((Math.floor(abs / 1440) % 7) + 7) % 7;
  }
  function recordSkillActivation(item, ev, count, abs) {
    if (!monteCarlo || !item || !ev || !(count > 0)) return;
    const at = Number.isFinite(abs) ? abs : currentSimulationAbs;
    skillHistory.push({
      day: dayNames[weekdayFromAbs(at)],
      dayOffset: Math.floor(at / 1440),
      time: minutesToClock(at),
      abs: at,
      pokemon:
        (item.pokemon &&
          (item.pokemon.nickname || item.pokemon.name)) ||
        "",
      skill: ev.mainSkill || "",
      skillKind: ev.skillKind || "other",
      count
    });
  }
  function recordShardTimeline(label, abs) {
    const at = Number.isFinite(abs) ? abs : currentSimulationAbs;
    const total = skillShards + researchShards;
    const last = shardTimeline[shardTimeline.length - 1];
    if (last && last.abs === at && last.total === total) return;
    shardTimeline.push({
      label,
      total,
      abs: at,
      dayOffset: Math.floor(at / 1440),
      day: dayNames[weekdayFromAbs(at)]
    });
  }
  // 区間の長さ（分）に対して、そのポケモンを入れる価値を試算する
  function segmentScore(item, minutes, virtual) {
    const ev = item.evaluation;
    const ratio = minutes / 1440;
    let score = ev.directEnergyPerDay * ratio;

    // 食材1個の価値：狙う料理に足りない食材ほど高く評価する。
    // 候補レシピのどれにも使わない食材は基礎エナジーの半分程度
    function ingredientUnitValue(key, virtualState) {
      const ingredient = INGREDIENT_LIST.find(
        entry => entry.key === key
      );
      const baseEnergy = ingredient ? ingredient.baseEnergy : 100;
      const inCandidate = candidateIngredientKeys.has(key);
      if ((targetNeeds[key] || 0) <= 0) {
        // 狙う料理には使わないが候補の他料理に使う食材は中評価、
        // どの候補にも使わない食材は鍋の隙間分程度の低評価
        return baseEnergy * (inCandidate ? 0.5 : 0.15);
      }
      const deficit = Math.max(
        0,
        (targetNeeds[key] || 0) - (virtualState.stock[key] || 0)
      );
      const baseValue = baseEnergy * 0.5;
      // 食材軸：狙う料理の食材は、在庫が足りていても
      // 「料理エナジー÷必要個数」で評価する（次の食事以降の分も価値があるため）
      // バランス軸：次の2食分の在庫が貯まるまでは料理換算で評価し、
      // それ以上はきのみ・役割枠に回す
      const bufferMeals = options.bufferMeals || 2;
      const sufficientValue =
        targetTotal > 0 &&
        (evaluationMode === "ingredient" ||
          (evaluationMode === "balance" &&
            (virtualState.stock[key] || 0) <
              (targetNeeds[key] || 0) * bufferMeals))
          ? Math.max(baseValue, targetMealEnergy / targetTotal)
          : baseValue;
      return deficit > 0
        ? Math.max(
            baseEnergy * 4,
            targetTotal > 0
              ? (targetMealEnergy / targetTotal) * 2
              : 0
          )
        : sufficientValue;
    }

    Object.entries(ev.ingredientsPerDay).forEach(([name, perDay]) => {
      const key = ingredientKeyByName(name);
      if (!key) return;
      const deficit = Math.max(
        0,
        (targetNeeds[key] || 0) - (virtual.stock[key] || 0)
      );
      score +=
        Math.min(perDay * ratio, Math.max(deficit, perDay * ratio)) *
        ingredientUnitValue(key, virtual);
    });

    // 発動期待値はストック上限・タップ間隔・天井進捗を反映する
    // （短い区間・頻繁な交代では連続編成の按分より下がる）
    const activations = segmentSkillActivations(item, minutes);
    if (ev.skillKind === "ingredient") {
      // スキル食材も狙う料理への適性で評価する。ランダム入手分は
      // 入手先の食材ごとの価値の平均（必要食材に当たる割合分だけ
      // 高評価）で数え、料理に使えない食材は低評価にする
      const keys = ingredientSkillKeys(ev);
      const avgUnitValue =
        keys.reduce(
          (sum, key) => sum + ingredientUnitValue(key, virtual),
          0
        ) / Math.max(1, keys.length);
      score +=
        activations * ev.skillValuePerActivation * avgUnitValue;
      if (ev.mainSkill === "Cooking Assist S (Bulk Up)") {
        // 複合スキルの副効果：大成功確率アップ分
        const room = Math.max(0, 70 - virtual.tastyChance);
        score +=
          (Math.min(
            activations * (ev.skillSubValue || 0),
            room
          ) /
            100) *
          targetMealEnergy;
      }
      if (
        ev.mainSkill === "Ingredient Magnet S (Plus)" &&
        virtual.plusMinusPartner &&
        ev.firstIngredientKey
      ) {
        score +=
          activations *
          ev.skillSubValue *
          ingredientUnitValue(ev.firstIngredientKey, virtual);
      }
    } else if (ev.skillKind === "pot") {
      // 次の食事で狙う料理が入る分までだけ価値がある
      const potNow = potCapacityFor(
        currentDayIndex,
        virtual.potExpansion
      );
      const need = Math.max(0, targetTotal - potNow);
      score +=
        Math.min(
          activations * ev.skillValuePerActivation,
          need
        ) * 1500;
      if (
        ev.mainSkill ===
        "Cooking Advance S (Mystical Fire)"
      ) {
        const room = Math.max(0, 70 - virtual.tastyChance);
        score +=
          (Math.min(
            activations * (ev.skillSubValue || 0),
            room
          ) /
            100) *
          targetMealEnergy;
      }
      if (
        ev.mainSkill === "Cooking Power-Up S (Minus)" &&
        virtual.plusMinusPartner
      ) {
        // 追加げんき回復（チーム平均では1/5ずつ）
        const projectedGenki = virtual.genki - minutes / 10;
        const deficit = Math.max(0, 81 - projectedGenki);
        score +=
          Math.min(
            (activations * ev.skillSubValue) / 5,
            deficit
          ) * 400;
      }
    } else if (ev.skillKind === "chance") {
      // 料理チャンスの蓄積は最大+70%（攻略・検証Wiki
      // 「メインスキル/料理チャンス」2026-12-19確認）
      const room = Math.max(0, 70 - virtual.tastyChance);
      score +=
        Math.min(
          activations * ev.skillValuePerActivation,
          room
        ) /
        100 *
        targetMealEnergy;
    } else if (
      ev.skillKind === "genkiAll" ||
      ev.skillKind === "genki"
    ) {
      // ヒーラーは基本入れっぱなし。げんきが140%を上回る場合だけ抜く
      if (!virtual.hasHealer && virtual.genki <= 140) {
        score += 30000;
      }
      const projectedGenki = virtual.genki - minutes / 10;
      const deficit = Math.max(0, 81 - projectedGenki);
      const amount =
        ev.skillKind === "genkiAll"
          ? activations * ev.skillValuePerActivation
          : activations * ev.skillValuePerActivation / 5;
      score += Math.min(amount, deficit) * 400;
    } else if (ev.skillKind === "help") {
      // おてつだい系：完了するおてつだい分のきのみ・食材の価値を
      // 選定済みメンバー＋候補の平均で評価する。ブーストは編成内の
      // 同タイプ種類数で効果量が変わるため、選定済みメンバーから
      // 数える（残り枠で種類が増える分は見込まない近似）。
      // ブーストで完了したおてつだいではスキルは発動しない
      const known = [...(virtual.members || []), ev];
      const perHelpValue = memberEv => {
        if (!memberEv.normalHelpsPerDay) return 0;
        // ブースト／サポート分は所持上限に干渉しないため
        // 通常おてつだい1回あたりの価値で評価する
        let value =
          (1 - memberEv.ingredientRate) *
          memberEv.berryCount *
          memberEv.berryEnergyEach;
        Object.entries(memberEv.ingredientsPerDay).forEach(
          ([name, perDay]) => {
            const key = ingredientKeyByName(name);
            if (key) {
              value +=
                (perDay / memberEv.normalHelpsPerDay) *
                ingredientUnitValue(key, virtual);
            }
          }
        );
        return value;
      };
      const avgPerHelp =
        known.reduce(
          (sum, memberEv) => sum + perHelpValue(memberEv),
          0
        ) / known.length;
      const effect = helpSkillEffect(ev, known);
      // ブーストは最終的に5匹全員分、サポートはランダム1匹分
      const totalHelps = effect.allMembers
        ? effect.perMember * 5
        : effect.totalHelps;
      score += activations * totalHelps * avgPerHelp;
    }
    if (objective === "dreamShards") {
      // ゆめのかけら優先：エナジー換算スコアはリサーチ経由の
      // かけら価値に圧縮し、スキル分のかけらと
      // ゆめのかけらボーナス（就寝前編成のみ効く）を直接加える。
      // エナジーは残りの夜数分だけ累計としてリサーチに効くため、
      // 週の前半ほどエナジーの価値が高い
      const nightsLeft = Math.max(
        1,
        totalResearchNights - researchByDay.length
      );
      // ランク上限到達時はリサーチEXP分もかけらになるため、
      // エナジーのリサーチ経由価値は (3.4+1.8)/3.4 倍になる
      let shardScore =
        score *
        0.004 *
        (researchRankCapReached ? 5.2 / 3.4 : 1) *
        nightsLeft;
      if (ev.skillKind === "shards") {
        shardScore +=
          activations * ev.skillValuePerActivation;
      }
      if (currentBeforeSleep && ev.dreamShardBonusCount) {
        // その夜のリサーチかけら期待値の6%分
        const cumulative =
          cumulativeEnergy();
        const tonightResearch =
          (cumulative * sleepScoreForResearch() * 3.4) /
          38000 *
          goodSleepDayMultiplier(
            currentDayIndex,
            goodSleepDayByDay[currentDayIndex]
          ) *
          researchDreamShardMultiplier(
            allBonuses,
            currentDayIndex
          ) *
          (incenseByDay[currentDayIndex].includes("luck")
            ? 2
            : 1);
        shardScore +=
          tonightResearch * 0.06 * ev.dreamShardBonusCount;
      }
      if (
        researchRankCapReached &&
        currentBeforeSleep &&
        ev.researchExpBonusCount
      ) {
        // 上限到達時はリサーチEXPボーナス分もかけらになる
        const cumulative =
          cumulativeEnergy();
        const tonightExp =
          (cumulative * sleepScoreForResearch() * 1.8) /
          38000 *
          goodSleepDayMultiplier(
            currentDayIndex,
            goodSleepDayByDay[currentDayIndex]
          ) *
          (incenseByDay[currentDayIndex].includes("focus")
            ? 2
            : 1);
        shardScore +=
          tonightExp * 0.09 * ev.researchExpBonusCount;
      }
      return shardScore;
    }
    return score;
  }

  // 睡眠スコア（計測時間ベース。GO Plus+時は曜日別の
  // 計測開始〜終了。分割睡眠の2回目は前夜の残り点数が上限）
  function sleepScoreForResearch(dayIndex, session) {
    return getSleepScoreForSession(
      dayIndex === undefined ? currentDayIndex : dayIndex,
      session || "main"
    );
  }

  // 睡眠リサーチの期待値モデル
  // 出典: ポケモンスリープ攻略・検証Wiki「睡眠リサーチ/
  // ねむけパワー/寝顔出現の法則」（2026-12-19確認）
  // - ねむけパワー = 計測開始時点のカビゴンエナジー × 睡眠スコア
  // - ねむけパワー38,000につき合計SPO 1に換算され、
  //   ゆめのかけらはSPOの約3.4倍、リサーチEXPは約1.8倍
  //   （睡眠スコア100ならエナジー約120につきかけら1個、
  //    約210につきリサーチEXP 1）
  // フィールドによる倍率差はこの換算式には無く、出現寝顔の
  // 構成差として現れるため、フィールドは換算に含めない。
  // EXモードは寝顔ごとの獲得量が増えるが倍率が未確定のため
  // 含めず、EXでは過小評価になる。いいキャンプチケットの
  // 出現+1匹分の報酬も抽選方式が未解明のため含めないが、
  // 出現数としては11匹目以降半減の判定に数える。
  // session: "main"=1回目（その曜日の夜）／
  // "split"=分割睡眠2回目（その曜日の昼間）。2回目は
  // 計測開始時点の累計エナジーと残り睡眠スコアで別々に
  // 計算し、おこうも2回目用の選択を使う。
  // 特別ピックアップ（ミュウ／ダークライ）は1日1回目の
  // リサーチだけに確率で最大1匹、通常枠とは別に出現する
  // （公式告知「グッドスリープデー#42」「第20回
  // ニュームーンデー」2026-12-20確認）。出現率は公式
  // 未公開のため、ユーザーが出現を指定した回だけ+1匹と
  // その寝顔報酬平均を加算する。出現した日は分割睡眠の
  // 報酬半減開始が11匹目ではなく12匹目以降になる。
  // 2回目への指定は実仕様外だが、ユーザーの希望で
  // 2回目にも置けるようにし、同じ扱いで反映する
  function applySleepResearch(
    dayIndex,
    overnightTeam,
    dayOffset,
    session
  ) {
    const isSplit = session === "split";
    const energyAtMeasureStart = isSplit
      ? cumulativeEnergy()
      : measureStartEnergy !== null
        ? measureStartEnergy
        : cumulativeEnergy();
    const score = sleepScoreForResearch(
      dayIndex,
      isSplit ? "split" : "main"
    );
    const baseSpo = (energyAtMeasureStart * score) / 38000;
    // グッドスリープデーはねむけパワー倍率としてSPOに掛かる
    const gsdKind = goodSleepDayByDay[dayIndex] || "";
    const gsdMultiplier = goodSleepDayMultiplier(
      dayIndex,
      gsdKind
    );
    const spo = baseSpo * gsdMultiplier;
    // 出現数（通常枠3〜8匹）。ねむけパワーは
    // 計測開始時エナジー×睡眠スコア×グッドスリープデー倍率
    const drowsyPower =
      energyAtMeasureStart * score * gsdMultiplier;
    const normalSpawnCount = researchSpawnCount(
      fieldId,
      drowsyPower
    );
    // ポケモンのおこう：対象が追加枠として確定出現する。
    // 種族ごとの寝顔報酬平均（POKEMON_INCENSE_REWARDS）を
    // 使う。データが無い種族は出現1匹分の平均SPO
    // （合計SPO÷最大出現数8）で近似する。
    // グッドスリープデーの倍率はねむけパワー側の効果のため
    // 追加出現分には掛けない（近似）
    const pokemonIncense =
      (isSplit
        ? splitPokemonIncenseByDay
        : pokemonIncenseByDay)[dayIndex] || "";
    const incenseReward = pokemonIncense
      ? POKEMON_INCENSE_REWARDS[pokemonIncense]
      : null;
    const pokemonIncenseApprox = Boolean(
      pokemonIncense && !incenseReward
    );
    const pokemonShardsBase = !pokemonIncense
      ? 0
      : incenseReward
        ? incenseReward[1]
        : (baseSpo / 8) * 3.4;
    const pokemonExpBase = !pokemonIncense
      ? 0
      : incenseReward
        ? incenseReward[0]
        : (baseSpo / 8) * 1.8;
    // 特別ピックアップ：指定された回のリサーチだけ+1匹
    // （1回目はその夜、2回目は分割睡眠の昼間）。
    // 寝顔報酬は種族ごとの寝顔報酬平均
    // （POKEMON_INCENSE_REWARDS。ミュウ・ダークライとも
    // データあり）を使う平均値の近似で、グッドスリープ
    // デーの倍率はおこう分と同じく掛けない
    const specialPickup = isSplit
      ? splitSpecialPickupByDay[dayIndex] || ""
      : specialPickupByDay[dayIndex] || "";
    const specialPickupReward = specialPickup
      ? POKEMON_INCENSE_REWARDS[specialPickup]
      : null;
    const specialPickupShardsBase = specialPickupReward
      ? specialPickupReward[1]
      : 0;
    const specialPickupExpBase = specialPickupReward
      ? specialPickupReward[0]
      : 0;
    // 追加出現枠：特別ピックアップ+1匹、ポケモンの
    // おこう+1匹、いいキャンプチケット+1匹（チケット分の
    // 報酬自体は従来通り未反映だが、出現数としては数える）。
    // 順序は通常枠→特別ピックアップ→ポケモンのおこう→
    // キャンプチケットと仮定する（近似。順序を明記した
    // 情報源は未確認）
    const specialPickupCount = specialPickup ? 1 : 0;
    const pokemonIncenseCount = pokemonIncense ? 1 : 0;
    const campTicketCount = goodCampTicket ? 1 : 0;
    const spawnCount =
      normalSpawnCount +
      specialPickupCount +
      pokemonIncenseCount +
      campTicketCount;
    // 分割睡眠で1日2回リサーチし合計11匹以上の場合、
    // 11匹目以降のかけら・リサーチEXPは2分の1
    // （Ver.2.6.0、公式・検証Wikiで確認）。前夜1回目に
    // 特別ピックアップが出現した日は12匹目以降から減る
    // （公式告知で確認）。2回目はその曜日の昼間で、
    // 前夜1回目と組になる。
    // SPOの各寝顔への配分は抽選依存で確定できないため、
    // 通常枠分は出現数で均等配分した近似で半減を掛ける
    // （最後の1匹が残りSPOの大半を持つ場合は実際より
    // 半減幅が小さい側の近似になる）
    const thisDayOffset =
      dayOffset === undefined ? dayIndex : dayOffset;
    // 半減せずに済む匹数（通常10匹、特別ピックアップ
    // 出現日は11匹）。2回目側は前夜1回目の指定と、
    // 2回目自体への指定の両方で決まる（両方指定した
    // 場合は12匹。実仕様では1日1回までだが、指定を
    // そのまま反映する）
    let halvingFreeCount = specialPickup ? 11 : 10;
    let priorSpawnCount = null;
    let priorSpecialPickup = "";
    let halvedNormalCount = 0;
    let pokemonIncenseHalved = false;
    if (isSplit) {
      if (
        previousMainResearch &&
        previousMainResearch.dayOffset === thisDayOffset - 1
      ) {
        priorSpawnCount = previousMainResearch.spawnCount;
        priorSpecialPickup =
          previousMainResearch.specialPickup || "";
        halvingFreeCount =
          10 +
          (priorSpecialPickup ? 1 : 0) +
          specialPickupCount;
        halvedNormalCount = Math.min(
          normalSpawnCount,
          Math.max(
            0,
            priorSpawnCount +
              normalSpawnCount -
              halvingFreeCount
          )
        );
        // 順序は通常枠→特別ピックアップ→ポケモンの
        // おこう→キャンチケのため、おこう分の位置は
        // 特別ピックアップ分も数えて判定する
        pokemonIncenseHalved = Boolean(
          pokemonIncenseCount &&
            priorSpawnCount +
              normalSpawnCount +
              specialPickupCount >=
              halvingFreeCount
        );
      }
    }
    const normalRewardFactor =
      normalSpawnCount > 0
        ? 1 - (0.5 * halvedNormalCount) / normalSpawnCount
        : 1;
    const pokemonIncenseFactor = pokemonIncenseHalved
      ? 0.5
      : 1;
    // 特別ピックアップ分も、順序の仮定（通常枠の直後）で
    // 半減開始位置に当たる場合は半減する。1回目の出現は
    // 最大でも通常8匹の次＝9匹目で、半減開始12匹目より
    // 前のため、現行の出現数上限では実際には半減しない。
    // 2回目の出現は前夜分と合わせた位置で判定し、
    // 半減開始位置に当たれば半減する
    const specialPickupHalved = Boolean(
      specialPickupCount &&
        (isSplit
          ? priorSpawnCount !== null &&
            priorSpawnCount +
              normalSpawnCount +
              specialPickupCount >
              halvingFreeCount
          : normalSpawnCount + specialPickupCount >
            halvingFreeCount)
    );
    const specialPickupFactor = specialPickupHalved
      ? 0.5
      : 1;
    const incense =
      (isSplit ? splitIncenseByDay : incenseByDay)[dayIndex] ||
      [];
    const dreamBonusCount = (overnightTeam || []).reduce(
      (sum, item) =>
        sum + (item.evaluation.dreamShardBonusCount || 0),
      0
    );
    const expBonusCount = (overnightTeam || []).reduce(
      (sum, item) =>
        sum + (item.evaluation.researchExpBonusCount || 0),
      0
    );
    const eventResearchMultiplier =
      researchDreamShardMultiplier(allBonuses, dayIndex);
    const shardMultiplier =
      eventResearchMultiplier *
      (incense.includes("luck") ? 2 : 1) *
      (1 + 0.06 * dreamBonusCount);
    const shards =
      (spo * 3.4 * normalRewardFactor +
        pokemonShardsBase * pokemonIncenseFactor +
        specialPickupShardsBase * specialPickupFactor) *
      shardMultiplier;
    const pokemonIncenseShards =
      pokemonShardsBase *
      pokemonIncenseFactor *
      shardMultiplier;
    const specialPickupShards =
      specialPickupShardsBase *
      specialPickupFactor *
      shardMultiplier;
    const exp =
      (spo * 1.8 * normalRewardFactor +
        pokemonExpBase * pokemonIncenseFactor +
        specialPickupExpBase * specialPickupFactor) *
      (incense.includes("focus") ? 2 : 1) *
      (1 + 0.09 * expBonusCount);
    // リサーチランク上限到達時: リサーチEXPは1EXP＝かけら1個に
    // 変換される（出典: 攻略・検証Wiki「リサーチランク」
    // 2026-12-19確認）。こううんのおこうはかけら本体のみ2倍で
    // EXP変換分は対象外、しゅうちゅうのおこうはEXP分のみ2倍
    // （上のexp計算で反映済み）。イベントのかけら倍率と
    // ゆめのかけらボーナスはかけら本体のみに掛かる前提（近似）
    const expConvertedShards = researchRankCapReached
      ? exp
      : 0;
    researchShards += shards + expConvertedShards;
    researchExpConvertedShards += expConvertedShards;
    researchExp += exp;
    researchByDay.push({
      day: ["月", "火", "水", "木", "金", "土", "日"][dayIndex],
      dayOffset:
        dayOffset === undefined ? dayIndex : dayOffset,
      abs: currentSimulationAbs,
      session: isSplit ? "split" : "main",
      measureStartTime: isSplit
        ? getSplitSleepBedtime(dayIndex)
        : sleepSettings.goPlusEnabled
          ? getGoPlusMeasureStartTime(dayIndex)
          : null,
      measureEndTime: isSplit
        ? getSplitSleepWakeTime(dayIndex)
        : sleepSettings.goPlusEnabled
          ? getGoPlusMeasureEndTime(dayIndex)
          : null,
      sleepMinutes: isSplit
        ? getSplitSleepMinutes(dayIndex)
        : getMainSleepMinutes(dayIndex),
      energyAtMeasureStart: Math.round(energyAtMeasureStart),
      sleepScore: Math.round(score),
      shards: Math.round(shards + expConvertedShards),
      researchExp: Math.round(exp),
      expConvertedShards: Math.round(expConvertedShards),
      incense: [...incense],
      eventResearchMultiplier,
      goodSleepDay: gsdKind,
      drowsyMultiplier: gsdMultiplier,
      pokemonIncense,
      pokemonIncenseShards: Math.round(
        pokemonIncenseShards
      ),
      pokemonIncenseApprox,
      drowsyPower: Math.round(drowsyPower),
      spawnCount,
      normalSpawnCount,
      specialPickup,
      specialPickupCount,
      specialPickupShards: Math.round(specialPickupShards),
      specialPickupHalved,
      pokemonIncenseCount,
      campTicketCount,
      spawnThresholdsApprox:
        RESEARCH_SPAWN_THRESHOLDS_APPROX_FIELDS.includes(
          fieldId
        ),
      priorSpawnCount,
      priorSpecialPickup,
      halvingStartCount: halvingFreeCount + 1,
      halvedNormalCount,
      pokemonIncenseHalved,
      halvingUnknown: Boolean(
        isSplit && priorSpawnCount === null
      )
    });
    if (!isSplit) {
      measureStartEnergy = null;
      previousMainResearch = {
        dayOffset: thisDayOffset,
        spawnCount,
        specialPickup
      };
    }
  }

function chooseTeam(minutes, beforeSleep = false, context = {}) {
    currentDayIndex = context.day || 0;
    currentBeforeSleep = beforeSleep;
    // 温存状態では編成変更しない（温存→料理作成→スキル確認→
    // 編成変更の判断、が実際の流れ）。料理後の確認で温存が
    // 解消されてから通常通り選び直す
    if (team && team.length === 5 && hasPreservedStock()) {
      return [...team].sort((a, b) => a.index - b.index);
    }
    const virtual = {
      stock: { ...stock },
      potExpansion,
      tastyChance,
      genki,
      hasHealer: false,
      // 選定済みメンバーにプラス／マイナス持ちがいるか
      // （候補の追加効果が発動する条件）
      plusMinusPartner: false,
      // 選定済みメンバーの評価（おてつだいブーストの種類数判定用）
      members: []
    };
    const chosen = [];
    const pool = [...evaluated];

    function take(item) {
      if (!item) return;
      chosen.push(item);
      pool.splice(pool.indexOf(item), 1);
      const ev = item.evaluation;
      const ratio = minutes / 1440;
      Object.entries(ev.ingredientsPerDay).forEach(
        ([name, perDay]) => {
          const key = ingredientKeyByName(name);
          if (key) {
            virtual.stock[key] =
              (virtual.stock[key] || 0) + perDay * ratio;
          }
        }
      );
      const activations = ev.skillActivationsPerDay * ratio;
      if (ev.skillKind === "ingredient") {
        // スキル食材の期待入手分も仮想在庫へ反映し、
        // 不足食材が埋まったかどうかの判定に使う
        const keys = ingredientSkillKeys(ev);
        const total = activations * ev.skillValuePerActivation;
        keys.forEach(key => {
          virtual.stock[key] =
            (virtual.stock[key] || 0) + total / keys.length;
        });
        if (
          ev.mainSkill === "Ingredient Magnet S (Plus)" &&
          virtual.plusMinusPartner &&
          ev.firstIngredientKey
        ) {
          virtual.stock[ev.firstIngredientKey] =
            (virtual.stock[ev.firstIngredientKey] || 0) +
            activations * ev.skillSubValue;
        }
        if (ev.mainSkill === "Cooking Assist S (Bulk Up)") {
          virtual.tastyChance = Math.min(
            70,
            virtual.tastyChance +
              activations * (ev.skillSubValue || 0)
          );
        }
      }
      if (ev.skillKind === "pot") {
        virtual.potExpansion = Math.min(
            200,
            virtual.potExpansion +
              activations * ev.skillValuePerActivation
          );
        if (
          ev.mainSkill === "Cooking Power-Up S (Minus)" &&
          virtual.plusMinusPartner
        ) {
          virtual.genki +=
            (activations * ev.skillSubValue) / 5;
        }
        if (
          ev.mainSkill ===
          "Cooking Advance S (Mystical Fire)"
        ) {
          virtual.tastyChance = Math.min(
            70,
            virtual.tastyChance +
              activations * (ev.skillSubValue || 0)
          );
        }
      } else if (ev.skillKind === "chance") {
        virtual.tastyChance +=
          activations * ev.skillValuePerActivation;
      } else if (ev.skillKind === "genkiAll") {
        virtual.genki +=
          activations * ev.skillValuePerActivation;
      } else if (ev.skillKind === "genki") {
        virtual.genki +=
          activations * ev.skillValuePerActivation / 5;
      }
      if (
        ev.skillKind === "genkiAll" ||
        ev.skillKind === "genki"
      ) {
        virtual.hasHealer = true;
      }
      if (ev.isPlusMinus) {
        virtual.plusMinusPartner = true;
      }
      virtual.members.push(ev);
    }

    function pickHealer() {
      const healers = pool.filter(
        item =>
          item.evaluation.skillKind === "genkiAll" ||
          item.evaluation.skillKind === "genki"
      );
      if (healers.length === 0) return;
      // チーム全体を回復するげんきオールを優先する
      // （げんきチャージ等の自分回復がヒーラー枠を奪わないように）
      healers.sort((a, b) => {
        const allA =
          a.evaluation.skillKind === "genkiAll" ? 1 : 0;
        const allB =
          b.evaluation.skillKind === "genkiAll" ? 1 : 0;
        if (allA !== allB) return allB - allA;
        // 回復量だけでなく本人のエナジーも含めて選ぶ
        // （にとよん比較：サーナイトは回復・本人のエナジーとも
        // パーモットを上回る）
        const healerScore = item =>
          item.evaluation.skillActivationsPerDay *
            item.evaluation.skillValuePerActivation +
          item.evaluation.directEnergyPerDay / 500 +
          (objective === "dreamShards"
            ? (item.evaluation.dreamShardBonusCount || 0) * 50
            : 0);
        return healerScore(b) - healerScore(a);
      });
      take(healers[0]);
    }

    // 食材枠はエナジーより「狙う料理に適した食材を短時間で
    // 持ってくる量」を重視する。おてつだいボーナスは量が
    // ほぼ同じ場合の優先に留め、適性のない個体がボーナス
    // だけで勝たないようにする
    function ingredientFitWeight(key) {
      // 土曜夕食後は日曜3食分を優先して集める
      const bufferMeals =
        context.day === 5 && context.afterDinner ? 3 : 2;
      if ((targetNeeds[key] || 0) > 0) {
        const shortage = Math.max(
          0,
          (targetNeeds[key] || 0) * bufferMeals -
            (virtual.stock[key] || 0)
        );
        // ボトルネック食材（不足割合が大きいもの）を強く優先
        const shortageRatio =
          shortage / ((targetNeeds[key] || 1) * bufferMeals);
        return 1 + shortageRatio * 10;
      }
      // 狙う料理には使わないが候補の他料理に使う食材は中評価、
      // どの候補にも使わない食材は低評価
      const inCandidate = candidateIngredientKeys.has(key);
      return inCandidate ? 0.5 : 0.15;
    }
    function ingredientScore(item) {
      const ev = item.evaluation;
      let quantity = 0;
      Object.entries(ev.ingredientsPerDay).forEach(
        ([name, perDay]) => {
          const key = ingredientKeyByName(name);
          if (!key) return;
          quantity += perDay * ingredientFitWeight(key);
        }
      );
      if (ev.skillKind === "ingredient") {
        // スキル食材も適性で重み付けする。ランダム入手分は
        // 入手先ごとの重みの平均（必要食材に当たる割合分）、
        // 食材セレクト系は集める食材の適性で評価する
        const keys = ingredientSkillKeys(ev);
        const avgWeight =
          keys.reduce(
            (sum, key) => sum + ingredientFitWeight(key),
            0
          ) / Math.max(1, keys.length);
        quantity +=
          ev.skillActivationsPerDay *
          ev.skillValuePerActivation *
          avgWeight;
        if (
          ev.mainSkill === "Ingredient Magnet S (Plus)" &&
          virtual.plusMinusPartner &&
          ev.firstIngredientKey
        ) {
          quantity +=
            ev.skillActivationsPerDay *
            ev.skillSubValue *
            ingredientFitWeight(ev.firstIngredientKey);
        }
      }
      if (ev.skillKind === "help") {
        // おてつだい系スキルで完了するおてつだい分の食材も、
        // 選定済みメンバー＋候補の平均と適性で評価する
        const known = [...virtual.members, ev];
        const perHelpQuantity = memberEv => {
          if (!memberEv.normalHelpsPerDay) return 0;
          let qty = 0;
          Object.entries(memberEv.ingredientsPerDay).forEach(
            ([name, perDay]) => {
              const key = ingredientKeyByName(name);
              if (key) {
                qty +=
                  (perDay / memberEv.normalHelpsPerDay) *
                  ingredientFitWeight(key);
              }
            }
          );
          return qty;
        };
        const avgPerHelp =
          known.reduce(
            (sum, memberEv) => sum + perHelpQuantity(memberEv),
            0
          ) / known.length;
        const effect = helpSkillEffect(ev, known);
        const totalHelps = effect.allMembers
          ? effect.perMember * 5
          : effect.totalHelps;
        quantity +=
          ev.skillActivationsPerDay * totalHelps * avgPerHelp;
      }
      return (
        quantity * 1000 +
        (ev.helpingBonus ? 100 : 0) +
        ev.directEnergyPerDay / 1000 +
        (objective === "dreamShards" && ev.skillKind === "shards"
          ? ev.skillActivationsPerDay *
            ev.skillValuePerActivation
          : 0)
      );
    }

    function pickByIngredientScore(filter = () => true) {
      let bestItem = null;
      let bestScore = -Infinity;
      pool.filter(filter).forEach(item => {
        const score = ingredientScore(item);
        if (score > bestScore) {
          bestScore = score;
          bestItem = item;
        }
      });
      take(bestItem);
      return bestItem;
    }

    function pickByScore(filter = () => true) {
      let bestItem = null;
      let bestScore = -Infinity;
      pool.filter(filter).forEach(item => {
        const score = segmentScore(item, minutes, virtual);
        if (score > bestScore) {
          bestScore = score;
          bestItem = item;
        }
      });
      take(bestItem);
      return bestItem;
    }

    if (evaluationMode === "balance") {
      const day = context.day || 0;
      // 月曜昼間は原則食材とくいを入れないが、
      // 次の食事分の食材が足りない場合は入れる
      const mondayShortage = Object.entries(targetNeeds).some(
        ([key, count]) => (stock[key] || 0) < count
      );
      const mondayDaytime =
        day === 0 &&
        !context.afterDinner &&
        !beforeSleep &&
        !mondayShortage;
      // 翌朝＋翌昼分の食材が揃っているか（食材枠が不要か）。
      // 土曜夕食後は日曜3食分が揃うまでは食材を集め続ける
      const sufficientMeals =
        day === 5 && context.afterDinner ? 3 : 2;
      const stockSufficient = Object.entries(targetNeeds).every(
        ([key, count]) =>
          (stock[key] || 0) >= count * sufficientMeals
      );
      // 翌朝＋翌昼分の食材が揃い、げんき100%以上なら睡眠時は
      // きのみメイン（立ち回り詳細の条件。従来の95%から変更）
      const sleepBerryMain =
        beforeSleep && genki >= 100 && stockSufficient;
      // 大成功／失敗の分岐（食事後の区間のみ）。
      // 確率試行は実際の大成功判定で分岐し、期待値版は
      // 大成功確率が50%以上なら大成功側の編成を採る近似
      // （生産量と料理チャンス持ち越しは確率加重のまま）
      const branchActive =
        mealsTodayCount > 0 &&
        lastMealBranch &&
        lastMealBranch.cooked;
      const successBranch = Boolean(
        branchActive &&
          (monteCarlo
            ? lastMealBranch.success
            : lastMealBranch.successProb >= 0.5)
      );
      const failureBranch = Boolean(
        branchActive && !successBranch
      );
      // 土曜夕食後は日曜朝の大成功100%（素10%＋日曜20%＋
      // 蓄積70%）に近づけるため、失敗分岐でも料理チャンス枠を
      // 維持し、計3回発動の上限も免除する。蓄積70%を保証する
      // 近似は実仕様にないため外し、土曜夜の蓄積で実際に
      // 近づける形にした（2026-12-20検証：保証なしでは日曜朝
      // 平均約50%、この運用で約76%まで戻り、週間平均も
      // 保証なし比+約7.8万。料理回数は悪化しない）
      const saturdayAfterDinner =
        day === 5 && mealsTodayCount >= 3;
      // 素込み大成功確率が50%未満の間は、失敗分岐・計3回
      // 発動後でも料理チャンスを最低1枠確保する
      // （2026-12-20ユーザー決定。通常は蓄積+10%刻みのため
      // 45%と50%は実質同じで、50%を採用。200回平均で
      // 現行6,926,361→7,083,079、大成功8.48→10.66回、
      // 料理20.945→20.890食）。ただし狙う料理のいずれかの
      // 食材在庫が次の食事1食分未満の区間は、毎食料理を
      // 最優先して食材枠を優先する例外とする。日曜夕食後は
      // 今週の次の食事がないため対象外。2枠目は禁止せず、
      // 通常のスコア／先読みで選ばれる場合は許可する
      const chanceReserveNeeded =
        !(day === 6 && mealsTodayCount >= 3) &&
        !Object.entries(targetNeeds).some(
          ([key, count]) => (stock[key] || 0) < count
        ) &&
        (day === 6 ? 30 : 10) + tastyChance < 50;
      // 料理チャンスは計3回発動したら下げて食材とくいへ交代。
      // ストック70%に達している場合も追加の料理チャンスは不要。
      // ただし50%未満の確保中は計3回発動の上限を免除する
      const chanceDone =
        !chanceReserveNeeded &&
        ((chanceActivationsSinceMeal >= 3 &&
          !saturdayAfterDinner) ||
          tastyChance >= 70);
      // 大成功しなかったら料理チャンスを下げて食材を増やす
      // （土曜夕食後は日曜朝向けに維持し、素込み50%未満の
      // 間も最低1枠を確保する）
      const chanceAllowed =
        chanceReserveNeeded ||
        (!chanceDone &&
          (!failureBranch || saturdayAfterDinner));
      // 月曜朝食前は料理チャンス枠のストックを発動させるため、
      // 鍋拡張が未完了でも料理チャンスを併用してよい
      const mondayPreBreakfast =
        day === 0 && mealsTodayCount === 0 && !beforeSleep;

      // ヒーラー常駐（140%超だけ外す。就寝前は必ず）
      if (beforeSleep || genki <= 140) pickHealer();

      if (sleepBerryMain) {
        while (chosen.length < 5 && pool.length > 0) {
          if (objective === "dreamShards") {
            // 睡眠時はゆめのかけらボーナス・かけらスキル持ちを優先。
            // 素込み50%未満の料理チャンス確保は、かけら優先の
            // 睡眠編成ではボーナス／かけらスキル枠を圧迫するため
            // 入れない（検証時も未投入。睡眠以外の区間では
            // エナジー優先と同じ確保ルールが働く）
            pickByScore(
              item =>
                item.evaluation.dreamShardBonusCount > 0 ||
                item.evaluation.skillKind === "shards"
            ) ||
              pickByScore(
                item => item.evaluation.isBerrySpecialty
              ) ||
              pickByScore();
          } else {
            // 睡眠時はヒーラー・きのみとくい・食材とくい1が基本。
            // 鍋拡張は翌朝分に必要な場合のみ入れ、必要分が済んで
            // いる場合はその枠もきのみとくいに回す
            // （ヒーラー・きのみ3・食材1）。ホリデー2026実データ
            // 条件の200回試行×2セットで平均+約4.2万、料理回数も
            // +0.14食だった（2026-12-20検証。げんき条件の緩和や
            // 食材枠の削減・追加は不採用）。ただし素込み50%未満の
            // 確保中は、きのみ枠1つを料理チャンスへ置換する
            // （2026-12-20ユーザー決定の確保ルール）
            const sleepPotNeeded =
              potCapacityFor(day, potExpansion) <
              targetTotal;
            if (sleepPotNeeded) {
              pickByScore(
                item => item.evaluation.skillKind === "pot"
              );
            } else {
              pickByScore(
                item => item.evaluation.isBerrySpecialty
              );
            }
            pickByScore(
              item => item.evaluation.isBerrySpecialty
            );
            if (chanceReserveNeeded) {
              pickByScore(
                item => item.evaluation.skillKind === "chance"
              ) ||
                pickByScore(
                  item => item.evaluation.isBerrySpecialty
                );
            } else {
              pickByScore(
                item => item.evaluation.isBerrySpecialty
              );
            }
            pickByIngredientScore(
              item =>
                item.evaluation.master.specialty ===
                  "ingredient" ||
                item.evaluation.skillKind === "ingredient"
            );
            while (chosen.length < 5 && pool.length > 0) {
              if (
                !pickByScore(
                  item => item.evaluation.isBerrySpecialty
                ) &&
                !pickByScore()
              ) {
                break;
              }
            }
          }
        }
        return chosen.sort((a, b) => a.index - b.index);
      }

      if (!mondayDaytime) {
        // 食材3枠：不足食材を埋める個体を優先し、過剰な食材の担当は交代
        // 翌朝＋翌昼分まで揃っている場合は食材枠を入れず、
        // きのみとくい・料理チャンスに回す
        const deficitCount = Object.entries(targetNeeds).filter(
          ([key, count]) => (stock[key] || 0) < count
        ).length;
        // 次の食事分すら足りない場合は、鍋拡張・料理チャンス枠も
        // 食材に回して毎食作れるよう調整する
        const nextMealShortage = deficitCount > 0;
        // 鍋拡張が必要な間は鍋拡張枠を必ず残す（食材4枠で埋めない）
        const potNeededNow =
          potCapacityFor(day, potExpansion) < targetTotal;
        let ingredientSlots = stockSufficient
          ? 0
          : nextMealShortage
            ? potNeededNow
              ? 3
              : 4
            : options.ingredientSlotBase || 3;
        // 大成功したら料理チャンス枠を維持するため食材枠を1つ減らす
        // （ただし次の食事分の食材が確保できている場合のみ。
        // 毎食料理を作れることが最優先）。大成功しなかったら
        // 食材3枠で集め直す（立ち回り優先。戦略探索の食材枠数
        // より分岐ルールを優先する）
        if (
          successBranch &&
          ingredientSlots > 1 &&
          deficitCount === 0
        ) {
          ingredientSlots -= 1;
        } else if (
          failureBranch &&
          !stockSufficient &&
          ingredientSlots < 3
        ) {
          ingredientSlots = 3;
        }
        // 食材に余裕がある区間は食材枠を2枠までに抑え、
        // 空いた枠をきのみとくい・料理チャンスに回す。
        // 狙う料理の全食材が1.25食分以上ある場合のみで、
        // 次の食事分が足りない区間には適用しない（毎食料理
        // 最優先）。大成功しなかった区間でも、1.25食分の
        // 在庫がある場合は集め直しよりきのみ枠を優先する。
        // ホリデー2026実データ条件の200回試行×2セットで
        // 平均+約12〜13万、料理回数はほぼ同等だった
        // （2026-12-20検証。閾値1.5食分・1食分、食材枠1枠
        // への削減、充足判定2食分→1.5食分への緩和も試したが
        // 1.25食分で2枠までが最も安定していた）
        if (
          !nextMealShortage &&
          ingredientSlots > 2 &&
          Object.entries(targetNeeds).every(
            ([key, count]) => (stock[key] || 0) >= count * 1.25
          )
        ) {
          ingredientSlots = 2;
        }
        // 土曜夕食後は、次の食事分の不足がなければ食材枠を
        // 2枠までに抑え、空きを料理チャンスへ回して日曜朝の
        // 蓄積を進める（2026-12-20検証）
        if (
          saturdayAfterDinner &&
          deficitCount === 0 &&
          ingredientSlots > 2
        ) {
          ingredientSlots = 2;
        }
        for (
          let slot = 0;
          slot < ingredientSlots && chosen.length < 5;
          slot++
        ) {
          pickByIngredientScore(
            item =>
              item.evaluation.master.specialty ===
                "ingredient" ||
              item.evaluation.skillKind === "ingredient"
          );
        }
        // 4種の食材がどうしても揃わない場合はスキル枠を1つ食材に回す
        const uncovered = Object.keys(targetNeeds).filter(
          key =>
            (virtual.stock[key] || 0) < (targetNeeds[key] || 0)
        );
        if (
          uncovered.length > 0 &&
          chosen.length < (potNeededNow ? 4 : 5)
        ) {
          const extra = pool
            .filter(item =>
              Object.keys(item.evaluation.ingredientsPerDay).some(
                name => uncovered.includes(ingredientKeyByName(name))
              )
            )
            .sort(
              (a, b) =>
                segmentScore(b, minutes, virtual) -
                segmentScore(a, minutes, virtual)
            )[0];
          if (extra) take(extra);
        }
      }

      // 鍋拡張枠：必要分が済んだら料理チャンス枠に交換する。
      // 必要分完了後は鍋拡張要員を編成せず次食分に温存する。
      // 大成功した区間・月曜朝食前・素込み50%未満の確保中は、
      // 鍋拡張と料理チャンスを併用する（従来の「鍋拡張中は
      // 料理チャンスを入れない」優先順位より立ち回りを優先）。
      // それ以外の大成功しなかった区間と料理チャンス3回
      // 発動後は料理チャンス枠を入れない
      if (chosen.length < 5) {
        const potNow = potCapacityFor(
          day,
          virtual.potExpansion
        );
        if (potNow < targetTotal) {
          pickByScore(
            item => item.evaluation.skillKind === "pot"
          );
          if (
            (successBranch ||
              mondayPreBreakfast ||
              chanceReserveNeeded) &&
            chanceAllowed &&
            chosen.length < 5
          ) {
            pickByScore(
              item => item.evaluation.skillKind === "chance"
            );
          }
        } else if (chanceAllowed) {
          pickByScore(
            item => item.evaluation.skillKind === "chance"
          );
        }
      }

      // スキル優先順位：ヒーラー >= 鍋拡張 >> 料理チャンス。
      // 鍋拡張が必要な間は、併用が許される区間を除き
      // 料理チャンス持ちを残り枠にも入れない
      const potSatisfied =
        potCapacityFor(day, virtual.potExpansion) >=
        targetTotal;

      // 残りの枠：月曜昼間と、食材が翌朝＋翌昼分まで揃っている区間は
      // 食材とくいを入れず、きのみとくい・料理チャンスを優先する
      while (chosen.length < 5 && pool.length > 0) {
        let picked;
        // 料理チャンスを残り枠に入れてよいのは、鍋拡張が済んでいるか、
        // 大成功した区間・月曜朝食前・素込み50%未満の確保中で
        // 併用する場合だけ。それ以外の大成功しなかった区間と
        // 3回発動後は入れない
        const chanceInRest =
          chanceAllowed &&
          (potSatisfied ||
            successBranch ||
            mondayPreBreakfast ||
            chanceReserveNeeded);
        if (mondayDaytime || stockSufficient) {
          picked =
            pickByScore(
              item =>
                item.evaluation.isBerrySpecialty ||
                (chanceInRest &&
                  item.evaluation.skillKind === "chance")
            ) ||
            pickByScore(
              item =>
                item.evaluation.master.specialty !==
                  "ingredient" &&
                (chanceInRest ||
                  item.evaluation.skillKind !== "chance")
            ) ||
            pickByScore();
        } else {
          picked =
            pickByScore(
              item =>
                chanceInRest ||
                item.evaluation.skillKind !== "chance"
            ) || pickByScore();
        }
        if (!picked) break;
      }
      return chosen.sort((a, b) => a.index - b.index);
    }

    if (beforeSleep || genki <= 140) pickHealer();
    while (chosen.length < 5 && pool.length > 0) {
      if (!pickByScore()) break;
    }
    return chosen.sort((a, b) => a.index - b.index);
  }

  function genkiEfficiency(value) {
    if (value >= 81) return 2.222;
    if (value >= 61) return 1.923;
    if (value >= 41) return 1.724;
    if (value >= 21) return 1.562;
    if (value >= 1) return 1.351;
    return 1;
  }

  // 確率試行の区間生産：おてつだい1回ごとに抽選する
  // - きのみ／食材の振り分け、食材スロット選択
  // - メインスキル発動（天井カウンタ含む）
  // - げんき推移（10分で1減少、ヒーラー・料理・睡眠で回復）と速度帯
  // - 所持上限を超えたら「いつのまに育成」（きのみのみ）
  // - タップ回収タイミングで所持数をリセット
  function applySegmentMonteCarlo(team, minutes, segCtx) {
    const teamEvaluations = getTeamEvaluations(team);
    const previousMcTeam = new Set(mcPreviousTeam);
    const members = team.map((item, position) => {
      const ev = teamEvaluations[position] || item.evaluation;
      const state = mcState(item);
      state.evaluation = ev;
      if (
        state.nextHelpIn === null ||
        !mcPreviousTeam.has(item.index)
      ) {
        // おてつだい周期はチームに加わった時刻から始まる。
        // 初回だけ位相をずらして全員同時にならないようにする
        const interval =
          (ev.frequency * getGenkiTimeFactor(state.genki)) / 60;
        state.nextHelpIn =
          mcPreviousTeam.size === 0
            ? interval * rng()
            : interval;
      }
      return { item, ev, state };
    });
    if (nightCap) {
      // 6枠目のナイトキャップピカチュウも同じ抽選でおてつだいする
      const item = { index: -1, evaluation: nightCap };
      const state = mcState(item);
      state.evaluation = nightCap;
      if (state.nextHelpIn === null) {
        // げんきでは加速しないので素のおてつだい時間で回す
        const interval = nightCap.frequency / 60;
        state.nextHelpIn =
          mcPreviousTeam.size === 0 ? interval * rng() : interval;
      }
      members.push({ item, ev: nightCap, state });
    }

    if (segCtx.awake) {
      // 編成変更・食事のタイミングでタップ回収する
      members.forEach(member => {
        member.state.carry = 0;
        member.state.snackingStreak = 0;
      });
    }
    mcPreviousTeam = new Set(team.map(item => item.index));
    const absStart = segmentAbsStart(segCtx);
    const alwaysFull = Boolean(basicSettings.genkiAlwaysFull);
    const tapInterval =
      getTapIntervals()[segCtx.day] || 30;
    const wakeMinute = segCtx.wake;
    let elapsed = 0;

    function capBag() {
      const totalStock = INGREDIENT_LIST.reduce(
        (sum, entry) => sum + stock[entry.key],
        0
      );
      if (totalStock > bagCapacity) {
        const scale = bagCapacity / totalStock;
        INGREDIENT_LIST.forEach(entry => {
          stock[entry.key] *= scale;
        });
      }
    }

    function addIngredient(key, count) {
      mcStats.ingredients[key] =
        (mcStats.ingredients[key] || 0) + count;
      stock[key] = (stock[key] || 0) + count;
      capBag();
    }

    function applySkill(member) {
      const ev = member.ev;
      const value = ev.skillValuePerActivation;
      if (ev.skillKind === "ingredient") {
        // 食材系スキル：実プレイ通りランダム抽選。
        // 食材ゲット系は1個ずつ全20種から均等、
        // 食材セレクト系は自分が集める食材から1種を選んで全量
        let total =
          Math.floor(value) + (rng() < value % 1 ? 1 : 0);
        const keys = ingredientSkillKeys(ev);
        if (ev.mainSkill.startsWith("Ingredient Draw")) {
          const key =
            keys[Math.floor(rng() * keys.length)];
          if (total > 0) addIngredient(key, total);
        } else {
          while (total-- > 0) {
            addIngredient(
              keys[Math.floor(rng() * keys.length)],
              1
            );
          }
        }
        if (ev.mainSkill === "Cooking Assist S (Bulk Up)") {
          // 複合スキルの副効果：大成功確率アップ（上限+70%）
          tastyChance = Math.min(
            70,
            tastyChance + (ev.skillSubValue || 0)
          );
        }
        if (
          ev.mainSkill === "Ingredient Magnet S (Plus)" &&
          ev.firstIngredientKey &&
          members.some(
            other =>
              other !== member &&
              other.item.index >= 0 &&
              other.ev.isPlusMinus
          )
        ) {
          // プラスの追加効果：1枠目の食材をM個
          const extra =
            Math.floor(ev.skillSubValue) +
            (rng() < ev.skillSubValue % 1 ? 1 : 0);
          if (extra > 0) {
            addIngredient(ev.firstIngredientKey, extra);
          }
        }
      } else if (ev.skillKind === "pot") {
        // 回収するかどうかは confirmSkills 側で決める
        // （必要分に達したらタップせず温存し、料理作成後に
        // 確認した余剰は次食へ持ち越す）
        potExpansion = Math.min(200, potExpansion + value);
        if (
          ev.mainSkill ===
          "Cooking Advance S (Mystical Fire)"
        ) {
          tastyChance = Math.min(
            70,
            tastyChance + (ev.skillSubValue || 0)
          );
        }
        if (
          ev.mainSkill === "Cooking Power-Up S (Minus)" &&
          members.some(
            other =>
              other !== member &&
              other.item.index >= 0 &&
              other.ev.isPlusMinus
          )
        ) {
          // マイナスの追加効果：ランダムなチーム1匹のげんき回復
          const targets = members.filter(
            other => other.item.index >= 0
          );
          const target =
            targets[Math.floor(rng() * targets.length)];
          target.state.genki = Math.min(
            150,
            target.state.genki +
              ev.skillSubValue *
                target.ev.energyRecoveryFactor
          );
        }
      } else if (ev.skillKind === "chance") {
        chanceActivationsSinceMeal += 1;
        // ストック70%で打ち止め（それ以上は温存する）
        tastyChance = Math.min(
          Math.max(tastyChance, 70),
          tastyChance + value
        );
      } else if (ev.skillKind === "genkiAll") {
        members.forEach(other => {
          other.state.genki = Math.min(
            150,
            other.state.genki +
              value * other.ev.energyRecoveryFactor
          );
        });
      } else if (ev.skillKind === "genki") {
        if (
          ev.mainSkill === "Charge Energy S" ||
          ev.mainSkill === "Charge Energy S (Moonlight)" ||
          ev.mainSkill === "Energizing Cheer S (Nuzzle)"
        ) {
          member.state.genki = Math.min(
            150,
            member.state.genki +
              value * ev.energyRecoveryFactor
          );
        } else {
          // げんきエールはランダムな1匹が対象
          const cheerTargets = members.filter(
            other => other.item.index >= 0
          );
          const target =
            cheerTargets[
              Math.floor(rng() * cheerTargets.length)
            ];
          target.state.genki = Math.min(
            150,
            target.state.genki +
              value * target.ev.energyRecoveryFactor
          );
        }
      } else if (ev.skillKind === "energy") {
        skillEnergy += Math.ceil(
          value * (1 + fieldBonus / 100)
        );
      } else if (ev.skillKind === "berryBurst") {
        skillEnergy +=
          (value + ev.skillSubValue * 4) *
          ev.berryEnergyEach *
          allBonuses.berryBurst;
      } else if (ev.skillKind === "shards") {
        skillShards += value;
      } else if (ev.skillKind === "help") {
        // おてつだい系：対象のおてつだいを実際に即時実行する。
        // ブーストはチーム全員（同タイプ種類数で回数が変わる）、
        // サポートはランダムな1匹（自分含む）。所持上限を超えた分は
        // doHelp 側でいつのまに育成になる。ブーストで完了した
        // おてつだいではメインスキルは発動しない（実仕様）
        const regular = members.filter(
          other => other.item.index >= 0
        );
        const effect = helpSkillEffect(
          ev,
          regular.map(other => other.ev)
        );
        const targets = effect.allMembers
          ? regular
          : [regular[Math.floor(rng() * regular.length)]];
        const helpsEach = Math.floor(effect.perMember);
        targets.forEach(target => {
          for (let i = 0; i < helpsEach; i++) {
            doHelp(target, { noSkill: true, boost: true });
          }
        });
      }
      // other（ゆびをふる等）は数値換算しない（期待値版と同じ）
    }

    // スキルストックの回収（タップで発動確認）。
    // 鍋拡張は次の食事で必要な分まで、料理チャンスは上限70%まで
    // 料理チャンスは上限70%まで
    // 回収し、余剰はタップせず温存する。それ以外は全て回収する。
    // 温存分は料理作成後に確認するまで編成変更できない
    function confirmSkills() {
      members.forEach(member => {
        if (member.item.index < 0) return;
        const ready = member.state.stockReady || 0;
        if (ready <= 0) return;
        const ev = member.ev;
        let recover = ready;
        if (ev.skillKind === "pot") {
          const need = potNeedExpansion();
          recover =
            need > 0 && ev.skillValuePerActivation > 0
              ? Math.min(
                  ready,
                  Math.ceil(need / ev.skillValuePerActivation)
                )
              : 0;
        } else if (ev.skillKind === "chance") {
          const room = Math.max(0, 70 - tastyChance);
          recover =
            room > 0 && ev.skillValuePerActivation > 0
              ? Math.min(
                  ready,
                  Math.ceil(room / ev.skillValuePerActivation)
                )
              : 0;
        }
        if (recover > 0) {
          recordSkillActivation(
            member.item,
            ev,
            recover,
            segmentAbsStart(segCtx) + elapsed
          );
        }
        for (let i = 0; i < recover; i++) {
          mcStats.skillActivations += 1;
          applySkill(member);
        }
        member.state.stockReady = ready - recover;
      });
    }

    function doHelp(member, options = {}) {
      const { ev, state } = member;
      mcStats.helps += 1;
      if (member.item.index >= 0) {
        mcStats.genkiSum += state.genki;
        mcStats.genkiSamples += 1;
      }
      if (state.carry >= ev.carryLimit && !options.boost) {
        if (member.item.index === -1) {
          // ナイトキャップピカチュウはいつのまに育成を行わず
          // 最大所持数いっぱいで止まる（検証Wiki）
          return;
        }
        mcStats.snackingHelps += 1;
        // いつのまに育成：きのみのみ、食材は発生しない。
        // ただし所持数が最大になったあとの4回分までは
        // メインスキル抽選が行われる（検証Wiki「メインスキル」）
        state.snackingStreak =
          (state.snackingStreak || 0) + 1;
        if (
          state.snackingStreak <= 4 &&
          (state.stockReady || 0) < skillStockCap(ev)
        ) {
          state.pity += 1;
          if (
            rng() < ev.baseSkillRate ||
            state.pity > ev.pityCount
          ) {
            state.pity = 0;
            state.stockReady =
              (state.stockReady || 0) + 1;
          }
        }
        berryEnergy += ev.berryCountBase * ev.berryEnergyEach;
        return;
      }
      // おてつだいブースト／サポートで完了したおてつだいは
      // 最大所持数に干渉せず保持できる（別枠、上限999個）。
      // そのため所持上限を超えていても通常通りきのみ・食材が
      // 発生し、いつのまに育成にはならない。スキル抽選は行われない
      // 出典: 攻略・検証Wiki「小ネタ・裏技/おてサポ重ね掛け・
      // おてブ重ね掛け」（2026-12-20確認）
      if (!options.boost) state.snackingStreak = 0;
      mcStats.normalHelps += 1;
      // メインスキル抽選（天井含む）。当選しても即発動せず
      // 発動可能ストックとして溜まり、タップ回収・食事前・
      // 食事後に発動確認する。ストック上限に達している
      // 間は抽選が進まない。おてつだいブースト／サポートで
      // 完了した分は抽選しない
      if (
        !options.noSkill &&
        member.item.index >= 0 &&
        (state.stockReady || 0) < skillStockCap(ev)
      ) {
        state.pity += 1;
        if (
          rng() < ev.baseSkillRate ||
          state.pity > ev.pityCount
        ) {
          state.pity = 0;
          state.stockReady = (state.stockReady || 0) + 1;
        }
      }
      if (rng() < ev.ingredientRate) {
        const slots = ev.ingredientSlots;
        // スロットごとに確率が違う個体（ナイトキャップ
        // ピカチュウ）は確率で重み付けして選ぶ。
        // 通常のポケモンはスロット均等（rate未設定）
        let slot;
        if (
          slots.length > 0 &&
          slots.every(entry => Number(entry.rate) > 0)
        ) {
          let draw =
            rng() *
            slots.reduce(
              (sum, entry) => sum + Number(entry.rate),
              0
            );
          slot = slots[slots.length - 1];
          for (const entry of slots) {
            draw -= Number(entry.rate);
            if (draw < 0) {
              slot = entry;
              break;
            }
          }
        } else {
          slot = slots[Math.floor(rng() * slots.length)];
        }
        const bonus =
          Math.floor(ev.ingredientBonusCount) +
          (rng() < ev.ingredientBonusCount % 1 ? 1 : 0);
        const count = slot.count + bonus;
        addIngredient(slot.key, count);
        if (member.item.index === -1) {
          nightCapIngredients[slot.key] =
            (nightCapIngredients[slot.key] || 0) + count;
        }
        state.carry += count;
      } else {
        berryEnergy += ev.berryCount * ev.berryEnergyEach;
        if (member.item.index === -1) {
          nightCapBerryEnergy +=
            ev.berryCount * ev.berryEnergyEach;
        }
        state.carry += ev.berryCount;
      }
    }

    while (elapsed < minutes) {
      // 次のイベント（おてつだい or タップ）までの時間
      let step = minutes - elapsed;
      members.forEach(member => {
        step = Math.min(step, member.state.nextHelpIn);
      });
      let tapIn = Infinity;
      if (segCtx.awake && tapInterval > 0) {
        const nowAbs = segCtx.start + elapsed;
        const sinceWake = nowAbs - wakeMinute;
        const nextTap =
          wakeMinute +
          (Math.floor(sinceWake / tapInterval) + 1) *
            tapInterval;
        tapIn = nextTap - nowAbs;
        if (tapIn <= 0) tapIn = tapInterval;
        step = Math.min(step, tapIn);
      }
      if (step > 0) {
        elapsed += step;
        members.forEach(member => {
          member.state.nextHelpIn -= step;
          if (alwaysFull) {
            member.state.genki = 100;
          } else {
            member.state.genki = Math.max(
              0,
              member.state.genki - step / 10
            );
          }
        });
      }
      // タップ回収（食材・きのみの回収とスキル発動確認）
      if (segCtx.awake && tapIn !== Infinity && step >= tapIn) {
        members.forEach(member => {
          member.state.carry = 0;
        member.state.snackingStreak = 0;
        });
        confirmSkills();
      }
      // おてつだい実行
      members.forEach(member => {
        if (member.state.nextHelpIn <= 0.0001) {
          doHelp(member);
          const interval =
            member.item.index === -1
              ? member.ev.frequency / 60
              : (member.ev.frequency *
                  getGenkiTimeFactor(member.state.genki)) /
                60;
          member.state.nextHelpIn = interval;
        }
      });
      if (step <= 0) break;
    }

    // 区間末の発動確認（食事前・起床時等）。
    // 鍋拡張・料理チャンスの余剰分だけ温存が続き、
    // 温存中は編成変更できない
    confirmSkills();
    // 編成選定で使うげんきはチーム平均
    const regularMembers = members.filter(
      member => member.item.index >= 0
    );
    genki =
      regularMembers.reduce(
        (sum, member) => sum + member.state.genki,
        0
      ) / Math.max(1, regularMembers.length);
  }

  function getTeamEvaluations(team) {
    const teamKey = team.map(item => item.index).join(",");
    if (!simulateRotation.teamCache) {
      simulateRotation.teamCache = new Map();
    }
    const teamCacheKey = cacheKeyBase + "|" + teamKey;
    if (!simulateRotation.teamCache.has(teamCacheKey)) {
      simulateRotation.teamCache.set(
        teamCacheKey,
        evaluateTeam(team.map(item => item.index))
      );
    }
    return simulateRotation.teamCache.get(teamCacheKey);
  }

  function applySegment(team, minutes, segCtx) {
    if (monteCarlo) {
      applySegmentMonteCarlo(
        team,
        minutes,
        segCtx || { day: 0, start: 0, wake: 0, awake: true }
      );
      return;
    }
    // 区間平均のげんきで速度を補正する（常時100前提との比）
    const averageGenki = Math.max(
      0,
      genki - minutes / 20
    );
    // 単体評価側でげんき推移を見ている場合は二重計上しない
    const speedFactor = basicSettings.genkiAlwaysFull
      ? genkiEfficiency(averageGenki) / genkiEfficiency(100)
      : 1;
    const ratio = (minutes / 1440) * speedFactor;
    // 編成メンバーで再評価する：おてつだいボーナスはチーム全体に、
    // ヒーラーの回復は編成中のヒーラーの期待値で反映する
    const teamEvaluations = getTeamEvaluations(team);
    // スキルストック：抽選は編成中のおてつだいでだけ進み、
    // 発動可能分はタップ間隔・区間末に回収する。鍋拡張・
    // 料理チャンスの余剰分はタップせず温存し、料理作成後に
    // 確認する（温存中は編成変更しない）。編成変更で
    // キャンセルされるのは発動可能ストックのみ（runDecision）
    previousTeamIndices = new Set(
      team.map(item => item.index)
    );
    // おてつだい系スキルの発動分は、チーム全体の生産として
    // ループ後にまとめて加算する
    const helpEffects = [];
    team.forEach((item, position) => {
      const ev = teamEvaluations[position] || item.evaluation;
      mcStats.helps += ev.helpsPerDay * ratio;
      mcStats.normalHelps += ev.normalHelpsPerDay * ratio;
      mcStats.snackingHelps += ev.snackingHelpsPerDay * ratio;
      const normalHelps =
        (ev.normalHelpsPerDay +
          (ev.snackingLotteryHelpsPerDay || 0)) *
        ratio;
      const progress = skillProgressHelps.get(item.index) || 0;
      let generated = expectedSkillActivations(
        ev,
        normalHelps,
        minutes,
        !segCtx || segCtx.awake !== false,
        (segCtx && segCtx.day) || 0,
        progress
      );
      const readyBefore =
        (skillReadyStock.get(item.index) || {}).count || 0;
      // 温存中でストックが満杯の間は抽選が進まない
      if (ev.skillKind === "pot" || ev.skillKind === "chance") {
        const roomActivations =
          ev.skillValuePerActivation > 0
            ? (ev.skillKind === "pot"
                ? potNeedExpansion()
                : Math.max(0, 70 - tastyChance)) /
              ev.skillValuePerActivation
            : 0;
        generated = Math.min(
          generated,
          Math.max(0, skillStockCap(ev) - readyBefore) +
            roomActivations
        );
      }
      // 天井までの進みを更新する（発動1回で平均 1/発動率 回分の
      // おてつだいを消費したものとして残りを近似）
      if (ev.baseSkillRate > 0) {
        const residual =
          progress + normalHelps - generated / ev.baseSkillRate;
        skillProgressHelps.set(
          item.index,
          Math.max(
            0,
            Math.min(residual, ev.pityCount || residual)
          )
        );
      }
      const { recover, preserve } = recoverableActivations(
        ev,
        readyBefore + generated
      );
      if (preserve > 0) {
        skillReadyStock.set(item.index, {
          count: preserve,
          ev
        });
      } else {
        skillReadyStock.delete(item.index);
      }
      const activations = recover;
      mcStats.skillActivations += activations;
      berryEnergy += ev.berryEnergyPerDay * ratio;
      Object.entries(ev.ingredientsPerDay).forEach(
        ([name, perDay]) => {
          const key = ingredientKeyByName(name);
          if (key) {
            stock[key] += perDay * ratio;
            mcStats.ingredients[key] =
              (mcStats.ingredients[key] || 0) + perDay * ratio;
          }
        }
      );
      if (ev.skillKind === "ingredient") {
        // 食材系スキルは実プレイ通りランダム配分（期待値）。
        // 食材ゲット系は全20種均等、食材セレクト系は
        // 自分が集める食材の種類から均等
        const total =
          activations * ev.skillValuePerActivation;
        const keys = ingredientSkillKeys(ev);
        keys.forEach(key => {
          stock[key] += total / keys.length;
          mcStats.ingredients[key] =
            (mcStats.ingredients[key] || 0) +
            total / keys.length;
        });
        if (ev.mainSkill === "Cooking Assist S (Bulk Up)") {
          tastyChance = Math.min(
            70,
            tastyChance +
              activations * (ev.skillSubValue || 0)
          );
        }
        if (
          ev.mainSkill === "Ingredient Magnet S (Plus)" &&
          ev.plusMinusPartnerActive &&
          ev.firstIngredientKey
        ) {
          // プラスの追加効果：1枠目の食材をM個
          const extra = activations * ev.skillSubValue;
          stock[ev.firstIngredientKey] += extra;
          mcStats.ingredients[ev.firstIngredientKey] =
            (mcStats.ingredients[ev.firstIngredientKey] || 0) +
            extra;
        }
      } else if (ev.skillKind === "pot") {
        // 回収分は必要分まで（余剰は温存中ストックに残る）
        potExpansion = Math.min(
            200,
            potExpansion + activations * ev.skillValuePerActivation
          );
        if (
          ev.mainSkill ===
          "Cooking Advance S (Mystical Fire)"
        ) {
          tastyChance = Math.min(
            70,
            tastyChance +
              activations * (ev.skillSubValue || 0)
          );
        }
        if (
          ev.mainSkill === "Cooking Power-Up S (Minus)" &&
          ev.plusMinusPartnerActive
        ) {
          // マイナスの追加げんき回復（チーム平均では1/5ずつ）
          genki = Math.min(
            150,
            genki + (activations * ev.skillSubValue) / 5
          );
        }
      } else if (ev.skillKind === "chance") {
        chanceActivationsSinceMeal += activations;
        tastyChance = Math.min(
          70,
          tastyChance +
            activations * ev.skillValuePerActivation
        );
      } else if (ev.skillKind === "genkiAll") {
        genki = Math.min(
          150,
          genki + activations * ev.skillValuePerActivation
        );
      } else if (ev.skillKind === "genki") {
        // げんきチャージ／エールの通常発動分はチーム再評価側の
        // げんき前提に含まれるため、ここでは加算しない
      } else if (ev.skillKind === "shards") {
        skillShards +=
          activations * ev.skillValuePerActivation;
      } else if (
        ev.skillKind === "energy" ||
        ev.skillKind === "berryBurst"
      ) {
        const perActivation =
          ev.skillKind === "energy"
            ? Math.ceil(
                ev.skillValuePerActivation *
                  (1 + fieldBonus / 100)
              )
            : (ev.skillValuePerActivation +
                ev.skillSubValue * 4) *
              ev.berryEnergyEach *
              allBonuses.berryBurst;
        skillEnergy += activations * perActivation;
      }
      if (ev.skillKind === "help") {
        helpEffects.push({ ev, activations });
      }
      // other（ゆびをふる等）は数値換算しない（従来通り）
    });
    // おてつだい系スキル：完了したおてつだい分のきのみ・食材を
    // 各メンバーの通常おてつだい1回あたり期待値で加算する。
    // ブースト／サポート分は最大所持数に干渉せず保持できる
    // （別枠999個）ため、いつのまに育成分の目減りは受けない。
    // ブーストは全員分（同タイプ種類数で回数が変わる）、
    // サポートはランダム1匹分の平均。ブーストで完了した
    // おてつだいではスキルは発動しないため、発動機会は増えない
    helpEffects.forEach(({ ev, activations }) => {
      const effect = helpSkillEffect(ev, teamEvaluations);
      const targets = effect.allMembers
        ? teamEvaluations.map(memberEv => ({
            memberEv,
            helps: activations * effect.perMember
          }))
        : teamEvaluations.map(memberEv => ({
            memberEv,
            helps:
              (activations * effect.totalHelps) /
              teamEvaluations.length
          }));
      targets.forEach(({ memberEv, helps }) => {
        if (!memberEv.helpsPerDay || helps <= 0) return;
        mcStats.helps += helps;
        mcStats.normalHelps += helps;
        berryEnergy +=
          helps *
          (1 - memberEv.ingredientRate) *
          memberEv.berryCount *
          memberEv.berryEnergyEach;
        Object.entries(memberEv.ingredientsPerDay).forEach(
          ([name, perDay]) => {
            const key = ingredientKeyByName(name);
            if (!key || !memberEv.normalHelpsPerDay) return;
            const gain =
              helps *
              (perDay / memberEv.normalHelpsPerDay);
            stock[key] += gain;
            mcStats.ingredients[key] =
              (mcStats.ingredients[key] || 0) + gain;
          }
        );
      });
    });
    if (nightCap) {
      // 6枠目のナイトキャップピカチュウ（期待値）。
      // げんきでは加速しない。所持上限・いつのまに育成は
      // 見込まず、タップで回収できる前提
      const helps = (minutes * 60) / nightCap.frequency;
      const berryGain =
        helps *
        (1 - nightCap.ingredientRate) *
        nightCap.berryCount *
        nightCap.berryEnergyEach;
      berryEnergy += berryGain;
      nightCapBerryEnergy += berryGain;
      nightCap.ingredientSlots.forEach(slot => {
        const gain = helps * slot.rate * slot.count;
        stock[slot.key] += gain;
        mcStats.ingredients[slot.key] =
          (mcStats.ingredients[slot.key] || 0) + gain;
        nightCapIngredients[slot.key] =
          (nightCapIngredients[slot.key] || 0) + gain;
      });
    }
    // げんきは10分で1減る
    genki = Math.max(0, genki - minutes / 10);
    // バッグ容量で頭打ち
    const totalStock = INGREDIENT_LIST.reduce(
      (sum, entry) => sum + stock[entry.key],
      0
    );
    if (totalStock > bagCapacity) {
      const scale = bagCapacity / totalStock;
      INGREDIENT_LIST.forEach(entry => {
        stock[entry.key] *= scale;
      });
    }
  }

  function cookMeal(dayIndex, step = {}) {
    updateTargetRecipe();
    // 日曜朝の大成功100%（素10%＋日曜20%＋蓄積70%）は
    // 土曜夕食後からの料理チャンス維持で実際に近づける。
    // 蓄積70%を保証する近似は実仕様にないため入れない
    // （2026-12-20検証：保証なしでは日曜朝平均約50%、
    // 土曜夜の運用改善で約76%）
    const isSunday = dayIndex === 6;
    const potCapacity = potCapacityFor(
      dayIndex,
      potExpansion
    );
    const baseChance = isSunday ? 30 : 10;
    const chance =
      Math.min(100, baseChance + tastyChance) / 100;
    // 確率試行では大成功を実際に抽選する
    const tastySuccess = monteCarlo ? rng() < chance : null;
    const tastyMultiplier = monteCarlo
      ? tastySuccess
        ? isSunday
          ? 3
          : 2
        : 1
      : 1 + chance * (isSunday ? 2 : 1);
    const cooked = cookOneMeal(
      stock,
      potCapacity,
      tastyMultiplier,
      fieldBonus,
      {
        // 隙間埋めのおいしいシッポ使用可否判定用
        // （月曜朝食／日曜で大成功確率80%以上のみ）
        dayIndex,
        mealIndexToday: mealsTodayCount,
        tastyChancePercent: chance * 100
      }
    );
    // スキルで拡張した鍋容量は一度料理を作ったら初期化される
    // （料理しなければ翌週へ持ち越せる）。余った容量を次食へ
    // 持ち越す扱いはしない。料理後に確認した温存ストック分は
    // confirmPreservedAfterMeal で次食分として加算される。
    // 出典: 攻略・検証Wiki「メインスキル/料理パワーアップ」・
    // ゲームエイト「鍋の容量を増やす方法」（2026-12-20確認）
    // 大成功しなかった分の料理チャンスは持ち越す
    potExpansion = cooked ? 0 : potExpansion;
    tastyChance = cooked
      ? monteCarlo
        ? tastySuccess
          ? 0
          : tastyChance
        : tastyChance * (1 - chance)
      : tastyChance;
    const stockSnapshot = {};
    INGREDIENT_LIST.forEach(entry => {
      stockSnapshot[entry.name] = Math.round(stock[entry.key]);
    });
    if (cooked) {
      cookingEnergy += cooked.energy;
      if (monteCarlo && team) {
        if (basicSettings.genkiCookingRecovery !== false) {
          team.forEach(item => {
            const state = mcState(item);
            state.genki = Math.min(
              150,
              state.genki +
                getCookingGenkiRecovery(state.genki) +
                allBonuses.cookingEnergy
            );
          });
        }
        genki =
          team.reduce(
            (sum, item) => sum + mcState(item).genki,
            0
          ) / Math.max(1, team.length);
      } else if (
        basicSettings.genkiCookingRecovery !== false
      ) {
        // 料理によるげんき回復は残量帯で1〜9（Ver.3.5.0以降）。
        // 出典: 攻略・検証Wiki「げんき」（2026-12-20確認）。
        // 期待値版も確率試行と同じ回復表を使う
        genki = Math.min(
          150,
          genki +
            getCookingGenkiRecovery(genki) +
            allBonuses.cookingEnergy
        );
      }
      meals.push({
        day: dayNames[dayIndex],
        dayOffset:
          step.dayOffset === undefined ? dayIndex : step.dayOffset,
        mealIndex:
          step.mealIndex === undefined
            ? mealsTodayCount
            : step.mealIndex,
        time:
          step.point === undefined
            ? null
            : minutesToClock(step.point),
        abs: step.abs,
        name: cooked.name,
        energy: cooked.energy,
        // 大成功フラグ：確率試行では実際の抽選結果、
        // 期待値版では大成功確率の期待値で計算しているため null
        tastySuccess: monteCarlo ? tastySuccess : null,
        tastyChancePercent: Math.round(chance * 100),
        stockAfter: stockSnapshot
      });
    } else {
      // 作ろうとした料理に何が何個足りなかったかを記録する
      const missing = Object.entries(targetNeeds)
        .map(([key, count]) => {
          const item = INGREDIENT_LIST.find(
            entry => entry.key === key
          );
          const lack = Math.ceil(count - (stock[key] || 0));
          return lack > 0 && item
            ? `${item.name}あと${lack}個`
            : null;
        })
        .filter(Boolean);
      if (targetTotal > potCapacity) {
        missing.push(
          `鍋容量あと${targetTotal - potCapacity}個分`
        );
      }
      meals.push({
        day: dayNames[dayIndex],
        dayOffset:
          step.dayOffset === undefined ? dayIndex : step.dayOffset,
        mealIndex:
          step.mealIndex === undefined
            ? mealsTodayCount
            : step.mealIndex,
        time:
          step.point === undefined
            ? null
            : minutesToClock(step.point),
        abs: step.abs,
        name: "料理なし（食材温存）",
        energy: 0,
        tastySuccess: false,
        tastyChancePercent: Math.round(chance * 100),
        stockAfter: stockSnapshot,
        shortage:
          targetRecipe && missing.length > 0
            ? `${targetRecipe.name}：${missing.join("、")}`
            : ""
      });
    }
    // 大成功／失敗の分岐編成用に直前の食事結果を記録し、
    // 料理チャンス発動回数のカウントを次の食事分にリセットする
    lastMealBranch = {
      cooked: Boolean(cooked),
      success: tastySuccess,
      successProb: chance
    };
    if (cooked) chanceActivationsSinceMeal = 0;
    mealsTodayCount += 1;
    energyTimeline.push({
      label: `${dayNames[dayIndex]} 食事${meals.length}`,
      total: cumulativeEnergy(),
      abs: step.abs,
      dayOffset:
        step.dayOffset === undefined ? dayIndex : step.dayOffset,
      day: dayNames[dayIndex]
    });
  }

  // =========================================
  // 実行をステップ列に分解する。
  // 通常実行（貪欲法・確率試行）はステップを順に実行し、
  // 先読み（ビームサーチ）では編成決定ステップごとに
  // 状態を分岐させて数区間先まで進めてから枝刈りする。
  // ステップは計算期間 [periodStartAbs, periodEndAbs) で
  // 切り取る。食事・編成決定・睡眠リサーチはその時刻が
  // 期間内のものだけを含み、生産区間は期間と重なる分だけ
  // 進める。曜日依存ルールは実際の曜日で判定する
  // =========================================
  const steps = [];
  const daySchedules = new Map();
  function scheduleForOffset(dayOffset) {
    if (daySchedules.has(dayOffset)) {
      return daySchedules.get(dayOffset);
    }
    const weekday = ((dayOffset % 7) + 7) % 7;
    const swaps = getSwapSchedule(weekday);
    const wake = swaps[0].minutes;
    const bedtime = swaps[swaps.length - 1].minutes;
    const dayMealTimes = getMealTimesForDay(weekday);
    const mealEntries = [
      dayMealTimes.breakfast,
      dayMealTimes.lunch,
      dayMealTimes.dinner
    ]
      .map((value, mealIndex) => ({
        point: clockToMinutes(value),
        mealIndex
      }))
      .filter(entry => entry.point !== null)
      .map(entry => ({
        mealIndex: entry.mealIndex,
        // 設定した食事時刻そのもの（深夜0時台で就寝が深夜1時
        // 等の場合は翌日分として+1440）。計算開始時点で
        // 既にあげた食事かどうかの判定は、起床時刻へ寄せた
        // 実行時刻ではなくこちらで行う。例：朝食6:30・
        // 起床8:00で金曜07:47開始なら、実行時刻は8:00でも
        // 朝食はあげ済みとしてスキップする
        configuredPoint:
          entry.point < wake && entry.point + 1440 <= bedtime
            ? entry.point + 1440
            : entry.point,
        // 起床より前の朝食・就寝より後の夕食でも食事が
        // 消えないよう、起きている時間帯の端に寄せる
        point: normalizeMealPoint(entry.point, wake, bedtime)
      }))
      .sort(
        (a, b) =>
          a.point - b.point || a.mealIndex - b.mealIndex
      );
    // 分割睡眠2回目の開始時刻。起きている間の区間境界として
    // 入れ、その時点の累計エナジーで2回目リサーチを計算する。
    // 起床〜就寝の外にある設定では2回目リサーチを入れない
    // （昼間のげんき回復イベント・操作不可時間は未モデル化）
    let splitPoint = null;
    if (sleepSettings.splitSleepEnabled) {
      const splitMinute = clockToMinutes(
        getSplitSleepBedtime(weekday)
      );
      if (splitMinute !== null) {
        const normalized =
          splitMinute < wake ? splitMinute + 1440 : splitMinute;
        if (normalized > wake && normalized < bedtime) {
          splitPoint = normalized;
        }
      }
    }
    const schedule = {
      weekday, swaps, wake, bedtime, mealEntries, splitPoint
    };
    daySchedules.set(dayOffset, schedule);
    return schedule;
  }
  for (let dayOffset = -1; dayOffset <= 14; dayOffset++) {
    const {
      weekday, swaps, wake, bedtime, mealEntries, splitPoint
    } = scheduleForOffset(dayOffset);
    const dayBase = dayOffset * 1440;
    const wakeAbs = dayBase + wake;
    const bedtimeAbs = dayBase + bedtime;
    if (bedtimeAbs <= periodStartAbs && dayOffset < 0) {
      // 開始前日の睡眠区間だけが開始時刻に重なり得るため、
      // それ以外は生成しない（下の重なり判定でも除外される）
    }
    const points = [
      ...new Set([
        ...swaps.map(item => item.minutes),
        ...mealEntries.map(entry => entry.point),
        ...(splitPoint === null ? [] : [splitPoint])
      ])
    ].sort((a, b) => a - b);
    const swapSet = new Set(swaps.map(item => item.minutes));
    // 同じ時刻に寄せられた食事が複数あっても落とさない
    const mealByPoint = new Map();
    mealEntries.forEach(entry => {
      if (!mealByPoint.has(entry.point)) {
        mealByPoint.set(entry.point, []);
      }
      mealByPoint.get(entry.point).push(entry);
    });
    const dinnerEntry = mealEntries.find(
      entry => entry.mealIndex === 2
    );
    // 計算開始時点で設定した食事時刻を過ぎている食事は、
    // 既にあげたものとしてスキップする（料理を作らない・
    // 食材を消費しない・料理エナジーを加算しない・
    // 大成功蓄積も進めない）。開始時刻ちょうど・開始後の
    // 食事は通常通り。表示・保存・書き出しで「料理なし」
    // と区別できるよう、あげ済みとして meals に記録する。
    // 対象は計算期間に含まれる曜日の食事だけ（期間外の
    // 前日の食事などは記録しない）
    if (
      period.days.some(entry => entry.dayOffset === dayOffset)
    ) {
      mealEntries.forEach(entry => {
        const configuredAbs = dayBase + entry.configuredPoint;
        if (configuredAbs >= periodStartAbs) return;
        const stockSnapshot = {};
        INGREDIENT_LIST.forEach(item => {
          stockSnapshot[item.name] = Math.round(
            stock[item.key] || 0
          );
        });
        meals.push({
          day: dayNames[weekday],
          dayOffset,
          mealIndex: entry.mealIndex,
          time: minutesToClock(entry.configuredPoint),
          abs: configuredAbs,
          name: "あげ済み",
          energy: 0,
          skipped: true,
          tastySuccess: null,
          tastyChancePercent: null,
          stockAfter: stockSnapshot
        });
      });
    }
    if (wakeAbs > periodStartAbs && wakeAbs < periodEndAbs) {
      steps.push({
        type: "dayStart",
        day: weekday,
        dayOffset,
        abs: wakeAbs,
        endAbs: wakeAbs
      });
    }
    points.forEach((point, pointIndex) => {
      const pointAbs = dayBase + point;
      const next =
        pointIndex + 1 < points.length
          ? points[pointIndex + 1]
          : bedtime;
      const nextAbs = dayBase + next;
      const overlapStart = Math.max(pointAbs, periodStartAbs);
      const overlapEnd = Math.min(nextAbs, periodEndAbs);
      const overlapMinutes = Math.max(0, overlapEnd - overlapStart);
      if (
        mealByPoint.has(point) &&
        pointAbs >= periodStartAbs &&
        pointAbs < periodEndAbs
      ) {
        mealByPoint.get(point).forEach(entry => {
          // 設定した食事時刻が計算開始より前の食事は
          // あげ済みとしてステップ自体を作らない
          // （起床時刻へ寄せた実行時刻が開始後でも同じ）
          if (dayBase + entry.configuredPoint < periodStartAbs) {
            return;
          }
          steps.push({
            type: "meal",
            day: weekday,
            dayOffset,
            point,
            mealIndex: entry.mealIndex,
            abs: pointAbs,
            endAbs: pointAbs
          });
        });
      }
      if (
        swapSet.has(point) &&
        pointAbs >= periodStartAbs &&
        pointAbs < periodEndAbs
      ) {
        steps.push({
          type: "decision",
          day: weekday,
          dayOffset,
          point,
          minutes: overlapMinutes,
          beforeSleep: point === bedtime,
          afterDinner:
            Boolean(dinnerEntry) &&
            point >= dinnerEntry.point,
          abs: pointAbs,
          endAbs: pointAbs + overlapMinutes
        });
      }
      if (
        splitPoint !== null &&
        point === splitPoint &&
        pointAbs >= periodStartAbs &&
        pointAbs < periodEndAbs
      ) {
        steps.push({
          type: "research",
          session: "split",
          day: weekday,
          dayOffset,
          point,
          abs: pointAbs,
          endAbs: pointAbs
        });
      }
      if (overlapMinutes > 0) {
        steps.push({
          type: "segment",
          day: weekday,
          dayOffset,
          point: point + (overlapStart - pointAbs),
          minutes: overlapMinutes,
          wake,
          bedtime,
          abs: overlapStart,
          endAbs: overlapEnd
        });
      }
    });
    if (
      bedtimeAbs >= periodStartAbs &&
      bedtimeAbs < periodEndAbs
    ) {
      steps.push({
        type: "research",
        session: "main",
        day: weekday,
        dayOffset,
        abs: bedtimeAbs,
        endAbs: bedtimeAbs
      });
    }
    // 睡眠中（就寝前編成のまま起床まで）。編成決定・タップ回収・
    // 料理は起きている間だけに置き、睡眠中は生産のみ進める。
    // 期間の終わりで切り取るため、翌週月曜4:00の週境界も
    // 従来条件ではそのまま効く。期間が週境界を跨ぐ場合は
    // 睡眠生産も跨いで数える
    const sleepMinutes = 1440 - (bedtime - wake);
    const sleepStart = Math.max(bedtimeAbs, periodStartAbs);
    const sleepEnd = Math.min(
      bedtimeAbs + sleepMinutes,
      periodEndAbs
    );
    if (
      !isLegacyFullWeek &&
      sleepEnd > sleepStart &&
      bedtimeAbs < periodEndAbs
    ) {
      steps.push({
        type: "sleepSegment",
        day: weekday,
        dayOffset,
        point: bedtime + (sleepStart - bedtimeAbs),
        minutes: sleepEnd - sleepStart,
        wake,
        bedtime,
        sleepMinutes: sleepEnd - sleepStart,
        abs: sleepStart,
        endAbs: sleepEnd
      });
    } else if (
      isLegacyFullWeek &&
      weekday === 6 &&
      dayOffset === 6
    ) {
      // 従来条件（月曜4:00〜翌週月曜3:00）の睡眠区間は
      // 従来通り各夜分を生成し、日曜夜は週境界で切り取る
      steps.push({
        type: "sleepSegment",
        day: weekday,
        dayOffset,
        point: bedtime,
        minutes: Math.min(
          sleepMinutes,
          Math.max(0, 1440 + 240 - bedtime)
        ),
        wake,
        bedtime,
        sleepMinutes: Math.min(
          sleepMinutes,
          Math.max(0, 1440 + 240 - bedtime)
        ),
        abs: bedtimeAbs,
        endAbs:
          bedtimeAbs +
          Math.min(
            sleepMinutes,
            Math.max(0, 1440 + 240 - bedtime)
          )
      });
    } else if (
      isLegacyFullWeek &&
      dayOffset >= 0 &&
      dayOffset < 6
    ) {
      steps.push({
        type: "sleepSegment",
        day: weekday,
        dayOffset,
        point: bedtime,
        minutes: sleepMinutes,
        wake,
        bedtime,
        sleepMinutes,
        abs: bedtimeAbs,
        endAbs: bedtimeAbs + sleepMinutes
      });
    }
  }
  // 期間内の食事スロット数と睡眠リサーチ回数
  const totalMealSlots = steps.filter(
    step => step.type === "meal"
  ).length;
  const researchWeekdays = steps
    .filter(step => step.type === "research")
    .map(step => ({
      day: step.day,
      session: step.session || "main"
    }));
  const totalResearchNights = researchWeekdays.length;
  period.mealSlots = totalMealSlots;
  // 計算開始時点で既にあげていたためスキップした食事数
  // （mealSlots には含めない）
  const skippedMealSlots = meals.filter(
    meal => meal.skipped
  ).length;
  period.skippedMealSlots = skippedMealSlots;
  period.researchNights = totalResearchNights;

  // 途中開始時の初期状態を整える。
  // - その日の食事回数は開始時刻より前の食事分を数える
  //   （月曜朝食の判定や夕食後の判定を実際の曜日に合わせる）
  // - 計測開始時刻を過ぎてから開始した夜は、開始時エナジーを
  //   計測開始時点の近似として使う
  // - 開始時刻ちょうどに編成決定が無い場合は、開始時点の
  //   編成決定を1回入れる。睡眠中の開始では、就寝前に設定
  //   済みの編成として扱い、睡眠中の操作にはしない
  if (!isLegacyFullWeek) {
    const startDayOffset = Math.floor(periodStartAbs / 1440);
    let awakeOffset = null;
    let sleepOffset = null;
    for (
      let offset = startDayOffset - 1;
      offset <= startDayOffset;
      offset++
    ) {
      const schedule = scheduleForOffset(offset);
      const wakeAbs = offset * 1440 + schedule.wake;
      const bedtimeAbs = offset * 1440 + schedule.bedtime;
      if (
        periodStartAbs >= wakeAbs &&
        periodStartAbs < bedtimeAbs
      ) {
        awakeOffset = offset;
      }
      const sleepEndAbs =
        bedtimeAbs + (1440 - (schedule.bedtime - schedule.wake));
      if (
        periodStartAbs >= bedtimeAbs &&
        periodStartAbs < sleepEndAbs
      ) {
        sleepOffset = offset;
      }
    }
    const contextOffset =
      awakeOffset !== null ? awakeOffset : sleepOffset;
    if (contextOffset !== null) {
      const contextSchedule = scheduleForOffset(contextOffset);
      // あげ済み判定と同じく、設定した食事時刻で数える
      // （起床時刻へ寄せた実行時刻で数えると、開始直後の
      // 編成選定が朝食前前提になってしまう）
      mealsTodayCount = contextSchedule.mealEntries.filter(
        entry =>
          contextOffset * 1440 + entry.configuredPoint <
          periodStartAbs
      ).length;
      if (awakeOffset !== null) {
        const measureMinute = sleepSettings.goPlusEnabled
          ? clockToMinutes(
              getGoPlusMeasureStartTime(
                contextSchedule.weekday
              )
            )
          : null;
        const measurePoint =
          measureMinute === null
            ? contextSchedule.bedtime
            : measureMinute < contextSchedule.wake
              ? measureMinute + 1440
              : measureMinute;
        const measureAbs =
          contextOffset * 1440 + measurePoint;
        const bedtimeAbs =
          contextOffset * 1440 + contextSchedule.bedtime;
        if (
          measureAbs < periodStartAbs &&
          periodStartAbs < bedtimeAbs &&
          bedtimeAbs < periodEndAbs
        ) {
          measureStartEnergy = initialEnergy;
        }
      }
      const hasDecisionAtStart = steps.some(
        step =>
          step.type === "decision" && step.abs === periodStartAbs
      );
      if (!hasDecisionAtStart && periodStartAbs < periodEndAbs) {
        const nextAbs = steps
          .map(step => step.abs)
          .filter(abs => abs > periodStartAbs)
          .sort((a, b) => a - b)[0];
        const decisionMinutes = Math.max(
          0,
          Math.min(
            nextAbs === undefined ? periodEndAbs : nextAbs,
            periodEndAbs
          ) - periodStartAbs
        );
        const initialDecision = {
          type: "decision",
          day: contextSchedule.weekday,
          dayOffset: contextOffset,
          point: periodStartAbs - contextOffset * 1440,
          minutes: decisionMinutes,
          beforeSleep: awakeOffset === null,
          afterDinner: mealsTodayCount >= 3,
          abs: periodStartAbs,
          endAbs: periodStartAbs + decisionMinutes,
          initialTeam: awakeOffset === null
        };
        let insertIndex = steps.findIndex(
          step =>
            step.abs > periodStartAbs ||
            (step.abs === periodStartAbs &&
              step.type !== "meal" &&
              step.type !== "dayStart")
        );
        if (insertIndex < 0) insertIndex = steps.length;
        steps.splice(insertIndex, 0, initialDecision);
      }
    }
  }

  let team = null;
  // 編成決定の通し番号（確率試行で先読みの戦略計画を引くため）
  let decisionIndex = 0;
  // 先読みで確定した区間ごとの戦略パラメータ計画。
  // 確率試行ではこの計画のパラメータで chooseTeam を呼び、
  // 実際の在庫・大成功／失敗の結果に編成を適応させる
  let beamParamPlan = null;
  let beamDiagnostics = null;

  function runDayStart(day, dayOffset) {
    // 計算開始時点で既にあげていた食事は、その日の食事回数に
    // 数えたままにする（起床が開始後でも朝食前扱いに戻さない）
    mealsTodayCount = meals.filter(
      meal => meal.skipped && meal.dayOffset === dayOffset
    ).length;
    genki = 100;
    if (monteCarlo) {
      // 起床：睡眠スコア分のげんき回復と回収。
      // 分割睡眠の2回目分は昼間の回復イベントを入れず、
      // 翌朝の回復にまとめる近似（かいふくのおこうは
      // 1回目分・2回目分それぞれに掛ける）
      const manualScore =
        basicSettings.genkiSleepScore !== "" &&
        basicSettings.genkiSleepScore !== undefined &&
        basicSettings.genkiSleepScore !== null
          ? Math.min(
              100,
              Math.max(
                0,
                Number(basicSettings.genkiSleepScore) || 0
              )
            )
          : null;
      const previousDay = (day + 6) % 7;
      const recoveryScore =
        manualScore !== null
          ? Math.round(manualScore) *
            (incenseByDay[previousDay].includes("recovery")
              ? 2
              : 1)
          : Math.round(
              getSleepScoreForSession(previousDay, "main")
            ) *
              (incenseByDay[previousDay].includes("recovery")
                ? 2
                : 1) +
            Math.round(
              getSleepScoreForSession(previousDay, "split")
            ) *
              (splitIncenseByDay[previousDay].includes(
                "recovery"
              )
                ? 2
                : 1);
      const overnightTeam = new Set(
        (team || []).map(item => item.index)
      );
      mcStates.forEach((state, index) => {
        const wakeMax =
          state.evaluation && state.evaluation.hasRecoveryBonus
            ? 105
            : 100;
        // ボックスのポケモンは睡眠スコアの5%分だけ回復する
        const recovery =
          recoveryScore *
          (overnightTeam.has(index) ? 1 : 0.05) *
          (state.evaluation
            ? state.evaluation.energyRecoveryFactor
            : 1);
        state.genki = Math.min(wakeMax, state.genki + recovery);
        state.carry = 0;
        state.snackingStreak = 0;
        state.nextHelpIn = null;
      });
      if (team) {
        genki =
          team.reduce(
            (sum, item) => sum + mcState(item).genki,
            0
          ) / Math.max(1, team.length);
      }
    }
  }

  // 食事前に、温存中の鍋拡張・料理チャンスストックを
  // 必要な分まで発動確認する
  function recoverPreservedBeforeMeal() {
    if (!team) return;
    updateTargetRecipe();
    if (monteCarlo) {
      team.forEach(item => {
        const state = mcStates.get(item.index);
        if (!state || !state.stockReady) return;
        const ev = state.evaluation || item.evaluation;
        let recover = 0;
        if (ev.skillKind === "pot") {
          const need = potNeedExpansion();
          recover =
            need > 0 && ev.skillValuePerActivation > 0
              ? Math.min(
                  state.stockReady,
                  Math.ceil(need / ev.skillValuePerActivation)
                )
              : 0;
          potExpansion = Math.min(
              200,
              potExpansion + recover * ev.skillValuePerActivation
            );
          if (
            ev.mainSkill ===
            "Cooking Advance S (Mystical Fire)"
          ) {
            tastyChance = Math.min(
              70,
              tastyChance +
                recover * (ev.skillSubValue || 0)
            );
          }
        } else if (ev.skillKind === "chance") {
          const room = Math.max(0, 70 - tastyChance);
          recover =
            room > 0 && ev.skillValuePerActivation > 0
              ? Math.min(
                  state.stockReady,
                  Math.ceil(room / ev.skillValuePerActivation)
                )
              : 0;
          tastyChance = Math.min(
            70,
            tastyChance + recover * ev.skillValuePerActivation
          );
          chanceActivationsSinceMeal += recover;
        }
        if (recover > 0) {
          recordSkillActivation(item, ev, recover);
          mcStats.skillActivations += recover;
          state.stockReady -= recover;
        }
      });
      return;
    }
    team.forEach(item => {
      const entry = skillReadyStock.get(item.index);
      if (!entry || entry.count <= 0) return;
      const { recover, preserve } = recoverableActivations(
        entry.ev,
        entry.count
      );
      if (recover <= 0) return;
      if (entry.ev.skillKind === "pot") {
        potExpansion = Math.min(
            200,
            potExpansion + recover * entry.ev.skillValuePerActivation
          );
        if (
          entry.ev.mainSkill ===
          "Cooking Advance S (Mystical Fire)"
        ) {
          tastyChance = Math.min(
            70,
            tastyChance +
              recover * (entry.ev.skillSubValue || 0)
          );
        }
      } else if (entry.ev.skillKind === "chance") {
        tastyChance = Math.min(
          70,
          tastyChance +
            recover * entry.ev.skillValuePerActivation
        );
        chanceActivationsSinceMeal += recover;
      }
      mcStats.skillActivations += recover;
      if (preserve > 0) {
        skillReadyStock.set(item.index, {
          count: preserve,
          ev: entry.ev
        });
      } else {
        skillReadyStock.delete(item.index);
      }
    });
  }

  // 料理作成後のスキル確認（温存状態→料理作成→スキル確認→
  // 編成変更するかどうか、が実際の流れ）。温存していた
  // 鍋拡張は余剰として次食へ持ち越し、料理チャンスは
  // 上限70%まで回収する（超過分は確認で消える）。
  // この確認が終わるまで編成変更はできない
  function confirmPreservedAfterMeal() {
    if (!team) return;
    updateTargetRecipe();
    if (monteCarlo) {
      team.forEach(item => {
        const state = mcStates.get(item.index);
        if (!state || !state.stockReady) return;
        const ev = state.evaluation || item.evaluation;
        if (ev.skillKind === "pot") {
          potExpansion = Math.min(
              200,
              potExpansion + state.stockReady * ev.skillValuePerActivation
            );
          if (
            ev.mainSkill ===
            "Cooking Advance S (Mystical Fire)"
          ) {
            tastyChance = Math.min(
              70,
              tastyChance +
                state.stockReady * (ev.skillSubValue || 0)
            );
          }
          recordSkillActivation(item, ev, state.stockReady);
          mcStats.skillActivations += state.stockReady;
        } else if (ev.skillKind === "chance") {
          const room = Math.max(0, 70 - tastyChance);
          const recover =
            room > 0 && ev.skillValuePerActivation > 0
              ? Math.min(
                  state.stockReady,
                  Math.ceil(room / ev.skillValuePerActivation)
                )
              : 0;
          tastyChance = Math.min(
            70,
            tastyChance + recover * ev.skillValuePerActivation
          );
          chanceActivationsSinceMeal += recover;
          recordSkillActivation(item, ev, recover);
          mcStats.skillActivations += recover;
        }
        if (
          ev.skillKind === "pot" ||
          ev.skillKind === "chance"
        ) {
          state.stockReady = 0;
        }
      });
      return;
    }
    team.forEach(item => {
      const entry = skillReadyStock.get(item.index);
      if (!entry || entry.count <= 0) return;
      if (entry.ev.skillKind === "pot") {
        potExpansion = Math.min(
            200,
            potExpansion + entry.count * entry.ev.skillValuePerActivation
          );
        if (
          entry.ev.mainSkill ===
          "Cooking Advance S (Mystical Fire)"
        ) {
          tastyChance = Math.min(
            70,
            tastyChance +
              entry.count * (entry.ev.skillSubValue || 0)
          );
        }
        mcStats.skillActivations += entry.count;
      } else if (entry.ev.skillKind === "chance") {
        const { recover } = recoverableActivations(
          entry.ev,
          entry.count
        );
        tastyChance = Math.min(
          70,
          tastyChance +
            recover * entry.ev.skillValuePerActivation
        );
        chanceActivationsSinceMeal += recover;
        mcStats.skillActivations += recover;
      }
      skillReadyStock.delete(item.index);
    });
  }

  function runDecision(step, forcedTeam) {
    updateTargetRecipe();
    let newTeam =
      forcedTeam ||
      chooseTeam(Math.max(step.minutes, 60), step.beforeSleep, {
        day: step.day,
        afterDinner: step.afterDinner
      });
    const previousTeam = team;
    // 温存状態では編成変更しない。温存分は料理作成後に
    // 確認してから交代を判断するのが実際の流れのため、
    // 温存中は編成をそのまま維持する（chooseTeam でも
    // 同じ編成を返すが、先読みの入替候補・確率試行の
    // 計画編成が来た場合の安全側としてここでも固定する）
    if (previousTeam && hasPreservedStock()) {
      newTeam = previousTeam;
    }
    // 編成変更（1匹でも違う）では全員の発動可能ストックが
    // キャンセルされる（天井カウンタはリセットされない）。温存分を
    // 変更直前に自動回収して持ち越す扱いはしない
    // （回収は料理作成後の確認でのみ行う）
    const teamChanged =
      previousTeam &&
      (previousTeam.length !== newTeam.length ||
        previousTeam.some(
          item =>
            !newTeam.some(next => next.index === item.index)
        ));
    if (teamChanged) {
      if (monteCarlo) {
        mcStates.forEach(state => {
          state.stockReady = 0;
        });
      } else {
        skillReadyStock.clear();
        // skillProgressHelps（天井までの進み）は保持する
      }
    }
    team = newTeam;
    schedule.push({
      day: dayNames[step.day],
      dayOffset:
        step.dayOffset === undefined ? step.day : step.dayOffset,
      time: minutesToClock(step.point),
      abs: step.abs,
      // 睡眠中の開始では就寝前に設定済みの編成として扱う
      // （睡眠中の操作ではない）
      note: step.initialTeam
        ? "開始時点の編成（就寝前に設定済み想定）"
        : undefined,
      members: team.map(
        item => item.pokemon.nickname || item.pokemon.name
      )
    });
    decisionIndex += 1;
  }

  function runSegment(step) {
    if (!team) return;
    // 計測開始時点（GO Plus+時は計測開始時刻、それ以外は
    // 就寝時刻）の累計エナジーを、その夜のリサーチ用に記録する。
    // 区間の途中で計測開始を跨ぐ場合は生産を時間按分して近似する
    const measureStartMinute = sleepSettings.goPlusEnabled
      ? clockToMinutes(getGoPlusMeasureStartTime(step.day))
      : null;
    const measurePoint =
      measureStartMinute === null
        ? step.bedtime
        : measureStartMinute < step.wake
          ? measureStartMinute + 1440
          : measureStartMinute;
    const measureAbs =
      (step.dayOffset === undefined ? step.day : step.dayOffset) *
        1440 +
      measurePoint;
    const energyBeforeSegment =
      cumulativeEnergy();
    applySegment(team, step.minutes, {
      day: step.day,
      dayOffset: step.dayOffset,
      start: step.point,
      absStart: step.abs,
      wake: step.wake,
      awake: true
    });
    if (
      measureStartEnergy === null &&
      measureAbs >= step.abs &&
      measureAbs < step.abs + step.minutes
    ) {
      const energyAfterSegment =
        cumulativeEnergy();
      const fraction =
        step.minutes > 0
          ? (measureAbs - step.abs) / step.minutes
          : 0;
      measureStartEnergy =
        energyBeforeSegment +
        (energyAfterSegment - energyBeforeSegment) * fraction;
    }
  }

  function runStep(step) {
    if (step.day !== undefined) currentDayIndex = step.day;
    if (Number.isFinite(step.abs)) {
      currentSimulationAbs = step.abs;
    }
    if (step.type === "dayStart") {
      runDayStart(step.day, step.dayOffset);
    } else if (step.type === "meal") {
      // 温存状態→料理作成→スキル確認。確認が終わるまで
      // 編成変更はできない（chooseTeam / runDecision で固定）
      recoverPreservedBeforeMeal();
      cookMeal(step.day, step);
      confirmPreservedAfterMeal();
    } else if (step.type === "decision") {
      // 確率試行：先読みで決めた戦略パラメータ計画があれば
      // その区間のパラメータで編成を選ぶ（編成自体は
      // 実際の状態に応じて chooseTeam が決める）
      const planned =
        Array.isArray(options.paramPlan) &&
        options.paramPlan[decisionIndex];
      if (planned) {
        options.bufferMeals = planned.bufferMeals;
        options.ingredientSlotBase = planned.ingredientSlotBase;
      }
      // 先読みの1匹入替で決めた編成は計画に編成そのものが
      // 入っている。確率試行の実際の状態でも立ち回りルールを
      // 満たす場合だけその編成を使い、満たさなければ
      // chooseTeam の編成に適応させる
      let forcedTeam = null;
      if (planned && Array.isArray(planned.teamIndices)) {
        updateTargetRecipe();
        const ruleTeam = chooseTeam(
          Math.max(step.minutes, 60),
          step.beforeSleep,
          { day: step.day, afterDinner: step.afterDinner }
        );
        const byIndex = new Map(
          evaluated.map(item => [item.index, item])
        );
        const plannedTeam = planned.teamIndices
          .map(index => byIndex.get(index))
          .filter(Boolean);
        forcedTeam =
          plannedTeam.length === 5 &&
          isSwapTeamAllowed(ruleTeam, plannedTeam, step)
            ? plannedTeam
            : ruleTeam;
      }
      runDecision(step, forcedTeam);
    } else if (step.type === "segment") {
      runSegment(step);
    } else if (step.type === "research") {
      // その夜の睡眠リサーチ（計測開始時点のエナジーで判定）。
      // 睡眠中の生産は翌日以降のエナジーに含まれる
      applySleepResearch(
        step.day,
        team,
        step.dayOffset,
        step.session || "main"
      );
    } else if (step.type === "sleepSegment") {
      // 睡眠中（就寝前編成のまま起床まで）。編成決定・
      // タップ回収・料理は起きている間だけに置き、睡眠中は
      // 生産のみ進める（スキル発動確認は起床時点）。
      // 区間は計算期間で切り取り済みで、従来条件では
      // 日曜夜が翌週月曜4:00の週境界で終わる
      const sleepMinutes =
        step.minutes === undefined
          ? step.sleepMinutes
          : step.minutes;
      if (team && sleepMinutes > 0) {
        applySegment(team, sleepMinutes, {
          day: step.day,
          dayOffset: step.dayOffset,
          start: step.point === undefined ? step.bedtime : step.point,
          absStart: step.abs,
          wake: step.wake,
          awake: false
        });
      }
    }
    if (
      step.type === "segment" ||
      step.type === "sleepSegment" ||
      step.type === "meal" ||
      step.type === "research"
    ) {
      const endAbs =
        step.endAbs === undefined ? step.abs : step.endAbs;
      currentSimulationAbs = endAbs;
      recordShardTimeline(
        `${dayNames[step.day]} ${minutesToClock(endAbs)}`,
        endAbs
      );
    }
  }

  // 先読み用の状態スナップショット／復元。
  // 持ち越し状態（食材在庫・鍋拡張・料理チャンス蓄積・げんき・
  // スキルストック・大成功／失敗分岐・料理チャンス発動回数・
  // 累計エナジー／かけら等）を全て含む。確率試行では使わない
  function snapshotState() {
    return {
      stock: { ...stock },
      berryEnergy,
      skillEnergy,
      cookingEnergy,
      skillShards,
      researchShards,
      researchExp,
      researchExpConvertedShards,
      researchByDay: researchByDay.slice(),
      previousMainResearch: previousMainResearch
        ? { ...previousMainResearch }
        : null,
      measureStartEnergy,
      currentDayIndex,
      currentBeforeSleep,
      nightCapBerryEnergy,
      nightCapIngredients: { ...nightCapIngredients },
      potExpansion,
      tastyChance,
      genki,
      lastMealBranch,
      mealsTodayCount,
      chanceActivationsSinceMeal,
      previousTeamIndices: new Set(previousTeamIndices),
      skillProgressHelps: new Map(skillProgressHelps),
      skillReadyStock: new Map(
        [...skillReadyStock].map(([index, entry]) => [
          index,
          { ...entry }
        ])
      ),
      meals: meals.slice(),
      schedule: schedule.slice(),
      energyTimeline: energyTimeline.slice(),
      shardTimeline: shardTimeline.slice(),
      skillHistory: skillHistory.slice(),
      currentSimulationAbs,
      team,
      targetRecipe,
      targetNeeds,
      targetTotal,
      targetMealEnergy,
      decisionIndex,
      mcStats: {
        ...mcStats,
        ingredients: { ...mcStats.ingredients }
      }
    };
  }

  function restoreState(snap) {
    INGREDIENT_LIST.forEach(entry => {
      stock[entry.key] = snap.stock[entry.key] || 0;
    });
    berryEnergy = snap.berryEnergy;
    skillEnergy = snap.skillEnergy;
    cookingEnergy = snap.cookingEnergy;
    skillShards = snap.skillShards;
    researchShards = snap.researchShards;
    researchExp = snap.researchExp;
    researchExpConvertedShards = snap.researchExpConvertedShards;
    researchByDay.length = 0;
    researchByDay.push(...snap.researchByDay);
    previousMainResearch = snap.previousMainResearch
      ? { ...snap.previousMainResearch }
      : null;
    measureStartEnergy = snap.measureStartEnergy;
    currentDayIndex = snap.currentDayIndex;
    currentBeforeSleep = snap.currentBeforeSleep;
    nightCapBerryEnergy = snap.nightCapBerryEnergy;
    Object.keys(nightCapIngredients).forEach(key => {
      delete nightCapIngredients[key];
    });
    Object.assign(nightCapIngredients, snap.nightCapIngredients);
    potExpansion = snap.potExpansion;
    tastyChance = snap.tastyChance;
    genki = snap.genki;
    lastMealBranch = snap.lastMealBranch;
    mealsTodayCount = snap.mealsTodayCount;
    chanceActivationsSinceMeal = snap.chanceActivationsSinceMeal;
    previousTeamIndices = new Set(snap.previousTeamIndices);
    skillProgressHelps.clear();
    snap.skillProgressHelps.forEach((value, index) =>
      skillProgressHelps.set(index, value)
    );
    skillReadyStock.clear();
    snap.skillReadyStock.forEach((value, index) =>
      skillReadyStock.set(index, { ...value })
    );
    meals.length = 0;
    meals.push(...snap.meals);
    schedule.length = 0;
    schedule.push(...snap.schedule);
    energyTimeline.length = 0;
    energyTimeline.push(...snap.energyTimeline);
    shardTimeline.length = 0;
    shardTimeline.push(...(snap.shardTimeline || []));
    skillHistory.length = 0;
    skillHistory.push(...(snap.skillHistory || []));
    currentSimulationAbs =
      snap.currentSimulationAbs === undefined
        ? periodStartAbs
        : snap.currentSimulationAbs;
    team = snap.team;
    targetRecipe = snap.targetRecipe;
    targetNeeds = snap.targetNeeds;
    targetTotal = snap.targetTotal;
    targetMealEnergy = snap.targetMealEnergy;
    decisionIndex = snap.decisionIndex;
    Object.assign(mcStats, snap.mcStats);
    mcStats.ingredients = { ...snap.mcStats.ingredients };
  }

  // 枝刈り用の状態評価：累計に、持ち越し状態の将来価値を加える。
  // 在庫は残り食事数までの狙う料理分を料理換算で、料理チャンスと
  // 鍋拡張は次食の大成功・隙間分として近似する。
  // 最終状態の選択はこの近似ではなく実際の目的値で行う
  function beamStateScore() {
    const energy = cumulativeEnergy();
    // あげ済み（計算開始前に終わっていた食事）は残り食事数
    // にも料理なしにも数えない
    const remainingMeals = Math.max(
      0,
      totalMealSlots -
        meals.filter(meal => !meal.skipped).length
    );
    // 毎食料理を作れることが最優先（立ち回りルール）のため、
    // 料理なしの食事にはエナジー換算で大きなペナルティを付ける。
    // 最終選択でも保護状態以上の食数を条件にする
    const missedMeals = meals.filter(
      meal => !meal.skipped && meal.energy <= 0
    ).length;
    const missedPenalty =
      missedMeals * Math.max(200000, targetMealEnergy * 3);
    let carry = 0;
    if (remainingMeals > 0) {
      const perIngredient =
        targetTotal > 0 ? targetMealEnergy / targetTotal : 0;
      INGREDIENT_LIST.forEach(entry => {
        const have = stock[entry.key] || 0;
        if (have <= 0) return;
        const need = targetNeeds[entry.key] || 0;
        if (need > 0) {
          const useful = Math.min(
            have,
            need * Math.min(3, remainingMeals)
          );
          carry += useful * perIngredient;
          carry += Math.max(0, have - useful) * 50;
        } else {
          // 狙う料理以外の食材は鍋の隙間分として低めに評価
          carry +=
            have *
            entry.baseEnergy *
            0.3 *
            Math.min(1, remainingMeals / 3);
        }
      });
      carry +=
        (Math.min(tastyChance, 70) / 100) *
        targetMealEnergy *
        0.9;
      carry +=
        Math.min(potExpansion, Math.max(targetTotal, 1)) * 300;
      // 温存中のスキルストック（鍋拡張・料理チャンス）の将来価値
      skillReadyStock.forEach(entry => {
        if (entry.ev.skillKind === "pot") {
          carry +=
            entry.count *
            entry.ev.skillValuePerActivation *
            300;
        } else if (entry.ev.skillKind === "chance") {
          carry +=
            ((entry.count *
              entry.ev.skillValuePerActivation) /
              100) *
            targetMealEnergy *
            0.9;
        }
      });
      carry += Math.max(0, Math.min(genki, 150) - 81) * 10;
    }
    if (objective === "dreamShards") {
      // 累計エナジーは残りの夜のリサーチかけらに効く。
      // イベント倍率・おこう・グッドスリープデーは
      // 残り日数の平均倍率で近似する
      let multiplierSum = 0;
      researchWeekdays
        .slice(researchByDay.length)
        .forEach(({ day, session }) => {
          const incense =
            session === "split"
              ? splitIncenseByDay[day]
              : incenseByDay[day];
          multiplierSum +=
            sleepScoreForResearch(day, session) *
            researchDreamShardMultiplier(allBonuses, day) *
            (incense.includes("luck") ? 2 : 1) *
            goodSleepDayMultiplier(day, goodSleepDayByDay[day]);
        });
      const perEnergy =
        (3.4 + (researchRankCapReached ? 1.8 : 0)) / 38000;
      return (
        skillShards +
        researchShards +
        (energy + carry - missedPenalty) *
          perEnergy *
          multiplierSum
      );
    }
    return energy + carry - missedPenalty;
  }

  // =========================================
  // 先読みの1匹入替候補
  // 戦略パラメータ違いの候補に加え、基準候補編成の1匹を
  // ボックスの別個体に入れ替えた候補も生成する。
  // 入替候補は立ち回りルール（ヒーラー常駐、スキル優先順位
  // ヒーラー≧鍋拡張＞＞料理チャンス、毎食料理最優先の食材枠、
  // ボトルネック常駐、大成功／失敗分岐、月曜昼間の食材とくい
  // 制限、睡眠時きのみメインの構成等）を破らないものだけに
  // 絞り、区間スコアの差分で上位だけをビームで実際に進める
  // =========================================
  const itemRoleCountsCache = new Map();
  function itemRoleCounts(item) {
    if (itemRoleCountsCache.has(item.index)) {
      return itemRoleCountsCache.get(item.index);
    }
    const ev = item.evaluation;
    const counts = {
      healer:
        ev.skillKind === "genkiAll" || ev.skillKind === "genki"
          ? 1
          : 0,
      pot: ev.skillKind === "pot" ? 1 : 0,
      chance: ev.skillKind === "chance" ? 1 : 0,
      ingredientSpecialty:
        ev.master && ev.master.specialty === "ingredient"
          ? 1
          : 0,
      ingredientish:
        (ev.master && ev.master.specialty === "ingredient") ||
        ev.skillKind === "ingredient"
          ? 1
          : 0,
      berrySpecialty: ev.isBerrySpecialty ? 1 : 0,
      shardsSkill: ev.skillKind === "shards" ? 1 : 0,
      dreamBonus: ev.dreamShardBonusCount || 0,
      providers: {}
    };
    Object.keys(ev.ingredientsPerDay || {}).forEach(name => {
      const key = ingredientKeyByName(name);
      if (key) counts.providers[key] = 1;
    });
    itemRoleCountsCache.set(item.index, counts);
    return counts;
  }

  function teamRoleCounts(team) {
    const counts = {
      healer: 0,
      pot: 0,
      chance: 0,
      ingredientSpecialty: 0,
      ingredientish: 0,
      berrySpecialty: 0,
      shardsSkill: 0,
      dreamBonus: 0,
      providers: {}
    };
    team.forEach(item => {
      const itemCounts = itemRoleCounts(item);
      [
        "healer",
        "pot",
        "chance",
        "ingredientSpecialty",
        "ingredientish",
        "berrySpecialty",
        "shardsSkill",
        "dreamBonus"
      ].forEach(key => {
        counts[key] += itemCounts[key];
      });
      Object.keys(itemCounts.providers).forEach(key => {
        counts.providers[key] =
          (counts.providers[key] || 0) + 1;
      });
    });
    return counts;
  }

  // chooseTeam の分岐判定と同じ条件を、入替候補の制約判定用に
  // 現在の状態から再現する
  function swapConstraintContext(step) {
    const day = step.day || 0;
    const beforeSleep = Boolean(step.beforeSleep);
    const mondayShortage = Object.entries(targetNeeds).some(
      ([key, count]) => (stock[key] || 0) < count
    );
    const mondayDaytime =
      day === 0 &&
      !step.afterDinner &&
      !beforeSleep &&
      !mondayShortage;
    const sufficientMeals =
      day === 5 && step.afterDinner ? 3 : 2;
    const stockSufficient = Object.entries(targetNeeds).every(
      ([key, count]) =>
        (stock[key] || 0) >= count * sufficientMeals
    );
    const sleepBerryMain =
      beforeSleep && genki >= 100 && stockSufficient;
    const branchActive =
      mealsTodayCount > 0 &&
      lastMealBranch &&
      lastMealBranch.cooked;
    const successBranch = Boolean(
      branchActive &&
        (monteCarlo
          ? lastMealBranch.success
          : lastMealBranch.successProb >= 0.5)
    );
    const failureBranch = Boolean(
      branchActive && !successBranch
    );
    // 土曜夕食後は日曜朝向けに、失敗分岐でも料理チャンスを
    // 許可し計3回発動の上限も免除する（chooseTeamと一致）
    const saturdayAfterDinner =
      day === 5 && mealsTodayCount >= 3;
    // 素込み50%未満の料理チャンス最低1枠確保も
    // chooseTeam と同じ条件で判定する（食材が次の食事
    // 1食分未満の区間と日曜夕食後は対象外）
    const chanceReserveNeeded =
      !(day === 6 && mealsTodayCount >= 3) &&
      !Object.entries(targetNeeds).some(
        ([key, count]) => (stock[key] || 0) < count
      ) &&
      (day === 6 ? 30 : 10) + tastyChance < 50;
    const chanceDone =
      !chanceReserveNeeded &&
      ((chanceActivationsSinceMeal >= 3 &&
        !saturdayAfterDinner) ||
        tastyChance >= 70);
    const chanceAllowed =
      chanceReserveNeeded ||
      (!chanceDone &&
        (!failureBranch || saturdayAfterDinner));
    const mondayPreBreakfast =
      day === 0 && mealsTodayCount === 0 && !beforeSleep;
    const potNow = potCapacityFor(day, potExpansion);
    const potNeededNow = potNow < targetTotal;
    const deficitCount = Object.entries(targetNeeds).filter(
      ([key, count]) => (stock[key] || 0) < count
    ).length;
    return {
      day,
      beforeSleep,
      mondayDaytime,
      stockSufficient,
      sleepBerryMain,
      successBranch,
      failureBranch,
      chanceAllowed,
      mondayPreBreakfast,
      potNeededNow,
      deficitCount,
      chanceReserveNeeded
    };
  }

  // 基準編成（chooseTeam の結果）に対して、入替後の編成が
  // 立ち回りルールを破っていないか判定する
  function isSwapTeamAllowed(
    baseTeam,
    swapTeam,
    step,
    outItem,
    inItem
  ) {
    if (!Array.isArray(swapTeam) || swapTeam.length !== 5) {
      return false;
    }
    if (
      new Set(swapTeam.map(item => item.index)).size !== 5
    ) {
      return false;
    }
    // 温存状態では編成変更しない（料理作成後の確認が
    // 終わるまで温存個体を含む編成を維持する）
    if (team && hasPreservedStock()) {
      const current = new Set(team.map(item => item.index));
      if (
        swapTeam.some(item => !current.has(item.index))
      ) {
        return false;
      }
    }
    if (evaluationMode !== "balance") return true;
    const ctx = swapConstraintContext(step);
    const base = teamRoleCounts(baseTeam);
    let next;
    if (outItem && inItem) {
      // 1匹入替の差分で数える（候補生成を軽くするため）
      const outCounts = itemRoleCounts(outItem);
      const inCounts = itemRoleCounts(inItem);
      next = { ...base, providers: { ...base.providers } };
      [
        "healer",
        "pot",
        "chance",
        "ingredientSpecialty",
        "ingredientish",
        "berrySpecialty",
        "shardsSkill",
        "dreamBonus"
      ].forEach(key => {
        next[key] += inCounts[key] - outCounts[key];
      });
      Object.keys(outCounts.providers).forEach(key => {
        next.providers[key] =
          (next.providers[key] || 0) - 1;
      });
      Object.keys(inCounts.providers).forEach(key => {
        next.providers[key] =
          (next.providers[key] || 0) + 1;
      });
    } else {
      next = teamRoleCounts(swapTeam);
    }
    // ヒーラー常駐（140%超だけ外してよい。就寝前は必須）
    if (
      (ctx.beforeSleep || genki <= 140) &&
      base.healer > 0 &&
      next.healer === 0
    ) {
      return false;
    }
    if (next.healer > Math.max(base.healer, 1)) return false;
    // 鍋拡張が必要な間は鍋拡張枠を必ず残す
    if (ctx.potNeededNow && base.pot > 0 && next.pot === 0) {
      return false;
    }
    // 鍋拡張が済んだら鍋拡張要員は温存する（増やさない）
    if (
      !ctx.potNeededNow &&
      !ctx.sleepBerryMain &&
      next.pot > base.pot
    ) {
      return false;
    }
    // 料理チャンス：素込み50%未満の確保中を除き、失敗分岐・
    // 3回発動後・70%到達後は入れない。鍋拡張中は大成功区間・
    // 月曜朝食前・確保中だけ併用できる
    if (!ctx.chanceAllowed && next.chance > base.chance) {
      return false;
    }
    if (
      ctx.potNeededNow &&
      !ctx.successBranch &&
      !ctx.mondayPreBreakfast &&
      !ctx.chanceReserveNeeded &&
      next.chance > base.chance
    ) {
      return false;
    }
    // 大成功したら料理チャンス枠を維持する。素込み50%未満の
    // 確保中も、基準編成の料理チャンス枠を入替で外さない
    if (
      (ctx.successBranch || ctx.chanceReserveNeeded) &&
      ctx.chanceAllowed &&
      base.chance > 0 &&
      next.chance === 0
    ) {
      return false;
    }
    if (next.chance > Math.max(base.chance, 1) + 1) {
      return false;
    }
    // 月曜昼間・食材充足時は食材とくいを増やさない
    if (
      (ctx.mondayDaytime ||
        (ctx.stockSufficient && !ctx.sleepBerryMain)) &&
      next.ingredientSpecialty > base.ingredientSpecialty
    ) {
      return false;
    }
    // 毎食料理最優先：次の食事分が足りない区間は食材枠を減らさない。
    // 失敗分岐では食材3枠で集め直す
    if (
      ctx.deficitCount > 0 &&
      next.ingredientish < base.ingredientish
    ) {
      return false;
    }
    if (
      ctx.failureBranch &&
      !ctx.stockSufficient &&
      next.ingredientish < Math.min(3, base.ingredientish)
    ) {
      return false;
    }
    if (
      !ctx.stockSufficient &&
      !ctx.mondayDaytime &&
      next.ingredientish < base.ingredientish - 1
    ) {
      return false;
    }
    // ボトルネック食材の担当は常駐させる（次の食事分が
    // 足りない食材の担当を0にしない）
    for (const [key, count] of Object.entries(targetNeeds)) {
      if (
        (stock[key] || 0) < count &&
        (base.providers[key] || 0) > 0 &&
        (next.providers[key] || 0) === 0
      ) {
        return false;
      }
    }
    // 睡眠時きのみメインの構成（ヒーラー・食材1と、鍋拡張が
    // 必要な夜は鍋拡張＋きのみ2、不要な夜はきのみ3。
    // 素込み50%未満の確保中はきのみ枠1つを料理チャンスへ
    // 置換するため、きのみ枠の下限を1つ緩める。
    // かけら優先ではゆめのかけらボーナス／かけらスキルを減らさない）
    if (ctx.sleepBerryMain) {
      if (objective === "dreamShards") {
        if (
          next.dreamBonus + next.shardsSkill <
          base.dreamBonus + base.shardsSkill
        ) {
          return false;
        }
      } else if (
        (ctx.potNeededNow && base.pot > 0 && next.pot === 0) ||
        next.berrySpecialty <
          Math.min(
            ctx.chanceReserveNeeded ? 2 : 3,
            base.berrySpecialty
          ) ||
        (base.ingredientish > 0 && next.ingredientish === 0)
      ) {
        return false;
      }
    }
    return true;
  }

  // 入替候補の交代先を役割ごとの上位に絞るための静的順位。
  // 状態依存の最終順位は区間スコア差分で付ける
  function buildSwapShortlist() {
    const candidateKeys = new Set();
    candidateRecipes.forEach(recipe => {
      Object.keys(recipe.ingredients).forEach(key =>
        candidateKeys.add(key)
      );
    });
    const staticScore = item => {
      const ev = item.evaluation;
      let ingredientQty = 0;
      Object.entries(ev.ingredientsPerDay || {}).forEach(
        ([name, perDay]) => {
          const key = ingredientKeyByName(name);
          if (key && candidateKeys.has(key)) {
            ingredientQty += perDay;
          }
        }
      );
      const activations = ev.skillActivationsPerDay || 0;
      const value = ev.skillValuePerActivation || 0;
      let skillScore = 0;
      if (ev.skillKind === "ingredient") {
        skillScore = activations * value * 250;
      } else if (ev.skillKind === "energy") {
        skillScore = activations * value;
      } else if (ev.skillKind === "pot") {
        skillScore = activations * value * 300;
      } else if (ev.skillKind === "chance") {
        skillScore = activations * value * 1000;
      } else if (
        ev.skillKind === "genkiAll" ||
        ev.skillKind === "genki"
      ) {
        skillScore = activations * value * 100;
      } else if (ev.skillKind === "help") {
        skillScore = activations * 8000;
      } else if (ev.skillKind === "shards") {
        skillScore =
          objective === "dreamShards"
            ? activations * value
            : 0;
      }
      return (
        (ev.directEnergyPerDay || 0) +
        ingredientQty * 800 +
        skillScore +
        (ev.helpingBonus ? 3000 : 0) +
        (objective === "dreamShards"
          ? (ev.dreamShardBonusCount || 0) * 5000
          : 0)
      );
    };
    const ranked = [...evaluated].sort(
      (a, b) => staticScore(b) - staticScore(a)
    );
    const picked = new Map();
    const addTop = (list, count) => {
      list.slice(0, count).forEach(item =>
        picked.set(item.index, item)
      );
    };
    addTop(ranked, 16);
    [
      "genkiAll",
      "genki",
      "pot",
      "chance",
      "ingredient",
      "energy",
      "berryBurst",
      "help",
      "shards"
    ].forEach(kind => {
      addTop(
        ranked.filter(
          item => item.evaluation.skillKind === kind
        ),
        5
      );
    });
    addTop(
      ranked.filter(
        item =>
          item.evaluation.master &&
          item.evaluation.master.specialty === "ingredient"
      ),
      10
    );
    addTop(
      ranked.filter(item => item.evaluation.isBerrySpecialty),
      8
    );
    // 狙う料理・候補料理の食材ごとの担当上位（ボトルネック対策）
    candidateKeys.forEach(key => {
      const providers = ranked
        .map(item => {
          let qty = 0;
          Object.entries(
            item.evaluation.ingredientsPerDay || {}
          ).forEach(([name, perDay]) => {
            if (ingredientKeyByName(name) === key) {
              qty += perDay;
            }
          });
          return { item, qty };
        })
        .filter(entry => entry.qty > 0)
        .sort((a, b) => b.qty - a.qty)
        .map(entry => entry.item);
      addTop(providers, 4);
    });
    return [...picked.values()];
  }

  // スキル1回発動の概算価値（入替候補の順位付け用）
  function skillActivationValue(ev, baseTeam) {
    const value = ev.skillValuePerActivation || 0;
    if (ev.skillKind === "energy") {
      return Math.ceil(value * (1 + fieldBonus / 100));
    }
    if (ev.skillKind === "berryBurst") {
      return (
        (value + (ev.skillSubValue || 0) * 4) *
        ev.berryEnergyEach *
        allBonuses.berryBurst
      );
    }
    if (ev.skillKind === "ingredient") {
      let total = value * 250;
      if (ev.mainSkill === "Cooking Assist S (Bulk Up)") {
        const room = Math.max(0, 70 - tastyChance);
        total +=
          (Math.min(ev.skillSubValue || 0, room) / 100) *
          targetMealEnergy;
      }
      return total;
    }
    if (ev.skillKind === "pot") {
      const need = potNeedExpansion();
      let total =
        need > 0
          ? Math.min(value, need) * 1500
          : value * 300;
      if (
        ev.mainSkill ===
        "Cooking Advance S (Mystical Fire)"
      ) {
        const room = Math.max(0, 70 - tastyChance);
        total +=
          (Math.min(ev.skillSubValue || 0, room) / 100) *
          targetMealEnergy;
      }
      return total;
    }
    if (ev.skillKind === "chance") {
      const room = Math.max(0, 70 - tastyChance);
      return (Math.min(value, room) / 100) * targetMealEnergy;
    }
    if (ev.skillKind === "genkiAll") {
      return Math.min(value, 40) * 400;
    }
    if (ev.skillKind === "genki") {
      return (Math.min(value, 40) * 400) / 5;
    }
    if (ev.skillKind === "help") {
      const effect = helpSkillEffect(
        ev,
        baseTeam.map(member => member.evaluation)
      );
      const totalHelps = effect.allMembers
        ? effect.perMember * 5
        : effect.totalHelps;
      return totalHelps * 800;
    }
    if (ev.skillKind === "shards") {
      return objective === "dreamShards" ? value : 0;
    }
    return 0;
  }

  // 1匹入替で編成変更になる場合の不利の概算（現行仕様では0）
  function swapChurnPenalty(baseTeam, step) {
    // 天井カウンタは編成変更でリセットされないため、入替による
    // 抽選進捗の損失は無い。発動可能ストックは編成変更で
    // キャンセルされるが、決定時点で残るのは温存分のみで、
    // 温存中は入替候補自体を生成しないため不利は生じない
    return 0;
  }

  // 基準編成から1匹だけ入れ替えた候補を、区間スコア差分の
  // 上位から最大 limit 件返す（制約を破る候補は除く）
  function generateSwapCandidates(
    baseTeam,
    step,
    limit,
    shortlist
  ) {
    if (limit <= 0 || !baseTeam || baseTeam.length !== 5) {
      return [];
    }
    currentDayIndex = step.day || 0;
    currentBeforeSleep = Boolean(step.beforeSleep);
    const minutes = Math.max(step.minutes || 0, 60);
    const virtual = {
      stock: { ...stock },
      potExpansion,
      tastyChance,
      genki,
      hasHealer: baseTeam.some(
        item =>
          item.evaluation.skillKind === "genkiAll" ||
          item.evaluation.skillKind === "genki"
      ),
      plusMinusPartner: baseTeam.some(
        item => item.evaluation.isPlusMinus
      ),
      members: baseTeam.map(item => item.evaluation)
    };
    const scoreCache = new Map();
    const scoreOf = item => {
      if (!scoreCache.has(item.index)) {
        scoreCache.set(
          item.index,
          segmentScore(item, minutes, virtual)
        );
      }
      return scoreCache.get(item.index);
    };
    const baseIndices = new Set(
      baseTeam.map(item => item.index)
    );
    const replacements = shortlist.filter(
      item => !baseIndices.has(item.index)
    );
    const ratio = minutes / 1440;
    const helpingUnit =
      objective === "dreamShards"
        ? 20000 *
          ratio *
          0.004 *
          Math.max(1, totalResearchNights - researchByDay.length)
        : 20000 * ratio;
    const churnPenalty = swapChurnPenalty(baseTeam, step);
    const swaps = [];
    baseTeam.forEach((incumbent, position) => {
      const incumbentScore = scoreOf(incumbent);
      replacements.forEach(replacement => {
        const team = baseTeam.map((item, i) =>
          i === position ? replacement : item
        );
        if (
          !isSwapTeamAllowed(
            baseTeam,
            team,
            step,
            incumbent,
            replacement
          )
        ) {
          return;
        }
        const delta =
          scoreOf(replacement) -
          incumbentScore -
          churnPenalty +
          ((replacement.evaluation.helpingBonus ? 1 : 0) -
            (incumbent.evaluation.helpingBonus ? 1 : 0)) *
            helpingUnit;
        if (delta <= 0) return;
        swaps.push({
          team: [...team].sort((a, b) => a.index - b.index),
          delta,
          outIndex: incumbent.index,
          inIndex: replacement.index
        });
      });
    });
    swaps.sort((a, b) => b.delta - a.delta);
    const picked = [];
    const outCounts = new Map();
    const inCounts = new Map();
    const seen = new Set();
    for (const swap of swaps) {
      if (picked.length >= limit) break;
      const key = swap.team.map(item => item.index).join(",");
      if (seen.has(key)) continue;
      // 同じ枠・同じ交代先ばかりにならないよう多様性を保つ
      if ((outCounts.get(swap.outIndex) || 0) >= 2) continue;
      if ((inCounts.get(swap.inIndex) || 0) >= 2) continue;
      seen.add(key);
      outCounts.set(
        swap.outIndex,
        (outCounts.get(swap.outIndex) || 0) + 1
      );
      inCounts.set(
        swap.inIndex,
        (inCounts.get(swap.inIndex) || 0) + 1
      );
      picked.push(swap);
    }
    return picked;
  }

  // 編成の先読み（ビームサーチ）。
  // 候補編成は立ち回りルールを内蔵した chooseTeam を
  // 戦略パラメータ（在庫バッファ×食材枠）の組み合わせで
  // 呼び分けて生成し、加えて基準候補から1匹だけ入れ替えた
  // 候補（制約判定済み）も生成するので、ヒーラー常駐・
  // 鍋拡張確保・料理チャンス3回で交代・大成功／失敗分岐等の
  // 制約は候補の時点で守られる。各候補は次の編成決定までの
  // 区間（食事・睡眠リサーチ・睡眠中生産を含む）を実際に
  // 進めてから評価し、ビーム幅まで枝刈りする。
  // 基準戦略パラメータを固定した従来の貪欲法の軌跡は
  // 「保護状態」として枝刈り対象から外し、最後まで残す。
  // そのため最終選択は期待値モデル上、基準戦略の貪欲法より
  // 悪くならない（呼び出し側は基準戦略に6戦略中の最良を渡す）
  function runBeamSearch() {
    const beamWidth = Math.max(
      2,
      Math.floor(Number(options.beamWidth) || 12)
    );
    const beamBranch = Math.max(
      1,
      Math.floor(Number(options.beamBranch) || 4)
    );
    // 1匹入替候補の上限（状態ごと）。0で無効化できる
    const beamSwapBranch = Math.max(
      0,
      Math.min(
        8,
        Math.floor(
          options.beamSwapBranch === undefined
            ? 3
            : Number(options.beamSwapBranch) || 0
        )
      )
    );
    const swapShortlist =
      beamSwapBranch > 0 ? buildSwapShortlist() : [];
    let swapCandidatesGenerated = 0;
    let swapStatesExpanded = 0;
    const baseParams = {
      bufferMeals: options.bufferMeals || 2,
      ingredientSlotBase: options.ingredientSlotBase || 3
    };
    // 候補の戦略パラメータ：在庫バッファ1〜3食分×食材枠2〜4の
    // 9通り（従来の6戦略を含む）。基準パラメータに近い順に試す
    const variants = (
      Array.isArray(options.beamVariants) &&
      options.beamVariants.length > 0
        ? options.beamVariants
        : [1, 2, 3].flatMap(bufferMeals =>
            [2, 3, 4].map(ingredientSlotBase => ({
              bufferMeals,
              ingredientSlotBase
            }))
          )
    )
      .map(variant => ({
        bufferMeals: variant.bufferMeals,
        ingredientSlotBase: variant.ingredientSlotBase
      }))
      .sort(
        (a, b) =>
          Math.abs(a.bufferMeals - baseParams.bufferMeals) +
            Math.abs(
              a.ingredientSlotBase - baseParams.ingredientSlotBase
            ) -
            (Math.abs(b.bufferMeals - baseParams.bufferMeals) +
              Math.abs(
                b.ingredientSlotBase -
                  baseParams.ingredientSlotBase
              ))
      );
    const deadline =
      Number(options.beamDeadline) > 0
        ? Number(options.beamDeadline)
        : Infinity;
    let timedOut = false;
    let expandedStates = 0;
    let decisions = 0;

    // 最初の編成決定までのステップを進めて初期状態にする
    let stepIndex = 0;
    while (
      stepIndex < steps.length &&
      steps[stepIndex].type !== "decision"
    ) {
      runStep(steps[stepIndex]);
      stepIndex += 1;
    }
    let beam = [
      {
        snapshot: snapshotState(),
        plan: [],
        protected: true,
        score: beamStateScore()
      }
    ];

    while (stepIndex < steps.length) {
      const step = steps[stepIndex];
      if (step.type !== "decision") {
        // 決定ステップ以外は展開時にまとめて進めるため、
        // ここには来ない（安全側で全状態に適用する）
        beam.forEach(state => {
          restoreState(state.snapshot);
          runStep(step);
          state.snapshot = snapshotState();
        });
        stepIndex += 1;
        continue;
      }
      decisions += 1;
      if (!timedOut && Date.now() > deadline) {
        // 時間切れ：保護状態と最良の自由状態だけを残し、
        // 以降は基準パラメータのみで最後まで進める
        // （結果は保護状態により貪欲法以上を保つ）
        timedOut = true;
        const protectedState = beam.find(state => state.protected);
        const bestFree = beam
          .filter(state => !state.protected)
          .sort((a, b) => b.score - a.score)[0];
        beam = [protectedState, bestFree].filter(Boolean);
      }
      const children = [];
      beam.forEach(state => {
        // 候補生成：戦略パラメータを変えて chooseTeam を呼ぶ。
        // 保護状態からも変種候補（自由状態）を出し、
        // 基準パラメータの子だけを保護状態として引き継ぐ
        restoreState(state.snapshot);
        updateTargetRecipe();
        const candidateParams = timedOut
          ? [baseParams]
          : variants;
        const seenTeams = new Set();
        const candidates = [];
        // 基準パラメータの候補（最初に生成される）にある
        // 必須役割（ヒーラー・鍋拡張）は、他の候補でも
        // 欠かさない（食材枠を増やして鍋拡張枠を埋める
        // 候補を、鍋拡張が必要な区間で除外する）
        let requiredRoles = null;
        candidateParams.forEach(params => {
          if (candidates.length >= beamBranch) return;
          options.bufferMeals = params.bufferMeals;
          options.ingredientSlotBase = params.ingredientSlotBase;
          const candidateTeam = chooseTeam(
            Math.max(step.minutes, 60),
            step.beforeSleep,
            { day: step.day, afterDinner: step.afterDinner }
          );
          const roles = {
            healer: candidateTeam.some(
              item =>
                item.evaluation.skillKind === "genkiAll" ||
                item.evaluation.skillKind === "genki"
            ),
            pot: candidateTeam.some(
              item => item.evaluation.skillKind === "pot"
            )
          };
          if (!requiredRoles) {
            requiredRoles = roles;
          } else if (
            (requiredRoles.healer && !roles.healer) ||
            (requiredRoles.pot && !roles.pot)
          ) {
            return;
          }
          const teamKey = candidateTeam
            .map(item => item.index)
            .join(",");
          if (seenTeams.has(teamKey)) return;
          seenTeams.add(teamKey);
          candidates.push({
            params,
            team: candidateTeam,
            planEntry: { ...params },
            isSwap: false
          });
        });
        // 1匹入替候補：基準パラメータの編成から1匹だけ
        // 入れ替えた候補を、制約判定と区間スコア差分で絞って加える。
        // 計画には編成そのもの（teamIndices）を持たせ、確率試行でも
        // 制約を満たす場合に同じ編成を使えるようにする
        if (!timedOut && beamSwapBranch > 0 && candidates.length > 0) {
          const baseCandidate =
            candidates.find(
              candidate =>
                candidate.params.bufferMeals ===
                  baseParams.bufferMeals &&
                candidate.params.ingredientSlotBase ===
                  baseParams.ingredientSlotBase
            ) || candidates[0];
          restoreState(state.snapshot);
          updateTargetRecipe();
          options.bufferMeals = baseParams.bufferMeals;
          options.ingredientSlotBase =
            baseParams.ingredientSlotBase;
          const swaps = generateSwapCandidates(
            baseCandidate.team,
            step,
            beamSwapBranch,
            swapShortlist
          );
          swaps.forEach(swap => {
            const teamKey = swap.team
              .map(item => item.index)
              .join(",");
            if (seenTeams.has(teamKey)) return;
            seenTeams.add(teamKey);
            swapCandidatesGenerated += 1;
            candidates.push({
              params: baseParams,
              team: swap.team,
              planEntry: {
                ...baseParams,
                teamIndices: swap.team.map(
                  item => item.index
                )
              },
              isSwap: true
            });
          });
        }
        candidates.forEach(candidate => {
          restoreState(state.snapshot);
          options.bufferMeals = candidate.params.bufferMeals;
          options.ingredientSlotBase =
            candidate.params.ingredientSlotBase;
          runDecision(step, candidate.team);
          // 次の編成決定までのステップ（区間生産・食事・
          // 睡眠リサーチ・睡眠中生産）を実際に進める
          let nextIndex = stepIndex + 1;
          while (
            nextIndex < steps.length &&
            steps[nextIndex].type !== "decision"
          ) {
            runStep(steps[nextIndex]);
            nextIndex += 1;
          }
          expandedStates += 1;
          if (candidate.isSwap) swapStatesExpanded += 1;
          children.push({
            snapshot: snapshotState(),
            plan: [...state.plan, candidate.planEntry],
            protected: Boolean(
              state.protected &&
                !candidate.isSwap &&
                candidate.params.bufferMeals ===
                  baseParams.bufferMeals &&
                candidate.params.ingredientSlotBase ===
                  baseParams.ingredientSlotBase
            ),
            score: beamStateScore(),
            signature:
              (team
                ? team.map(item => item.index).join(",")
                : "") +
              "|" +
              meals.filter(meal => meal.energy > 0).length +
              "|" +
              Object.keys(targetNeeds)
                .map(
                  key =>
                    Math.round((stock[key] || 0) / 2)
                )
                .join(",") +
              "|" +
              Math.round(
                INGREDIENT_LIST.reduce(
                  (sum, entry) => sum + (stock[entry.key] || 0),
                  0
                ) / 10
              ) +
              "|" +
              Math.round(potExpansion / 5) +
              "|" +
              Math.round(tastyChance / 5)
          });
        });
      });
      // 枝刈り：保護状態は必ず残し、残りは評価順に
      // 似た状態（同一シグネチャ）を除いてビーム幅まで残す
      const protectedChild = children.find(
        child => child.protected
      );
      const freeChildren = children
        .filter(child => !child.protected)
        .sort((a, b) => b.score - a.score);
      const kept = protectedChild ? [protectedChild] : [];
      const signatureCounts = new Map();
      if (protectedChild) {
        signatureCounts.set(protectedChild.signature, 1);
      }
      freeChildren.forEach(child => {
        if (kept.length >= beamWidth) return;
        // 似た状態でビームが埋まらないよう同一シグネチャは
        // 最大2件まで（1件に絞ると多様性が失われすぎる）
        const count = signatureCounts.get(child.signature) || 0;
        if (count >= 2) return;
        signatureCounts.set(child.signature, count + 1);
        kept.push(child);
      });
      beam = kept;
      // 次の編成決定まで進める
      stepIndex += 1;
      while (
        stepIndex < steps.length &&
        steps[stepIndex].type !== "decision"
      ) {
        stepIndex += 1;
      }
    }

    // 最終選択は近似評価ではなく実際の目的値で行う。
    // 毎食料理最優先のため、保護状態（貪欲法の軌跡）以上の
    // 食数の状態だけを対象にする。保護状態自身が対象に
    // 含まれるため、基準戦略の貪欲法より悪くならない
    const finalStates = beam.map(state => {
      restoreState(state.snapshot);
      return {
        state,
        cooked: meals.filter(meal => meal.energy > 0).length,
        value:
          objective === "dreamShards"
            ? skillShards + researchShards
            : cumulativeEnergy()
      };
    });
    const protectedFinal = finalStates.find(
      entry => entry.state.protected
    );
    const minCooked = protectedFinal
      ? protectedFinal.cooked
      : 0;
    let best = null;
    finalStates.forEach(entry => {
      if (entry.cooked < minCooked) return;
      if (!best || entry.value > best.value) {
        best = entry;
      }
    });
    if (!best) best = protectedFinal || finalStates[0];
    restoreState(best.state.snapshot);
    beamParamPlan = best.state.plan;
    options.bufferMeals = baseParams.bufferMeals;
    options.ingredientSlotBase = baseParams.ingredientSlotBase;
    beamDiagnostics = {
      beamWidth,
      beamBranch,
      beamSwapBranch,
      swapShortlistSize: swapShortlist.length,
      swapCandidatesGenerated,
      swapStatesExpanded,
      swapDecisionsInPlan: best.state.plan.filter(
        entry => Array.isArray(entry.teamIndices)
      ).length,
      decisions,
      expandedStates,
      timedOut,
      protectedKept: beam.some(state => state.protected),
      chosenProtected: Boolean(best.state.protected),
      baseParams,
      finalStates: finalStates.map(entry => ({
        value: Math.round(entry.value),
        cooked: entry.cooked,
        protected: Boolean(entry.state.protected)
      }))
    };
  }

  if (options.beamSearch && !monteCarlo) {
    runBeamSearch();
  } else {
    steps.forEach(runStep);
  }
  // 推移グラフの終点（期間終了時点）
  const lastEnergyPoint =
    energyTimeline[energyTimeline.length - 1];
  if (!lastEnergyPoint || lastEnergyPoint.abs < periodEndAbs) {
    energyTimeline.push({
      label: `${period.endDay} ${period.endTime} 終了`,
      total: cumulativeEnergy(),
      abs: periodEndAbs,
      dayOffset: Math.floor((periodEndAbs - 1) / 1440),
      day: period.endDay
    });
  }
  const lastShardPoint = shardTimeline[shardTimeline.length - 1];
  if (
    lastShardPoint &&
    lastShardPoint.abs === periodEndAbs &&
    Math.abs(
      lastShardPoint.total - (skillShards + researchShards)
    ) < 0.0001
  ) {
    lastShardPoint.label =
      `${period.endDay} ${period.endTime} 終了`;
  } else {
    recordShardTimeline(
      `${period.endDay} ${period.endTime} 終了`,
      periodEndAbs
    );
  }

  return {
    totalEnergy: cumulativeEnergy(),
    berryEnergy,
    skillEnergy,
    cookingEnergy,
    objective,
    skillShards,
    researchShards,
    totalShards: skillShards + researchShards,
    researchExp,
    researchExpConvertedShards,
    researchRankCapReached,
    researchByDay,
    meals,
    schedule,
    energyTimeline,
    shardTimeline,
    skillHistory,
    monteCarlo,
    period,
    mealSlots: totalMealSlots,
    skippedMealSlots,
    nightCap: nightCap
      ? {
          level: nightCap.level,
          berryEnergy: nightCapBerryEnergy,
          ingredients: nightCapIngredients
        }
      : null,
    remainingStock: stock,
    // 先読みで確定した戦略パラメータ計画（確率試行へ渡す）
    paramPlan: beamParamPlan,
    diagnostics: {
      evaluationMode,
      objective,
      period,
      // 先読みの診断（ビーム幅・展開数・時間切れ等）と、
      // 確率試行で使った戦略パラメータ計画
      beam: beamDiagnostics,
      paramPlan: beamParamPlan || options.paramPlan || null,
      incenseByDay,
      goodSleepDayByDay,
      pokemonIncenseByDay,
      splitIncenseByDay,
      splitPokemonIncenseByDay,
      specialPickupByDay,
      splitSpecialPickupByDay,
      splitSleepEnabled: Boolean(
        sleepSettings.splitSleepEnabled
      ),
      category,
      eventFixedBerries: getEventFixedBerries(),
      eventFixedCategory: (() => {
        const event = getSelectedEvent();
        return event && event.fixedCategory
          ? event.fixedCategory
          : null;
      })(),
      candidateRecipeNames: candidateRecipes.map(
        recipe => recipe.name
      ),
      basePotCapacity,
      goodCampTicket,
      targetRecipeName: targetRecipe ? targetRecipe.name : null,
      targetNeeds,
      monteCarloStats: true
        ? {
            ...mcStats,
            averageGenki:
              mcStats.genkiSamples > 0
                ? mcStats.genkiSum / mcStats.genkiSamples
                : 0
          }
        : null,
      initialStockTotal: INGREDIENT_LIST.reduce(
        (sum, item) =>
          sum +
          (Number(
            cookingSettings.ingredientStock &&
              cookingSettings.ingredientStock[item.key]
          ) || 0),
        0
      )
    }
  };
}

// ローテーション計算結果のHTML（試行結果・保存済み詳細で共通）
function renderRotationResultHtml(result, meta = {}) {
  const dayOrder = ["月", "火", "水", "木", "金", "土", "日"];
  const cookedCount = result.meals.filter(
    meal => meal.energy > 0
  ).length;
  const mealSlotCount =
    result.mealSlots || result.meals.length || 21;
  // 料理表・編成推移の行は計算期間の日付順（dayOffset）に並べる。
  // 旧保存結果（dayOffsetなし）は従来の月〜日表示にフォールバック
  const periodDays =
    result.period && Array.isArray(result.period.days)
      ? result.period.days
      : null;
  function dayLabel(dayOffset, dayName) {
    const found =
      periodDays &&
      periodDays.find(entry => entry.dayOffset === dayOffset);
    return found ? found.label : dayName;
  }
  function rowKeys(entries) {
    const keys = [];
    entries.forEach(entry => {
      const key =
        entry.dayOffset === undefined
          ? `legacy-${entry.day}`
          : `offset-${entry.dayOffset}`;
      if (!keys.some(item => item.key === key)) {
        keys.push({
          key,
          dayOffset: entry.dayOffset,
          day: entry.day,
          label: dayLabel(entry.dayOffset, entry.day)
        });
      }
    });
    return keys;
  }
  const mealRows = rowKeys(result.meals);
  const mealGrid =
    `<div class="meal-row meal-head"><span></span><span>朝</span><span>昼</span><span>夜</span></div>` +
    mealRows
      .map(row => {
        const dayMeals = result.meals.filter(
          meal =>
            (meal.dayOffset === undefined
              ? `legacy-${meal.day}`
              : `offset-${meal.dayOffset}`) === row.key
        );
        const cellsByIndex = [null, null, null];
        dayMeals.forEach((meal, index) => {
          const mealIndex =
            meal.mealIndex === undefined ? index : meal.mealIndex;
          if (mealIndex >= 0 && mealIndex < 3) {
            cellsByIndex[mealIndex] = meal;
          }
        });
        const cells = cellsByIndex
          .map(meal => {
            if (!meal) {
              // 計算期間の外にある食事スロット
              return `<div class="meal-cell none empty"><span class="meal-name">対象外</span><span class="meal-empty-note">期間外</span></div>`;
            }
            if (meal.skipped) {
              // 計算開始時点で設定した食事時刻を過ぎていた
              // 食事。料理なし（不足）とは区別して表示する
              return `<div class="meal-cell none empty"><span class="meal-name">あげ済み</span><span class="meal-empty-note">計算開始前</span></div>`;
            }
            const stockText = Object.entries(
              meal.stockAfter || {}
            )
              .filter(([, count]) => count > 0)
              .map(([name, count]) => `${name} ${count}`)
              .join(" / ");
            // 大成功した食事はエナジーを金色＋★で表示する
            // （確率試行の実際の抽選結果。期待値版や旧保存結果では
            // tastySuccess が null／未定義のため通常表示）
            const isTasty = meal.tastySuccess === true;
            return (
              `<div class="meal-cell${meal.energy > 0 ? "" : " none"}${isTasty ? " tasty" : ""}">` +
              `<span class="meal-name">${meal.energy > 0 ? meal.name : "料理なし"}</span>` +
              (meal.energy > 0
                ? `<span class="meal-energy${isTasty ? " tasty" : ""}"${isTasty ? ' title="大成功"' : ""}>${isTasty ? "★" : ""}${formatEnergy(meal.energy)}</span>`
                : "-") +
              (meal.shortage
                ? `<span class="meal-shortage">${meal.shortage}</span>`
                : "") +
              `<button type="button" class="bag-button" data-bag="${stockText || "なし"}">バッグ</button></div>`
            );
          })
          .join("");
        return `<div class="meal-row"><span class="meal-day">${row.label}</span>${cells}</div>`;
      })
      .join("");
  // 累計推移グラフ（SVG・装飾付き）。エナジー／ゆめのかけら共通。
  // 横軸は計算期間の絶対時刻に合わせる（旧保存結果は点の順序）
  function timelineGraph(timeline, color, ariaLabel) {
    const pointsData = timeline || [];
    const maxTotal = Math.max(
      1,
      ...pointsData.map(point => point.total)
    );
    const graphWidth = 340;
    const graphHeight = 170;
    const padLeft = 8;
    const padRight = 8;
    const padTop = 18;
    const padBottom = 22;
    const plotW = graphWidth - padLeft - padRight;
    const plotH = graphHeight - padTop - padBottom;
    const periodStart =
      result.period && Number.isFinite(result.period.startAbs)
        ? result.period.startAbs
        : null;
    const periodEnd =
      result.period && Number.isFinite(result.period.endAbs)
        ? result.period.endAbs
        : null;
    const points = pointsData.map((point, index) => ({
      x:
        padLeft +
        (periodStart !== null &&
        periodEnd !== null &&
        periodEnd > periodStart &&
        Number.isFinite(point.abs)
          ? Math.min(
              1,
              Math.max(
                0,
                (point.abs - periodStart) /
                  (periodEnd - periodStart)
              )
            ) * plotW
          : pointsData.length > 1
            ? (index / (pointsData.length - 1)) * plotW
            : 0),
      y: padTop + plotH - (point.total / maxTotal) * plotH,
      label: point.label,
      total: point.total
    }));
    const polyline = points
      .map(point => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
      .join(" ");
    const areaPath =
      points.length > 0
        ? `M${points[0].x},${padTop + plotH} ` +
          points
            .map(point => `L${point.x.toFixed(1)},${point.y.toFixed(1)}`)
            .join(" ") +
          ` L${points[points.length - 1].x},${padTop + plotH} Z`
        : "";
    const gridLines = [0.25, 0.5, 0.75, 1]
      .map(ratio => {
        const y = padTop + plotH - ratio * plotH;
        return (
          `<line x1="${padLeft}" y1="${y}" x2="${graphWidth - padRight}" y2="${y}" ` +
          `stroke="currentColor" stroke-opacity="0.15" stroke-dasharray="3 3"/>` +
          `<text x="${padLeft + 2}" y="${y - 3}" font-size="9" fill="currentColor" opacity="0.6">` +
          `${formatEnergy(maxTotal * ratio)}</text>`
        );
      })
      .join("");
    const labelDays =
      periodDays && periodStart !== null && periodEnd !== null
        ? periodDays.map(entry => ({
            label: entry.label,
            x:
              padLeft +
              Math.min(
                1,
                Math.max(
                  0,
                  (entry.dayOffset * 1440 + 720 - periodStart) /
                    (periodEnd - periodStart)
                )
              ) *
                plotW
          }))
        : dayOrder.map((day, i) => ({
            label: day,
            x: padLeft + ((i + 0.5) / 7) * plotW
          }));
    const dayLabels = labelDays
      .map(
        entry =>
          `<text x="${entry.x}" y="${graphHeight - 6}" font-size="10" ` +
          `text-anchor="middle" fill="currentColor" opacity="0.7">${entry.label}</text>`
      )
      .join("");
    const dots = points
      .map(
        point =>
          `<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="2.5" fill="${color}"/>`
      )
      .join("");
    const lastPoint = points[points.length - 1];
    const gradientId = `timelineGrad-${Math.random().toString(36).slice(2, 9)}`;
    return (
      `<svg class="energy-graph" viewBox="0 0 ${graphWidth} ${graphHeight}" role="img" aria-label="${ariaLabel}">` +
      `<defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="${color}" stop-opacity="0.45"/>` +
      `<stop offset="100%" stop-color="${color}" stop-opacity="0.02"/>` +
      `</linearGradient></defs>` +
      gridLines +
      `<path d="${areaPath}" fill="url(#${gradientId})"/>` +
      `<polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` +
      dots +
      (lastPoint
        ? `<text x="${Math.min(lastPoint.x, graphWidth - 70)}" y="${Math.max(12, lastPoint.y - 8)}" font-size="11" font-weight="700" fill="currentColor">${formatEnergy(maxTotal)}</text>`
        : "") +
      dayLabels +
      `</svg>`
    );
  }
  const graphSvg = timelineGraph(
    result.energyTimeline || [],
    "#f59e0b",
    "累計エナジーの推移"
  );
  const shardGraphSvg =
    Array.isArray(result.shardTimeline) &&
    result.shardTimeline.length > 0
      ? timelineGraph(
          result.shardTimeline,
          "#38bdf8",
          "累計ゆめのかけらの推移"
        )
      : "";
  // 編成の推移：日付ごとに折りたたみ
  const scheduleByDay = rowKeys(result.schedule || [])
    .map(row => {
      const entries = (result.schedule || []).filter(
        entry =>
          (entry.dayOffset === undefined
            ? `legacy-${entry.day}`
            : `offset-${entry.dayOffset}`) === row.key
      );
      if (entries.length === 0) return "";
      const lines = entries
        .map(
          entry =>
            `<div class="schedule-day"><span class="schedule-time">${entry.time}</span>${entry.members.join(" / ")}${entry.note ? `（${entry.note}）` : ""}</div>`
        )
        .join("");
      return (
        `<details class="result-details"><summary>${row.label}曜日の編成（${entries.length}回）</summary>${lines}</details>`
      );
    })
    .join("");
  // スキル発動履歴（確率試行のみ。期待値版は分数のため対象外）
  const skillKindLabels = {
    genkiAll: "げんきオール",
    genki: "げんき回復",
    pot: "鍋拡張",
    chance: "料理チャンス",
    ingredient: "食材",
    energy: "エナジー",
    berryBurst: "きのみバースト",
    shards: "ゆめのかけら",
    help: "おてつだい",
    other: "その他"
  };
  const skillHistory = Array.isArray(result.skillHistory)
    ? result.skillHistory
    : null;
  const skillHistoryTotal = skillHistory
    ? skillHistory.reduce(
        (sum, entry) => sum + (entry.count || 1),
        0
      )
    : 0;
  const skillHistoryHtml =
    skillHistory && skillHistory.length > 0
      ? `<details class="result-details"><summary>スキル発動履歴（確率試行・合計${skillHistoryTotal}回）</summary>` +
        rowKeys(skillHistory)
          .map(row => {
            const entries = skillHistory.filter(
              entry =>
                (entry.dayOffset === undefined
                  ? `legacy-${entry.day}`
                  : `offset-${entry.dayOffset}`) === row.key
            );
            const lines = entries
              .map(
                entry =>
                  `<div class="schedule-day"><span class="schedule-time">${entry.time}</span>` +
                  `${entry.pokemon}：${entry.skill}` +
                  (skillKindLabels[entry.skillKind]
                    ? `（${skillKindLabels[entry.skillKind]}）`
                    : "") +
                  (entry.count > 1 ? ` ×${entry.count}` : "") +
                  `</div>`
              )
              .join("");
            return `<div class="schedule-day"><b>${row.label}曜日</b></div>${lines}`;
          })
          .join("") +
        `</details>`
      : result.monteCarlo === false
        ? `<details class="result-details"><summary>スキル発動履歴</summary><p>期待値計算では発動回数が分数になるため、履歴は確率試行の結果でのみ表示します。</p></details>`
        : "";
  const diagnostics = result.diagnostics || {};
  return (
    `<div class="result-summary">` +
    `<div class="result-total">${formatEnergy(result.totalEnergy)}</div>` +
    `<div class="result-sub">${meta.subTitle || "週間合計"}／料理 ${cookedCount}/${mealSlotCount}食</div>` +
    (meta.note
      ? `<div class="result-sub">${meta.note}</div>`
      : "") +
    // 同じ条件で100回試行した平均（旧保存結果は50回）（表示中の1回分を含む）。
    // 旧保存結果には無いため、その場合は表示しない
    (result.trialAverage &&
    typeof result.trialAverage.totalEnergy === "number"
      ? `<div class="result-average">${result.trialAverage.trials || 50}回平均：エナジー <b>${formatEnergy(result.trialAverage.totalEnergy)}</b>` +
        `／ゆめのかけら <b>${formatEnergy(result.trialAverage.totalShards || 0)}個</b>` +
        (typeof result.trialAverage.cookedMeals === "number"
          ? `／料理 ${result.trialAverage.cookedMeals.toFixed(1)}食`
          : "") +
        `</div>`
      : "") +
    `<div class="result-chips">` +
    `<span class="result-chip">きのみ <b>${formatEnergy(result.berryEnergy)}</b></span>` +
    `<span class="result-chip">料理 <b>${formatEnergy(result.cookingEnergy)}</b></span>` +
    `<span class="result-chip">スキル <b>${formatEnergy(result.skillEnergy)}</b></span>` +
    `</div>` +
    (typeof result.totalShards === "number"
      ? `<div class="result-sub">ゆめのかけら合計 <b>${formatEnergy(result.totalShards)}個</b>` +
        `（スキル分 ${formatEnergy(result.skillShards || 0)}／睡眠リサーチ分 ${formatEnergy(result.researchShards || 0)}` +
        (result.researchExpConvertedShards
          ? `・うちリサーチEXP変換分 ${formatEnergy(result.researchExpConvertedShards)}`
          : "") +
        `）／リサーチEXP ${formatEnergy(result.researchExp || 0)}` +
        (result.researchExpConvertedShards
          ? "（ランク上限のためかけらに変換済み）"
          : "") +
        `</div>`
      : "") +
    (result.nightCap
      ? `<div class="result-sub">うちナイトキャップピカチュウ（なつき度${result.nightCap.level}）：きのみ ${formatEnergy(result.nightCap.berryEnergy)}／食材 ${Object.entries(result.nightCap.ingredients || {}).map(([key, count]) => `${(INGREDIENT_LIST.find(entry => entry.key === key) || {}).name || key} ${Math.round(count)}個`).join("・") || "なし"}</div>`
      : "") +
    `</div>` +
    `<div class="result-section"><h4>エナジーの推移</h4>${graphSvg}</div>` +
    (shardGraphSvg
      ? `<div class="result-section"><h4>ゆめのかけらの推移</h4>${shardGraphSvg}</div>`
      : "") +
    `<div class="result-section"><h4>料理内訳</h4><div class="meal-table">${mealGrid}</div>` +
    (result.meals.some(meal => meal.tastySuccess === true)
      ? `<p class="meal-legend"><span class="meal-energy tasty">★金色</span>＝大成功した料理</p>`
      : "") +
    `</div>` +
    `<div class="result-section"><h4>編成の推移</h4>${scheduleByDay}</div>` +
    skillHistoryHtml +
    ((result.researchByDay || []).length > 0
      ? `<details class="result-details"><summary>睡眠リサーチ内訳</summary>` +
        result.researchByDay
          .map(
            entry =>
              `<div class="schedule-day"><span class="schedule-time">${entry.day}${entry.session === "split" ? " 2回目" : result.researchByDay.some(item => item.session === "split") ? " 1回目" : ""}</span>` +
              (entry.measureStartTime
                ? `計測開始 ${entry.measureStartTime}` +
                  (entry.measureEndTime
                    ? `〜終了 ${entry.measureEndTime}`
                    : "") +
                  "／"
                : "") +
              `計測開始時エナジー ${formatEnergy(entry.energyAtMeasureStart)}／睡眠スコア ${entry.sleepScore}` +
              `／かけら ${formatEnergy(entry.shards)}個` +
              (entry.expConvertedShards
                ? `（うちEXP変換分 ${formatEnergy(entry.expConvertedShards)}個）`
                : "") +
              `／リサーチEXP ${formatEnergy(entry.researchExp)}` +
              (entry.spawnCount
                ? `／出現${entry.spawnCount}匹（通常${entry.normalSpawnCount}匹${entry.specialPickupCount ? `＋特別ピックアップ（${entry.specialPickup}）1匹` : ""}${entry.pokemonIncenseCount ? "＋おこう1匹" : ""}${entry.campTicketCount ? "＋キャンチケ1匹" : ""}）`
                : "") +
              (entry.specialPickup
                ? `／特別ピックアップ ${entry.specialPickup}出現（かけら約${formatEnergy(entry.specialPickupShards || 0)}個・寝顔報酬平均の近似、分割睡眠の半減は${entry.halvingStartCount || 12}匹目以降）`
                : "") +
              (entry.session === "split" &&
              entry.priorSpecialPickup
                ? `／前夜に特別ピックアップ（${entry.priorSpecialPickup}）出現のため半減は12匹目以降`
                : "") +
              (entry.halvedNormalCount ||
              entry.pokemonIncenseHalved ||
              entry.specialPickupHalved
                ? `／${entry.halvingStartCount || 11}匹目以降半減（通常${entry.halvedNormalCount || 0}匹分${entry.specialPickupHalved ? "＋特別ピックアップ分" : ""}${entry.pokemonIncenseHalved ? "＋おこう分" : ""}）`
                : "") +
              (entry.halvingUnknown
                ? "／前夜の出現数が期間外のため半減（11匹目以降、特別ピックアップ出現時は12匹目以降）は未判定"
                : "") +
              (entry.eventResearchMultiplier &&
              entry.eventResearchMultiplier !== 1
                ? `／イベントかけら×${entry.eventResearchMultiplier}`
                : "") +
              ((entry.incense || []).length > 0
                ? `／おこう ${entry.incense.map(key => (INCENSE_TYPES.find(item => item.key === key) || {}).label || key).join("・")}`
                : "") +
              (entry.goodSleepDay
                ? `／グッドスリープデー${entry.goodSleepDay === "full" ? "満月" : "前後"}（ねむけパワー×${entry.drowsyMultiplier}）`
                : "") +
              (entry.pokemonIncense
                ? `／${entry.pokemonIncense}のおこう（かけら約${formatEnergy(entry.pokemonIncenseShards || 0)}個${entry.pokemonIncenseApprox ? "・平均SPO近似" : ""}）`
                : "") +
              `</div>`
          )
          .join("") +
        `<p>リサーチ期待値は攻略・検証WikiのSPO換算（ねむけパワー38,000につきかけら約3.4個・リサーチEXP約1.8）。EXモードの増量分といいキャンプチケットの出現+1匹分は含みません。ポケモンのおこう分は種族ごとの寝顔報酬（検証Wiki「寝顔図鑑」）の単純平均です。データが無い種族は出現1匹分の平均SPO（合計SPO÷8）で近似します。出現数はフィールド別の必要ねむけパワー閾値（検証Wiki）で判定し、ポケモンのおこう・いいキャンプチケットの+1匹も数えます。アンバー渓谷・EXフィールドの閾値は検証段階のためゴールド旧発電所と同じ値で近似します。分割睡眠で合計11匹以上の場合は11匹目以降のかけら・リサーチEXPを2分の1にします（通常枠分は出現数で均等配分した近似、追加枠の順序は通常枠→特別ピックアップ→おこう→キャンチケと仮定）。特別ピックアップ（ミュウ／ダークライ）は出現率が公式未公開のため確率には入れず、おこう設定で出現を指定した回（1回目／分割睡眠2回目）だけ+1匹と寝顔報酬平均（近似）を加算し、その日は半減開始を12匹目以降にします（2回目への指定は実仕様では1回目のみのため、指定した場合の仮定計算です）。指定していない回は出現しない前提です。${result.researchByDay.some(item => item.session === "split") ? "分割睡眠の2回目は計測開始時点の累計エナジーと前夜の残り睡眠スコアで別々に計算しています。昼間のげんき回復イベントと操作不可時間は未モデル化で、2回目分のげんき回復は翌朝にまとめる近似です。" : ""}</p></details>`
      : "") +
    `<details class="result-details"><summary>料理条件</summary>` +
    (diagnostics.period
      ? `<p>計算期間：${diagnostics.period.startDay} ${diagnostics.period.startTime}〜${diagnostics.period.endDay} ${diagnostics.period.endTime}` +
        (diagnostics.period.startEnergy > 0
          ? `（開始時エナジー ${formatEnergy(diagnostics.period.startEnergy)} を累計に加算）`
          : "") +
        `／食事 ${diagnostics.period.mealSlots || "-"}回` +
        (diagnostics.period.skippedMealSlots
          ? `（あげ済み${diagnostics.period.skippedMealSlots}回を除く）`
          : "") +
        `・睡眠リサーチ ${diagnostics.period.researchNights || "-"}回</p>`
      : "") +
    `<p>カテゴリ ${COOKING_CATEGORY_LABELS[diagnostics.category] || diagnostics.category || "-"}${diagnostics.eventFixedCategory ? "（イベント固定）" : ""} / 候補 ${(diagnostics.candidateRecipeNames || []).join("、") || "なし"}${diagnostics.eventFixedCategory && (diagnostics.candidateRecipeNames || []).length === 0 ? "（固定カテゴリの候補が未登録のため料理できません）" : ""} / 鍋容量 ${diagnostics.basePotCapacity || "-"}${diagnostics.goodCampTicket ? "（いいキャンプチケット適用）" : ""} / 初期在庫 合計${Math.round(diagnostics.initialStockTotal || 0)}個</p>` +
    ((diagnostics.eventFixedBerries || []).length > 0
      ? `<p>好物きのみはイベントで${diagnostics.eventFixedBerries.join("・")}が固定されています（残りの枠はフィールド設定の値を使用）。</p>`
      : "") +
    `</details>`
  );
}

// 食後バッグのポップアップ（結果・保存済み詳細で共通）
let bagPopupReady = false;
function setupBagPopup() {
  if (bagPopupReady) return;
  bagPopupReady = true;
  document.addEventListener("click", event => {
    const button = event.target.closest(".bag-button");
    if (!button) return;
    const overlay = document.createElement("div");
    overlay.className = "bag-popup-overlay";
    overlay.innerHTML =
      `<div class="bag-popup" role="dialog" aria-label="食後の食材バッグ">` +
      `<div class="bag-popup-head"><b>食後の食材バッグ</b>` +
      `<button type="button" class="bag-popup-close" aria-label="閉じる">×</button></div>` +
      `<p>${button.dataset.bag}</p></div>`;
    overlay.addEventListener("click", e => {
      if (
        e.target === overlay ||
        e.target.closest(".bag-popup-close")
      ) {
        overlay.remove();
      }
    });
    document.body.appendChild(overlay);
  });
}

/* =========================================
   シミュレーション結果の保存
========================================= */

const SAVED_RESULTS_STORAGE_KEY = "pokemonSleepSavedResults";
const MAX_SAVED_RESULTS = 20;

function loadSavedResults() {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(SAVED_RESULTS_STORAGE_KEY) || "[]"
    );
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        record =>
          record &&
          typeof record.savedAt === "string" &&
          record.result &&
          typeof record.result.totalEnergy === "number" &&
          Array.isArray(record.result.meals)
      )
      .slice(0, MAX_SAVED_RESULTS);
  } catch (error) {
    console.error("保存済み結果の読み込みに失敗しました。", error);
    return [];
  }
}

function saveSavedResults(records) {
  try {
    localStorage.setItem(
      SAVED_RESULTS_STORAGE_KEY,
      JSON.stringify(records.slice(0, MAX_SAVED_RESULTS))
    );
    return true;
  } catch (error) {
    console.error("結果の保存に失敗しました。", error);
    return false;
  }
}

// 画面下部に一時的なメッセージを表示する
function showToast(message) {
  let toast = document.getElementById("appToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "appToast";
    toast.className = "app-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove("visible");
  }, 3000);
}

// 保存が成功したら、直前の入力途中に出た古い
// エラートーストを残さない
function hideToast() {
  const toast = document.getElementById("appToast");
  if (!toast) return;
  clearTimeout(showToast._timer);
  toast.classList.remove("visible");
}

function renderSavedResults() {
  const container = document.getElementById("savedResultList");
  const detail = document.getElementById("savedResultDetail");
  const compareArea = document.getElementById(
    "savedResultCompare"
  );
  if (!container) return;
  const records = loadSavedResults();
  container.replaceChildren();
  if (compareArea) compareArea.replaceChildren();

  if (records.length === 0) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent =
      "保存済みのシミュレーション結果はまだありません。" +
      "結果画面で計算して「この結果を保存する」を押してください。";
    container.appendChild(note);
    return;
  }

  const compareChecked = new Set();

  function renderCompare() {
    if (!compareArea) return;
    compareArea.replaceChildren();
    const selected = records.filter(record =>
      compareChecked.has(record.id)
    );
    if (selected.length !== 2) return;
    const [a, b] = selected;
    const rows = [
      ["保存日時", formatBackupDateTime(a.savedAt), formatBackupDateTime(b.savedAt)],
      ["週間合計", formatEnergy(a.result.totalEnergy), formatEnergy(b.result.totalEnergy)],
      ["きのみ", formatEnergy(a.result.berryEnergy), formatEnergy(b.result.berryEnergy)],
      ["料理", formatEnergy(a.result.cookingEnergy), formatEnergy(b.result.cookingEnergy)],
      ["スキル", formatEnergy(a.result.skillEnergy), formatEnergy(b.result.skillEnergy)],
      ["ゆめのかけら", formatEnergy(a.result.totalShards || 0), formatEnergy(b.result.totalShards || 0)],
      ["リサーチEXP", formatEnergy(a.result.researchExp || 0), formatEnergy(b.result.researchExp || 0)],
      [
        "料理回数",
        `${a.result.meals.filter(m => m.energy > 0).length}/${a.result.mealSlots || a.result.meals.length || 21}食`,
        `${b.result.meals.filter(m => m.energy > 0).length}/${b.result.mealSlots || b.result.meals.length || 21}食`
      ],
      [
        "試行平均エナジー",
        a.result.trialAverage
          ? `${formatEnergy(a.result.trialAverage.totalEnergy)}（${a.result.trialAverage.trials || 50}回平均）`
          : "-",
        b.result.trialAverage
          ? `${formatEnergy(b.result.trialAverage.totalEnergy)}（${b.result.trialAverage.trials || 50}回平均）`
          : "-"
      ],
      [
        "試行平均かけら",
        a.result.trialAverage
          ? `${formatEnergy(a.result.trialAverage.totalShards || 0)}（${a.result.trialAverage.trials || 50}回平均）`
          : "-",
        b.result.trialAverage
          ? `${formatEnergy(b.result.trialAverage.totalShards || 0)}（${b.result.trialAverage.trials || 50}回平均）`
          : "-"
      ],
      ["条件", a.conditions || "-", b.conditions || "-"]
    ];
    const table = document.createElement("table");
    table.className = "saved-compare-table";
    table.innerHTML =
      `<tr><th></th><th>結果1</th><th>結果2</th></tr>` +
      rows
        .map(
          row =>
            `<tr><th>${row[0]}</th><td>${row[1]}</td><td>${row[2]}</td></tr>`
        )
        .join("");
    const diff = document.createElement("p");
    const delta = b.result.totalEnergy - a.result.totalEnergy;
    diff.textContent =
      `週間合計の差（結果2−結果1）：` +
      `${delta >= 0 ? "+" : ""}${formatEnergy(delta)}`;
    compareArea.append(table, diff);
  }

  records.forEach(record => {
    const card = document.createElement("div");
    card.className = "auto-backup-card";
    const cooked = record.result.meals.filter(
      meal => meal.energy > 0
    ).length;
    const title = document.createElement("p");
    title.className = "auto-backup-title";
    title.textContent =
      `${formatBackupDateTime(record.savedAt)}` +
      `／週間 ${formatEnergy(record.result.totalEnergy)}` +
      `／料理 ${cooked}/${record.result.mealSlots || record.result.meals.length || 21}食`;
    title.style.wordBreak = "keep-all";
    const summary = document.createElement("p");
    summary.className = "note";
    summary.textContent = record.conditions || "";
    const actions = document.createElement("div");
    actions.className = "backup-actions";

    const detailButton = document.createElement("button");
    detailButton.type = "button";
    detailButton.className = "secondary-button";
    detailButton.textContent = "詳細を見る";
    detailButton.addEventListener("click", () => {
      if (!detail) return;
      detail.innerHTML = renderRotationResultHtml(
        record.result,
        {
          subTitle:
            `保存済み結果（${formatBackupDateTime(record.savedAt)}）`,
          note: record.conditions || ""
        }
      );
      detail.scrollIntoView({ behavior: "smooth" });
    });

    const compareLabel = document.createElement("label");
    compareLabel.className = "saved-compare-label";
    const compareCheckbox = document.createElement("input");
    compareCheckbox.type = "checkbox";
    compareCheckbox.addEventListener("change", () => {
      if (compareCheckbox.checked) {
        if (compareChecked.size >= 2) {
          compareCheckbox.checked = false;
          alert("比較は2件までです。");
          return;
        }
        compareChecked.add(record.id);
      } else {
        compareChecked.delete(record.id);
      }
      renderCompare();
    });
    compareLabel.append(
      compareCheckbox,
      document.createTextNode("比較")
    );

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "secondary-button";
    deleteButton.textContent = "削除";
    deleteButton.addEventListener("click", () => {
      if (!confirm("この保存済み結果を削除しますか？")) return;
      saveSavedResults(
        loadSavedResults().filter(
          item => item.id !== record.id
        )
      );
      if (detail) detail.replaceChildren();
      renderSavedResults();
    });

    actions.append(detailButton, compareLabel, deleteButton);
    card.append(title, summary, actions);
    container.appendChild(card);
  });
}

// ローテーション計算の実行ボタン処理
// 戦略は期待値計算で選び、その戦略で確率試行を1回行って表示する。
// ボタンを押すごとに試行し直すため、毎回結果が変わる
// 目的切り替え（エナジー優先／ゆめのかけら優先）と
// 曜日ごとのおこう選択。どちらも基本設定として保存する
function setupObjectiveAndIncense() {
  const objectiveSelect =
    document.getElementById("rotationObjective");
  if (objectiveSelect) {
    objectiveSelect.value =
      basicSettings.weeklyGoal === "dreamShards"
        ? "dreamShards"
        : "energy";
    objectiveSelect.addEventListener("change", () => {
      basicSettings.weeklyGoal = objectiveSelect.value;
      saveBasicSettings();
      const basicSelect = document.getElementById("weeklyGoal");
      if (basicSelect) basicSelect.value = objectiveSelect.value;
      showToast(
        objectiveSelect.value === "dreamShards"
          ? "ゆめのかけら優先に切り替えました"
          : "エナジー優先に切り替えました"
      );
    });
  }
  const container = document.getElementById("incenseSettings");
  if (!container) return;
  const dayNames = ["月", "火", "水", "木", "金", "土", "日"];
  container.replaceChildren();
  // 1回目（夜）と分割睡眠2回目（昼間）で別々に選択する。
  // おこうは1回のリサーチで3つまで（ポケモンのおこう含む）
  const sections = [
    {
      heading: "1回目（その夜の睡眠リサーチ）",
      incenseKey: "incenseByDay",
      pokemonKey: "pokemonIncenseByDay",
      pickupKey: "specialPickupByDay",
      withGsd: true,
      split: false
    },
    {
      heading: "分割睡眠2回目（昼間）",
      incenseKey: "splitIncenseByDay",
      pokemonKey: "splitPokemonIncenseByDay",
      pickupKey: "splitSpecialPickupByDay",
      withGsd: false,
      split: true
    }
  ];
  let splitSectionElement = null;
  sections.forEach(section => {
    // 2回目の選択欄は分割睡眠にチェックが入っている
    // ときだけ表示する（チェックを外しても選択は保持）
    const sectionElement = document.createElement("div");
    if (section.split) {
      sectionElement.className = "incense-split-section";
      splitSectionElement = sectionElement;
    }
    container.appendChild(sectionElement);
    const heading = document.createElement("p");
    heading.className = "incense-section-heading";
    heading.textContent = section.heading;
    sectionElement.appendChild(heading);
    const incenseByDay = normalizeIncenseByDay(
      basicSettings[section.incenseKey]
    );
    dayNames.forEach((dayName, day) => {
      const row = document.createElement("div");
      row.className = "incense-row";
      const label = document.createElement("span");
      label.className = "incense-day";
      label.textContent = dayName;
      row.appendChild(label);
      INCENSE_TYPES.forEach(type => {
        const itemLabel = document.createElement("label");
        itemLabel.className = "incense-item";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = incenseByDay[day].includes(type.key);
        checkbox.title = type.effect;
        checkbox.addEventListener("change", () => {
          const current = normalizeIncenseByDay(
            basicSettings[section.incenseKey]
          );
          if (checkbox.checked) {
            const pokemonIncense =
              normalizePokemonIncenseByDay(
                basicSettings[section.pokemonKey]
              )[day];
            if (
              current[day].length + (pokemonIncense ? 1 : 0) >=
              3
            ) {
              checkbox.checked = false;
              showToast(
                "おこうは1回のリサーチで3つまでです"
              );
              return;
            }
            current[day].push(type.key);
          } else {
            current[day] = current[day].filter(
              key => key !== type.key
            );
          }
          basicSettings[section.incenseKey] = current;
          saveBasicSettings();
        });
        itemLabel.append(
          checkbox,
          document.createTextNode(type.label)
        );
        row.appendChild(itemLabel);
      });
      if (section.withGsd) {
        // グッドスリープデー（満月当日／前後／なし）
        const gsdSelect = document.createElement("select");
        gsdSelect.className = "gsd-select";
        gsdSelect.title = "グッドスリープデー";
        [
          ["", "GSDなし"],
          ["full", `満月×${goodSleepDayMultiplier(day, "full")}`],
          ["adjacent", "前後×1.5"]
        ].forEach(([value, text]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = text;
          gsdSelect.appendChild(option);
        });
        gsdSelect.value = normalizeGoodSleepDayByDay(
          basicSettings.goodSleepDayByDay
        )[day];
        gsdSelect.addEventListener("change", () => {
          const current = normalizeGoodSleepDayByDay(
            basicSettings.goodSleepDayByDay
          );
          current[day] = gsdSelect.value;
          basicSettings.goodSleepDayByDay = current;
          saveBasicSettings();
        });
        row.appendChild(gsdSelect);
      }
      {
        // 特別ピックアップ出現の指定（1回目・2回目とも）。
        // 出現率は公式未公開のため、出現した前提で計算する
        // 回だけ指定する。自動では出現前提にしない。
        // 実仕様では1回目のみだが、2回目にも置けるようにする
        const pickupSelect = document.createElement("select");
        pickupSelect.className = "pickup-select";
        pickupSelect.title = section.split
          ? "特別ピックアップ出現（分割睡眠2回目リサーチに出現した前提で計算）"
          : "特別ピックアップ出現（その夜の1回目リサーチに出現した前提で計算）";
        [
          ["", "特別出現なし"],
          ["ミュウ", "ミュウ出現"],
          ["ダークライ", "ダークライ出現"]
        ].forEach(([value, text]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = text;
          pickupSelect.appendChild(option);
        });
        pickupSelect.value = normalizeSpecialPickupByDay(
          basicSettings[section.pickupKey]
        )[day];
        pickupSelect.addEventListener("change", () => {
          const current = normalizeSpecialPickupByDay(
            basicSettings[section.pickupKey]
          );
          current[day] = pickupSelect.value;
          basicSettings[section.pickupKey] = current;
          saveBasicSettings();
        });
        row.appendChild(pickupSelect);
      }
      // ポケモンのおこう（種族名を入力・候補から選択。空欄=なし）
      const pokemonInput = document.createElement("input");
      pokemonInput.type = "text";
      pokemonInput.className = "pokemon-incense-input";
      pokemonInput.placeholder = "ポケモンのおこう（検索）";
      pokemonInput.autocomplete = "off";
      pokemonInput.value = normalizePokemonIncenseByDay(
        basicSettings[section.pokemonKey]
      )[day];
      // 入力値を確定して保存する。名前だけ（「ラティオス」）でも
      // 「〜のおこう」付きでも、ひらがなでも通る。
      // showError=false のときは解決できない入力を黙って見送る
      // （入力途中・候補タップ直前のblurなどで誤って弾かないため）
      function commitPokemonIncense(rawValue, showError) {
        const rawName = String(rawValue || "").trim();
        const current = normalizePokemonIncenseByDay(
          basicSettings[section.pokemonKey]
        );
        let name = "";
        if (rawName) {
          // 「ラティオスのおこう」やひらがな入力などの
          // 表記ゆれを吸収して正式な種族名に直す
          name = resolvePokemonIncenseName(rawName);
          if (!name) {
            if (!showError) return false;
            const query = normalizeIncenseSearchText(rawName);
            // 入力途中の文字列に候補がある間は、候補選択で
            // 確定する前提なので即座に弾かない。iOS Safariでは
            // 候補タップより先にblur→changeが入力途中の文字列
            // （「ミュウ」→候補「ミュウツー」等）で発火し、
            // 保存できているのにエラートーストが出ていた。
            // 候補を選ばずに離れた場合だけ、少し遅れて案内する
            const hasSuggestion = query && [
              ...AVAILABLE_POKEMON_INCENSE
            ].some(candidate =>
              normalizeSearchText(candidate).includes(query));
            const showIncenseError = () => {
              if (query === "ミュウ" || query === "ダークライ") {
                showToast(
                  "ミュウ／ダークライのおこうはありません。" +
                  "特別ピックアップで指定してください"
                );
              } else {
                showToast(
                  `「${rawName}」のおこうは存在しません`
                );
              }
            };
            if (hasSuggestion) {
              clearTimeout(pokemonInput._incenseErrorTimer);
              pokemonInput._incenseErrorTimer = setTimeout(() => {
                // 候補選択・追加入力で値が変わっていたら出さない
                if (
                  pokemonInput.value.trim() === rawName &&
                  !resolvePokemonIncenseName(pokemonInput.value)
                ) {
                  pokemonInput.value = current[day];
                  showIncenseError();
                }
              }, 600);
              return false;
            }
            pokemonInput.value = current[day];
            showIncenseError();
            return false;
          }
          const incenseCount = normalizeIncenseByDay(
            basicSettings[section.incenseKey]
          )[day].length;
          if (!current[day] && incenseCount >= 3) {
            if (!showError) return false;
            pokemonInput.value = current[day];
            showToast(
              "おこうは1回のリサーチで3つまでです"
            );
            return false;
          }
          // 入力途中の即時保存では表示を書き換えない
          // （IME変換中の文字列を壊さないため）
          if (showError) pokemonInput.value = name;
        }
        if (current[day] !== name) {
          current[day] = name;
          basicSettings[section.pokemonKey] = current;
          saveBasicSettings();
        }
        // 確定できたら、入力途中で予約したエラー表示と
        // 表示中の古いトーストを消す
        clearTimeout(pokemonInput._incenseErrorTimer);
        if (name) hideToast();
        return true;
      }
      pokemonInput.addEventListener("change", () => {
        commitPokemonIncense(pokemonInput.value, true);
      });
      // 検索付き候補リスト（入力で絞り込み、タップで選択）
      const wrapper = document.createElement("div");
      wrapper.className = "pokemon-incense-wrap";
      const suggestions = document.createElement("div");
      suggestions.className = "pokemon-incense-suggestions";
      suggestions.hidden = true;
      function renderSuggestions() {
        // ボックス追加のポケモン検索と同じ正規化で引く
        // （ひらがな・空白・括弧の揺れ、「〜のおこう」接尾辞）
        const query =
          normalizeIncenseSearchText(pokemonInput.value);
        suggestions.replaceChildren();
        if (!query) {
          suggestions.hidden = true;
          return;
        }
        const matches = [...AVAILABLE_POKEMON_INCENSE]
          .filter(name =>
            normalizeSearchText(name).includes(query))
          .sort((a, b) => {
            const aHead =
              normalizeSearchText(a).startsWith(query);
            const bHead =
              normalizeSearchText(b).startsWith(query);
            return (bHead ? 1 : 0) - (aHead ? 1 : 0);
          })
          .slice(0, 20);
        if (matches.length === 0) {
          suggestions.hidden = true;
          return;
        }
        matches.forEach(name => {
          const item = document.createElement("button");
          item.type = "button";
          item.className = "pokemon-incense-suggestion";
          item.textContent = name;
          // 候補タップ時はclickより先に入力欄のblur→changeが
          // 入力途中の文字列（「ラティ」等）で発火し、
          // 「存在しません」と誤って弾かれることがある。
          // pointerdown/touchstartの時点で確定し、preventDefaultで
          // blur自体を止める。clickはキーボード操作用に残し、
          // 同じ選択の二重発火は時刻で弾く
          const selectSuggestion = event => {
            event.preventDefault();
            const now = Date.now();
            if (
              pokemonInput.dataset.lastSuggestionName === name &&
              now - Number(
                pokemonInput.dataset.lastSuggestionAt || 0
              ) < 700
            ) {
              return;
            }
            pokemonInput.dataset.lastSuggestionName = name;
            pokemonInput.dataset.lastSuggestionAt = String(now);
            pokemonInput.value = name;
            suggestions.hidden = true;
            commitPokemonIncense(name, true);
          };
          item.addEventListener("pointerdown", selectSuggestion);
          item.addEventListener("touchstart", selectSuggestion, {
            passive: false
          });
          item.addEventListener("click", selectSuggestion);
          suggestions.appendChild(item);
        });
        suggestions.hidden = false;
      }
      pokemonInput.addEventListener("input", event => {
        clearTimeout(pokemonInput._incenseErrorTimer);
        renderSuggestions();
        // 名前が最後まで入力できた時点で即保存する。
        // changeが来ない／遅れる環境でも名前だけで通る。
        // IME変換中は確定前の文字列なので保存しない
        if (
          !event.isComposing &&
          resolvePokemonIncenseName(pokemonInput.value)
        ) {
          commitPokemonIncense(pokemonInput.value, false);
        }
      });
      pokemonInput.addEventListener("focus", renderSuggestions);
      pokemonInput.addEventListener("blur", () => {
        // changeが発火しない経路でも、解決できる入力は
        // ここで確定する。解決できない入力はchange側の
        // エラー表示に任せ、候補タップ直前では弾かない
        if (resolvePokemonIncenseName(pokemonInput.value)) {
          commitPokemonIncense(pokemonInput.value, true);
        }
        setTimeout(() => {
          suggestions.hidden = true;
        }, 200);
      });
      wrapper.append(pokemonInput, suggestions);
      row.appendChild(wrapper);
      sectionElement.appendChild(row);
    });
  });
  // 分割睡眠チェックと2回目おこう選択欄の表示を連動させる
  const splitCheckbox =
    document.getElementById("splitSleepEnabled");
  const updateSplitSectionVisibility = () => {
    if (!splitSectionElement) return;
    const enabled = splitCheckbox
      ? splitCheckbox.checked
      : Boolean(sleepSettings.splitSleepEnabled);
    splitSectionElement.hidden = !enabled;
  };
  updateSplitSectionVisibility();
  if (splitCheckbox) {
    splitCheckbox.addEventListener(
      "change",
      updateSplitSectionVisibility
    );
  }
}

function setupRotationCalculation() {
  const button = document.getElementById("runRotationSimulation");
  const status = document.getElementById("rotationStatus");
  const resultArea = document.getElementById("rotationResult");
  const saveButton = document.getElementById(
    "saveRotationResult"
  );
  const averageButton = document.getElementById(
    "runTrialAverage"
  );
  if (!button || !resultArea) return;
  setupBagPopup();
  renderSavedResults();
  setupObjectiveAndIncense();
  let lastTrial = null;
  // 100回平均は自動実行せず、結果表示後にボタンで開始する。
  // 平均計算に必要な条件（候補・戦略・先読み計画・表示中の
  // 1回分）を保持し、新しい計算でリセットする
  let averageContext = null;
  let averageRunning = false;
  let calculationGeneration = 0;

  // 計算中はステータスを目立たせ（スピナー＋強調）、
  // 終了・通常メッセージでは通常表示に戻す
  const setRotationStatus = (message, calculating) => {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("calculating", Boolean(calculating));
  };

  if (averageButton) {
    averageButton.disabled = true;
    averageButton.addEventListener("click", () => {
      if (!averageContext || averageRunning) return;
      const context = averageContext;
      const generation = calculationGeneration;
      averageRunning = true;
      averageButton.disabled = true;
      averageButton.textContent = "100回平均を計算中です…";
      setRotationStatus(
        `計算中です…しばらくお待ちください（100回平均：試行中 1/${100}）`,
        true
      );
      button.disabled = true;
      if (saveButton) saveButton.disabled = true;
      const exportButton = document.getElementById(
        "exportSettingsAndResult"
      );
      if (exportButton) exportButton.disabled = true;
      const TRIAL_AVERAGE_COUNT = 100;
      const trialTotals = {
        totalEnergy: context.result.totalEnergy,
        totalShards: context.result.totalShards,
        cookedMeals: context.result.meals.filter(
          meal => meal.energy > 0
        ).length
      };
      let trialsDone = 1;
      const runAverageTrial = () => {
        // 新しい計算が始まっていたら古い平均計算は破棄する
        if (generation !== calculationGeneration) {
          averageRunning = false;
          if (status) status.classList.remove("calculating");
          return;
        }
        if (trialsDone >= TRIAL_AVERAGE_COUNT) {
          const trialAverage = {
            trials: TRIAL_AVERAGE_COUNT,
            totalEnergy:
              trialTotals.totalEnergy / TRIAL_AVERAGE_COUNT,
            totalShards:
              trialTotals.totalShards / TRIAL_AVERAGE_COUNT,
            cookedMeals:
              trialTotals.cookedMeals / TRIAL_AVERAGE_COUNT
          };
          context.result.trialAverage = trialAverage;
          if (lastTrial) {
            lastTrial.result.trialAverage = trialAverage;
            // 平均計算前に保存済みなら、その保存結果にも
            // 平均を反映する（重複保存を避ける）
            const records = loadSavedResults();
            const saved = records.find(
              record => record.id === lastTrial.id
            );
            if (saved) {
              saved.result.trialAverage = trialAverage;
              if (saveSavedResults(records)) {
                renderSavedResults();
              }
            }
          }
          if (
            window.__lastRotationExport &&
            window.__lastRotationExport.result
          ) {
            window.__lastRotationExport.result.trialAverage = {
              trials: trialAverage.trials,
              totalEnergy: Math.round(trialAverage.totalEnergy),
              totalShards: Math.round(trialAverage.totalShards),
              cookedMeals:
                Math.round(trialAverage.cookedMeals * 10) / 10
            };
          }
          resultArea.innerHTML = renderRotationResultHtml(
            context.result,
            context.meta
          );
          setRotationStatus("100回平均を計算しました。", false);
          averageRunning = false;
          averageContext = null;
          averageButton.textContent =
            "100回平均を計算済み";
          averageButton.disabled = true;
          button.disabled = false;
          if (saveButton) {
            // 未保存なら保存可能に戻す。保存済みの場合は
            // 上で保存結果へ反映済みのため無効のまま
            const alreadySaved = loadSavedResults().some(
              record => lastTrial && record.id === lastTrial.id
            );
            saveButton.disabled = alreadySaved;
          }
          if (exportButton) exportButton.disabled = false;
          return;
        }
        setRotationStatus(
          `計算中です…しばらくお待ちください（100回平均：試行中 ${trialsDone + 1}/${TRIAL_AVERAGE_COUNT}）`,
          true
        );
        setTimeout(() => {
          const trial = simulateRotation(
            context.candidateSelection,
            {
              evaluationMode: "balance",
              ...context.bestStrategy,
              paramPlan: context.paramPlan,
              monteCarlo: true
            }
          );
          trialTotals.totalEnergy += trial.totalEnergy;
          trialTotals.totalShards += trial.totalShards;
          trialTotals.cookedMeals += trial.meals.filter(
            meal => meal.energy > 0
          ).length;
          trialsDone += 1;
          runAverageTrial();
        }, 10);
      };
      runAverageTrial();
    });
  }

  if (saveButton) {
    saveButton.disabled = true;
    saveButton.addEventListener("click", () => {
      if (!lastTrial) return;
      const records = loadSavedResults();
      records.unshift(lastTrial);
      const trimmed = records.length > MAX_SAVED_RESULTS;
      if (!saveSavedResults(records)) {
        if (status) {
          status.textContent =
            "保存に失敗しました（保存容量不足の可能性があります）。" +
            "古い保存結果を削除してください。";
        }
        return;
      }
      renderSavedResults();
      // 同じ試行結果の重複保存を防ぐ（次の計算で再び有効化）
      saveButton.disabled = true;
      const message =
        "この試行結果を保存しました（保存画面で確認できます）。" +
        (trimmed
          ? `上限${MAX_SAVED_RESULTS}件のため古い結果を削除しました。`
          : "");
      if (status) status.textContent = message;
      showToast(message);
    });
  }

  button.addEventListener("click", () => {
    const candidateSelection = pokemonBox.map(
      (_, index) => index
    );
    if (candidateSelection.length < 5) {
      if (status) {
        status.textContent =
          "ボックスにポケモンが5匹以上必要です。";
      }
      return;
    }
    button.disabled = true;
    if (saveButton) saveButton.disabled = true;
    setRotationStatus(
      "計算中です…しばらくお待ちください",
      true
    );
    // 新しい計算では前回の100回平均表示をリセットする
    calculationGeneration += 1;
    averageContext = null;
    if (averageButton) {
      averageButton.disabled = true;
      averageButton.textContent = "100回平均を計算する";
    }
    const previousAverage =
      resultArea.querySelector(".result-average");
    if (previousAverage) previousAverage.remove();
    const startedAt = Date.now();
    const strategies = [
      { bufferMeals: 1, ingredientSlotBase: 3 },
      { bufferMeals: 2, ingredientSlotBase: 3 },
      { bufferMeals: 3, ingredientSlotBase: 3 },
      { bufferMeals: 2, ingredientSlotBase: 2 },
      { bufferMeals: 2, ingredientSlotBase: 4 },
      { bufferMeals: 3, ingredientSlotBase: 4 }
    ];
    const strategyResults = [];

    // 戦略の期待値計算を分割実行して画面を固まらせない
    function runStrategy(index) {
      if (index < strategies.length) {
        setRotationStatus(
          `計算中です…しばらくお待ちください（戦略の評価 ${index + 1}/${strategies.length}）`,
          true
        );
        setTimeout(() => {
          const strategy = strategies[index];
          strategyResults.push({
            strategy,
            result: simulateRotation(candidateSelection, {
              evaluationMode: "balance",
              ...strategy
            })
          });
          runStrategy(index + 1);
        }, 10);
        return;
      }
      setRotationStatus(
        "計算中です…しばらくお待ちください（編成の先読みを実行中）",
        true
      );
      setTimeout(() => {
        const shardObjective =
          basicSettings.weeklyGoal === "dreamShards";
        strategyResults.sort((a, b) =>
          shardObjective
            ? b.result.totalShards - a.result.totalShards
            : b.result.totalEnergy - a.result.totalEnergy
        );
        const greedyExpected = strategyResults[0].result;
        const bestStrategy = strategyResults[0].strategy;
        // 編成の先読み：最良戦略の貪欲法の軌跡を保護状態として
        // 残すため、期待値は貪欲法より悪くならない。
        // 候補は戦略パラメータ違い＋1匹入替で、計算時間の目安
        // （50秒）を超えそうな場合は先読みを打ち切って
        // 保護状態以上の結果を返す（打ち切り後も残りの区間を
        // 進める時間を見て45秒で判定する）
        const expected = simulateRotation(candidateSelection, {
          evaluationMode: "balance",
          ...bestStrategy,
          beamSearch: true,
          beamWidth: 16,
          beamBranch: 5,
          beamSwapBranch: 4,
          beamDeadline: startedAt + 45000
        });
        setRotationStatus(
          "計算中です…しばらくお待ちください（確率試行を実行中）",
          true
        );
        // 先読みで決めた戦略パラメータ計画で確率試行を1回行う。
        // 編成自体は実際の在庫・大成功／失敗の結果に応じて
        // 選び直し、ランダムはおてつだい・スキル発動・
        // 大成功判定などの生産側から始まる
        const result = simulateRotation(candidateSelection, {
          evaluationMode: "balance",
          ...bestStrategy,
          paramPlan: expected.paramPlan,
          monteCarlo: true
        });
        // 100回平均は自動実行しない。結果表示後に
        // 「100回平均を計算する」ボタンで開始する
        const finishRotationResult = () => {
        const elapsedSeconds = (
          (Date.now() - startedAt) / 1000
        ).toFixed(1);
        const event = getSelectedEvent();
        const conditions =
          `イベント：${event ? event.name : "なし"}` +
          `／フィールド：${FIELD_NAMES[fieldSettings.selectedField] || fieldSettings.selectedField}` +
          `／カテゴリ：${COOKING_CATEGORY_LABELS[getEffectiveCookingCategory()] || getEffectiveCookingCategory()}${event && event.fixedCategory ? "（イベント固定）" : ""}` +
          `／鍋容量${basicSettings.potCapacity}` +
          `${basicSettings.goodCampTicket ? "・いいキャンプチケット" : ""}` +
          `／在庫バッファ${bestStrategy.bufferMeals}食分・食材枠${bestStrategy.ingredientSlotBase}・編成先読み（ビーム幅16・1匹入替あり）` +
          `／ポケモン${pokemonBox.length}匹` +
          (sleepSettings.goPlusEnabled
            ? `／ナイトキャップピカチュウなつき度${sleepSettings.goPlusFriendshipLevel ?? 20}`
            : "") +
          `／目的：${basicSettings.weeklyGoal === "dreamShards" ? "ゆめのかけら優先" : "エナジー優先"}` +
          (() => {
            const incenseText = normalizeIncenseByDay(
              basicSettings.incenseByDay
            )
              .map((list, day) =>
                list.length > 0
                  ? `${["月", "火", "水", "木", "金", "土", "日"][day]}:${list.map(key => (INCENSE_TYPES.find(item => item.key === key) || {}).label || key).join("・")}`
                  : null
              )
              .filter(Boolean)
              .join(" ");
            return incenseText
              ? `／おこう ${incenseText}`
              : "";
          })() +
          (() => {
            const gsdText = normalizeGoodSleepDayByDay(
              basicSettings.goodSleepDayByDay
            )
              .map((kind, day) =>
                kind
                  ? `${["月", "火", "水", "木", "金", "土", "日"][day]}:${kind === "full" ? "満月" : "前後"}`
                  : null
              )
              .filter(Boolean)
              .join(" ");
            const pokemonText =
              normalizePokemonIncenseByDay(
                basicSettings.pokemonIncenseByDay
              )
                .map((name, day) =>
                  name
                    ? `${["月", "火", "水", "木", "金", "土", "日"][day]}:${name}`
                    : null
                )
                .filter(Boolean)
                .join(" ");
            const splitText = sleepSettings.splitSleepEnabled
              ? normalizeIncenseByDay(
                  basicSettings.splitIncenseByDay
                )
                  .map((list, day) =>
                    list.length > 0
                      ? `${["月", "火", "水", "木", "金", "土", "日"][day]}:${list.map(key => (INCENSE_TYPES.find(item => item.key === key) || {}).label || key).join("・")}`
                      : null
                  )
                  .filter(Boolean)
                  .join(" ")
              : "";
            const splitPokemonText =
              sleepSettings.splitSleepEnabled
                ? normalizePokemonIncenseByDay(
                    basicSettings.splitPokemonIncenseByDay
                  )
                    .map((name, day) =>
                      name
                        ? `${["月", "火", "水", "木", "金", "土", "日"][day]}:${name}`
                        : null
                    )
                    .filter(Boolean)
                    .join(" ")
                : "";
            const splitPickupText =
              sleepSettings.splitSleepEnabled
                ? normalizeSpecialPickupByDay(
                    basicSettings.splitSpecialPickupByDay
                  )
                    .map((name, day) =>
                      name
                        ? `${["月", "火", "水", "木", "金", "土", "日"][day]}:${name}`
                        : null
                    )
                    .filter(Boolean)
                    .join(" ")
                : "";
            const pickupText = normalizeSpecialPickupByDay(
              basicSettings.specialPickupByDay
            )
              .map((name, day) =>
                name
                  ? `${["月", "火", "水", "木", "金", "土", "日"][day]}:${name}`
                  : null
              )
              .filter(Boolean)
              .join(" ");
            return (
              (gsdText
                ? `／グッドスリープデー ${gsdText}`
                : "") +
              (pickupText
                ? `／特別ピックアップ出現指定 ${pickupText}`
                : "") +
              (pokemonText
                ? `／ポケモンのおこう ${pokemonText}`
                : "") +
              (sleepSettings.splitSleepEnabled
                ? `／分割睡眠あり` +
                  (splitText
                    ? `・2回目おこう ${splitText}`
                    : "") +
                  (splitPokemonText
                    ? `・2回目ポケモンのおこう ${splitPokemonText}`
                    : "") +
                  (splitPickupText
                    ? `・2回目特別ピックアップ出現指定 ${splitPickupText}`
                    : "")
                : "")
            );
          })();
        lastTrial = {
          id: `result-${Date.now()}`,
          savedAt: new Date().toISOString(),
          conditions,
          expectedTotal: Math.round(expected.totalEnergy),
          result: {
            totalEnergy: result.totalEnergy,
            berryEnergy: result.berryEnergy,
            cookingEnergy: result.cookingEnergy,
            skillEnergy: result.skillEnergy,
            objective: result.objective,
            skillShards: result.skillShards,
            researchShards: result.researchShards,
            totalShards: result.totalShards,
            researchExp: result.researchExp,
            researchExpConvertedShards:
              result.researchExpConvertedShards,
            researchByDay: result.researchByDay,
            meals: result.meals,
            schedule: result.schedule,
            energyTimeline: result.energyTimeline,
            shardTimeline: result.shardTimeline,
            skillHistory: result.skillHistory,
            monteCarlo: true,
            period: result.period,
            mealSlots: result.mealSlots,
            skippedMealSlots: result.skippedMealSlots || 0,
            nightCap: result.nightCap,
            diagnostics: result.diagnostics,
            // 100回平均はボタン押下後に追加される（未計算はnull）
            trialAverage: null,
            // 先読みで決めた戦略パラメータ計画と診断
            paramPlan: expected.paramPlan,
            beamDiagnostics: expected.diagnostics.beam
          }
        };
        window.__lastRotationExport = {
          exportedAt: new Date().toISOString(),
          settings: {
            basic: basicSettings,
            sleep: sleepSettings,
            field: fieldSettings,
            cooking: cookingSettings,
            event: eventSettings,
            pokemonCount: pokemonBox.length
          },
          result: {
            // 確率試行1回分の結果
            monteCarlo: true,
            totalEnergy: Math.round(result.totalEnergy),
            berryEnergy: Math.round(result.berryEnergy),
            cookingEnergy: Math.round(result.cookingEnergy),
            skillEnergy: Math.round(result.skillEnergy),
            objective: result.objective,
            skillShards: Math.round(result.skillShards),
            researchShards: Math.round(result.researchShards),
            totalShards: Math.round(result.totalShards),
            researchExp: Math.round(result.researchExp),
            researchExpConvertedShards: Math.round(
              result.researchExpConvertedShards || 0
            ),
            researchByDay: result.researchByDay,
            expectedTotalShards: Math.round(
              expected.totalShards
            ),
            expectedResearchExp: Math.round(
              expected.researchExp
            ),
            // 先読み（ビームサーチ）の期待値計算の結果。
            // 貪欲法のみの期待値も比較用に含める
            expectedTotalEnergy: Math.round(
              expected.totalEnergy
            ),
            greedyExpectedTotalEnergy: Math.round(
              greedyExpected.totalEnergy
            ),
            greedyExpectedTotalShards: Math.round(
              greedyExpected.totalShards
            ),
            beamDiagnostics: expected.diagnostics.beam,
            paramPlan: expected.paramPlan,
            // 100回平均はボタン押下後に追加される（未計算はnull）
            trialAverage: null,
            bestStrategy,
            diagnostics: result.diagnostics,
            nightCap: result.nightCap,
            expectedNightCap: expected.nightCap,
            period: result.period,
            mealSlots: result.mealSlots,
            skippedMealSlots: result.skippedMealSlots || 0,
            energyTimeline: result.energyTimeline,
            shardTimeline: result.shardTimeline,
            skillHistory: result.skillHistory,
            meals: result.meals,
            schedule: result.schedule
          }
        };
        const resultMeta = {
          subTitle:
            `期間合計（${result.period.startDay} ${result.period.startTime}〜${result.period.endDay} ${result.period.endTime}・確率試行1回分・編成先読みあり・基準戦略バッファ${bestStrategy.bufferMeals}食分・食材枠${bestStrategy.ingredientSlotBase}）`,
          note:
            `期待値計算（先読み）では ${formatEnergy(expected.totalEnergy)}` +
            `／かけら ${formatEnergy(expected.totalShards)}個` +
            `／計算時間 ${elapsedSeconds}秒` +
            `（もう一度押すと別の試行結果になります）`
        };
        resultArea.innerHTML = renderRotationResultHtml(
          result,
          resultMeta
        );
        // 100回平均ボタン用に条件を保持する
        averageContext = {
          candidateSelection,
          bestStrategy,
          paramPlan: expected.paramPlan,
          result,
          meta: resultMeta
        };
        if (averageButton) {
          averageButton.disabled = false;
          averageButton.textContent = "100回平均を計算する";
        }
        setRotationStatus("", false);
        button.disabled = false;
        if (saveButton) saveButton.disabled = false;
        };
        finishRotationResult();
      }, 10);
    }
    runStrategy(0);
  });

  const exportButton = document.getElementById(
    "exportSettingsAndResult"
  );
  const exportStatus = document.getElementById("exportStatus");
  if (exportButton) {
    exportButton.addEventListener("click", async () => {
      const data = window.__lastRotationExport || {
        exportedAt: new Date().toISOString(),
        settings: {
          basic: basicSettings,
          sleep: sleepSettings,
          field: fieldSettings,
          cooking: cookingSettings,
          event: eventSettings,
          pokemonCount: pokemonBox.length
        },
        result: null
      };
      const text = JSON.stringify(data, null, 2);
      try {
        await navigator.clipboard.writeText(text);
        if (exportStatus) {
          exportStatus.textContent =
            "クリップボードにコピーしました。Museに貼り付けてください。";
        }
      } catch (error) {
        const blob = new Blob([text], {
          type: "application/json"
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "pokesleep-export.json";
        link.click();
        URL.revokeObjectURL(url);
        if (exportStatus) {
          exportStatus.textContent =
            "JSONファイルをダウンロードしました。Museに送ってください。";
        }
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadPokemonBox();
  loadBasicSettings();
  loadSleepSettings();
  loadFieldSettings();
  loadCookingSettings();
  loadEventSettings();

  setupTapSelectOptions();

  setupCSVImport();
  setupManualRegistration();
  setupBoxControls();
  setupPokemonDetailModal();

  setupTapMode();
  setupBasicSettings();

  setupSleepSettings();
  setupFieldSettings();
  setupCookingSettings();
  setupEventSettings();
  setupBackup();
  maybeCreatePeriodicAutoBackup();

  setupPageNavigation();
  setupTheme();

  setupRotationCalculation();
  renderPokemonList();
  updateHomeStatus();

  console.log("Pokémon Sleep Optimizer 初期化完了");
});