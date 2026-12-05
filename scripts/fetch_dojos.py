#!/usr/bin/env python3
"""Collect nationwide Japanese martial arts dojos & gyms into dist/data/dojos.json.

Uses only the Python 3 standard library.
Data sources:
  1. OpenStreetMap Overpass API across all 47 Japanese prefectures (split by region)
  2. Curated official flagship gyms & dojos (scripts/curated_dojos.json)
"""

from __future__ import annotations

import argparse
import datetime
import json
import math
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
DEFAULT_CURATED = SCRIPT_DIR / "curated_dojos.json"
DEFAULT_OUTPUT = SCRIPT_DIR.parent / "dist" / "data" / "dojos.json"

USER_AGENT = "KakutogiRadar/1.0 (+https://github.com/PG-Darksan/martial-arts)"

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

EXACT_SPORT_VALUES = [
    "martial_arts",
    "karate",
    "judo",
    "boxing",
    "kickboxing",
    "bjj",
    "brazilian_jiu-jitsu",
    "brazilian_jiujitsu",
    "jiu-jitsu",
    "jiujitsu",
    "jujitsu",
    "mma",
    "mixed_martial_arts",
    "aikido",
    "kendo",
    "iaido",
    "naginata",
    "muay_thai",
    "muaythai",
    "wrestling",
    "taekwondo",
    "kung_fu",
    "wushu",
    "shorinji_kempo",
    "capoeira",
    "sambo",
    "kobudo",
    "krav_maga",
    "kempo",
    "kenpo",
    "grappling",
    "shoot_boxing",
    "judo;kendo",
    "kendo;judo",
]

# Fast indexed query tasks covering all 47 Japanese prefectures
QUERY_TASKS = [
    ("west_martial", "西日本（道場・格闘技タグ）", "exact", (24.00, 122.90, 36.30, 136.60)),
    ("east_martial", "東日本（道場・格闘技タグ）", "exact", (34.60, 136.40, 45.60, 145.90)),
    ("jp_fitness", "全国（格闘技フィットネス・ジム）", "fitness", (24.00, 122.90, 45.60, 145.90)),
    ("jp_budokan", "全国（武道館・スポーツセンター内道場）", "budokan", (24.00, 122.90, 45.60, 145.90)),
]

PREFECTURES = [
    ("北海道", "北海道", 43.0686, 141.3508),
    ("青森", "青森県", 40.8244, 140.7400),
    ("岩手", "岩手県", 39.7020, 141.1545),
    ("宮城", "宮城県", 38.2601, 140.8824),
    ("秋田", "秋田県", 39.7186, 140.1024),
    ("山形", "山形県", 38.2486, 140.3275),
    ("福島", "福島県", 37.7542, 140.4592),
    ("茨城", "茨城県", 36.3708, 140.4760),
    ("栃木", "栃木県", 36.5590, 139.8984),
    ("群馬", "群馬県", 36.3229, 139.0129),
    ("埼玉", "埼玉県", 35.9063, 139.6240),
    ("千葉", "千葉県", 35.6131, 140.1134),
    ("東京", "東京都", 35.6812, 139.7671),
    ("神奈川", "神奈川県", 35.4658, 139.6223),
    ("新潟", "新潟県", 37.9122, 139.0616),
    ("富山", "富山県", 36.7016, 137.2133),
    ("石川", "石川県", 36.5781, 136.6480),
    ("福井", "福井県", 36.0619, 136.2235),
    ("山梨", "山梨県", 35.6672, 138.5689),
    ("長野", "長野県", 36.6431, 138.1887),
    ("岐阜", "岐阜県", 35.4095, 136.7566),
    ("静岡", "静岡県", 34.9717, 138.3891),
    ("愛知", "愛知県", 35.1709, 136.8815),
    ("三重", "三重県", 34.7341, 136.5105),
    ("滋賀", "滋賀県", 35.0226, 135.9612),
    ("京都", "京都府", 35.0037, 135.7595),
    ("大阪", "大阪府", 34.7025, 135.4959),
    ("兵庫", "兵庫県", 34.6933, 135.1955),
    ("奈良", "奈良県", 34.6808, 135.8194),
    ("和歌山", "和歌山県", 34.2323, 135.1917),
    ("鳥取", "鳥取県", 35.4938, 134.2260),
    ("島根", "島根県", 35.4641, 133.0637),
    ("岡山", "岡山県", 34.6665, 133.9185),
    ("広島", "広島県", 34.3946, 132.4573),
    ("山口", "山口県", 34.1731, 131.4807),
    ("徳島", "徳島県", 34.0746, 134.5514),
    ("香川", "香川県", 34.3507, 134.0466),
    ("愛媛", "愛媛県", 33.8400, 132.7515),
    ("高知", "高知県", 33.5670, 133.5435),
    ("福岡", "福岡県", 33.5902, 130.4017),
    ("佐賀", "佐賀県", 33.2643, 130.2974),
    ("長崎", "長崎県", 32.7525, 129.8705),
    ("熊本", "熊本県", 32.8025, 130.7079),
    ("大分", "大分県", 33.2327, 131.6067),
    ("宮崎", "宮崎県", 31.9158, 131.4317),
    ("鹿児島", "鹿児島県", 31.5838, 130.5416),
    ("沖縄", "沖縄県", 26.2145, 127.6792),
]

