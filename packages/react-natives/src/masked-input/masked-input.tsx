import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, TextInput, Pressable, Text } from 'react-native';
import { createComponentContext } from '../utils/create-context';
import type {
  MaskedInputProps,
  MaskedInputFieldProps,
  MaskedInputRevealProps,
  MaskedInputContextValue,
} from './types';
import {
  maskedInputStyle,
  maskedInputFieldStyle,
  maskedInputRevealStyle,
  maskedInputRevealTextStyle,
} from './styles';
import { resolveCanReveal } from './permissions';

export const [MaskedInputProvider, useMaskedInputContext] =
  createComponentContext<MaskedInputContextValue>('MaskedInput');

export const MaskedInput = React.forwardRef<
  React.ElementRef<typeof View>,
  MaskedInputProps
>(
  (
    {
      className,
      size = 'md',
      isDisabled = false,
      revealDuration = 3000,
      onReveal,
      onHide,
      revealRoles,
      userRoles,
      canReveal: canRevealProp,
      unauthorizedBehavior = 'hide',
      children,
      ...props
    },
    ref,
  ) => {
    const canReveal = resolveCanReveal({ revealRoles, userRoles, canReveal: canRevealProp });
    const [isRevealed, setIsRevealed] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const ticker = useRef<ReturnType<typeof setInterval> | null>(null);
    const revealedRef = useRef(false);
    const onHideRef = useRef(onHide);
    onHideRef.current = onHide;

    const clearTimers = () => {
      if (timeout.current) clearTimeout(timeout.current);
      if (ticker.current) clearInterval(ticker.current);
      timeout.current = ticker.current = null;
    };

    const hide = useCallback(() => {
      clearTimers();
      setSecondsLeft(0);
      setIsRevealed(false);
      if (revealedRef.current) {
        revealedRef.current = false;
        onHideRef.current?.();
      }
    }, []);

    const reveal = useCallback(() => {
      if (isDisabled || !canReveal) return;
      clearTimers();
      const endsAt = Date.now() + revealDuration;
      revealedRef.current = true;
      setIsRevealed(true);
      setSecondsLeft(Math.ceil(revealDuration / 1000));
      onReveal?.();
      ticker.current = setInterval(() => {
        setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
      }, 250);
      timeout.current = setTimeout(hide, revealDuration);
    }, [isDisabled, canReveal, revealDuration, onReveal, hide]);

    // Re-mask when disabled, and never leave timers running after unmount.
    // Re-mask immediately if disabled or the user's permission is revoked.
    useEffect(() => {
      if (isDisabled || !canReveal) hide();
    }, [isDisabled, canReveal, hide]);
    useEffect(() => () => hide(), [hide]);

    return (
      <MaskedInputProvider
        value={{ isRevealed, secondsLeft, reveal, hide, size, isDisabled, canReveal, unauthorizedBehavior }}
      >
        <View
          ref={ref}
          className={maskedInputStyle({ size, isDisabled, class: className })}
          {...props}
        >
          {children}
        </View>
      </MaskedInputProvider>
    );
  },
);
MaskedInput.displayName = 'MaskedInput';

export const MaskedInputField = React.forwardRef<
  React.ElementRef<typeof TextInput>,
  MaskedInputFieldProps
>(({ className, editable, ...props }, ref) => {
  const { isRevealed, size, isDisabled } = useMaskedInputContext();
  return (
    <TextInput
      ref={ref}
      secureTextEntry={!isRevealed}
      editable={isDisabled ? false : editable}
      autoCorrect={false}
      autoCapitalize="none"
      className={maskedInputFieldStyle({ size, class: className })}
      {...props}
    />
  );
});
MaskedInputField.displayName = 'MaskedInputField';

export const MaskedInputReveal = React.forwardRef<
  React.ElementRef<typeof Pressable>,
  MaskedInputRevealProps
>(
  (
    {
      className,
      children,
      showCountdown = true,
      showLabel = 'Show',
      hideLabel = 'Hide',
      ...props
    },
    ref,
  ) => {
    const { isRevealed, secondsLeft, reveal, hide, isDisabled, canReveal, unauthorizedBehavior } =
      useMaskedInputContext();
    if (!canReveal && unauthorizedBehavior === 'hide') return null;
    const blocked = isDisabled || !canReveal;
    return (
      <Pressable
        ref={ref}
        onPress={isRevealed ? hide : reveal}
        disabled={blocked}
        className={maskedInputRevealStyle({ isDisabled: blocked, class: className })}
        accessibilityRole="button"
        accessibilityLabel={
          !canReveal
            ? 'Show value (not permitted)'
            : isRevealed
              ? `Hide value, ${secondsLeft} seconds left`
              : 'Show value'
        }
        accessibilityState={{ disabled: blocked, expanded: isRevealed }}
        {...props}
      >
        {children ?? (
          <Text className={maskedInputRevealTextStyle({ isRevealed })}>
            {isRevealed
              ? `${hideLabel}${showCountdown ? ` (${secondsLeft})` : ''}`
              : showLabel}
          </Text>
        )}
      </Pressable>
    );
  },
);
MaskedInputReveal.displayName = 'MaskedInputReveal';
