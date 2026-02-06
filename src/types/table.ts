export type TableColumn = "id" | "productName" | "sales" | "status" | "remark";

/** Ghost Fill 建议：单选用 value，多选用 options */
export interface GhostSuggestion {
  value?: string;
  options?: string[];
}

export interface TableRow {
  id: number;
  productName: string;
  sales: string;
  status: string;
  remark: string;
}

/** 差异类别：推理填充（需确认） vs 格式修正（自动采纳） */
export type DiffCategory = "INFERENCE" | "FORMAT";

/** 单个单元格的 Diff 信息 */
export interface CellDiff {
  column: TableColumn;
  rowIndex: number;
  oldValue: string;
  newValue: string;
  kind: "modified" | "added" | "removed";
  /** 分级：INFERENCE = 填充空值（高关注），FORMAT = 大小写/货币等（低关注，自动采纳） */
  category: DiffCategory;
}

/** 用户对某条 diff 的确认状态 */
export type DiffAcceptState = "pending" | "accepted" | "rejected";

/** 当前 Diff 对应的诊断项（用于 Accept All 后标记该 insight 已解决） */
export type DiffActionType = "missing" | "format";

/** Focus Mode：仅展示有问题行，便于数据清洗 */
export type FocusMode = null | "INFERENCE" | "FORMAT";

export interface DiffState {
  /** AI 建议后的整表数据 */
  rows: TableRow[];
  /** 进入 Diff 前的原始数据，用于“拒绝”时显示原值 */
  originalRows: TableRow[];
  /** 每条 diff 的采纳状态，key 为 `${rowIndex}-${column}` */
  acceptMap: Record<string, DiffAcceptState>;
  /** 所有 diff 列表，用于底部统计和全部采纳/取消 */
  diffs: CellDiff[];
  /** 本次 diff 触发的诊断动作，Accept All 后用于更新 InsightPanel */
  actionType: DiffActionType;
}
