import type { View, TextInput, Pressable } from 'react-native';
import type { PasswordInputSize } from '../password-input';
import type { MaskedInputRevealPermission } from './permissions';

export type MaskedInputSize = PasswordInputSize;

export interface MaskedInputContextValue {
  isRevealed: boolean;
  /** Seconds left before the value is masked again (0 when masked). */
  secondsLeft: number;
  reveal: () => void;
  hide: () => void;
  size: MaskedInputSize;
  isDisabled: boolean;
  /** Whether the current user may reveal the value (role binding). */
  canReveal: boolean;
  unauthorizedBehavior: 'hide' | 'disable';
}

export interface MaskedInputProps
  extends React.ComponentPropsWithoutRef<typeof View>,
    MaskedInputRevealPermission {
  className?: string;
  size?: MaskedInputSize;
  isDisabled?: boolean;
  /** How long the real text stays visible after pressing reveal, in ms. Default 3000. */
  revealDuration?: number;
  /** Called when the value is revealed. */
  onReveal?: () => void;
  /** Called when the value is masked again (timeout, manual hide, or unmount). */
  onHide?: () => void;
}

export interface MaskedInputFieldProps
  extends React.ComponentPropsWithoutRef<typeof TextInput> {
  className?: string;
}

export interface MaskedInputRevealProps
  extends React.ComponentPropsWithoutRef<typeof Pressable> {
  className?: string;
  /** Show the remaining seconds while revealed. Default true. */
  showCountdown?: boolean;
  /** Labels. Defaults: "Show" / "Hide". */
  showLabel?: string;
  hideLabel?: string;
}

