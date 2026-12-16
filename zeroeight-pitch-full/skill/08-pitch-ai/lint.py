#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
lint.py — одна проверка запрещённых слов для всех документов (HISTORY.md раздел 4,
SKILL.md раздел 3). Работает по готовому HTML: теги убираются, &mdash; и другие
сущности раскрываются, слова ищутся целиком (compromise и contractor не ловятся).

  errors(html, ps_ok=False)  -> список нарушений (пустой = чисто)
  lint(html, ps_ok=False)    -> sys.exit с понятным текстом, если есть нарушения

ps_ok=True — для книжки, где P.S. владельцу пока разрешён (решение Кирилла, D-вопрос).
money_ok=True — где деньги в тексте по делу: пример в цифрах langs, цена по просьбе (show_price).
Новое запрещённое слово добавлять сюда, в RULES, и больше нигде.
"""
import html as H, re, sys

# (шаблон, что сказать). Все без учёта регистра.
# старые тарифы и «+ VAT» — никогда, даже когда цену можно (show_price): одна цена £99 без VAT
OLD_PRICE = (r"£\s?(?:139|149|459|899|79)\b|\+\s?VAT\b", "старая цена или «+ VAT»: одна цена £99 без VAT (05.12.2026)")
RULES = [
    (r"(?<![\w-])free\b(?!-)", "free: бесплатное только на сайте"),
    (r"\bminutes?\b(?!(?:['’]s?)? walk)|\b\d+\s?mins?\b", "минуты: пишем «a little of your time»"),
    (r"\bpromis", "promise: вместо обещаний — «We don't control what AI says…»"),
    (r"\bguarant", "guarantee"),
    (r"\bno contract\b|\bcontract\b", "«No contract»/contract"),
    (r"\bthen you decide\b", "«Then you decide»"),
    (r"\bKir\b", "Kir: пишем Kirill"),
    (r"—|–", "длинное тире: заменить запятой, точкой или двоеточием"),
    (r"\bSAMPLE\b", "SAMPLE: ответы со штампом SAMPLE владельцам не печатать"),
]
# наша цена, не цены меню из отзывов: сумма рядом со словами про оплату
_PAY = r"(?:setup|subscription|invoice|vat)"
MONEY = (rf"£\s?99\b|\b99\s?(?:pounds|gbp)\b|\bgbp\s?99\b|\bninety[- ]nine pounds\b|£\s?\d[\d,]*(?=[^.£]{{0,40}}\b{_PAY}\b)|\b{_PAY}\b[^.£]{{0,40}}£\s?\d",
         "цена: на старте не пишется, если нужна — одна £99 (решение 05.12.2026)")
PS = (r"\bP\.?\s?S\b\.?", "P.S.")
CASE = {r"\bKir\b", PS[0], r"\bSAMPLE\b"}     # с учётом регистра: Kir, P.S./PS
# Составные слова, где free — часть описания блюда или места, а не «бесплатно»
FREE_OK = r"\b(gluten|dairy|sugar|nut|meat|alcohol|step|wheat|egg|soy|lactose|caffeine|stress|hands|car|smoke|cruelty|plastic)[ -]free\b"


def _text(html):
    t = re.sub(r"<style.*?</style>|<script.*?</script>", " ", html, flags=re.S | re.I)
    t = re.sub(r"<[^>]+>", " ", t)
    t = H.unescape(t)
    return re.sub(r"\s+", " ", t)


def errors(html, ps_ok=False, money_ok=False):
    t = re.sub(FREE_OK, " ", _text(html), flags=re.I)
    out = []
    for pat, why in RULES + [OLD_PRICE] + ([] if ps_ok else [PS]) + ([] if money_ok else [MONEY]):
        m = re.search(pat, t, 0 if pat in CASE else re.I)
        if m:
            a = max(0, m.start() - 30)
            out.append(f"{why}  …{t[a:m.end() + 30].strip()}…")
    return out


def lint(html, ps_ok=False, money_ok=False):
    e = errors(html, ps_ok, money_ok)
    if e:
        sys.exit("!! в тексте запрещённое:\n   " + "\n   ".join(e))