CATEGORY_ORDER = [
    "ボクシング",
    "キックボクシング",
    "MMA・総合格闘技",
    "ブラジリアン柔術",
    "空手",
    "柔道",
    "合気道",
    "剣道・居合道",
    "ムエタイ",
    "レスリング",
    "テコンドー・中国武術",
    "その他武道・道場",
]

# Exclusion patterns: school-internal facilities or non-martial-arts businesses/sumo pits
SCHOOL_EXCLUDE_RE = re.compile(
    r"(小学校|中学校|高等学校|高校|中学|中等教育学校|特別支援学校|幼稚園|保育園|こども園|"
    r"大学|短期大学|短大|専門学校|高専|学園|学院|警察学校|消防学校|自衛隊|駐屯地|刑務所|少年院|拘置所)"
)

NON_MARTIAL_EXCLUDE_RE = re.compile(
    r"(ラーメン|らーめん|拉麺|焼肉|焼鳥|焼き鳥|居酒屋|酒場|食堂|弁当|寿司|鮨|うどん|そば|蕎麦|"
    r"カレー|カフェ|喫茶|バー|スナック|ゴルフ|STEPGOLF|バッティング|将棋|囲碁|麻雀|マージャン|パチンコ|スロット|"
    r"そろばん|珠算|書道|習字|いけばな|生け花|学習塾|進学塾|個別指導|開倫塾|学習空間|KUMON|くもん|学研|"
    r"英会話|プログラミング|パソコン|自動車学校|教習所|釣り|フィッシング|ボウリング|カラオケ|"
    r"整体|整骨院|接骨院|鍼灸|クリニック|病院|美容室|理容|ヘアサロン|ネイル|エステ|"
    r"神社|寺院|仏閣|教会|崇教真光|ホテル|旅館|マンション|アパート|ハイツ|コーポ|駐車場|弓道場|弓道|"
    r"土俵|相撲場|すもう場|角力取場|部屋$|宿舎|アーチェリー|卓球場|カヌー|バレエ|Ballet|日本舞踊|ダンス教室|"
    r"太鼓練習|アートくらぶ|カルチャー|劇団|消防|訓練塔|救助訓練|実火災|クラフト体験|IGアリーナ|"
    r"青少年ホール|^和室$|研究室|メディアック|ピンテック|こどもオアシス|JPCスポーツ教室|K－Fit|Sumo)",
    re.IGNORECASE,
)

