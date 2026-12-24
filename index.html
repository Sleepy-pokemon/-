
<!DOCTYPE html>
<html lang="ja">
<head>
  <!-- 文字コードとスマホ表示の設定 -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#8b5cf6">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="ポケスリ編成">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">

  <!-- ブラウザに表示するタイトル -->
  <title>ポケスリ週間最適編成ツール</title>

  <!-- サイトアイコン -->
  <link rel="icon" href="favicon.ico?v=1" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="icon-32.png?v=1">
  <link rel="apple-touch-icon" sizes="180x180" href="icon-180.png?v=1">
  <link rel="manifest" href="manifest.webmanifest?v=1">

  <!-- CSSを読み込む -->
  <link rel="stylesheet" href="styles.css?v=34">

  <!-- JavaScriptを読み込む -->
  <script src="app.js?v=124" defer></script>
</head>

<body>

  <!-- ヘッダー -->
  <header class="app-header">
    <div class="brand">
      <img class="brand-icon" src="icon-96.png?v=1" alt="" width="42" height="42">
      <div>
        <h1>Pokémon Sleep</h1>
        <p>週間最適編成ツール</p>
      </div>
    </div>

    <!-- テーマ切り替え -->
    <button id="themeToggle" class="icon-button"
      type="button" aria-label="テーマ切り替え">☾</button>
  </header>

  <!-- メインコンテンツ -->
  <main id="app">

    <!-- ホーム画面 -->
    <section class="page active" id="home">
      <div class="welcome">
        <p class="eyebrow">WEEKLY OPTIMIZER</p>
        <h2>今週の最適編成を<br>見つけよう。</h2>
        <p>
          ポケモンと週間スケジュールをもとに、
          最も効率のよいチームを計算します。
        </p>
      </div>

      <div class="card main-card">
        <span class="card-label">WEEKLY CALCULATION</span>
        <h3>週間最適編成</h3>
        <p>
          設定した条件から最適な5匹と
          交代タイミングを探します。
        </p>
        <button class="primary-button" data-page="settings">
          計算条件を設定する
        </button>
      </div>

      <div class="section-heading">
        <h3>メニュー</h3>
      </div>

      <div class="menu-grid">
        <button class="menu-card" data-page="pokemon">
          <span class="menu-icon">🐾</span>
          <strong>ポケモン管理</strong>
          <small>所持ポケモン・候補管理</small>
        </button>

        <button class="menu-card" data-page="settings">
          <span class="menu-icon">⚙️</span>
          <strong>各種設定</strong>
          <small>週間条件・睡眠・料理</small>
        </button>

        <button class="menu-card" data-page="results">
          <span class="menu-icon">📊</span>
          <strong>計算結果</strong>
          <small>最適編成・週間推移</small>
        </button>

        <button class="menu-card" data-page="saved">
          <span class="menu-icon">📁</span>
          <strong>保存データ</strong>
          <small>過去の計算結果</small>
        </button>
      </div>

      <div class="card status-card">
        <h3>現在の状態</h3>
        <p id="homePokemonStatus">ポケモンデータ：確認中</p>
        <p>計算結果：まだありません</p>
      </div>
    </section>

    <!-- 設定メニュー画面 -->
    <section class="page" id="settings">
      <div class="page-heading">
        <p class="eyebrow">SETTINGS</p>
        <h2>各種設定</h2>
        <p>週間シミュレーションの条件を設定します。</p>
      </div>

      <div class="card">
        <h3>基本設定</h3>
        <p>鍋容量・リサーチランク・計算期間など</p>
        <button class="primary-button" type="button"
          data-page="basicSettings">
          基本設定を開く
        </button>
      </div>

      <div class="card">
        <h3>睡眠・スケジュール</h3>
        <p>睡眠時間・分割睡眠・GO Plus+など</p>
        <button class="primary-button" type="button"
          data-page="sleepSettings">
          睡眠スケジュールを開く
        </button>
      </div>

      <div class="card">
        <h3>フィールド・イベント</h3>
        <p>フィールド・きのみ・イベント</p>
        <button class="primary-button" type="button"
          data-page="fieldEventSettings">
          フィールド・イベント設定を開く
        </button>
      </div>

      <!-- 料理・食材設定への移動 -->
      <div class="card">
        <h3>料理・食材</h3>
        <p>料理カテゴリ・レシピ候補・食材在庫など</p>
        <button class="primary-button" type="button"
          data-page="cookingSettings">
          料理・食材設定を開く
        </button>
      </div>
    </section>

    <!-- 基本設定画面 -->
    <section class="page" id="basicSettings">

      <div class="page-heading">
        <p class="eyebrow">BASIC SETTINGS</p>
        <h2>基本設定</h2>
        <p>週間シミュレーションの基本条件を設定します。</p>
      </div>

      <button type="button" class="secondary-button"
        data-page="settings">
        ← 設定メニューに戻る
      </button>

      <form id="basicSettingsForm">

        <!-- 鍋容量 -->
        <div class="card">
          <h3>鍋容量</h3>
          <p>現在使用できる鍋容量を入力してください。</p>

          <label for="potCapacity">現在の鍋容量</label>
          <input id="potCapacity" name="potCapacity"
            type="number" min="1" step="1" placeholder="例：57">

          <small>鍋拡張効果や料理時の補正は計算時に考慮します。</small>
        </div>

        <!-- リサーチランク -->
        <div class="card">
          <h3>リサーチランク</h3>
          <p>現在のリサーチランクを入力してください。</p>

          <label for="researchRank">現在のランク</label>
          <input id="researchRank" name="researchRank"
            type="number" min="1" step="1" placeholder="例：60">

          <small>リサーチEXPや最大ランク到達時の報酬も計算に考慮します。</small>
        </div>

        <!-- タップ頻度 -->
        <div class="card">
          <h3>曜日別タップ頻度</h3>
          <p>
            タップ間隔を一括設定するか、曜日ごとに個別設定するか選択できます。
          </p>

          <div class="tap-mode-options">
            <label>
              <input type="radio" id="tapModeAll"
                name="tapMode" value="all" checked>
              一括設定
            </label>

            <label>
              <input type="radio" id="tapModeIndividual"
                name="tapMode" value="individual">
              個別設定
            </label>
          </div>

          <div id="tapAllSettings">
            <label for="tapAll">全曜日共通のタップ間隔</label>
            <select id="tapAll" name="tapAll"></select>
            <small>
              選択した間隔が月曜日から日曜日まで共通して適用されます。
            </small>
          </div>

          <div id="tapIndividualSettings" hidden>
            <label for="tapMonday">月曜日</label>
            <select id="tapMonday" name="tapMonday"></select>

            <label for="tapTuesday">火曜日</label>
            <select id="tapTuesday" name="tapTuesday"></select>

            <label for="tapWednesday">水曜日</label>
            <select id="tapWednesday" name="tapWednesday"></select>

            <label for="tapThursday">木曜日</label>
            <select id="tapThursday" name="tapThursday"></select>

            <label for="tapFriday">金曜日</label>
            <select id="tapFriday" name="tapFriday"></select>

            <label for="tapSaturday">土曜日</label>
            <select id="tapSaturday" name="tapSaturday"></select>

            <label for="tapSunday">日曜日</label>
            <select id="tapSunday" name="tapSunday"></select>
          </div>

          <small>
            最短は毎分（1分）です。30分以降は30分刻みで24時間まで選択できます。
          </small>

          <small>
            この設定は、所持数確認・きのみや食材の回収・
            メインスキル回収・編成変更判定に共通して適用します。
          </small>
        </div>

        <!-- いいキャンプチケット -->
        <div class="card">
          <h3>いいキャンプチケット</h3>
          <p>
            使用中はおてつだいスピードと最大所持数が1.2倍、
            鍋容量が1.5倍になります。
          </p>

          <label class="checkbox-label">
            <input id="goodCampTicket" type="checkbox">
            いいキャンプチケットを使用する
          </label>
        </div>

        <!-- げんき設定 -->
        <div class="card">
          <h3>げんき設定（単体評価）</h3>
          <p>
            ボックスの単体評価で使うげんきの前提です。
            げんきは10分で1減少し、起床時に睡眠スコア分回復します。
            料理（10時・14時・20時想定）でも少し回復します。
          </p>

          <label class="checkbox-label">
            <input id="genkiAlwaysFull" type="checkbox">
            常にげんき100として計算する
          </label>

          <label for="genkiSleepScore">睡眠スコア</label>
          <input id="genkiSleepScore" type="number"
            min="0" max="100" step="1"
            placeholder="空欄なら睡眠設定から自動">
          <small>
            空欄の場合は、睡眠設定の平均睡眠時間から計算します。
          </small>

          <label for="genkiHealerCount">
            他のポケモンのげんきオール発動回数（回/日）
          </label>
          <input id="genkiHealerCount" type="number"
            min="0" step="1" value="0">

          <label for="genkiHealerAmount">
            げんきオール1回あたりの回復量
          </label>
          <input id="genkiHealerAmount" type="number"
            min="0" step="1" value="0">
          <small>
            評価対象のポケモン自身がヒーラーの場合は、
            そのポケモンのスキル発動回数から自動で加算します。
          </small>

          <label class="checkbox-label">
            <input id="genkiCookingRecovery" type="checkbox" checked>
            料理によるげんき回復を考慮する
          </label>
        </div>

        <!-- プレイスタイル -->
        <div class="card">
          <h3>プレイスタイル</h3>
          <p>週間シミュレーションのプレイ方針を選択します。</p>

          <label for="playStyle">プレイスタイル</label>
          <select id="playStyle" name="playStyle">
            <option value="maximum" selected>最高効率</option>
            <option value="relaxed">緩め</option>
          </select>
        </div>

        <!-- 週間目標 -->
        <div class="card">
          <h3>週間目標</h3>
          <p>何を優先して編成を最適化するか選択します。</p>

          <label for="weeklyGoal">優先する目標</label>
          <select id="weeklyGoal" name="weeklyGoal">
            <option value="energy" selected>エナジー優先</option>
            <option value="dreamShards">ゆめのかけら優先</option>
          </select>
        </div>

        <!-- 計算開始日時 -->
        <div class="card">
          <h3>計算開始日時</h3>
          <p>シミュレーションを開始する曜日と時刻を設定します。</p>

          <label for="startDay">開始曜日</label>
          <select id="startDay" name="startDay">
            <option value="1" selected>月曜日</option>
            <option value="2">火曜日</option>
            <option value="3">水曜日</option>
            <option value="4">木曜日</option>
            <option value="5">金曜日</option>
            <option value="6">土曜日</option>
            <option value="0">日曜日</option>
          </select>

          <label for="startTime">開始時刻</label>
          <input id="startTime" name="startTime"
            type="time" value="04:00" required>

          <label for="startEnergy">開始時エナジー</label>
          <input id="startEnergy" name="startEnergy"
            type="number" min="0" step="1" value="0" required>
        </div>

        <!-- 計算終了日時 -->
        <div class="card">
          <h3>計算終了日時</h3>
          <p>シミュレーションを終了する曜日と時刻を設定します。</p>

          <label for="endDay">終了曜日</label>
          <select id="endDay" name="endDay">
            <option value="1" selected>月曜日</option>
            <option value="2">火曜日</option>
            <option value="3">水曜日</option>
            <option value="4">木曜日</option>
            <option value="5">金曜日</option>
            <option value="6">土曜日</option>
            <option value="0">日曜日</option>
          </select>

          <label for="endTime">終了時刻</label>
          <input id="endTime" name="endTime"
            type="time" value="03:00" required>

          <small>初期設定は翌週月曜日の3:00です。開始・終了を変更すると、その期間の編成・食事・睡眠リサーチだけを計算し、開始時エナジーを累計に加算します（最大1週間）。</small>
        </div>

        <!-- 保存ボタン -->
        <div class="card">
          <button class="primary-button" type="submit">
            基本設定を保存する
          </button>
          <p id="basicSettingsStatus" aria-live="polite">
            設定を入力してください。
          </p>
        </div>

      </form>
    </section>

    <!-- 睡眠スケジュール設定画面 -->
    <section class="page" id="sleepSettings">

      <div class="page-heading">
        <p class="eyebrow">SLEEP SCHEDULE</p>
        <h2>睡眠スケジュール</h2>
        <p>
          就寝時刻と起床時刻を設定します。
          睡眠時間は自動計算されます。
        </p>
      </div>

      <button type="button" class="secondary-button"
        data-page="settings">
        ← 設定メニューに戻る
      </button>

      <form id="sleepSettingsForm">

        <!-- スケジュール方式 -->
        <div class="card">
          <h3>スケジュール方式</h3>
          <p>
            毎日同じ時刻にするか、曜日ごとに設定するか選択できます。
          </p>

          <div class="tap-mode-options">
            <label>
              <input type="radio" id="sleepModeAll"
                name="sleepMode" value="all" checked>
              一括設定
            </label>

            <label>
              <input type="radio" id="sleepModeIndividual"
                name="sleepMode" value="individual">
              曜日別設定
            </label>
          </div>
        </div>

        <!-- 一括設定 -->
        <div class="card" id="sleepAllSettings">
          <h3>毎日の睡眠時間</h3>

          <label for="sleepAllBedtime">就寝時刻</label>
          <input type="time" id="sleepAllBedtime"
            name="sleepAllBedtime" value="23:00" required>

          <label for="sleepAllWakeTime">起床時刻</label>
          <input type="time" id="sleepAllWakeTime"
            name="sleepAllWakeTime" value="07:30" required>

          <p class="sleep-duration">
            睡眠時間：
            <strong id="sleepAllDuration">8時間30分</strong>
          </p>

          <small>
            起床時刻が就寝時刻より早い場合は、翌日の時刻として計算します。
          </small>
        </div>

        <!-- 曜日別設定 -->
        <div class="card" id="sleepIndividualSettings" hidden>
          <h3>曜日別の睡眠時間</h3>
          <p>
            各曜日の夜に寝て、翌朝に起きる設定です。
          </p>

          <!-- JavaScriptで曜日ごとの入力欄を作成 -->
          <div id="sleepWeekdaySettings"></div>
        </div>

        <!-- Pokémon GO Plus+ -->
        <div class="card">
          <h3>Pokémon GO Plus+</h3>
          <p>
            睡眠計測に使用する機器を設定します。
          </p>

          <label class="checkbox-label" for="goPlusEnabled">
            <input type="checkbox" id="goPlusEnabled"
              name="goPlusEnabled">
            Pokémon GO Plus+を使用する
          </label>

          <div id="goPlusSettings" hidden>
            <label for="goPlusMeasureStartTime">
              1回目の計測開始時刻（一括設定・変更すると全曜日に反映）
            </label>
            <input type="time" id="goPlusMeasureStartTime"
              name="goPlusMeasureStartTime" value="23:00">

            <label for="goPlusMeasureEndTime">
              1回目の計測終了時刻（一括設定・変更すると全曜日に反映）
            </label>
            <input type="time" id="goPlusMeasureEndTime"
              name="goPlusMeasureEndTime" value="07:30">

            <p>
              曜日別の1回目の計測開始〜終了時刻
              （その曜日の夜に開始し、翌朝に終了）
            </p>
            <div id="goPlusMeasureStartByDay"></div>

            <label for="goPlusFriendshipLevel">
              ナイトキャップピカチュウのなつき度（0で反映なし）
            </label>
            <input type="number" id="goPlusFriendshipLevel"
              name="goPlusFriendshipLevel" min="0" max="20" step="1"
              value="20">

            <p class="sleep-duration">
              計測時間：
              <strong id="goPlusMeasureDuration">8時間30分</strong>
              （睡眠スコア
              <strong id="goPlusMeasureScore">100</strong>）
            </p>
          </div>

          <div class="go-plus-note">
            <small>
              睡眠スコアとげんき回復は、計測開始〜終了の時間で計算します。
              タップできない時間は、上で設定した毎日の睡眠時間
              （実際の睡眠時間）を参照します。
            </small>
          </div>
        </div>

        <!-- 分割睡眠 -->
        <div class="card">
          <h3>分割睡眠</h3>
          <p>
            1日の睡眠を2回に分ける場合に設定します。
          </p>

          <label class="checkbox-label" for="splitSleepEnabled">
            <input type="checkbox" id="splitSleepEnabled"
              name="splitSleepEnabled">
            分割睡眠を使用する
          </label>

          <div id="splitSleepSettings" hidden>
            <p>
              2回目の睡眠時間を設定します。
              1回目と2回目の睡眠時間は別々に計算します。
            </p>

            <label for="splitSleepBedtime">
              2回目の就寝時刻（一括設定・変更すると全曜日に反映）
            </label>
            <input type="time" id="splitSleepBedtime"
              name="splitSleepBedtime" value="14:00">

            <label for="splitSleepWakeTime">
              2回目の起床時刻（一括設定・変更すると全曜日に反映）
            </label>
            <input type="time" id="splitSleepWakeTime"
              name="splitSleepWakeTime" value="15:30">

            <p>曜日別の2回目（その曜日の昼間・就寝〜起床）</p>
            <div id="splitSleepByDay"></div>

            <p class="sleep-duration">
              2回目の睡眠時間：
              <strong id="splitSleepDuration">1時間30分</strong>
            </p>
          </div>
        </div>

        <!-- 睡眠設定の説明 -->
        <div class="card">
          <h3>睡眠計算について</h3>
          <p>
            設定した睡眠時間は、週間シミュレーションで使用します。
          </p>
          <ul>
            <li>睡眠スコア</li>
            <li>睡眠による元気回復</li>
            <li>夢のかけらの獲得量</li>
            <li>睡眠中のポケモンの状態</li>
          </ul>
          <small>
            各項目の計算処理は、次のJavaScript実装で追加します。
          </small>
        </div>

        <!-- 保存ボタン -->
        <div class="card">
          <button class="primary-button" type="submit">
            睡眠スケジュールを保存する
          </button>

          <p id="sleepSettingsStatus" aria-live="polite">
            睡眠スケジュールを設定してください。
          </p>
        </div>

      </form>
    </section>

    <!-- フィールド・イベント設定画面 -->
    <section class="page" id="fieldEventSettings">

      <div class="page-heading">
        <p class="eyebrow">FIELD & EVENT</p>
        <h2>フィールド・イベント設定</h2>
        <p>
          計算に使用するフィールドやきのみ、
          イベントのボーナスを設定します。
        </p>
      </div>

      <button type="button" class="secondary-button"
        data-page="settings">
        ← 設定メニューに戻る
      </button>

      <!-- フィールド選択 -->
      <div class="card">
        <h3>フィールド選択</h3>
        <p>計算するフィールドを選択してください。</p>

        <label for="fieldSelect">フィールド</label>
        <select id="fieldSelect" name="fieldSelect">
          <option value="greengrass">ワカクサ本島</option>
          <option value="cyan">シアンの砂浜</option>
          <option value="taupe">トープ洞窟</option>
          <option value="snowdrop">ウノハナ雪原</option>
          <option value="lapis">ラピスラズリ湖畔</option>
          <option value="oldGold">ゴールド旧発電所</option>
          <option value="amber">アンバー渓谷</option>
          <option value="greengrassEX">ワカクサ本島 EX</option>
          <option value="cyanEX">シアンの砂浜 EX</option>
        </select>

        <p id="fieldDescription" class="field-description">
          選択したフィールドに応じて設定項目が切り替わります。
        </p>
      </div>

      <!-- 通常フィールドのきのみ設定 -->
      <div class="card" id="normalFieldBerrySettings">
        <h3>きのみ設定</h3>

        <div id="fixedBerryDisplay" hidden>
          <p>
            このフィールドのきのみは固定です。
            自動的に設定されます。
          </p>
          <div id="fixedBerryList"></div>
        </div>

        <div id="greengrassBerrySettings" hidden>
          <p>
            ワカクサ本島では、18種類のきのみから
            3種類を選択できます。
          </p>

          <!-- ワカクサ本島のきのみ設定方式 -->
          <div class="field-setting-group">
            <h4>きのみの一致条件</h4>
            <p>
              個別にきのみを選択するか、
              18種類すべてを一致・不一致の対象にするか選択できます。
            </p>

            <label for="greengrassBerryMode">設定方法</label>
            <select id="greengrassBerryMode">
              <option value="individual">個別にきのみを選択</option>
              <option value="allMatch">全て一致</option>
              <option value="allMismatch">全て不一致</option>
            </select>
          </div>

          <!-- 個別きのみ選択欄 -->
          <div id="greengrassBerrySelectionSettings">
            <div id="greengrassBerryPositions"></div>

            <small>
              選択した順番で左から表示されます。
              変更するときは、変更したい位置のきのみを選び直してください。
            </small>
          </div>
        </div>
      </div>

      <!-- EXフィールド設定 -->
      <div class="card" id="exFieldSettings" hidden>
        <h3>EXフィールド設定</h3>

        <p>
          EXフィールドでは、メインきのみ1種類と
          サブきのみ2種類を設定します。
        </p>

        <!-- EXきのみ一致条件 -->
        <div class="field-setting-group">
          <h4>きのみの一致条件</h4>
          <p>
            個別にきのみを選択するか、
            18種類すべてを一致・不一致の対象にするか選択できます。
          </p>

          <label for="exBerryMode">設定方法</label>
          <select id="exBerryMode">
            <option value="individual">個別にきのみを選択</option>
            <option value="allMatch">全て一致</option>
            <option value="allMismatch">全て不一致</option>
          </select>
        </div>

        <!-- 個別きのみ選択欄 -->
        <div id="exBerrySelectionSettings">
          <div id="exBerryPositions"></div>

          <small>
            最初に選択したきのみがメイン、
            2番目と3番目がサブきのみになります。
            同じきのみは重複して選択できません。
          </small>
        </div>

        <!-- EX効果 -->
        <div class="field-setting-group">
          <h4>EXボーナス</h4>
          <p>その週に適用するEXフィールドの効果を選択します。</p>

          <label for="exBonusSelect">EX効果</label>
          <select id="exBonusSelect">
            <option value="berry">きのみ効果</option>
            <option value="ingredient">食材効果</option>
            <option value="skill">メインスキル効果</option>
          </select>
        </div>
      </div>

      <!-- フィールドボーナス -->
      <div class="card">
        <h3>フィールドボーナス</h3>
        <p>
          選択したフィールドのフィールドボーナスを入力してください。
        </p>

        <label for="fieldBonus">フィールドボーナス（％）</label>
        <input id="fieldBonus" name="fieldBonus"
          type="number" min="0" max="95" step="1" value="0">

        <small>
          0～95％の範囲で設定できます。
          フィールドごとに個別保存されます。
        </small>
      </div>

      <!-- イベント設定 -->
      <div class="card">
        <h3>イベント設定</h3>
        <p>
          計算期間中に適用するイベントを1つ選択できます。
          公式イベントは開催の新しい順（いちばん上が最新）に
          プリセットとして登録されています。
        </p>

        <label for="eventSelect">適用するイベント</label>
        <select id="eventSelect">
          <option value="none">イベントなし</option>
        </select>

        <p id="eventDescription">
          イベントを選択すると、設定されているボーナスが適用されます。
        </p>

        <small>
          イベントは計算期間中、全期間にわたって適用されます。
          日付による自動切り替えは行いません。
        </small>

        <!-- カスタムイベント管理 -->
        <div class="event-setting-group">
          <h4>カスタムイベント</h4>
          <p>
            登録されていないイベントを自分で作成できます。
            ボーナス内容も自由に設定できます。
          </p>

          <button type="button" class="secondary-button"
            id="customEventCreate">
            カスタムイベントを新規登録
          </button>

          <!-- カスタムイベント編集画面 -->
          <div id="customEventEditor" hidden>

            <h4>イベント情報</h4>

            <label for="customEventName">イベント名</label>
            <input type="text" id="customEventName"
              placeholder="イベント名を入力">

            <!-- 対象ポケモン・対象条件 -->
            <div class="event-setting-group">
              <h4>対象ポケモン・対象条件</h4>

              <label for="eventTargetType">対象条件</label>
              <select id="eventTargetType">
                <option value="all">すべて</option>
                <option value="type">タイプ</option>
                <option value="specialty">とくいなもの</option>
              </select>

              <div id="eventTargetDetail" hidden>
                <label for="eventTargetValue">対象のタイプ・とくいなもの</label>
                <select id="eventTargetValue">
                  <option value="">選択してください</option>
                </select>
              </div>
            </div>

            <!-- 対象ポケモンへのボーナス -->
            <div class="event-setting-group">
              <h4>対象に対するボーナス</h4>

              <label for="eventTargetBerry">きのみ</label>
              <select id="eventTargetBerry">
                <option value="0">なし</option>
                <option value="1">+1</option>
              </select>

              <label for="eventTargetIngredient">食材</label>
              <select id="eventTargetIngredient">
                <option value="0">なし</option>
                <option value="1">+1</option>
              </select>

              <label for="eventTargetSkillChance">スキル確率</label>
              <select id="eventTargetSkillChance">
                <option value="1">×1</option>
                <option value="1.25">×1.25</option>
                <option value="1.5">×1.5</option>
              </select>

              <label for="eventTargetSkillLevel">スキルレベル</label>
              <select id="eventTargetSkillLevel">
                <option value="0">なし</option>
                <option value="1">+1</option>
                <option value="2">+2</option>
                <option value="3">+3</option>
                <option value="5">+5</option>
              </select>

              <label for="eventTargetInventory">最大所持数</label>
              <select id="eventTargetInventory">
                <option value="0">なし</option>
                <option value="8">+8</option>
                <option value="10">+10</option>
                <option value="15">+15</option>
                <option value="1.5">×1.5</option>
              </select>
            </div>

            <!-- イベント全体のボーナス -->
            <div class="event-setting-group">
              <h4>イベント全体のボーナス</h4>

              <label for="eventAllInventory">最大所持数</label>
              <select id="eventAllInventory">
                <option value="0">なし</option>
                <option value="8">+8</option>
                <option value="15">+15</option>
              </select>

              <label for="eventDreamShards">メインスキルのゆめのかけら量</label>
              <select id="eventDreamShards">
                <option value="1">なし</option>
                <option value="1.5">×1.5</option>
                <option value="2">×2</option>
              </select>

              <label for="eventIngredientGet">食材ゲットS</label>
              <select id="eventIngredientGet">
                <option value="1">なし</option>
                <option value="1.5">×1.5</option>
              </select>

              <label for="eventIngredientSelect">食材セレクトS</label>
              <select id="eventIngredientSelect">
                <option value="1">なし</option>
                <option value="1.5">×1.5</option>
              </select>

              <label for="eventSkillIngredient">メインスキルの食材量</label>
              <select id="eventSkillIngredient">
                <option value="1">なし</option>
                <option value="1.25">×1.25</option>
              </select>

              <label for="eventBerryBurst">きのみバースト</label>
              <select id="eventBerryBurst">
                <option value="1">なし</option>
                <option value="1.4">×1.4</option>
              </select>

              <label for="eventCooking">料理</label>
              <select id="eventCooking">
                <option value="1">なし</option>
                <option value="1.1">×1.1</option>
                <option value="1.25">×1.25</option>
                <option value="1.5">×1.5</option>
              </select>

              <label for="eventCookingEnergy">料理で回復するげんき</label>
              <select id="eventCookingEnergy">
                <option value="0">なし</option>
                <option value="5">+5</option>
              </select>

              <label for="eventPotCapacity">鍋容量</label>
              <select id="eventPotCapacity">
                <option value="1">なし</option>
                <option value="1.6">×1.6</option>
                <option value="2">×2</option>
              </select>
            </div>

            <!-- 好物きのみ・料理カテゴリの固定 -->
            <div class="event-setting-group">
              <h4>好物きのみ・料理カテゴリの固定</h4>

              <label for="eventFixedBerry">好物きのみ固定（メイン）</label>
              <select id="eventFixedBerry">
                <option value="">なし</option>
              </select>

              <label for="eventFixedCategory">料理カテゴリ固定</label>
              <select id="eventFixedCategory">
                <option value="">なし</option>
                <option value="curry">カレー・シチュー</option>
                <option value="salad">サラダ</option>
                <option value="dessert">デザート・ドリンク</option>
                <option value="any">なんでも</option>
              </select>
            </div>

            <!-- 保存・キャンセル -->
            <div class="custom-event-actions">
              <button type="button" class="primary-button"
                id="customEventSave">
                イベントを保存する
              </button>

              <button type="button" class="secondary-button"
                id="customEventCancel">
                キャンセル
              </button>
            </div>
          </div>

          <!-- 登録済みカスタムイベント一覧 -->
          <div id="customEventList">
            <p class="note">カスタムイベントはまだ登録されていません。</p>
          </div>
        </div>
      </div>

      <!-- 保存状態 -->
      <div class="card">
        <h3>設定の保存</h3>
        <p>
          フィールド・イベント設定は変更時に自動保存します。
        </p>
        <p id="fieldEventSettingsStatus" aria-live="polite">
          設定を読み込んでいます。
        </p>
      </div>

    </section>

    <!-- 料理・食材設定画面 -->
    <section class="page" id="cookingSettings">

      <div class="page-heading">
        <p class="eyebrow">COOKING & INGREDIENTS</p>
        <h2>料理・食材設定</h2>
        <p>
          料理カテゴリ・レシピ候補・食材在庫を設定します。
        </p>
      </div>

      <button type="button" class="secondary-button"
        data-page="settings">
        ← 設定メニューに戻る
      </button>

      <!-- 料理カテゴリ -->
      <div class="card">
        <h3>料理カテゴリ</h3>
        <p>
          週間シミュレーションで使用する料理カテゴリを選択します。
        </p>

        <label for="cookingCategory">料理カテゴリ</label>
        <select id="cookingCategory" name="cookingCategory">
          <option value="curry">カレー・シチュー</option>
          <option value="salad">サラダ</option>
          <option value="dessert">デザート・ドリンク</option>
          <option value="any">なんでも</option>
        </select>

        <small>
          「なんでも」を選択すると、3カテゴリすべてに登録した
          レシピ候補を対象にします。
        </small>
      </div>

      <!-- 食事時間 -->
      <div class="card">
        <h3>食事時間</h3>
        <p>
          ご飯をあげる時間を入力してください。
          週間シミュレーションの料理と編成変更のタイミングに使用します。
        </p>

        <label for="mealTimeBreakfast">
          朝食（一括設定・変更すると全曜日に反映）
        </label>
        <input id="mealTimeBreakfast" type="time" value="08:00">

        <label for="mealTimeLunch">
          昼食（一括設定・変更すると全曜日に反映）
        </label>
        <input id="mealTimeLunch" type="time" value="13:00">

        <label for="mealTimeDinner">
          夕食（一括設定・変更すると全曜日に反映）
        </label>
        <input id="mealTimeDinner" type="time" value="19:00">

        <p>曜日別の食事時間（朝・昼・夜）</p>
        <div id="mealTimesByDay"></div>

        <label for="initialPotExpansion">
          開始時点の鍋拡張数（空欄なら月曜朝分まで拡張済み）
        </label>
        <input id="initialPotExpansion" type="number" min="0" step="1">

        <label for="initialTastyChance">
          開始時点の料理チャンスストック（%）
        </label>
        <input id="initialTastyChance" type="number" min="0" max="70" step="1" value="70">
      </div>

      <!-- レシピ候補 -->
      <div class="card">
        <h3>レシピ候補</h3>
        <p>
          各カテゴリに最大10種類ずつ登録できます。
          レシピ名とレシピレベルを設定してください。
        </p>

        <!-- カレー・シチュー -->
        <div class="cooking-recipe-group">
          <h4>カレー・シチュー</h4>
          <p>最大10件まで登録できます。</p>
          <div id="cookingCurryRecipeList"></div>
        </div>

        <!-- サラダ -->
        <div class="cooking-recipe-group">
          <h4>サラダ</h4>
          <p>最大10件まで登録できます。</p>
          <div id="cookingSaladRecipeList"></div>
        </div>

        <!-- デザート・ドリンク -->
        <div class="cooking-recipe-group">
          <h4>デザート・ドリンク</h4>
          <p>最大10件まで登録できます。</p>
          <div id="cookingDessertRecipeList"></div>
        </div>

        <small>
          レシピ名の選択欄はJavaScriptで生成します。
          登録したレシピ候補は自動保存されます。
        </small>
      </div>

      <!-- 食材在庫 -->
      <div class="card">
        <h3>食材在庫</h3>
        <p>
          現在所持している食材の数を入力してください。
          入力した数は料理シミュレーションで使用します。
        </p>

        <!-- スクリーンショットから食材在庫を読み取る -->
        <div class="bag-ocr">
          <label for="ingredientBagScreenshot">
            バッグ画面のスクリーンショットから読み取る
            （複数枚可）
          </label>
          <input id="ingredientBagScreenshot"
            name="ingredientBagScreenshot"
            type="file" accept="image/*" multiple>
          <label class="bag-ocr-zero">
            <input id="ingredientBagScreenshotZeroMissing"
              type="checkbox">
            読み取れなかった食材を0にする
            （未チェックの場合は今の値を保持）
          </label>
          <button type="button" class="secondary-button"
            id="ingredientBagScreenshotRead">
            スクリーンショットを読み取る
          </button>
          <p id="ingredientBagScreenshotStatus" aria-live="polite">
            ゲーム内の「バッグ - 食材」画面の
            スクリーンショットを選んでください。
            スクロールで分かれる場合は複数枚まとめて選べます。
          </p>
          <small>
            読み取りはブラウザ内で行い、画像を外部へ送信しません。
            初回のみ、読み取り用ライブラリと言語データを
            CDNからダウンロードするためネット接続が必要です。
            読み取り後は下の入力欄で手入力の変更もできます。
          </small>
        </div>

        <div id="ingredientInventoryList">

          <!-- とくせんリンゴ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_apple">
              とくせんリンゴ
              <small>基礎エナジー：90</small>
            </label>
            <input id="ingredientStock_apple"
              name="ingredientStock_apple"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- モーモーミルク -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_milk">
              モーモーミルク
              <small>基礎エナジー：98</small>
            </label>
            <input id="ingredientStock_milk"
              name="ingredientStock_milk"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- ワカクサ大豆 -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_soybeans">
              ワカクサ大豆
              <small>基礎エナジー：100</small>
            </label>
            <input id="ingredientStock_soybeans"
              name="ingredientStock_soybeans"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- あまいミツ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_honey">
              あまいミツ
              <small>基礎エナジー：101</small>
            </label>
            <input id="ingredientStock_honey"
              name="ingredientStock_honey"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- マメミート -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_beanSausage">
              マメミート
              <small>基礎エナジー：103</small>
            </label>
            <input id="ingredientStock_beanSausage"
              name="ingredientStock_beanSausage"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- あったかジンジャー -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_ginger">
              あったかジンジャー
              <small>基礎エナジー：109</small>
            </label>
            <input id="ingredientStock_ginger"
              name="ingredientStock_ginger"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- あんみんトマト -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_tomato">
              あんみんトマト
              <small>基礎エナジー：110</small>
            </label>
            <input id="ingredientStock_tomato"
              name="ingredientStock_tomato"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- ひとくちナッツ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_nut">
              ひとくちナッツ
              <small>基礎エナジー：112</small>
            </label>
            <input id="ingredientStock_nut"
              name="ingredientStock_nut"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- とくせんエッグ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_egg">
              とくせんエッグ
              <small>基礎エナジー：115</small>
            </label>
            <input id="ingredientStock_egg"
              name="ingredientStock_egg"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- ピュアなオイル -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_oil">
              ピュアなオイル
              <small>基礎エナジー：121</small>
            </label>
            <input id="ingredientStock_oil"
              name="ingredientStock_oil"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- ほっこりポテト -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_potato">
              ほっこりポテト
              <small>基礎エナジー：124</small>
            </label>
            <input id="ingredientStock_potato"
              name="ingredientStock_potato"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- げきからハーブ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_herb">
              げきからハーブ
              <small>基礎エナジー：130</small>
            </label>
            <input id="ingredientStock_herb"
              name="ingredientStock_herb"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- ワカクサコーン -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_corn">
              ワカクサコーン
              <small>基礎エナジー：140</small>
            </label>
            <input id="ingredientStock_corn"
              name="ingredientStock_corn"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- リラックスカカオ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_cacao">
              リラックスカカオ
              <small>基礎エナジー：151</small>
            </label>
            <input id="ingredientStock_cacao"
              name="ingredientStock_cacao"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- めざましコーヒー -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_coffee">
              めざましコーヒー
              <small>基礎エナジー：153</small>
            </label>
            <input id="ingredientStock_coffee"
              name="ingredientStock_coffee"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- つやつやアボカド -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_avocado">
              つやつやアボカド
              <small>基礎エナジー：162</small>
            </label>
            <input id="ingredientStock_avocado"
              name="ingredientStock_avocado"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- あじわいキノコ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_mushroom">
              あじわいキノコ
              <small>基礎エナジー：167</small>
            </label>
            <input id="ingredientStock_mushroom"
              name="ingredientStock_mushroom"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- ふといながねぎ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_leek">
              ふといながねぎ
              <small>基礎エナジー：185</small>
            </label>
            <input id="ingredientStock_leek"
              name="ingredientStock_leek"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- ずっしりカボチャ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_pumpkin">
              ずっしりカボチャ
              <small>基礎エナジー：250</small>
            </label>
            <input id="ingredientStock_pumpkin"
              name="ingredientStock_pumpkin"
              type="number" min="0" step="1" value="0">
          </div>

          <!-- おいしいシッポ -->
          <div class="ingredient-stock-row">
            <label for="ingredientStock_tail">
              おいしいシッポ
              <small>基礎エナジー：342</small>
            </label>
            <input id="ingredientStock_tail"
              name="ingredientStock_tail"
              type="number" min="0" step="1" value="0">
          </div>

        </div>

        <!-- 食材在庫の一括クリア -->
        <button type="button" class="secondary-button"
          id="ingredientStockClear">
          食材在庫をすべて0にする
        </button>

        <p id="ingredientStockStatus" aria-live="polite">
          食材在庫を入力してください。
        </p>

        <small>
          食材在庫は変更時に自動保存されます。
        </small>
      </div>

      <!-- 食材バッグ容量 -->
      <div class="card">
        <h3>食材バッグ容量</h3>
        <p>
          現在の食材バッグの最大容量を入力してください。
        </p>

        <label for="ingredientBagCapacity">
          食材バッグの最大容量
        </label>
        <input id="ingredientBagCapacity"
          name="ingredientBagCapacity"
          type="number" min="1" step="1"
          placeholder="現在の最大容量">

        <small>
          鍋容量とは別に管理します。
          食材の所持数がこの容量を超えないように計算します。
        </small>
      </div>

      <!-- 料理の補正値 -->
      <div class="card">
        <h3>料理の補正値</h3>
        <p>
          料理の計算では、以下の既存設定を参照します。
        </p>

        <ul>
          <li>フィールドボーナス：フィールド・イベント設定</li>
          <li>イベント料理補正：選択中のイベント設定</li>
          <li>レシピレベル：各レシピ候補の設定</li>
          <li>食材数による補正：料理の計算時に算出</li>
          <li>大成功：料理の計算時に判定</li>
        </ul>

        <small>
          この画面ではフィールドボーナスやイベント補正を
          重複して設定しません。
        </small>
      </div>

      <!-- 自動保存状態 -->
      <div class="card">
        <h3>設定の保存</h3>
        <p>
          料理・食材設定は変更時に自動保存します。
        </p>
        <p id="cookingSettingsStatus" aria-live="polite">
          設定を読み込んでいます。
        </p>
      </div>

    </section>

    <!-- ポケモン管理画面 -->
    <section class="page" id="pokemon">

      <!-- CSVインポート機能 -->
      <div class="csv-import-panel">
        <h2>ポケモンボックスのインポート</h2>
        <p>
          nitoyonツールから出力したCSVファイルを読み込めます。
          読み込み後に内容を確認してから登録できます。
        </p>

        <label for="csvFile">CSVファイルを選択</label>
        <input type="file" id="csvFile" accept=".csv,text/csv">

        <p id="csvStatus" aria-live="polite">
          CSVファイルを選択してください。
        </p>

        <div id="csvPreview" hidden>
          <h3>インポート内容の確認</h3>
          <p id="csvSummary"></p>
          <div id="csvPreviewList"></div>

          <div class="csv-actions">
            <button type="button" id="csvImportConfirm">
              この内容で置き換える
            </button>
            <button type="button" id="csvImportCancel">
              キャンセル
            </button>
          </div>
        </div>
      </div>

      <div class="page-heading">
        <p class="eyebrow">POKÉMON BOX</p>
        <h2>ポケモン管理</h2>
        <p>週間計算に使用するポケモンを登録・管理します。</p>
      </div>

      <!-- 手動登録フォーム -->
      <div class="card">
        <h3 id="pokemonFormTitle">ポケモンを登録</h3>
        <p>基本情報を入力してください。</p>

        <form id="pokemonForm">
          <label for="pokemonName">ポケモン名</label>
          <div class="pokemon-incense-wrap">
            <input id="pokemonName" type="text"
              class="pokemon-incense-input" autocomplete="off"
              placeholder="例：ピカチュウ（入力で候補検索）" required>
            <div id="pokemonNameSuggestions"
              class="pokemon-incense-suggestions" hidden></div>
          </div>

          <label for="nickname">ニックネーム</label>
          <input id="nickname" type="text" placeholder="任意">

          <label for="pokemonLevel">レベル</label>
          <input id="pokemonLevel" type="number"
            min="1" max="100" value="1" required>

          <label for="nature">せいかく</label>
          <input id="nature" type="text"
            placeholder="例：いじっぱり">

          <h3>食材</h3>

          <label for="ingredient1">食材1</label>
          <input id="ingredient1" type="text">

          <label for="ingredient2">食材2</label>
          <input id="ingredient2" type="text">

          <label for="ingredient3">食材3</label>
          <input id="ingredient3" type="text">

          <h3>メインスキル</h3>

          <label for="mainSkill">メインスキル名</label>
          <input id="mainSkill" type="text">

          <label for="skillLevel">スキルレベル（サブスキル分を含むゲーム内表示値）</label>
          <input id="skillLevel" type="number"
            min="1" max="8" value="1">

          <h3>サブスキル</h3>

          <label for="subskill10">Lv10</label>
          <input id="subskill10" type="text">

          <label for="subskill25">Lv25</label>
          <input id="subskill25" type="text">

          <label for="subskill50">Lv50</label>
          <input id="subskill50" type="text">

          <label for="subskill70">Lv70</label>
          <input id="subskill70" type="text">

          <label for="subskill80">Lv80</label>
          <input id="subskill80" type="text">

          <h3>その他</h3>

          <label for="sleepTime">一緒に眠った時間</label>
          <input id="sleepTime" type="number"
            min="0" step="any" value="0">

          <label class="checkbox-label">
            <input id="whiteMint" type="checkbox">
            まっしろミント使用済み
          </label>

          <label class="checkbox-label">
            <input id="shiny" type="checkbox">
            色違い
          </label>

          <label class="checkbox-label">
            <input id="favorite" type="checkbox">
            お気に入り
          </label>

          <button class="primary-button" type="submit"
            id="pokemonSubmitButton">
            ポケモンを登録する
          </button>

          <button class="secondary-button" type="button"
            id="pokemonEditCancel" hidden>
            編集をキャンセルする
          </button>

          <p id="pokemonFormStatus" aria-live="polite"></p>
        </form>
      </div>

      <!-- 登録済みポケモン一覧 -->
      <div class="card">
        <h3>登録済みポケモン</h3>
        <div id="pokemonCount"></div>
        <p class="note">
          単体評価は、現在のフィールド・イベント・基本設定を前提にした
          1日あたりの期待値です。げんきは10分で1減少し、
          起床時に睡眠スコア分回復するものとして計算します
          （基本設定の「げんき設定」で変更できます）。
          自分がヒーラーの場合は自分のスキル発動による回復も含みます。
          所持上限に達した後は「いつのまに育成」として
          きのみのみを拾い、食材とスキルは発生しません。
          おてつだいボーナスは自分にのみ適用し、他のポケモンの分は含みません。
        </p>
        <div class="box-controls">
          <label for="pokemonSearch">検索</label>
          <input type="search" id="pokemonSearch"
            placeholder="ニックネーム・ポケモン名・タイプ・スキル・食材など（&でAND検索）">

          <label for="pokemonFilter">絞り込み</label>
          <select id="pokemonFilter">
            <option value="all">すべて</option>
            <option value="berry">きのみとくい</option>
            <option value="ingredient">食材とくい</option>
            <option value="skill">スキルとくい</option>
            <option value="allround">オールとくい</option>
            <option value="favorite">お気に入りのみ</option>
            <option value="shiny">色違いのみ</option>
          </select>

          <label for="pokemonIngredientFilter">食材で絞り込み</label>
          <select id="pokemonIngredientFilter">
            <option value="all">すべての食材</option>
          </select>

          <label for="pokemonSort">並び替え</label>
          <select id="pokemonSort">
            <option value="registered">登録順</option>
            <option value="energy">エナジーが高い順</option>
            <option value="snacking">いつのまに育成換算が高い順</option>
            <option value="ingredients">食材個数が多い順</option>
            <option value="skill">スキル発動が多い順</option>
            <option value="level">レベルが高い順</option>
            <option value="name">ニックネーム順</option>
          </select>
        </div>

        <div id="pokemonList">
          <p class="note">まだポケモンが登録されていません。</p>
        </div>
      </div>

      <!-- ポケモン詳細モーダル -->
      <div id="pokemonDetailModal" class="pokemon-modal" hidden>
        <div class="pokemon-modal-panel" role="dialog"
          aria-modal="true" aria-label="ポケモン詳細">
          <button id="pokemonDetailClose" type="button"
            class="pokemon-modal-close" aria-label="閉じる">
            ×
          </button>
          <div id="pokemonDetailContent"></div>
        </div>
      </div>
    </section>

    <!-- 計算結果画面 -->
    <section class="page" id="results">
      <div class="page-heading">
        <p class="eyebrow">RESULTS</p>
        <h2>計算結果</h2>
      </div>

      <div class="card">
        <h3>ローテーション計算</h3>
        <p>
          ボックス全体から、編成変更タイミングごとに
          その区間で一番得な5匹を選び直して1週間計算します。
          おてつだい・スキル発動・料理の大成功などを
          確率で判定する試行を1回行うため、
          押すごとに結果が変わります。
        </p>

        <label for="rotationObjective">目的</label>
        <select id="rotationObjective">
          <option value="energy" selected>エナジー優先</option>
          <option value="dreamShards">ゆめのかけら優先</option>
        </select>

        <details class="result-details">
          <summary>おこう（曜日ごと・1回のリサーチで3つまで）</summary>
          <p>
            その夜の睡眠リサーチ（1回目）に使うおこうを選択します。
            睡眠設定で分割睡眠にチェックを入れると、
            2回目（昼間）のおこう選択欄が下段に表示され、
            1回目とは別に選択できます。
            おこうは1回のリサーチで3つまでです。
            こううん＝リサーチのかけら×2、
            しゅうちゅう＝リサーチEXP×2、
            かいふく＝げんき回復×2が計算に反映されます。
            せいちょう（睡眠EXP×2）となかよし（チャンス確定）は
            記録のみで、数値計算には含みません。
            グッドスリープデーは曜日ごとに満月当日／前後を選べ、
            ねむけパワー倍率（満月は月×4・火×3・水×2.5・他×2、
            前後は×1.5）がリサーチ計算に反映されます。
            ポケモンのおこうは種族名を入れると追加出現1匹分を
            平均SPOで近似して上乗せします（おこう3枠のうち1枠）。
            特別ピックアップ（ミュウ／ダークライ）は出現率が
            公式未公開のため確率には入れず、出現した前提で
            計算したい曜日だけ指定してください
            （通常枠とは別に+1匹、分割睡眠の報酬半減は
            12匹目以降になります）。実仕様では1回目のみですが、
            分割睡眠2回目の欄でも指定できます。
          </p>
          <div id="incenseSettings"></div>
        </details>

        <button type="button" class="primary-button"
          id="runRotationSimulation">
          ローテーション計算を実行する
        </button>

        <button type="button" class="secondary-button"
          id="runTrialAverage" disabled>
          100回平均を計算する
        </button>

        <p id="rotationStatus" aria-live="polite"></p>
        <div id="rotationResult"></div>

        <button type="button" class="secondary-button"
          id="saveRotationResult" disabled>
          この結果を保存する
        </button>

        <button type="button" class="secondary-button"
          id="exportSettingsAndResult">
          設定と計算結果を書き出す（Muse送付用）
        </button>
        <p id="exportStatus" aria-live="polite"></p>
      </div>
    </section>

    <!-- 保存データ画面 -->
    <section class="page" id="saved">
      <div class="page-heading">
        <p class="eyebrow">SAVED DATA</p>
        <h2>保存データ</h2>
      </div>

      <div class="card">
        <h3>保存済みシミュレーション結果</h3>
        <p>
          結果画面で保存した試行結果です（最大20件）。
          詳細表示・削除のほか、2件に「比較」を付けると
          並べて比べられます。
        </p>
        <div id="savedResultList"></div>
        <div id="savedResultCompare"></div>
        <div id="savedResultDetail"></div>
      </div>

      <!-- バックアップ・復元 -->
      <div class="card">
        <h3>バックアップ・復元</h3>
        <p>
          ポケモンボックスと各種設定を、1つのファイルに
          まとめて保存できます。機種変更やデータ消失に備えて、
          ときどき書き出しておくのがおすすめです。
        </p>

        <button type="button" class="primary-button"
          id="backupExport">
          バックアップファイルを書き出す
        </button>

        <label for="backupFile">
          バックアップファイルから復元する
        </label>
        <input type="file" id="backupFile"
          accept=".json,application/json">

        <div id="backupPreview" hidden>
          <h4>復元内容の確認</h4>
          <p id="backupSummary"></p>

          <div class="backup-actions">
            <button type="button" class="primary-button"
              id="backupRestoreConfirm">
              この内容で復元する
            </button>
            <button type="button" class="secondary-button"
              id="backupRestoreCancel">
              キャンセル
            </button>
          </div>
        </div>

        <p id="backupStatus" aria-live="polite">
          バックアップの書き出し・復元ができます。
        </p>

        <h4>自動バックアップ</h4>
        <p>
          復元やCSVインポートの前と、約1週間ごとに、
          この端末内へ自動で保存します（最大5世代）。
          端末内の保存なので、機種変更には
          ファイルの書き出しを使ってください。
        </p>
        <div id="autoBackupList"></div>
      </div>
    </section>

  </main>

  <!-- 免責・クレジット -->
  <footer class="app-footer">
    <p>
      本ツールは非公式のファンツールであり、
      任天堂株式会社、株式会社ポケモン、
      株式会社SELECT BUTTONとは関係ありません。
      『Pokémon Sleep』およびポケモンの名称は
      各権利者の商標・登録商標です。
    </p>
    <p>
      スクリーンショットの文字読み取りには
      Tesseract.js（Apache License 2.0）を
      CDN経由で使用しています。
      画像は端末内（ブラウザ内）で処理され、
      外部へ送信されることはありません。
    </p>
  </footer>

  <!-- 下部ナビゲーション -->
  <nav class="bottom-nav" aria-label="メインメニュー">
    <button class="nav-item active" data-page="home">
      <span>⌂</span>
      <small>ホーム</small>
    </button>

    <button class="nav-item" data-page="settings">
      <span>⚙</span>
      <small>設定</small>
    </button>

    <button class="nav-item" data-page="pokemon">
      <span>🐾</span>
      <small>ポケモン</small>
    </button>

    <button class="nav-item" data-page="results">
      <span>▤</span>
      <small>結果</small>
    </button>

    <button class="nav-item" data-page="saved">
      <span>▣</span>
      <small>保存</small>
    </button>
  </nav>

</body>
</html>
