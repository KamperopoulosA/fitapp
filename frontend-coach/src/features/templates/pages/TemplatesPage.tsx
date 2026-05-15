import { useMemo, useState } from 'react';
import { CustomTemplateForm } from '../components/CustomTemplateForm';
import { TemplateCard } from '../components/TemplateCard';
import { useCreateTemplateMutation, useTemplatesQuery } from '../hooks';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';

export function TemplatesPage() {
  const [showBuilder, setShowBuilder] = useState(false);
  const templatesQuery = useTemplatesQuery();
  const createTemplate = useCreateTemplateMutation();
  const templates = templatesQuery.data ?? [];
  const recommendedTemplates = useMemo(
    () => templates.filter((template) => ['Push A', 'Pull A', 'Legs A'].includes(template.name)),
    [templates],
  );
  const allTemplates = useMemo(
    () => templates.filter((template) => !recommendedTemplates.some((recommended) => recommended.id === template.id)),
    [recommendedTemplates, templates],
  );

  return (
    <div className="space-y-7">
      <div>
        <p className="section-kicker">Templates</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-black tracking-tight text-[#141722] sm:text-5xl">
          Choose the next density session
        </h2>
        <p className="mt-3 max-w-2xl text-base font-medium leading-7 text-[#3f414a]">
          Pick one starter template, review the planned work, then start the active session flow.
        </p>
      </div>
      <button
        className="secondary-button w-full sm:w-auto"
        type="button"
        onClick={() => setShowBuilder(true)}
      >
        + Create Custom Template
      </button>
      {showBuilder && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 px-4 py-6">
          <div className="mx-auto max-w-3xl">
            <div className="mb-3 flex justify-end">
              <button
                className="secondary-button bg-white"
                type="button"
                onClick={() => setShowBuilder(false)}
              >
                Close
              </button>
            </div>
            <CustomTemplateForm
              error={createTemplate.error}
              isPending={createTemplate.isPending}
              onCreate={async (input) => {
                await createTemplate.mutateAsync(input);
                setShowBuilder(false);
              }}
            />
          </div>
        </div>
      )}
      {templatesQuery.isLoading ? (
        <section className="app-card">
          <p className="text-sm font-semibold text-slate-600">Loading templates...</p>
        </section>
      ) : templatesQuery.isError ? (
        <ApiErrorCard title="Templates unavailable" message={templatesQuery.error.message} actionHref="/today" />
      ) : templates.length > 0 ? (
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
              <button className="text-xs font-black uppercase tracking-[0.14em] text-[#00796d]" type="button" onClick={() => setShowBuilder(true)}>
                + Create New
              </button>
            </div>
            <div className="mt-3 grid gap-4 lg:grid-cols-3">
              {(allTemplates.length > 0 ? allTemplates : templates).map((template) => (
                <TemplateCard key={template.id} template={template} compact />
              ))}
            </div>
          </section>
        </div>
      ) : (
        <section className="app-card">
          <h3 className="text-lg font-bold text-slate-950">No templates available</h3>
          <p className="mt-2 text-sm text-slate-600">
            Density Coach needs at least one starter template before a session can begin.
          </p>
        </section>
      )}
    </div>
  );
}
