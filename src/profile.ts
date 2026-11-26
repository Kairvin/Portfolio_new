import { liveProjectUrls } from './collection.js';

// Public-facing details. Leave an unavailable URL empty: no broken button is shown.
export const profile = {
  name: 'Kairvin',
  // Add the supplied iPhone-only image URLs here, in display order.
  phoneImages: [] as string[],
  email: '',
  projectUrls: {
    ...liveProjectUrls, sarkar: '', namarupa: '',
    virat: '', meadow: '', landings: '', winter: '',
  } as Record<string, string>,
};