POSITIVE_DOJO_CUE_RE = re.compile(
    r"(武道|武徳|道場|道院|格闘|空手|極真|真正会|正道|柔道|柔剣道|剣道|居合|合気|合氣|アイキ|"
    r"拳法|少林寺|金剛禅|柔術|ボクシング|キック|ムエタイ|MMA|修斗|パンクラス|レスリング|テコンドー|"
    r"太極拳|カンフー|武術|古武術|兵法|護身|カポエイラ|サンボ|クラヴマガ|ジム|GYM|FIGHT|K-1|"
    r"武心|練武|龍拳|武成|蒼天|養心|正念|寅武|道館|西岡利晃|dojo|karate|judo|boxing|bjj|aikido|kendo)",
    re.IGNORECASE,
)

MARTIAL_SPORT_TOKENS = {
    "boxing",
    "kickboxing",
    "mma",
    "mixed_martial_arts",
    "bjj",
    "brazilian_jiu-jitsu",
    "brazilian_jiujitsu",
    "jiu-jitsu",
    "jiujitsu",
    "jujitsu",
    "grappling",
    "karate",
    "judo",
    "aikido",
    "kendo",
    "iaido",
    "naginata",
    "muay_thai",
    "muaythai",
    "wrestling",
    "sambo",
    "taekwondo",
    "kung_fu",
    "wushu",
    "tai_chi",
    "shorinji_kempo",
    "capoeira",
    "martial_arts",
    "kobudo",
    "krav_maga",
    "kempo",
    "kenpo",
    "hapkido",
    "savate",
    "wing_chun",
    "shoot_boxing",
}


def build_overpass_query(kind: str, south: float, west: float, north: float, east: float) -> str:
    bbox = f"{south},{west},{north},{east}"
    if kind == "exact":
        lines = [f'  nwr["amenity"="dojo"]({bbox});']
        for sp in EXACT_SPORT_VALUES:
            lines.append(f'  nwr["sport"="{sp}"]({bbox});')
        return "[out:json][timeout:40];\n(\n" + "\n".join(lines) + "\n);\nout center tags;\n"

    name_regex = (
        r"ボクシング|キック|ムエタイ|総合格闘技|格闘技|MMA|柔術|BJJ|空手|極真|"
        r"柔道|合気道|剣道|居合|少林寺拳法|テコンドー|レスリング|武道館|武道場|"
        r"ファイトフィット|ファイティングラボ|トイカツ|パラエストラ|トライフォース|K-1ジム|カルペディエム"
    )
    if kind == "fitness":
        return (
            "[out:json][timeout:35];\n(\n"
            f'  nwr["leisure"="fitness_centre"]["name"~"{name_regex}"]({bbox});\n'
            ");\nout center tags;\n"
        )
    return (
        "[out:json][timeout:35];\n(\n"
        f'  nwr["leisure"="sports_centre"]["name"~"{name_regex}"]({bbox});\n'
        ");\nout center tags;\n"
    )


