/**
 * 東北ビューティーコレクション マネージャー登録 受付
 * スプレッドシート「TBC2027_マネージャー登録管理」（SHEET_ID）に書き込みます。単独のApps Scriptプロジェクトとして動きます。
 *
 * 1. Apps Script（script.google.com）の新規プロジェクトにこのコードを貼り付けて保存
 * 2. 関数「setup」を一度実行（シート見出しを作成、権限を承認）
 * 3. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」
 *    実行ユーザー：自分／アクセスできるユーザー：全員 → デプロイ
 * 4. 表示されたURL（…/exec）を manager/index.html の GAS_URL に貼り付け
 */

const SHEET_ID = '13IFlixKE2_c_bCox0wTEUnweA0v_D1T4lsNB09W-Znk';   // TBC2027_マネージャー登録管理
const SHEET_NAME = 'マネージャー登録';
const ID_PREFIX = 'TBC-MG-';
const ORG_NAME = '東北ビューティーコレクション実行委員会';
const NOTIFY_TO = 'tohokubeautycollection@gmail.com';   // 新規登録の通知先
const LINE_URL = 'https://lin.ee/vPAXn58';
// 登録費のStripe決済リンク（金額ごと）。空欄の金額はメールで「お支払い方法は別途ご案内」と表示
const PAY_URLS = {
  12100: 'https://buy.stripe.com/cNi28r6v86O5cFvdBA0oM0r',  // ① 未出場・初マネージャー
  8800:  'https://buy.stripe.com/14AaEX1aO5K1gVLeFE0oM0p',  // ② ファイナリスト・初マネージャー
  3300:  'https://buy.stripe.com/4gM00jf1E1tLcFv1SS0oM0s'   // ③ 2回目以降・名刺のみ
};
const BANK_TEXT =
  '金融機関：七十七銀行 仙台東口支店\n' +
  '口座番号：普通 5056541\n' +
  '口座名義：トウホクビューティーコレクションジッコウイインカイ\n' +
  '※振込名義はご登録のお名前でお願いします／振込手数料はご負担ください／お振込み期限：登録から14日以内\n';
const PLANS = {
  '1': { name: 'TBC未出場・初マネージャー', items: [['登録事務手数料', 5500], ['名刺', 3300], ['Tシャツ', 3300]] },
  '2': { name: 'TBCファイナリスト・初マネージャー', items: [['登録事務手数料', 5500], ['名刺', 3300]] },
  '3': { name: 'TBCファイナリスト・2回目以降', items: [] }
};

const HEADERS = [
  '登録番号','登録日時','お名前','ふりがな','ニックネーム','職業・所属','出場歴','出場部門・受賞歴',
  '郵便番号','住所','電話番号','メールアドレス','LINE表示名','Instagram',
  '関わってみたい活動','得意なこと・経験',
  '関わりたい理由','紹介文','メッセージ','掲載可否','登録区分','Tシャツサイズ','名刺','登録費内訳','登録費','支払方法','入金状況','対応状況'
];

function setup() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#ff3d82').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.website) return json_({ ok: true, id: '-' });   // スパム対策
    if (!d.name || !d.email) return json_({ ok: false, error: 'missing' });

    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sh = ss.getSheetByName(SHEET_NAME) || (setup(), ss.getSheetByName(SHEET_NAME));
    const no = Math.max(sh.getLastRow(), 1);              // 1件目 = 001
    const id = ID_PREFIX + ('00' + no).slice(-3);

    // 登録費はサーバー側で計算し直す
    const plan = PLANS[d.plan] || PLANS['1'];
    const items = plan.items.slice();
    if (d.plan === '3' && d.card === '必要') items.push(['名刺', 3300]);
    const fee = items.reduce((a, i) => a + i[1], 0);
    const detail = items.length ? items.map(i => i[0] + ' ' + yen_(i[1])).join('／') : '免除';

    sh.appendRow([
      id, new Date(), d.name, d.kana, d.nickname, d.job, d.history, d.award,
      "'" + d.zip, d.address, "'" + d.tel, d.email, d.lineName, d.insta,
      d.role, d.skill,
      d.motive, d.intro, d.message, d.publish, plan.name, d.shirt || '', d.card || '', detail, fee, fee ? (d.payment === '銀行振込' ? '銀行振込' : 'クレジットカード') : '免除', fee ? '未確認' : '対象外', '未対応'
    ]);

    sendMails_(id, d, plan.name, fee, detail);
    return json_({ ok: true, id: id });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function yen_(n) { return n.toLocaleString('ja-JP') + '円'; }

function sendMails_(id, d, planName, fee, detail) {
  const url = PAY_URLS[fee];
  const feeText = !fee
    ? '■登録費：免除（お支払いの必要はありません）\n\n'
    : '■登録費：' + yen_(fee) + '（' + detail + '）\n' +
      (d.payment === '銀行振込' ? 'お手数ですが、下記口座へお振込みをお願いいたします。\n' + BANK_TEXT + '\n'
       : url ? 'お手数ですが、下記の決済ページからお支払いをお願いいたします。\n' + url + '\n\n'
       : 'お支払い方法は、実行委員会より別途ご案内いたします。\n\n');
  const body =
    d.name + ' 様\n\n' +
    'このたびは東北ビューティーコレクション実行委員会のマネージャーにご登録いただき、誠にありがとうございます。\n' +
    '以下の内容で登録を受け付けました。\n\n' +
    '■登録番号：' + id + '\n' +
    '■お名前：' + d.name + '（' + d.kana + '）\n' +
    '■出場歴：' + d.history + '\n' +
    '■関わってみたい活動：' + d.role + '\n' +
    '\n' +
    '■登録区分：' + planName + '\n' +
    (d.shirt ? '■Tシャツサイズ：' + d.shirt + '\n' : '') +
    feeText +
    '活動内容については、実行委員会より順次ご連絡いたします。\n' +
    '登録内容の変更は、このメールへの返信または公式LINEからお申し付けください。\n' +
    '公式LINE：' + LINE_URL + '\n\n' +
    '――――――――――――\n' + ORG_NAME + '\n';
  MailApp.sendEmail({ to: d.email, subject: '【東北ビューティーコレクション】マネージャー登録完了のお知らせ', body: body, name: ORG_NAME, replyTo: NOTIFY_TO });

  MailApp.sendEmail({
    to: NOTIFY_TO,
    subject: '【マネージャー登録】' + id + ' ' + d.name + ' 様',
    body: '新しいマネージャー登録がありました。\n\n' + id + '\n' + d.name + '（' + d.kana + '）\n出場歴：' + d.history +
          '\n活動：' + d.role + '\n区分：' + planName + '／登録費 ' + (fee ? yen_(fee) + '（' + (d.payment || '') + '）' : '免除') + '\n\n関わりたい理由：\n' + d.motive + '\n\n' +
          SpreadsheetApp.openById(SHEET_ID).getUrl()
  });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 権限の承認用（メール送信・スプレッドシート）。一度実行すれば以後は不要
function authorize() {
  Logger.log('メール残数: ' + MailApp.getRemainingDailyQuota());
  Logger.log(SpreadsheetApp.openById(SHEET_ID).getName());
}
