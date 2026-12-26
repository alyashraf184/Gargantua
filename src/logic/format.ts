/**
 * Turns plain numbers into the short texts players read.
 * Keeping this in one place means a temperature looks the same everywhere.
 */

const ZERO_CELSIUS_IN_KELVIN = 273.15;

/** 1234.5 becomes "1,234.5". Zeros at the end are left out. */
export function formatNumber(value: number, decimals = 0): string {
  const rounded = value.toLocaleString('en-US', { maximumFractionDigits: decimals });
  // Rounding -0.4 gives "-0", which looks silly.
  if (rounded === '-0') return '0';
  // A real minus sign. Some screen readers skip the short dash from the keyboard.
  return rounded.replace('-', '−');
}

/** Compared with our own planet, such as "0.692 × Earth". */
export function formatTimesEarth(value: number, decimals = 3): string {
  return `${formatNumber(value, decimals)} × Earth`;
}

/** The pull of a planet, such as "0.82 g". Earth pulls with 1 g. */
export function formatGravity(relative: number): string {
  return `${relative.toFixed(2)} g`;
}

/** Your weight there: "82% of your weight on Earth" or "2.3 times your weight on Earth". */
export function formatWeight(relative: number): string {
  const share =
    relative >= 2 ? `${formatNumber(relative, 1)} times` : `${formatNumber(relative * 100)}% of`;
  return `${share} your weight on Earth`;
}

/**
 * Very high temperatures are only known roughly, so they are shown to the
 * nearest 10. "1,527" would sound more exact than anybody can be.
 */
function formatDegrees(degrees: number): string {
  const step = Math.abs(degrees) >= 1000 ? 10 : 1;
  return formatNumber(Math.round(degrees / step) * step);
}

/** Scientists count temperature in kelvin (K), which starts at the coldest cold. */
export function formatKelvin(kelvin: number): string {
  return `${formatDegrees(kelvin)} K`;
}

export function formatCelsius(kelvin: number): string {
  return `${formatDegrees(kelvin - ZERO_CELSIUS_IN_KELVIN)} °C`;
}

export function formatFahrenheit(kelvin: number): string {
  return `${formatDegrees((kelvin - ZERO_CELSIUS_IN_KELVIN) * 1.8 + 32)} °F`;
}

/** A length of time given in Earth days, such as "6.1 days" or "17.7 hours". */
export function formatYear(days: number): string {
  if (days < 2) return `${formatNumber(days * 24, 1)} hours`;
  return `${formatNumber(days, 1)} days`;
}

/** "about 41 light-years". One light-year is how far light travels in a year. */
export function formatDistance(lightYears: number): string {
  return `about ${formatNumber(lightYears)} light-years`;
}

/** A countdown in whole seconds: 75 becomes "1:15". */
export const clockText = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
