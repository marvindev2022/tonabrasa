interface SidePickerProps {
  options: string[];
  chosen: string[];
  limit: number;
  onChange: (sides: string[]) => void;
}

export const SidePicker = ({ options, chosen, limit, onChange }: SidePickerProps) => (
  <fieldset className="sides">
    <legend>
      Acompanhamentos ({chosen.length} de {limit})
    </legend>
    {options.map((option) => (
      <label className="check" key={option}>
        <input
          type="checkbox"
          checked={chosen.includes(option)}
          disabled={!chosen.includes(option) && chosen.length >= limit}
          onChange={(event) =>
            onChange(event.target.checked ? [...chosen, option] : chosen.filter((side) => side !== option))
          }
        />
        {option}
      </label>
    ))}
  </fieldset>
);
