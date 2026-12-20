import {
  approvePost,
  calendarItems,
  createDraft,
  createIdea,
  officialStudioAssets,
  publishDue,
  rejectPost,
  schedulePost,
  submitForReview,
} from '../packages/social-engine/src/engine.mjs';
import { readState, updateState } from '../packages/social-engine/src/store.mjs';
import { studioAuthorized } from '../src/lib/social-studio-auth.mjs';

function noStore(res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

export default async function handler(req: any, res: any) {
  noStore(res);
  if (!studioAuthorized(req)) return res.status(401).json({ error: 'Studio is niet beschikbaar.' });
  try {
    if (req.method === 'GET') {
      const state = readState();
      return res.status(200).json({
        brandId: state.brandId,
        livePublish: false,
        assets: officialStudioAssets(),
        ideas: state.ideas,
        posts: state.posts,
        calendar: calendarItems(state),
        publishLog: state.publishLog,
      });
    }
    if (req.method !== 'POST') return res.status(405).end();
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const action = body.action;
    const actor = 'owner';
    if (action === 'create_idea') return res.status(200).json(updateState((state) => createIdea(state, body, actor)));
    if (action === 'create_draft') return res.status(200).json(updateState((state) => createDraft(state, body, actor)));
    if (action === 'submit') return res.status(200).json(updateState((state) => submitForReview(state, body.id, actor)));
    if (action === 'approve') return res.status(200).json(updateState((state) => approvePost(state, body.id, actor, body.comment)));
    if (action === 'reject') return res.status(200).json(updateState((state) => rejectPost(state, body.id, actor, body.comment)));
    if (action === 'schedule') return res.status(200).json(updateState((state) => schedulePost(state, body.id, body.scheduledAt, actor)));
    if (action === 'publish_due') return res.status(200).json({ results: updateState((state) => publishDue(state, new Date(), actor)) });
    return res.status(400).json({ error: 'Onbekende actie.' });
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : 'Studiofout' });
  }
}
