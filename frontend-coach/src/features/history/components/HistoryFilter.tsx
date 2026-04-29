type HistoryFilterProps = {
  options: string[];
  value: string;
  onChange: (value: string) => void;
};

export function HistoryFilter({ options, value, onChange }: HistoryFilterProps) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-700">Filter</span>
      <select
        className="mt-2 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

