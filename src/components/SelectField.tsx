import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

interface Props {
  name: string
  label: string
  options: readonly (readonly string[])[]
  defaultValue?: string
}

export function SelectField({ name, label, options, defaultValue }: Props) {
  return (
    <label>
      {label}
      <NativeSelect name={name} defaultValue={defaultValue} className="tw:h-10 tw:bg-background">
        {options.map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>{text}</NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  )
}
