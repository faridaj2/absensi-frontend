import { Input, Label, ListBox, ListBoxItem, Select, TextField } from '@heroui/react';

export function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label className="text-sm font-medium text-text-primary">{label}</Label>}
      {children}
    </div>
  );
}

export function TextInput({ className = '', ...props }) {
  return (
    <TextField fullWidth className={className}>
      <Input {...props} />
    </TextField>
  );
}

const SEMUA = '__semua__';

export function SelectInput({ options = [], placeholder, className = '', value, onChange, disabled, name, ...props }) {
  const selected = value === '' || value == null ? SEMUA : String(value);

  return (
    <Select
      fullWidth
      isDisabled={disabled}
      selectedKey={selected}
      onSelectionChange={(key) => {
        onChange?.({ target: { name, value: key === SEMUA ? '' : String(key) } });
      }}
      className={className}
      {...props}
    >
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {placeholder && <ListBoxItem id={SEMUA}>{placeholder}</ListBoxItem>}
          {options.map((o) => (
            <ListBoxItem key={String(o.value)} id={String(o.value)}>
              {o.label}
            </ListBoxItem>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
