# -*- coding: utf-8 -*-
"""
Waffarly — معالج أسعار عربي (نسخة منظفة من سكربت معاذ الأصلي، أكتوبر 2025)

يقرأ CSV فيه: store, product, price, unit, discount_type, discount_value
- يحوّل الأرقام العربية-الهندية (٣٠ ← 30)
- يطبّع الوحدات (لتر/مل/كجم/جم/قطعة وصيغ زي 2x500مل)
- يطبق الخصومات (percentage / fixed / buy1get1)
- يحسب السعر الفعلي وسعر الوحدة (للتر / للكجم / للقطعة)
- يضيف product_key موحّد وترتيب rank داخل كل منتج حسب سعر الوحدة
- يطبع أرخص متجر لكل منتج

بدون مكتبات خارجية (csv + re فقط) عشان يشتغل في أي مكان.
الاستخدام: python waffarly_pricing_ar_csv.py input.csv output.csv
"""
import csv
import re
import sys
import unicodedata

ARABIC_INDIC = str.maketrans("٠١٢٣٤٥٦٧٨٩٫٬", "0123456789.,")


def convert_arabic_indic_numbers(text):
    if text is None:
        return ""
    return str(text).translate(ARABIC_INDIC).strip()


def to_float(text):
    text = convert_arabic_indic_numbers(text).replace("%", "").replace(",", "")
    try:
        return float(text)
    except ValueError:
        return None


def normalize_product_key(product):
    """مفتاح موحّد للمنتج: بدون تشكيل/تطويل، توحيد الألف والياء والتاء المربوطة."""
    text = unicodedata.normalize("NFKC", str(product or "")).strip().lower()
    text = re.sub(r"[\u064b-\u0652\u0640]", "", text)
    text = text.translate(str.maketrans("أإآةىؤئ", "اااهيوي"))
    text = re.sub(r"\s+", " ", text)
    return text


# أنماط الوحدات — المضاعف أولًا عشان 2x500مل متتقراش 500 بس
MULTI_RE = re.compile(r"(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)")
UNIT_PATTERNS = [
    ("ml", re.compile(r"(\d+(?:\.\d+)?)\s*مل")),
    ("l", re.compile(r"(\d+(?:\.\d+)?)\s*(?:لتر|lt|l)\b")),
    ("kg", re.compile(r"(\d+(?:\.\d+)?)\s*(?:كجم|كيلو|kg)\b")),
    ("g", re.compile(r"(\d+(?:\.\d+)?)\s*(?:جم|غ|g)\b")),
    ("unit", re.compile(r"(\d+(?:\.\d+)?)\s*(?:قطعة|علبة|وحدة|حبة|عبوة|pack|pcs?)")),
]
UNIT_HINTS = [("ml", ("مل",)), ("l", ("لتر", "lt")), ("kg", ("كجم", "كيلو", "kg")),
              ("g", ("جم", "غ")), ("unit", ("قطعة", "علبة", "عبوة"))]


def normalize_unit(unit_text):
    """يرجع (الوحدة، الكمية). الكمية بوحدة الأساس: لتر / كجم / قطعة."""
    text = convert_arabic_indic_numbers(unit_text).lower()
    if not text:
        return "unit", 1.0
    m = MULTI_RE.search(text)
    if m:
        total = float(m.group(1)) * float(m.group(2))
        for unit, hints in UNIT_HINTS:
            if any(h in text for h in hints):
                return unit, total
        return "unit", total
    for unit, pattern in UNIT_PATTERNS:
        m = pattern.search(text)
        if m:
            return unit, float(m.group(1))
    return "unit", 1.0


def to_base_qty(unit, qty):
    if unit in ("ml", "g"):
        return qty / 1000.0
    return qty


BASE_UNIT_LABEL = {"ml": "لتر", "l": "لتر", "g": "كجم", "kg": "كجم", "unit": "قطعة"}


def apply_discount(price, discount_type, discount_value):
    if price is None:
        return None
    dtype = str(discount_type or "").strip().lower()
    dval = to_float(discount_value)
    if price < 0:
        return None
    if dtype == "percentage" and dval is not None:
        return price * (1 - min(max(dval, 0.0), 100.0) / 100)
    if dtype == "fixed" and dval is not None:
        return max(price - max(dval, 0.0), 0.0)
    if dtype == "buy1get1":
        return price / 2
    return price


def safe_csv_cell(value):
    """منع حقن صيغ CSV: خلية نصية تبدأ بـ = + - @ أو تاب/CR تتسبق بفاصلة عليا
    عشان برامج الجداول تعرضها نصًا مش صيغة قابلة للتنفيذ."""
    if isinstance(value, str) and value[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + value
    return value


def process_rows(rows):
    out = []
    for row in rows:
        row = {str(k).strip().lower(): (v if v is not None else "") for k, v in row.items()}
        price = to_float(row.get("price"))
        unit, qty = normalize_unit(row.get("unit", ""))
        base_qty = to_base_qty(unit, qty)
        effective = apply_discount(price, row.get("discount_type"), row.get("discount_value"))
        unit_price = (effective / base_qty) if (effective is not None and base_qty) else None
        out.append({
            "store": str(row.get("store", "")).strip() or "غير محدد",
            "product": str(row.get("product", "")).strip(),
            "product_key": normalize_product_key(row.get("product", "")),
            "price": price,
            "unit": str(row.get("unit", "")).strip(),
            "discount_type": str(row.get("discount_type", "")).strip(),
            "discount_value": str(row.get("discount_value", "")).strip(),
            "normalized_unit": unit,
            "quantity": qty,
            "base_qty": round(base_qty, 4),
            "base_unit": BASE_UNIT_LABEL[unit],
            "effective_price": round(effective, 2) if effective is not None else "",
            "unit_price": round(unit_price, 2) if unit_price is not None else "",
        })
    # ترتيب داخل كل منتج حسب سعر الوحدة (الأرخص = 1)
    groups = {}
    for r in out:
        groups.setdefault(r["product_key"], []).append(r)
    for group in groups.values():
        ranked = sorted(group, key=lambda r: (r["unit_price"] == "", r["unit_price"] or 0))
        for i, r in enumerate(ranked, 1):
            r["rank_in_product"] = i
            r["is_cheapest"] = "yes" if i == 1 else ""
    out.sort(key=lambda r: (r["product_key"], r["rank_in_product"]))
    return out


def process_csv(input_csv, output_csv):
    with open(input_csv, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    out = process_rows(rows)
    fields = ["store", "product", "product_key", "price", "unit", "discount_type",
              "discount_value", "normalized_unit", "quantity", "base_qty", "base_unit",
              "effective_price", "unit_price", "rank_in_product", "is_cheapest"]
    with open(output_csv, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows({k: safe_csv_cell(v) for k, v in r.items()} for r in out)
    print(f"✅ تم حفظ الملف بنجاح: {output_csv} ({len(out)} صف)")
    seen = set()
    for r in out:
        if r["is_cheapest"] == "yes" and r["product_key"] not in seen:
            seen.add(r["product_key"])
            print(f"🏆 {r['product']}: أرخص سعر وحدة عند {r['store']} "
                  f"({r['unit_price']} ج/{r['base_unit']} — العبوة {r['effective_price']} ج)")
    return out


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("🔹 الاستخدام: python waffarly_pricing_ar_csv.py input.csv output.csv")
        sys.exit(1)
    process_csv(sys.argv[1], sys.argv[2])
