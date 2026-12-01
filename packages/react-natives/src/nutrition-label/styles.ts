import { tv } from 'tailwind-variants';

// Black-on-white is required by 21 CFR 101.9(d)(1)(i); intentionally not themed.
export const nutritionLabelStyle = tv({
  slots: {
    root: 'self-start border border-black bg-white p-1.5',
    title: 'font-black text-black leading-none',
    text: 'text-black',
    bold: 'font-bold text-black',
    thick: 'bg-black h-[10px] my-0.5',
    medium: 'bg-black h-[5px] my-0.5',
    hair: 'bg-black h-px',
    calories: 'font-black text-black leading-none',
    footnote: 'text-black',
  },
  variants: {
    size: {
      sm: { root: 'w-60', title: 'text-3xl', text: 'text-xs', bold: 'text-xs', calories: 'text-3xl', footnote: 'text-[9px]' },
      md: { root: 'w-72', title: 'text-4xl', text: 'text-sm', bold: 'text-sm', calories: 'text-4xl', footnote: 'text-[10px]' },
      lg: { root: 'w-96', title: 'text-5xl', text: 'text-base', bold: 'text-base', calories: 'text-5xl', footnote: 'text-xs' },
    },
  },
  defaultVariants: { size: 'md' },
});
