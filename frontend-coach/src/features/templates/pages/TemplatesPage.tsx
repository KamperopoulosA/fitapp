import { TemplateCard } from '../components/TemplateCard';
import { mockTemplates } from '../api/mockTemplates';

export function TemplatesPage() {
  const templates = mockTemplates;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">Templates</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-950">Choose the next density session</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Pick one starter template, review the planned work, then start the active session flow.
        </p>
      </div>
      {templates.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      ) : (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
          <h3 className="text-lg font-bold text-slate-950">No templates available</h3>
          <p className="mt-2 text-sm text-slate-600">
            Density Coach needs at least one starter template before a session can begin.
          </p>
        </section>
      )}
    </div>
  );
}
