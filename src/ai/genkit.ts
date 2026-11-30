import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';
import dotenv from 'dotenv';
import { WRITER_MODEL } from './models';

// Load environment variables from .env file for local development
if (process.env.NODE_ENV !== 'production') {
  dotenv.config({ path: '.env' });
}

/** Both model names live in ./models, so a page can show them without loading Genkit. */
export { REVIEWER_MODEL, WRITER_MODEL } from './models';

export const ai = genkit({
  plugins: [googleAI()],
  model: WRITER_MODEL,
});
