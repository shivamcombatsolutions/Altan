export function toDecimalString(num: number): string {
  const str = String(num);
  const match = str.match(/^([+-]?\d+)(?:\.(\d+))?e([+-]\d+)$/i);
  if (!match) return str;

  const sign = num < 0 ? "-" : "";
  const integerPart = Math.abs(parseInt(match[1], 10));
  const fractionalPart = match[2] || "";
  const exponent = parseInt(match[3], 10);

  if (exponent < 0) {
    const absExponent = Math.abs(exponent);
    const combined = String(integerPart) + fractionalPart;
    const padLength = absExponent + combined.length - String(integerPart).length;
    const padded = combined.padStart(padLength, "0");
    return sign + "0." + padded.slice(0, absExponent - 1) + padded.slice(absExponent - 1);
  } else {
    const combined = String(integerPart) + fractionalPart;
    const shift = exponent - fractionalPart.length;
    if (shift >= 0) {
      return sign + combined + "0".repeat(shift);
    } else {
      const splitIndex = String(integerPart).length + exponent;
      return sign + combined.slice(0, splitIndex) + "." + combined.slice(splitIndex);
    }
  }
}

export function validateMaxDecimals(this: any, value: number | undefined | null): boolean {
  if (value === undefined || value === null) return true;

  const original = this?.originalValue;
  let decimalStr = "";
  if (original !== undefined && original !== null) {
    const origStr = String(original);
    if (origStr.includes("e") || origStr.includes("E")) {
      decimalStr = toDecimalString(Number(original));
    } else {
      decimalStr = origStr;
    }
  } else {
    decimalStr = toDecimalString(value);
  }

  const parts = decimalStr.split(".");
  return parts.length < 2 || parts[1].length <= 3;
}