def fetch_overpass_task(task_id: str, label: str, kind: str, bbox: tuple[float, float, float, float]) -> list[dict[str, Any]]:
    query = build_overpass_query(kind, *bbox)
    body = urllib.parse.urlencode({"data": query}).encode("utf-8")

    for attempt in range(len(OVERPASS_ENDPOINTS)):
        endpoint = OVERPASS_ENDPOINTS[attempt]
        req = urllib.request.Request(
            endpoint,
            data=body,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/json",
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                payload = json.loads(raw)
                elements = payload.get("elements", [])
                print(f"  [{task_id}] {label}: {len(elements)} raw elements via {endpoint}", file=sys.stderr, flush=True)
                return elements
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
            wait = 2 + attempt * 2
            print(f"  [{task_id}] attempt {attempt + 1} failed on {endpoint}: {exc} (retry in {wait}s)", file=sys.stderr, flush=True)
            time.sleep(wait)

    print(f"  [{task_id}] FAILED on all endpoints", file=sys.stderr, flush=True)
    return []


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def detect_prefecture_from_text(text: str) -> str | None:
    for short, full, _, _ in PREFECTURES:
        if full in text:
            return short
    for short, _, _, _ in PREFECTURES:
        if text.startswith(short):
            return short
    return None


def nearest_prefecture(lat: float, lng: float) -> str:
    best = "東京"
    best_d = 1e9
    for short, _, plat, plng in PREFECTURES:
        d = haversine_km(lat, lng, plat, plng)
        if d < best_d:
            best_d = d
            best = short
    return best


def normalize_url(raw: str | None) -> str:
    if not raw:
        return ""
    s = raw.strip()
    if not s:
        return ""
    if s.startswith("http://") or s.startswith("https://"):
        return s
    if re.match(r"^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(/.*)?$", s):
        return "https://" + s
    return ""


def extract_address_and_area(tags: dict[str, str], lat: float, lng: float) -> tuple[str, str]:
    full_addr = (tags.get("addr:full") or "").strip()
    pref_raw = (tags.get("addr:province") or tags.get("addr:state") or "").strip()
    city = (tags.get("addr:city") or tags.get("addr:town") or tags.get("addr:village") or "").strip()
    ward = (tags.get("addr:suburb") or tags.get("addr:quarter") or "").strip()
    neighbourhood = (tags.get("addr:neighbourhood") or "").strip()
    block = (tags.get("addr:block_number") or "").strip()
    housenumber = (tags.get("addr:housenumber") or "").strip()

    if full_addr:
        address = full_addr
    else:
        parts = [p for p in [pref_raw, city, ward, neighbourhood] if p]
        if block and housenumber:
            parts.append(f"{block}-{housenumber}")
        elif block:
            parts.append(block)
        elif housenumber:
            parts.append(housenumber)
        address = "".join(parts)

    pref_short = detect_prefecture_from_text(pref_raw) or detect_prefecture_from_text(address)
    if not pref_short:
        pref_short = nearest_prefecture(lat, lng)

    muni = city or ward
    if muni:
        # Remove leading prefecture name if duplicated
        for _, full, _, _ in PREFECTURES:
            if muni.startswith(full):
                muni = muni[len(full) :]
                break
        area = f"{pref_short}・{muni}" if muni else pref_short
    else:
        area = pref_short

    return address, area


def classify_categories(tags: dict[str, str], name: str, desc: str) -> list[str]:
    sport_raw = (tags.get("sport") or "").lower()
    sport_tokens = {tok.strip() for tok in re.split(r"[;,\s]+", sport_raw) if tok.strip()}
    url_hint = (tags.get("website") or tags.get("contact:website") or tags.get("url") or "").lower()
    text = f"{name} {desc} {url_hint} {tags.get('name:en', '')} {tags.get('brand', '')} {tags.get('operator', '')}".lower()

    found: list[str] = []

    def add(cat: str) -> None:
        if cat not in found:
            found.append(cat)

    # Order matters: check kickboxing before boxing so "キックボクシング" doesn't misclassify as pure boxing
    if (
        "kickboxing" in sport_tokens
        or "shoot_boxing" in sport_tokens
        or re.search(r"キックボクシング|キック|kickboxing|k-1|k1ジム|シュートボクシング|バンゲリング|クロスポイント|ファイトフィット|ファイティングラボ|トイカツ|ミットネス|バーネススタイル", text)
    ):
        add("キックボクシング")

    if (
        "muay_thai" in sport_tokens
        or "muaythai" in sport_tokens
        or re.search(r"ムエタイ|muay\s*thai|muaythai", text)
    ):
        add("ムエタイ")

    text_without_kick = re.sub(r"キックボクシング|シュートボクシング|kickboxing|shoot[\s_-]?boxing", "", text)
    if (
        "boxing" in sport_tokens
        or re.search(r"ボクシング|拳闘|\bboxing\b|b-monster|西岡利晃", text_without_kick)
    ):
        add("ボクシング")

    if (
        "mma" in sport_tokens
        or "mixed_martial_arts" in sport_tokens
        or re.search(r"総合格闘技|\bmma\b|修斗|shooto|パンクラス|pancrase|ディープ|rizin|パラエストラ|リバーサルジム|コブラ会|アライブ|和術慧舟會|慧舟會|blackbelt", text)
    ):
        add("MMA・総合格闘技")

    if (
        bool(sport_tokens & {"bjj", "brazilian_jiu-jitsu", "brazilian_jiujitsu", "jiu-jitsu", "jiujitsu", "jujitsu"})
        or re.search(r"ブラジリアン柔術|柔術|\bbjj\b|jiu-?jitsu|トライフォース|tri-?force|カルペディエム|carpe\s*diem|ボンサイ柔術|グレイシー|gracie|パラエストラ", text)
    ):
        add("ブラジリアン柔術")

    if "karate" in sport_tokens or re.search(r"空手|極真|新極真|正道会館|真正会|松濤館|剛柔流|糸東流|和道流|芦原会館|大道塾|空道|karate|kyokushin", text):
        add("空手")

    if "judo" in sport_tokens or re.search(r"柔道|柔剣道|講道館|judo", text):
        add("柔道")

    if "aikido" in sport_tokens or re.search(r"合気道|合氣道|合気会|養神館|心身統一合氣道|アイキ|aikido", text):
        add("合気道")

    if bool(sport_tokens & {"kendo", "iaido", "naginata"}) or re.search(r"剣道|柔剣道|居合|抜刀|薙刀|なぎなた|剣術|杖道|kendo|iaido|naginata", text):
        add("剣道・居合道")

    if bool(sport_tokens & {"wrestling", "sambo", "grappling"}) or re.search(r"レスリング|グラップリング|サンボ|wrestling|grappling|sambo", text):
        add("レスリング")

    if bool(sport_tokens & {"taekwondo", "kung_fu", "wushu", "tai_chi", "shorinji_kempo", "capoeira", "hapkido", "wing_chun", "kempo", "kenpo"}) or re.search(
        r"テコンドー|taekwondo|中国武術|カンフー|太極拳|詠春拳|少林寺|金剛禅|拳法|カポエイラ|capoeira|kung\s*fu|wushu|日本拳法", text
    ):
        add("テコンドー・中国武術")

    if not found:
        add("その他武道・道場")

    # Sort according to canonical order
    order_map = {c: i for i, c in enumerate(CATEGORY_ORDER)}
    found.sort(key=lambda c: order_map.get(c, 999))
    return found


def is_valid_osm_dojo(tags: dict[str, str], name: str) -> bool:
    if not name or len(name) < 2:
        return False

    # Exclude private/school facilities
    if tags.get("access") in ("private", "no"):
        return False
    if tags.get("amenity") in ("school", "university", "college", "kindergarten", "police", "prison"):
        return False
    if tags.get("building") in ("school", "university", "college"):
        return False
    if tags.get("shop") and tags.get("amenity") != "dojo" and not tags.get("sport"):
        return False
    if tags.get("cuisine") or tags.get("amenity") in ("restaurant", "fast_food", "bar", "pub", "cafe", "izakaya"):
        return False

    if SCHOOL_EXCLUDE_RE.search(name):
        return False

    sport_raw = (tags.get("sport") or "").lower()
    sport_tokens = {tok.strip() for tok in re.split(r"[;,\s]+", sport_raw) if tok.strip()}
    has_martial_sport = bool(sport_tokens & MARTIAL_SPORT_TOKENS)

    # Exclude pure kyudo/archery/sumo
    if sport_tokens and sport_tokens <= {"archery", "kyudo", "sumo"}:
        return False

    # Always exclude obvious non-learnable facilities (park sumo pits, Ozumo stables, cram schools, etc.)
    if NON_MARTIAL_EXCLUDE_RE.search(name):
        return False

    # Generic names like just "道場" or "武道場" without a specific facility name are usually unhelpful school rooms
    if name in ("道場", "武道場", "柔道場", "剣道場", "柔剣道場", "格技場", "格技室", "Dojo", "dojo"):
        return False

    cue_text = f"{name} {tags.get('description', '')} {tags.get('description:ja', '')} {tags.get('website', '')}"

    if has_martial_sport:
        return True

    if tags.get("amenity") == "dojo":
        return bool(POSITIVE_DOJO_CUE_RE.search(cue_text))

    if POSITIVE_DOJO_CUE_RE.search(name):
        return True

    return False


def element_to_dojo(el: dict[str, Any]) -> dict[str, Any] | None:
    tags = el.get("tags") or {}
    name = (tags.get("name:ja") or tags.get("name") or tags.get("name:en") or "").strip()
    if not is_valid_osm_dojo(tags, name):
        return None

    lat = el.get("lat")
    lng = el.get("lon")
    if lat is None or lng is None:
        center = el.get("center") or {}
        lat = center.get("lat")
        lng = center.get("lon")
    if lat is None or lng is None:
        return None

    try:
        lat_f = round(float(lat), 6)
        lng_f = round(float(lng), 6)
    except (TypeError, ValueError):
        return None

    # Sanity-check Japan geographic bounds
    if not (24.0 <= lat_f <= 46.0 and 122.5 <= lng_f <= 146.5):
        return None

    desc_parts = []
    for k in ("description:ja", "description", "note"):
        v = (tags.get(k) or "").strip()
        if v and v not in desc_parts:
            desc_parts.append(v)
    operator = (tags.get("operator") or "").strip()
    if operator and operator not in name and len(operator) <= 40:
        desc_parts.append(f"運営：{operator}")
    desc = " / ".join(desc_parts)[:240]

    categories = classify_categories(tags, name, desc)
    address, area = extract_address_and_area(tags, lat_f, lng_f)

    url = ""
    for k in ("website", "contact:website", "url", "contact:instagram", "contact:facebook", "contact:twitter"):
        url = normalize_url(tags.get(k))
        if url:
            break

    phone = (tags.get("phone") or tags.get("contact:phone") or "").strip()
    hours = (tags.get("opening_hours") or "").strip()

    combined_text = f"{name} {desc} {tags.get('target', '')} {tags.get('kids', '')}".lower()
    trial = bool(re.search(r"体験|見学|trial", combined_text))
    beginner = bool(re.search(r"初心者|未経験|フィットネス|ダイエット|フィット|fitness|beginner|教室|スクール", combined_text))
    women = bool(re.search(r"女性|レディース|女子|women|ladies|ミットネス|バーネス|フィットネス", combined_text))
    kids = bool(re.search(r"キッズ|子ども|子供|少年|ジュニア|幼年|kids|junior|空手|柔道|剣道", combined_text))

    osm_type = el.get("type", "node")
    osm_id = el.get("id")
    osm_url = f"https://www.openstreetmap.org/{osm_type}/{osm_id}" if osm_id else ""

    return {
        "id": f"osm-{osm_type[0]}{osm_id}",
        "source": "osm",
        "sourceName": "OpenStreetMap",
        "name": name,
        "category": categories[0],
        "categories": categories,
        "area": area,
        "address": address,
        "lat": lat_f,
        "lng": lng_f,
        "hours": hours,
        "phone": phone,
        "trial": trial,
        "beginner": beginner,
        "women": women,
        "kids": kids,
        "description": desc,
        "url": url,
        "osmUrl": osm_url,
    }


def norm_name(s: str) -> str:
    s = s.lower()
    s = re.sub(r"[\s　・\-‐ー（）()「」『』\[\]【】/／.,。、]+", "", s)
    return s


def names_similar(a: str, b: str) -> bool:
    na, nb = norm_name(a), norm_name(b)
    if not na or not nb:
        return False
    if na == nb:
        return True
    if len(na) >= 4 and len(nb) >= 4 and (na in nb or nb in na):
        return True
    return False


def merge_dojos(curated: list[dict[str, Any]], osm_list: list[dict[str, Any]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    # Keep curated flagship entries first (richest metadata)
    for item in curated:
        entry = dict(item)
        entry.setdefault("osmUrl", "")
        result.append(entry)
        seen_ids.add(entry["id"])

    # Spatial grid (~0.003 deg ≈ 300m) for fast deduplication
    grid: dict[tuple[int, int], list[dict[str, Any]]] = {}

    def grid_key(lat: float, lng: float) -> tuple[int, int]:
        return (int(lat * 300), int(lng * 300))

    def index_item(item: dict[str, Any]) -> None:
        gk = grid_key(item["lat"], item["lng"])
        grid.setdefault(gk, []).append(item)

    for item in result:
        index_item(item)

    for osm in osm_list:
        if osm["id"] in seen_ids:
            continue
        gx, gy = grid_key(osm["lat"], osm["lng"])
        dup_target = None
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for existing in grid.get((gx + dx, gy + dy), []):
                    dist = haversine_km(osm["lat"], osm["lng"], existing["lat"], existing["lng"])
                    if dist < 0.2 and names_similar(osm["name"], existing["name"]):
                        dup_target = existing
                        break
                    if dist < 0.03 and osm["category"] == existing["category"]:
                        dup_target = existing
                        break
                if dup_target:
                    break
            if dup_target:
                break

        if dup_target:
            # Enrich existing entry with missing metadata from OSM
            if not dup_target.get("url") and osm.get("url"):
                dup_target["url"] = osm["url"]
            if not dup_target.get("phone") and osm.get("phone"):
                dup_target["phone"] = osm["phone"]
            if not dup_target.get("hours") and osm.get("hours"):
                dup_target["hours"] = osm["hours"]
            if not dup_target.get("address") and osm.get("address"):
                dup_target["address"] = osm["address"]
            if not dup_target.get("osmUrl") and osm.get("osmUrl"):
                dup_target["osmUrl"] = osm["osmUrl"]
            for cat in osm.get("categories", []):
                if cat != "その他武道・道場" and cat not in dup_target["categories"]:
                    dup_target["categories"].append(cat)
            continue

        result.append(osm)
        seen_ids.add(osm["id"])
        index_item(osm)

    return result


def geometry_centroid(geom: dict[str, Any] | None) -> tuple[float, float] | None:
    if not geom or not isinstance(geom, dict):
        return None
    gtype = geom.get("type")
    coords = geom.get("coordinates")
    if not coords:
        return None
    if gtype == "Point":
        if len(coords) >= 2:
            return float(coords[1]), float(coords[0])
        return None

    pts: list[tuple[float, float]] = []

    def collect(obj: Any) -> None:
        if not isinstance(obj, list) or not obj:
            return
        if isinstance(obj[0], (int, float)) and len(obj) >= 2:
            pts.append((float(obj[1]), float(obj[0])))
        else:
            for item in obj:
                collect(item)

    collect(coords)
    if not pts:
        return None
    min_lat = min(p[0] for p in pts)
    max_lat = max(p[0] for p in pts)
    min_lng = min(p[1] for p in pts)
    max_lng = max(p[1] for p in pts)
    return (min_lat + max_lat) / 2.0, (min_lng + max_lng) / 2.0


def load_geojsonseq_dojos(path: pathlib.Path) -> list[dict[str, Any]]:
    osm_dojos: list[dict[str, Any]] = []
    seen_keys: set[tuple[str, str]] = set()
    total_lines = 0

    with path.open("r", encoding="utf-8", errors="replace") as fh:
        for raw_line in fh:
            line = raw_line.lstrip("\x1e").strip()
            if not line:
                continue
            total_lines += 1
            try:
                feat = json.loads(line)
            except json.JSONDecodeError:
                continue
            props = feat.get("properties") or {}
            center = geometry_centroid(feat.get("geometry"))
            if not center:
                continue
            lat, lng = center

            osm_type = str(props.get("@type") or "").strip()
            osm_id = props.get("@id")
            fid = str(feat.get("id") or "")
            if not osm_type:
                if fid.startswith("n"):
                    osm_type = "node"
                elif fid.startswith("w") or fid.startswith("a"):
                    osm_type = "way"
                else:
                    osm_type = "node"
            if osm_id is None:
                m = re.search(r"(\d+)$", fid)
                osm_id = int(m.group(1)) if m else total_lines

            key = (osm_type, str(osm_id))
            if key in seen_keys:
                continue
            seen_keys.add(key)

            tags = {k: str(v) for k, v in props.items() if not k.startswith("@") and v is not None}
            el = {
                "type": osm_type,
                "id": osm_id,
                "lat": lat,
                "lon": lng,
                "tags": tags,
            }
            dojo = element_to_dojo(el)
            if dojo:
                osm_dojos.append(dojo)

    print(
        f"Scanned {total_lines:,} GeoJSON features -> parsed {len(osm_dojos):,} valid martial arts dojos/gyms",
        file=sys.stderr,
        flush=True,
    )
    return osm_dojos


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch nationwide martial arts dojos & gyms in Japan.")
    parser.add_argument("--output", type=pathlib.Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--curated", type=pathlib.Path, default=DEFAULT_CURATED)
    parser.add_argument("--geojsonseq", type=pathlib.Path, default=None, help="Read pre-filtered osmium geojsonseq file instead of calling Overpass API.")
    parser.add_argument("--curated-only", action="store_true", help="Skip OpenStreetMap fetch and build from curated seed only.")
    args = parser.parse_args()

    curated: list[dict[str, Any]] = []
    if args.curated.exists():
        curated = json.loads(args.curated.read_text(encoding="utf-8"))
        print(f"Loaded {len(curated)} curated official dojos from {args.curated}", file=sys.stderr, flush=True)

    osm_dojos: list[dict[str, Any]] = []
    seen_osm_keys: set[tuple[str, int]] = set()

    if args.geojsonseq:
        osm_dojos = load_geojsonseq_dojos(args.geojsonseq)
    elif not args.curated_only:
        print(f"Querying OpenStreetMap Overpass API across {len(QUERY_TASKS)} indexed tasks...", file=sys.stderr, flush=True)
        for idx, (tid, label, kind, bbox) in enumerate(QUERY_TASKS):
            if idx > 0:
                time.sleep(2.0)
            elements = fetch_overpass_task(tid, label, kind, bbox)
            for el in elements:
                key = (str(el.get("type", "")), int(el.get("id", 0)))
                if key in seen_osm_keys:
                    continue
                seen_osm_keys.add(key)
                dojo = element_to_dojo(el)
                if dojo:
                    osm_dojos.append(dojo)
        print(f"Parsed {len(osm_dojos)} valid martial arts dojos/gyms from OpenStreetMap", file=sys.stderr, flush=True)

    merged = merge_dojos(curated, osm_dojos)

    # Sort cleanly by prefecture order then name for deterministic git diffs
    pref_rank = {short: i for i, (short, _, _, _) in enumerate(PREFECTURES)}
    merged.sort(
        key=lambda d: (
            0 if d.get("source") == "official" else 1,
            pref_rank.get(str(d.get("area", "")).split("・")[0], 999),
            d.get("name", ""),
            d.get("id", ""),
        )
    )

    source_counts: dict[str, int] = {}
    for d in merged:
        sid = d.get("source", "osm")
        source_counts[sid] = source_counts.get(sid, 0) + 1

    sources_meta = [
        {
            "id": "osm",
            "name": "OpenStreetMap",
            "url": "https://www.openstreetmap.org/",
            "count": source_counts.get("osm", 0),
        },
        {
            "id": "official",
            "name": "公式・主要道場",
            "url": "https://pg-darksan.github.io/martial-arts/",
            "count": source_counts.get("official", 0),
        },
    ]

    jst = datetime.timezone(datetime.timedelta(hours=9))
    payload = {
        "updated": datetime.datetime.now(jst).replace(microsecond=0).isoformat(),
        "sources": sources_meta,
        "dojos": merged,
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {len(merged)} dojos to {args.output} ({args.output.stat().st_size:,} bytes)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
