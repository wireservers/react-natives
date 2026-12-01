import { tv } from 'tailwind-variants';
export {
  passwordInputStyle as maskedInputStyle,
  passwordInputFieldStyle as maskedInputFieldStyle,
} from '../password-input/styles';

export const maskedInputRevealStyle = tv({
  base: 'items-center justify-center px-3 self-stretch',
  variants: { isDisabled: { true: 'opacity-50' } },
});

export const maskedInputRevealTextStyle = tv({
  base: 'text-xs font-medium',
  variants: {
    isRevealed: { true: 'text-primary-600', false: 'text-typography-500' },
  },
  defaultVariants: { isRevealed: false },
});
