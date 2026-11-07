import { useMemo, useState } from 'react';
import { CustomTemplateForm } from '../components/CustomTemplateForm';
import { TemplateCard } from '../components/TemplateCard';
import { useCreateTemplateMutation, useTemplatesQuery } from '../hooks';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Sheet } from '../../../shared/components/Sheet';

export function TemplatesPage() {
  const [showBuilder, setShowBuilder] = useState(false);
  const [activeFolder, setActiveFolder] = useState('ALL');
  const [activeLevel, setActiveLevel] = useState('ALL');
  const templatesQuery = useTemplatesQuery();
  const createTemplate = useCreateTemplateMutation();
  const templates = templatesQuery.data ?? [];
  const folders = useMemo(() => ['ALL', ...new Set(templates.map((template) => template.routineFolder ?? 'Strength'))], [templates]);
  const levels = useMemo(() => ['ALL', ...new Set(templates.map((template) => template.level ?? 'INTERMEDIATE'))], [templates]);
  const filteredTemplates = useMemo(
    () => templates.filter((template) =>
      (activeFolder === 'ALL' || (template.routineFolder ?? 'Strength') === activeFolder)
      && (activeLevel === 'ALL' || (template.level ?? 'INTERMEDIATE') === activeLevel)
    ),
    [activeFolder, activeLevel, templates],
  );
  const recommendedTemplates = useMemo(
    () => filteredTemplates.filter((template) => ['Push A', 'Pull A', 'Legs A'].includes(template.name)),
    [filteredTemplates],
  );
  const allTemplates = useMemo(
    () => filteredTemplates.filter((template) => !recommendedTemplates.some((recommended) => recommended.id === template.id)),
    [filteredTemplates, recommendedTemplates],
  );

  return (
    <div className="space-y-7">
      <div className="toolbar-band">
        <div>
          <p className="section-kicker">Routines</p>
          <h1 className="page-title">Timed routines</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <FilterSelect label="Folder" value={activeFolder} values={folders} onChange={setActiveFolder} />
          <FilterSelect label="Level" value={activeLevel} values={levels} onChange={setActiveLevel} />
        </div>
      </div>
      <button
        className="secondary-button w-full sm:w-auto"
        type="button"
        onClick={() => setShowBuilder(true)}
      >
        + New timed routine
      </button>
      {showBuilder && (
        <Sheet title="Timed routine editor" full onClose={() => setShowBuilder(false)}>
            <CustomTemplateForm
              error={createTemplate.error}
              isPending={createTemplate.isPending}
              onCreate={async (input) => {
                await createTemplate.mutateAsync(input);
                setShowBuilder(false);
              }}
            />
        </Sheet>
      )}
      {templatesQuery.isLoading ? (
        <section className="app-card">
          <p className="text-sm font-semibold text-[var(--muted)]">Loading templates...</p>
        </section>
      ) : templatesQuery.isError ? (
        <ApiErrorCard title="Templates unavailable" message={templatesQuery.error.message} actionHref="/today" />
      ) : filteredTemplates.length > 0 ? (
        <div className="space-y-6">
          {recommendedTemplates.length > 0 && (
            <section>
              <h3 className="section-kicker">Recommended</h3>
              <div className="mt-3 grid gap-4 lg:grid-cols-3">
                {recommendedTemplates.map((template) => (
                  <TemplateCard key={template.id} template={template} compact />
                ))}
              </div>
            </section>
          )}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="section-kicker">All Templates</h3>
            </div>
            <div className="mt-3 grid gap-4 lg:grid-cols-3">
              {(allTemplates.length > 0 ? allTemplates : filteredTemplates).map((template) => (
                <TemplateCard key={template.id} template={template} compact />
              ))}
            </div>
          </section>
        </div>
      ) : (
        <section className="app-card">
          <h3 className="text-lg font-bold text-[var(--text)]">No templates available</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Density Coach needs at least one starter template before a session can begin.
          </p>
        </section>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="min-w-36 text-xs font-black uppercase text-[var(--muted)]">
      {label}
      <select
        className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold normal-case tracking-normal text-[var(--text)]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {values.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
    </label>
  );
}
