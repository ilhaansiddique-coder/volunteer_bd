import type { CSSProperties } from 'react';
import type { CmsTextStyle } from '@/types';

export const FONT_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Theme Default (Public Sans / Hind Siliguri)', value: '' },
  { label: 'Public Sans (Clean Sans)', value: 'var(--font-public), ui-sans-serif, system-ui, sans-serif' },
  { label: 'Hind Siliguri (Bangla & Bilingual)', value: 'var(--font-bengali), var(--font-public), sans-serif' },
  { label: 'System Sans (Inter / Segoe UI)', value: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif' },
  { label: 'Georgia (Classic Serif)', value: 'Georgia, Cambria, "Times New Roman", serif' },
  { label: 'Monospace (Code / Tabular)', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

export const TITLE_SIZE_OPTIONS = ['', '18px', '20px', '24px', '28px', '32px', '36px', '42px', '48px', '56px'];
export const BODY_SIZE_OPTIONS = ['', '12px', '14px', '15px', '16px', '18px', '20px', '22px'];

export function getCmsStyles(style?: CmsTextStyle | null): {
  containerStyle: CSSProperties | undefined;
  titleStyle: CSSProperties | undefined;
  bodyStyle: CSSProperties | undefined;
  accentTextStyle: CSSProperties | undefined;
  accentBgStyle: CSSProperties | undefined;
  primaryBtnStyle: CSSProperties | undefined;
  secondaryBtnStyle: CSSProperties | undefined;
} {
  if (!style) {
    return {
      containerStyle: undefined,
      titleStyle: undefined,
      bodyStyle: undefined,
      accentTextStyle: undefined,
      accentBgStyle: undefined,
      primaryBtnStyle: undefined,
      secondaryBtnStyle: undefined,
    };
  }

  const font = style.fontFamily || undefined;

  const containerStyle: CSSProperties | undefined =
    font || style.bgColor
      ? {
          ...(font ? { fontFamily: font } : {}),
          ...(style.bgColor ? { backgroundColor: style.bgColor } : {}),
        }
      : undefined;

  const titleStyle: CSSProperties | undefined =
    font || style.titleSize || style.titleColor
      ? {
          ...(font ? { fontFamily: font } : {}),
          ...(style.titleSize ? { fontSize: style.titleSize } : {}),
          ...(style.titleColor ? { color: style.titleColor } : {}),
        }
      : undefined;

  const bodyStyle: CSSProperties | undefined =
    font || style.bodySize || style.bodyColor
      ? {
          ...(font ? { fontFamily: font } : {}),
          ...(style.bodySize ? { fontSize: style.bodySize } : {}),
          ...(style.bodyColor ? { color: style.bodyColor } : {}),
        }
      : undefined;

  const accentTextStyle: CSSProperties | undefined = style.accentColor
    ? { color: style.accentColor }
    : undefined;

  const accentBgStyle: CSSProperties | undefined = style.accentColor
    ? { backgroundColor: style.accentColor, borderColor: style.accentColor }
    : undefined;

  const primaryBg = style.primaryBtnBg || style.accentColor;
  const primaryBtnStyle: CSSProperties | undefined =
    primaryBg || style.primaryBtnText
      ? {
          ...(primaryBg ? { backgroundColor: primaryBg, borderColor: primaryBg } : {}),
          ...(style.primaryBtnText ? { color: style.primaryBtnText } : {}),
        }
      : undefined;

  const secondaryBtnStyle: CSSProperties | undefined =
    style.secondaryBtnBg || style.secondaryBtnText
      ? {
          ...(style.secondaryBtnBg
            ? { backgroundColor: style.secondaryBtnBg, borderColor: style.secondaryBtnBg }
            : {}),
          ...(style.secondaryBtnText ? { color: style.secondaryBtnText } : {}),
        }
      : undefined;

  return {
    containerStyle,
    titleStyle,
    bodyStyle,
    accentTextStyle,
    accentBgStyle,
    primaryBtnStyle,
    secondaryBtnStyle,
  };
}
