// The part of a query result components need, the same shape from every data hook. `pending` until the first
// success; on a failed refetch the old data stays and the status is `error` (spec §5.7).
import type { QueryStatus, UseQueryResult } from '@tanstack/react-query';

export interface QueryView<T> {
  data: T | undefined;
  status: QueryStatus;
  isFetching: boolean;
}

export function viewOf<T>({ data, status, isFetching }: UseQueryResult<T>): QueryView<T> {
  return { data, status, isFetching };
}
