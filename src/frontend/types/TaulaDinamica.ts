export type RenderResult = string | HTMLElement;

export type TaulaDinamica<T extends object> = {
  header: string;
  field: keyof T;
  render?: (value: unknown, row: T) => RenderResult;
  sortValue?: (row: T) => string | number | null;
};

export type ServerPage<T extends object> = {
  data: T[];
  total: number;
  totalPages: number;
};

export type RenderTableOptions<T extends object> = {
  url: string;
  columns: Array<TaulaDinamica<T>>;
  containerId: string;
  rowsPerPage?: number;
  filterKeys?: Array<keyof T>;

  filterByField?: string;
  filterByFields?: string[];
  filterSplitBy?: Partial<Record<keyof T, string | RegExp>>;
  filterSplitTrim?: boolean;

  renderHeader?: (params: { raw: unknown; data: T[] }) => string;
  dataKey?: string;
  filterLabels?: Record<string, string>;
  fetchData?: () => Promise<unknown>;

  serverPagination?: {
    pageSize?: number;
    fetchPage: (page: number, limit: number) => Promise<ServerPage<T>>;
    renderControls?: (reload: (page: number) => Promise<void>) => HTMLElement;
  };
};
