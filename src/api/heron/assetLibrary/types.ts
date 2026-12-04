export type AssetType = 'CHARACTER' | 'SCENE' | 'PROP' | 'STYLE' | 'BGM' | 'VOICE';
export type AssetStatus = 'active' | 'archived';
export type AssetSelectionMode = 'AUTO' | 'PREFERRED' | 'PINNED';

export interface AssetQuery extends PageQuery {
  assetType?: AssetType | '';
  name?: string;
  status?: AssetStatus | '';
  params?: Record<string, unknown>;
}

export interface AssetVersion {
  id: string;
  assetId: string;
  versionNo: number;
  prompt?: string;
  generationConfig?: string;
  manifestJson?: string;
  previewArtifactId?: string;
  license?: string;
  source?: string;
  compatibility?: string;
  contentHash?: string;
  status: AssetStatus;
  createTime?: string;
}

export interface Asset {
  id: string;
  assetType: AssetType;
  code: string;
  name: string;
  description?: string;
  status: AssetStatus;
  currentVersionId?: string;
  coverArtifactId?: string;
  tags?: string;
  createTime?: string;
  updateTime?: string;
  versions?: AssetVersion[];
}

export interface AssetForm {
  id?: string;
  assetType: AssetType;
  code: string;
  name: string;
  description?: string;
  tags?: string;
  coverArtifactId?: string;
}

export interface AssetVersionForm {
  assetId: string;
  prompt?: string;
  generationConfig?: string;
  manifestJson?: string;
  previewArtifactId?: string;
  license?: string;
  source?: string;
  compatibility?: string;
  contentHash?: string;
}
