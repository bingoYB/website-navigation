const digits = "一二三四五六七八九";

/** Chinese numeral, 1–99 ("" outside): volumes of the directory, sticks of /ask. */
export function numeral(value: number) {
  if (!(value >= 1 && value <= 99)) return "";
  const tens = Math.floor(value / 10);
  return (
    (tens > 1 ? digits[tens - 1] : "") +
    (tens ? "十" : "") +
    (digits[(value % 10) - 1] ?? "")
  );
}
