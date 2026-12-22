const digits = "一二三四五六七八九十";

/** Chinese numeral for the volumes of the directory, 1–10 ("" outside). */
export const numeral = (value: number) => digits[value - 1] ?? "";
