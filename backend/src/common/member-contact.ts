export function memberPhoneVariants(value: string): string[] {
  const latin = value.replace(/[০-৯]/g, char => String('০১২৩৪৫৬৭৮৯'.indexOf(char)));
  if (!/^[+\d\s()-]+$/.test(latin)) return [];
  let digits = latin.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^8801\d{9}$/.test(digits)) digits = digits.slice(2);
  if (/^1\d{9}$/.test(digits)) digits = '0' + digits;
  if (/^01\d{9}$/.test(digits)) return [digits, '88' + digits, '0088' + digits];
  return /^\d{8,15}$/.test(digits) ? [digits, '00' + digits] : [];
}
