# 格闘技レーダー (martial-arts)

公開URL: https://pg-darksan.github.io/martial-arts/

現在地や指定した地点から **半径◯km以内** で格闘技・武道が習えるジム・道場（ボクシング・キックボクシング・MMA/総合格闘技・ブラジリアン柔術・空手・柔道・合気道・剣道・ムエタイ・レスリングなど）を、地図と一覧で探せる Web アプリです。登録不要・無料。GitHub Pages で公開しています。

## 主な機能

- **半径検索**: 1〜100km のスライダーと 1 / 3 / 5 / 10 / 30 / 50km のワンタップ切り替え。地図上に検索範囲の円を表示
- **中心地点の指定**:
  - 「現在地から探す」で端末の位置情報を使用（ブラウザで許可済みなら開いたときに自動で現在地を使う）
  - 地名・駅名で検索（OpenStreetMap の Nominatim）
  - 地図をタップした地点を中心にする
- **一覧と地図の連動**: 近い順の番号付きピンと競技別バッジ付き一覧カード。カードを押すと地図がその場所へ移動し詳細を展開、ピンを押すと一覧の該当カードへスクロール
- **格闘技ならではの絞り込み・並び替え**:
  - **種目カテゴリ**: ボクシング / キックボクシング / MMA・総合格闘技 / ブラジリアン柔術 / 空手 / 柔道 / 合気道 / 剣道・居合道 / ムエタイ / レスリング / テコンドー・中国武術 / その他武道・道場（複数種目を教えるジムにも横断対応）
  - **こだわり条件**: 体験あり / 初心者歓迎 / 女性向け / キッズOK / 公式サイトあり
  - **キーワード絞り込み**: ジム名・道場名・流派・エリアでリアルタイム検索
  - **並び順**: 近い順 / 情報充実順 / 名前順
- **周辺ライブ検索（OpenStreetMap）**: 検索中心の周辺をブラウザから直接 Overpass API で最新取得し、地図・一覧に即時反映
- **全国47都道府県対応・14サイトの情報源＆連盟リンク**:
  - **地図・一覧に掲載（定期自動更新）**: OpenStreetMap 全国道場・ジムデータ / 公式・主要道場
  - **外部ポータル・公式競技連盟（12サイト）**: Googleマップ周辺検索（選択地点＆種目を自動反映）/ スポスル / ストアカ / FITMAP / ジモティー / JBJJF（日本ブラジリアン柔術連盟）/ 日本修斗協会 / JPBA（日本プロボクシング協会）/ 極真会館 / 全日本空手道連盟（JKF）/ 全日本柔道連盟 道場ナビ / 公益財団法人 合気会
- **条件の共有**: `?lat=…&lng=…&r=…&cat=…&cond=…&q=…&src=…&sort=…` の URL で検索条件をそのまま共有
- **来客数カウンター**: フッターに来客数を表示（Abacus Counting API を使い、1ブラウザにつき1日1回カウント）
- **地図**: Leaflet 1.9.4 + OpenStreetMap タイル

## HisatorNotebook 広告（`hisator-notebook.com`）

- `PG-Darksan/matching`・`PG-Darksan/volunteer` と同じ仕組みを採用しています
- **画面中央ポップアップ広告（30分に1回）**＋**ヘッダー右端の「HisatorNotebook 広告」ボタン**＋**サイドバー内 PR カード**
- **広告非表示（HisatorNotebook の利用者 ID）**: フッターの「広告非表示」から HisatorNotebook の利用者 ID (UID) を登録すると、`GET https://api.hisator-notebook.com/adfree?uid=…` で確認し、ログイン済みアカウント（Free / Pro / Max）ならすべての広告が非表示になります
- `?previewAd=1` で広告ポップアップを即座にプレビュー表示可能

## 道場・ジムデータの自動更新

`.github/workflows/update-dojos.yml` が **毎週日曜 05:00 JST** に Geofabrik の日本版 OpenStreetMap 全量データ（`japan-latest.osm.pbf`）から `osmium-tool` で格闘技・武道施設を抽出し、`scripts/fetch_dojos.py`（Python 3 標準ライブラリのみ・外部パッケージ不要）で学校内専用施設や無関係店舗を除外したうえで主要公式道場データ（`scripts/curated_dojos.json`）と統合して `dist/data/dojos.json` を自動更新・GitHub Pages へデプロイします（GitHub Actions 画面からの手動実行も可能）。

```bash
python3 scripts/fetch_dojos.py --geojsonseq /tmp/martial.geojsonseq --output dist/data/dojos.json
```

## ローカルで確認

```bash
cd dist
python3 -m http.server 8000
# http://localhost:8000/ を開く
```
