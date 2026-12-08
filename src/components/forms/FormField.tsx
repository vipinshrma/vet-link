import React, { forwardRef, useState } from 'react';
import { View, Text, TextInput, TextInputProps, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
  helperText?: string;
  /** Adds a show/hide toggle and hides the text by default. */
  isPassword?: boolean;
  containerClassName?: string;
}

const COLORS = {
  border: '#cbd5e1', // secondary-300
  focus: '#0ea5e9', // primary-500
  error: '#ef4444',
  placeholder: '#94a3b8', // secondary-400
  icon: '#64748b', // secondary-500
};

/**
 * Labelled text input used across forms.
 * Layout: label (14/medium) → 8pt → 52pt input → 6pt → error or helper text.
 * Every field reserves the same structure so labels and inputs line up
 * on one left edge and the vertical rhythm stays on the 4/8pt grid.
 */
const FormField = forwardRef<TextInput, FormFieldProps>(
  (
    { label, error, helperText, isPassword, containerClassName = '', onFocus, onBlur, ...inputProps },
    ref
  ) => {
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);

    const borderColor = error ? COLORS.error : focused ? COLORS.focus : COLORS.border;

    return (
      <View className={containerClassName}>
        <Text className="text-sm font-inter-medium text-secondary-700 mb-2">{label}</Text>

        <View
          className={`flex-row items-center rounded-xl px-4 ${error ? 'bg-error/5' : 'bg-white'}`}
          style={{ height: 52, borderWidth: 1.5, borderColor }}
        >
          <TextInput
            ref={ref}
            className="font-inter flex-1 text-base text-secondary-900"
            style={{ height: '100%', paddingVertical: 0 }}
            placeholderTextColor={COLORS.placeholder}
            secureTextEntry={isPassword ? hidden : inputProps.secureTextEntry}
            accessibilityLabel={label}
            accessibilityHint={error}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            {...inputProps}
          />

          {isPassword && (
            <Pressable
              onPress={() => setHidden((h) => !h)}
              hitSlop={12}
              className="ml-2 h-11 w-11 -mr-3 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel={hidden ? `Show ${label.toLowerCase()}` : `Hide ${label.toLowerCase()}`}
            >
              <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={COLORS.icon} />
            </Pressable>
          )}
        </View>

        {error ? (
          <View className="flex-row items-center mt-1.5" accessibilityRole="alert">
            <Ionicons name="alert-circle" size={14} color={COLORS.error} />
            <Text className="font-inter text-error text-sm ml-1 flex-1">{error}</Text>
          </View>
        ) : helperText ? (
          <Text className="font-inter text-secondary-500 text-sm mt-1.5">{helperText}</Text>
        ) : null}
      </View>
    );
  }
);

FormField.displayName = 'FormField';

export default FormField;
