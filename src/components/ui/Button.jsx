import { Button as HeroButton } from '@heroui/react';

const VARIANTS = {
  primary: 'primary',
  secondary: 'outline',
  ghost: 'ghost',
  danger: 'danger-soft',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabled = false,
  type = 'button',
  ...props
}) {
  return (
    <HeroButton
      type={type}
      variant={VARIANTS[variant] ?? 'primary'}
      size={size === 'sm' ? 'sm' : 'md'}
      isDisabled={disabled}
      className={className}
      {...props}
    >
      {children}
    </HeroButton>
  );
}
