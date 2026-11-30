import { PREVIEW } from './env';
import { demoApi } from './demoApi';
import { liveApi } from './liveApi';
export const api = PREVIEW ? demoApi : liveApi;
