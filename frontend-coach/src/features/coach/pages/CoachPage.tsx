import { useEffect, useState } from 'react';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type {
  ExperienceLevelDto,
  ProgressionAggressivenessDto,
  UpdateTrainingProfileRequestDto,
} from '../../../shared/api/dtos';
import { useCoachInsightQuery, useTrainingProfileQuery, useUpdateTrainingProfileMutation } from '../hooks';

const experienceLevels: ExperienceLevelDto[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
const aggressivenessLevels: ProgressionAggressivenessDto[] = ['CONSERVATIVE', 'BALANCED', 'AGGRESSIVE'];

const defaultProfile: UpdateTrainingProfileRequestDto = {
  goal: 'Build strength-endurance with calisthenics density work',
  experienceLevel: 'INTERMEDIATE',
  trainingDaysPerWeek: 3,
  preferredSessionMinutes: 30,
  equipment: ['rings', 'pull-up bar', 'parallel bars'],
  constraintNotes: '',
  progressionAggressiveness: 'BALANCED',
};

export function CoachPage() {
  const insightQuery = useCoachInsightQuery();
  const profileQuery = useTrainingProfileQuery();
  const updateProfile = useUpdateTrainingProfileMutation();
  const [profileDraft, setProfileDraft] = useState<UpdateTrainingProfileRequestDto>(defaultProfile);

  useEffect(() => {
    if (profileQuery.data) {
      setProfileDraft({
        goal: profileQuery.data.goal,
        experienceLevel: profileQuery.data.experienceLevel,
        trainingDaysPerWeek: profileQuery.data.trainingDaysPerWeek,
        preferredSessionMinutes: profileQuery.data.preferredSessionMinutes,
        equipment: profileQuery.data.equipment,
        constraintNotes: profileQuery.data.constraintNotes,
        progressionAggressiveness: profileQuery.data.progressionAggressiveness,
      });
    }
  }, [profileQuery.data]);

  const insight = insightQuery.data;
  const coachTone = insight?.aiStatus === 'GENERATED'
    ? 'ready'
    : insight?.aiStatus === 'ERROR' || insight?.aiStatus === 'REJECTED'
    ? 'work'
    : 'review';

  return (
    <div className="space-y-6">
      <div className="toolbar-band">
        <div>
          <p className="section-kicker">Coach</p>
          <h2 className="page-title">Private AI-ready progression</h2>
        </div>
        <StatusPill label={insight?.aiStatus ?? 'Loading'} tone={coachTone} />
      </div>

      {insightQuery.isError ? (
        <ApiErrorCard title="Coach unavailable" message={insightQuery.error.message} actionHref="/today" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <Card title={insight?.headline ?? 'Coach insight'} action={<StatusPill label={insight?.aiStatus ?? 'Loading'} tone={coachTone} />}>
            {insight ? (
              <div className="space-y-4">
                {insight.aiStatus === 'PENDING' && (
                  <p className="rounded-lg bg-[#eef0ff] px-4 py-3 text-sm font-bold text-[#303a8f]">
                    Coach insight is generating. This card refreshes automatically while the deterministic target is ready to use.
                  </p>
                )}
                <p className="text-lg font-black leading-7 text-[#111318]">{insight.summary}</p>
                <div className="rounded-lg bg-[#f8faf8] p-4">
                  <p className="text-xs font-black uppercase tracking-[0.14em] text-[#58716c]">Next target</p>
                  <p className="mt-2 text-xl font-black text-[#111318]">{insight.nextTargetText}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <ListBlock title="Cues" items={insight.coachingCues} empty="No extra cues yet." />
                  <ListBlock title="Flags" items={insight.riskFlags} empty="No active flags." />
                </div>
              </div>
            ) : (
              <p className="text-sm font-semibold text-[#686a73]">Loading coach insight...</p>
            )}
          </Card>

          <Card title="Training profile" action={<StatusPill label="Personalization" tone="ready" />}>
            {profileQuery.isError ? (
              <p className="text-sm font-bold text-rose-700">{profileQuery.error.message}</p>
            ) : (
              <form
                className="space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  updateProfile.mutate(profileDraft);
                }}
              >
                <label className="form-label" htmlFor="profile-goal">
                  Goal
                  <input
                    id="profile-goal"
                    className="form-input"
                    value={profileDraft.goal}
                    onChange={(event) => setProfileDraft((draft) => ({ ...draft, goal: event.target.value }))}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="form-label" htmlFor="profile-experience">
                    Level
                    <select
                      id="profile-experience"
                      className="form-input"
                      value={profileDraft.experienceLevel}
                      onChange={(event) => setProfileDraft((draft) => ({ ...draft, experienceLevel: event.target.value as ExperienceLevelDto }))}
                    >
                      {experienceLevels.map((level) => <option key={level} value={level}>{level}</option>)}
                    </select>
                  </label>
                  <label className="form-label" htmlFor="profile-aggression">
                    Progression
                    <select
                      id="profile-aggression"
                      className="form-input"
                      value={profileDraft.progressionAggressiveness}
                      onChange={(event) => setProfileDraft((draft) => ({ ...draft, progressionAggressiveness: event.target.value as ProgressionAggressivenessDto }))}
                    >
                      {aggressivenessLevels.map((level) => <option key={level} value={level}>{level}</option>)}
                    </select>
                  </label>
                  <label className="form-label" htmlFor="profile-days">
                    Days / week
                    <input
                      id="profile-days"
                      className="form-input"
                      min={1}
                      max={7}
                      type="number"
                      value={profileDraft.trainingDaysPerWeek}
                      onChange={(event) => setProfileDraft((draft) => ({ ...draft, trainingDaysPerWeek: Number(event.target.value) }))}
                    />
                  </label>
                  <label className="form-label" htmlFor="profile-minutes">
                    Minutes
                    <input
                      id="profile-minutes"
                      className="form-input"
                      min={10}
                      max={180}
                      type="number"
                      value={profileDraft.preferredSessionMinutes}
                      onChange={(event) => setProfileDraft((draft) => ({ ...draft, preferredSessionMinutes: Number(event.target.value) }))}
                    />
                  </label>
                </div>
                <label className="form-label" htmlFor="profile-equipment">
                  Equipment
                  <input
                    id="profile-equipment"
                    className="form-input"
                    value={profileDraft.equipment.join(', ')}
                    onChange={(event) => setProfileDraft((draft) => ({
                      ...draft,
                      equipment: event.target.value.split(',').map((item) => item.trim()).filter(Boolean),
                    }))}
                  />
                </label>
                <label className="form-label" htmlFor="profile-constraints">
                  Constraints
                  <textarea
                    id="profile-constraints"
                    className="form-input min-h-24"
                    value={profileDraft.constraintNotes}
                    onChange={(event) => setProfileDraft((draft) => ({ ...draft, constraintNotes: event.target.value }))}
                  />
                </label>
                <button className="primary-button w-full" disabled={updateProfile.isPending} type="submit">
                  {updateProfile.isPending ? 'Saving...' : 'Save Profile'}
                </button>
                {updateProfile.isSuccess && (
                  <p className="rounded-lg bg-[#e8fbf8] px-4 py-3 text-sm font-bold text-[#006f64]">
                    Training profile saved for future coach insights.
                  </p>
                )}
                {updateProfile.isError && (
                  <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
                    {updateProfile.error.message}
                  </p>
                )}
              </form>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

function ListBlock({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="rounded-lg border border-[#d9dde2] bg-white p-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[#58716c]">{title}</p>
      <ul className="mt-3 space-y-2 text-sm font-semibold text-[#30323b]">
        {(items.length > 0 ? items : [empty]).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
