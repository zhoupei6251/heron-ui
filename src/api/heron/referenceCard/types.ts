export type ReferenceCardStatus = 'raw' | 'adapted' | 'retired';
export type ReferenceCardFilter = '' | 'draft' | 'on-shelf' | 'retired';

export interface ReferenceCardQuery extends PageQuery {
  status: ReferenceCardFilter;
  sourceRepo?: string;
  keyword?: string;
}

export interface ReferenceCardRow {
  id: string;
  cardKey: string;
  title: string;
  sourceRepo: string;
  sourcePath: string;
  sourceUrl?: string | null;
  legacyCardId?: string | null;
  status: ReferenceCardStatus;
  version: number;
  updateTime?: string | null;
  onShelf: boolean;
}

export interface ReferenceCardDraft {
  useCase?: string;
  firstView?: string;
  keyChange?: string;
  pitfalls?: string;
  startMs?: number;
  endMs?: number;
  relatedCardId?: string;
}

export interface ReferenceCardDetail {
  card: ReferenceCardRow;
  rawBody: string;
  adaptedBody?: string | null;
  draft?: ReferenceCardDraft | null;
}

export interface ReferenceCardOption {
  id: string;
  title: string;
}
