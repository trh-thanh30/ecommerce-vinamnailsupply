export const PRODUCT_IMPORT_PARSE_JOB_ID = (sessionId: string) =>
  `product-import:parse:${sessionId}`;

export const PRODUCT_IMPORT_COMMIT_JOB_ID = (sessionId: string) =>
  `product-import:commit:${sessionId}`;
