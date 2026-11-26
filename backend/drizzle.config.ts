import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

import { DATABASE_URL } from './src/configs/env';

export default defineConfig({
    out: './drizzle',
    schema: './src/models',
    dialect: 'postgresql',
    dbCredentials: {
        url: DATABASE_URL,
    },
});
